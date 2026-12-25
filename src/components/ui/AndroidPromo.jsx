import { useEffect, useId, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { apkUrl } from "../../lib/native";
import { asset } from "../../lib/assets";
import { isAndroidBrowser, snoozePromo } from "../../lib/apkPromo";
import { formatMB, useApkInfo } from "../../hooks/useApkInfo";

/**
 * Website-only popup that announces the Android app. Closes by itself after 5 seconds
 * (the bar shows the time left and pauses while the pointer or focus is on the card),
 * with the × button, or with Escape. Android phones get the download button; desktops a
 * QR code to open the site on the phone. It never takes focus away from the page.
 */
export default function AndroidPromo({ onDone, aboveNav = false }) {
  const titleId = useId();
  const info = useApkInfo();
  const android = isAndroidBrowser();
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(null);

  useEffect(() => snoozePromo(3), []);

  // The 5-second countdown runs on the Web Animations API, so the site-wide reduced-motion
  // rule (which shortens CSS animations to 1 ms) cannot make the card vanish at once.
  useEffect(() => {
    const bar = timer.current;
    if (!bar?.animate) return;
    const countdown = bar.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: 5000, fill: "forwards" });
    countdown.onfinish = () => setLeaving(true);
    const card = bar.parentElement;
    const pause = () => countdown.pause();
    const resume = () => !card.matches(":hover, :focus-within") && countdown.play();
    const events = [["pointerenter", pause], ["focusin", pause], ["pointerleave", resume], ["focusout", () => setTimeout(resume, 0)]];
    events.forEach(([name, fn]) => card.addEventListener(name, fn));
    return () => {
      countdown.cancel();
      events.forEach(([name, fn]) => card.removeEventListener(name, fn));
    };
  }, []);

  const close = () => setLeaving(true);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setLeaving(true);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className={`apk-promo ${aboveNav ? "apk-promo--above-nav" : ""} ${leaving ? "is-leaving" : ""}`}
      role="region"
      aria-labelledby={titleId}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && leaving) onDone();
      }}
    >
      <img className="apk-promo__mascot" src={asset("images/onboarding-welcome.webp")} alt="" width="84" height="98" />
      <div className="apk-promo__body">
        <p className="apk-promo__kicker">Baru · Aplikasi Android</p>
        <h2 className="apk-promo__title" id={titleId}>
          SI-MAUNG kini ada di Android
        </h2>
        <p className="apk-promo__text">Catat transaksi cukup lewat suara, langsung dari HP-mu. Akunnya tetap sama.</p>
        {android ? (
          <a
            className="btn btn--amber apk-promo__cta"
            href={apkUrl}
            download
            onClick={() => {
              snoozePromo(30);
              close();
            }}
          >
            <Download size={16} aria-hidden="true" /> Unduh APK{info ? ` · ${formatMB(info.size)}` : ""}
          </a>
        ) : (
          <div className="apk-promo__qr">
            <img src={asset("images/qr-si-maung.png")} alt="Kode QR si-maung.vercel.app" width="112" height="112" />
            <p>
              Scan pakai HP Android, lalu ketuk <strong>Unduh APK</strong>.
            </p>
          </div>
        )}
      </div>
      <button type="button" className="icon-btn apk-promo__close" onClick={close} aria-label="Tutup info aplikasi Android">
        <X size={18} aria-hidden="true" />
      </button>
      <span className="apk-promo__timer" aria-hidden="true" ref={timer} />
    </div>
  );
}
