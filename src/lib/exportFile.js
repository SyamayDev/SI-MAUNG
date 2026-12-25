/**
 * Saving a text file (the transaction CSV) on every platform:
 *   website      → a normal browser download
 *   Android app  → the Download/SI-MAUNG folder (Android 10+), or the share sheet on older phones
 * The Capacitor plugin always travels wrapped ({ files }): a plugin answers every property,
 * `then` included, so a promise must never resolve to the bare plugin (see nativeSpeech.js).
 */
import { isNativeApp } from "./native";

const nativeFiles = () => import("@capacitor/core").then(({ registerPlugin }) => ({ files: registerPlugin("Files") }));

/** @returns {Promise<{ how: "download" | "saved" | "shared", location?: string }>} */
export async function saveTextFile({ name, text, mime = "text/csv" }) {
  if (isNativeApp) {
    const { files } = await nativeFiles();
    try {
      const { location } = await files.saveToDownloads({ name, mime, text });
      return { how: "saved", location };
    } catch {
      await files.share({ name, mime, text, title: "Simpan atau bagikan berkas" });
      return { how: "shared" };
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { how: "download" };
}

/** Android app only: the share sheet (Drive, WhatsApp, email, …) for the same file. */
export async function shareTextFile({ name, text, mime = "text/csv" }) {
  const { files } = await nativeFiles();
  await files.share({ name, mime, text, title: "Bagikan berkas" });
}
