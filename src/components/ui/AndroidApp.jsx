import { useEffect, useState } from "react";
import { Download, RefreshCw, Smartphone } from "lucide-react";
import { androidInfoUrl, apkUrl, isNativeApp, publicWebUrl } from "../../lib/native";

/** Version info written next to the APK by scripts/android-build.mjs; null while loading or when missing. */
function useApkInfo() {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(androidInfoUrl, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => alive && json?.versionCode && setInfo(json))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return info;
}

const mb = (bytes) => `${(bytes / 1048576).toFixed(1).replace(".", ",")} MB`;

/** Landing page: a plain link, so the website pays nothing for it. */
export function ApkDownloadLink({ className = "" }) {
  if (isNativeApp) return null;
  return (
    <a href={apkUrl} download className={`link-btn apk-link ${className}`}>
      <Smartphone size={16} aria-hidden="true" /> Unduh aplikasi Android (APK)
    </a>
  );
}

/** Settings panel: download on the web; installed version + update check in the app. */
export function AndroidAppPanel() {
  const info = useApkInfo();
  const [installed, setInstalled] = useState(null);

  useEffect(() => {
    if (!isNativeApp) return;
    import("@capacitor/app")
      .then(({ App }) => App.getInfo())
      .then((i) => setInstalled({ versionName: i.version, versionCode: Number(i.build) }))
      .catch(() => {});
  }, []);

  if (!isNativeApp) {
    return (
      <>
        <p className="panel__sub" style={{ marginBottom: "var(--sp-4)" }}>
          Pasang SI-MAUNG sebagai aplikasi di HP Android: pencatatan suara memakai pengenal suara bawaan HP, dan akunmu tetap sama.
        </p>
        <a href={apkUrl} download className="btn btn--amber">
          <Download size={16} aria-hidden="true" /> Unduh APK{info ? ` · versi ${info.versionName} · ${mb(info.size)}` : ""}
        </a>
        <p className="field__hint" style={{ marginTop: "var(--sp-3)" }}>
          Butuh Android {info?.minAndroid || "7.0"} atau lebih baru. Karena dipasang di luar Play Store, Android akan meminta izin “instal aplikasi tidak dikenal”.
        </p>
      </>
    );
  }

  const update = installed && info && info.versionCode > installed.versionCode;
  return (
    <>
      <p className="panel__sub" style={{ marginBottom: "var(--sp-4)" }}>
        Versi terpasang: <strong>{installed ? installed.versionName : "…"}</strong>
      </p>
      {update ? (
        // Opens in the phone's browser (outside the app), which downloads the new APK.
        <a href={`${publicWebUrl}download/si-maung.apk`} className="btn btn--amber">
          <RefreshCw size={16} aria-hidden="true" /> Perbarui ke versi {info.versionName} ({mb(info.size)})
        </a>
      ) : (
        <p className="field__hint">{info && installed ? "Ini versi terbaru." : "Memeriksa pembaruan…"}</p>
      )}
    </>
  );
}
