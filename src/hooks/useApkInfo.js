import { useEffect, useState } from "react";
import { androidInfoUrl } from "../lib/native";

/** Version info written next to the APK by scripts/android-build.mjs; null while loading or when missing. */
export function useApkInfo() {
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

export const formatMB = (bytes) => `${(bytes / 1048576).toFixed(1).replace(".", ",")} MB`;
