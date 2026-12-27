import { useCallback, useEffect, useRef, useState } from "react";

import { isNativeApp } from "../lib/native";
import { micPermission, NativeRecognition, openAppSettings, openRecognizerSettings, requestMicPermission } from "../lib/nativeSpeech";

/**
 * Which recogniser. In the Android app it is ALWAYS the native one: the WebView exposes a
 * webkitSpeechRecognition constructor, but it is a stub that fails every time with
 * "not-allowed" — whatever permissions the phone gives — so it must never be picked there.
 * (window.__scriptedSpeech: the film's screen capture feeds a scripted recogniser instead.)
 */
function pickRecognition() {
  if (typeof window === "undefined") return undefined;
  if (isNativeApp && !window.__scriptedSpeech) return NativeRecognition;
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}
const Recognition = pickRecognition();

export const speechSupported = Boolean(Recognition);

const ERRORS = {
  "not-allowed": [
    "denied",
    isNativeApp
      ? "SI-MAUNG belum diizinkan memakai mikrofon. Ketuk “Izinkan mikrofon” di bawah, atau ketik transaksinya."
      : "Izin mikrofon ditolak. Aktifkan izin mikrofon untuk situs ini di pengaturan browser, atau ketik transaksinya.",
  ],
  "service-not-allowed": isNativeApp
    ? ["error", "Izin SI-MAUNG sudah benar, tapi layanan pengenal suara HP (biasanya aplikasi Google) belum boleh memakai mikrofon. Ketuk “Buka izin pengenal suara”, nyalakan Mikrofon, lalu coba lagi — atau ketik transaksinya."]
    : ["denied", "Browser tidak mengizinkan layanan pengenalan suara di halaman ini. Silakan ketik transaksinya."],
  "audio-capture": ["error", "Mikrofon tidak ditemukan. Periksa perangkat Anda atau ketik transaksinya."],
  network: ["error", "Pengenalan suara butuh koneksi internet. Periksa koneksi lalu coba lagi."],
  "no-speech": ["error", "Tidak ada suara yang terdengar. Coba lagi dan bicara lebih dekat ke mikrofon."],
  "language-not-supported": [
    "error",
    isNativeApp
      ? "Bahasa Indonesia belum didukung layanan suara HP ini. Coba perbarui aplikasi Google, atau ketik transaksinya."
      : "Bahasa Indonesia belum didukung pengenalan suara di browser ini.",
  ],
  // Android app only
  unavailable: ["error", "HP ini tidak punya layanan pengenalan suara. Pasang/aktifkan aplikasi Google, atau ketik transaksinya."],
  busy: ["error", "Mikrofon sedang dipakai. Tunggu sebentar lalu coba lagi."],
};

/**
 * Browser speech recognition (Web Speech API) as a small state machine:
 *   idle → starting → listening → done      (onFinal(text) is called exactly once)
 *                               ↘ error | denied
 *   unsupported when the browser has no recognition engine.
 * Each start() creates a fresh recognition session; events from stale
 * sessions are ignored, and the final transcript is delivered only once.
 */
export function useSpeechCapture({ lang = "id-ID", onFinal } = {}) {
  const [state, setState] = useState(speechSupported ? "idle" : "unsupported");
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const recognition = useRef(null);
  const session = useRef(0);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  const abort = useCallback(() => {
    session.current++;
    try {
      recognition.current?.abort();
    } catch {
      /* already stopped */
    }
    recognition.current = null;
    setState((s) => (s === "starting" || s === "listening" ? "idle" : s));
  }, []);

  const stop = useCallback(() => {
    try {
      recognition.current?.stop(); // ends with whatever was heard → onend delivers it
    } catch {
      /* already stopped */
    }
  }, []);

  const start = useCallback(() => {
    if (!Recognition) return;
    try {
      recognition.current?.abort();
    } catch {
      /* ignore */
    }
    const id = ++session.current;
    const rec = new Recognition();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let heard = "";
    let delivered = false;
    let failed = false;
    const current = () => id === session.current;

    rec.onstart = () => current() && setState("listening");
    rec.onresult = (event) => {
      if (!current()) return;
      // Rebuild from the full result list each time (some engines repeat earlier results).
      let finalText = "";
      let interimText = "";
      for (let i = 0; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interimText += r[0].transcript;
      }
      heard = `${finalText} ${interimText}`.replace(/\s+/g, " ").trim();
      setTranscript(heard);
    };
    rec.onerror = (event) => {
      if (!current() || event.error === "aborted") return;
      failed = true;
      const [kind, message] = ERRORS[event.error] || ["error", "Pengenalan suara gagal. Coba lagi atau ketik transaksinya."];
      setState(kind);
      setError(message);
      setErrorCode(event.error);
    };
    rec.onend = () => {
      if (!current()) return;
      recognition.current = null;
      if (delivered || failed) return;
      if (heard) {
        delivered = true;
        setState("done");
        onFinalRef.current?.(heard);
      } else {
        setState("error");
        setError(ERRORS["no-speech"][1]);
      }
    };

    setTranscript("");
    setError("");
    setErrorCode("");
    setState("starting");
    try {
      rec.start();
      recognition.current = rec;
    } catch {
      setState("error");
      setError("Mikrofon sedang dipakai. Tunggu sebentar lalu coba lagi.");
    }
  }, [lang]);

  /**
   * Android app: get the microphone permission without sending the user through settings
   * menus — the permission dialog again when Android still allows it, otherwise SI-MAUNG's
   * own permission page. Starts listening as soon as the permission is there.
   */
  const fixPermission = useCallback(async () => {
    if (!isNativeApp) return;
    try {
      let mic = await micPermission();
      if (mic !== "granted" && mic !== "denied") mic = await requestMicPermission();
      if (mic === "granted") {
        start();
        return;
      }
      await openAppSettings();
    } catch {
      setError("Buka Pengaturan HP → Aplikasi → SI-MAUNG → Izin, lalu nyalakan Mikrofon.");
    }
  }, [start]);

  // Back from Android settings with the permission switched on: ready to listen again.
  useEffect(() => {
    if (!isNativeApp || state !== "denied") return;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      micPermission()
        .then((mic) => {
          if (mic !== "granted") return;
          setError("");
    setErrorCode("");
          setState("idle");
        })
        .catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [state]);

  const reset = useCallback(() => {
    abort();
    setTranscript("");
    setError("");
    setErrorCode("");
    setState(speechSupported ? "idle" : "unsupported");
  }, [abort]);

  // Never leave the microphone open after the component goes away.
  useEffect(
    () => () => {
      session.current++;
      try {
        recognition.current?.abort();
      } catch {
        /* ignore */
      }
    },
    []
  );

  /** Android app: the speech service (not SI-MAUNG) lacks the microphone — open its permission page. */
  const fixService = useCallback(() => openRecognizerSettings().catch(() => setError("Buka Setelan → Aplikasi → Google → Izin, lalu nyalakan Mikrofon.")), []);

  return { state, transcript, error, errorCode, start, stop, abort, reset, fixPermission, fixService, canFixPermission: isNativeApp, supported: speechSupported };
}
