// Android WebView has no Web Speech API. This class speaks the same small subset of
// SpeechRecognition that useSpeechCapture uses (lang, start/stop/abort and the
// onstart/onresult/onerror/onend handlers), backed by the app's native "Speech"
// plugin (android/app/src/main/java/.../SpeechPlugin.java, Android SpeechRecognizer).
// Error codes are the Web Speech ones, so the hook's messages apply unchanged.

/**
 * How the plugin is obtained; tests swap `load` for a fake. The plugin always travels
 * wrapped as { speech }: a Capacitor plugin answers every property, `then` included, so a
 * promise resolved with the bare plugin would call the native "then()" and never settle.
 */
export const speechPluginLoader = {
  load: () => import("@capacitor/core").then(({ registerPlugin }) => ({ speech: registerPlugin("Speech") })),
  promise: null,
};
function plugin() {
  speechPluginLoader.promise ??= speechPluginLoader.load();
  return speechPluginLoader.promise;
}

let counter = 0;

/** Turns one native transcript into the shape of a SpeechRecognitionEvent. */
export function toResultEvent(text, isFinal) {
  const result = [{ transcript: text, confidence: 0 }];
  result.isFinal = isFinal;
  return { results: [result], resultIndex: 0 };
}

/**
 * Errors after which the phone's background recogniser is not usable here (its own service has
 * no microphone access, is disconnected or never answers — common with vendor voice services):
 * the system speech dialog ("Bicara sekarang") takes over the same session.
 */
const DIALOG_FALLBACK = new Set(["service-not-allowed", "unavailable", "audio-capture", "error"]);

export class NativeRecognition {
  lang = "id-ID";
  interimResults = true;
  continuous = false;
  maxAlternatives = 1;
  onstart = null;
  onresult = null;
  onerror = null;
  onend = null;

  // Plugin events are shared by every instance; each carries the token of the session that sent it.
  #token = `s${Date.now().toString(36)}-${++counter}`;
  #handles = [];
  #ended = false;
  #dialog = false;

  start() {
    this.#run().catch(() => {
      this.#deliver("error", { error: "audio-capture" });
      this.#deliver("end", {});
    });
  }

  stop() {
    plugin()
      .then(({ speech }) => speech.stop({ token: this.#token }))
      .catch(() => {});
  }

  abort() {
    this.#cleanup();
    plugin()
      .then(({ speech }) => speech.abort({ token: this.#token }))
      .catch(() => {});
  }

  async #run() {
    const { speech: p } = await plugin();
    const on = (name) => p.addListener(name, (data) => data?.token === this.#token && this.#native(name, data));
    this.#handles = await Promise.all(["start", "partial", "result", "error", "end"].map(on));
    if (this.#ended) {
      // aborted while the listeners were being registered
      this.#cleanup();
      return;
    }
    await p.start({ token: this.#token, lang: this.lang, partialResults: this.interimResults });
  }

  /** events of the background session, until the dialog takes over */
  #native(name, data) {
    if (this.#dialog) return;
    if (name === "error" && DIALOG_FALLBACK.has(data.error)) {
      this.#useDialog(data.error);
      return;
    }
    this.#deliver(name, data);
  }

  async #useDialog(code) {
    this.#dialog = true;
    try {
      const { speech } = await plugin();
      if (this.#ended) return;
      const { text } = await speech.dialog({ lang: this.lang });
      this.#deliver("start", {});
      if (text) this.#deliver("result", { text });
      // cancelled: ends without a result, like silence
    } catch {
      this.#deliver("error", { error: code }); // no speech app at all on this phone
    }
    this.#deliver("end", {});
  }

  #deliver(name, data) {
    if (this.#ended) return;
    if (name === "start") this.onstart?.();
    else if (name === "partial" && data.text) this.onresult?.(toResultEvent(data.text, false));
    else if (name === "result" && data.text) this.onresult?.(toResultEvent(data.text, true));
    else if (name === "error") this.onerror?.({ error: data.error });
    else if (name === "end") {
      this.#cleanup();
      this.onend?.();
    }
  }

  #cleanup() {
    this.#ended = true;
    this.#handles.forEach((h) => h.remove());
    this.#handles = [];
  }
}

/* ---------- microphone permission (Android app only) ---------- */

/** "granted" | "denied" (permanently: Android no longer shows the dialog) | "prompt" | "prompt-with-rationale" */
export async function micPermission() {
  const { speech } = await plugin();
  return (await speech.checkPermissions()).microphone;
}

/** Shows Android's permission dialog when it still can; resolves to the new state. */
export async function requestMicPermission() {
  const { speech } = await plugin();
  return (await speech.requestPermissions({ permissions: ["microphone"] })).microphone;
}

/** App-info page of the phone's speech recogniser (e.g. Google), whose own microphone permission may be off. */
export async function openRecognizerSettings() {
  const { speech } = await plugin();
  await speech.openRecognizerSettings();
}

/** SI-MAUNG's app-info page in Android settings (Izin → Mikrofon). */
export async function openAppSettings() {
  const { speech } = await plugin();
  await speech.openSettings();
}
