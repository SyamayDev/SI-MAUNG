import "./seed.js";
import "./style.css";
import { beginFrame, endFrame, IMG, preload } from "./core.js";
import { bindLayers, renderScenes, setEnvelope, setSubtitles } from "./scenes.js";
import { createMaungStage } from "./maung3d.js";
import { renderCover } from "./cover.js";
import manifest from "../../project/asset-manifest.json";
import envelope from "../../project/vo-envelope.json";
import subtitles from "../../project/subtitles.json";
import qrUrl from "../../out/stills/si-maung-qr-video.png?url";
import logoUrl from "@app/../public/images/logo-simang.webp?url";

const shotUrls = import.meta.glob("../../assets/ui/*.png", { eager: true, query: "?url", import: "default" });
const FPS = 30;

async function init() {
  const urls = { qr: qrUrl, logo: logoUrl };
  for (const [path, url] of Object.entries(shotUrls)) urls[path.split("/").pop().replace(".png", "")] = url;
  await preload(urls);
  IMG.rects = Object.fromEntries(manifest.ui.shots.map((s) => [s.name, s.rects || {}]));
  setEnvelope(envelope);
  setSubtitles(subtitles);
  const fonts = [
    '760 80px "Fraunces Variable"', '800 80px "Fraunces Variable"', '820 80px "Fraunces Variable"', '860 80px "Fraunces Variable"',
    'italic 760 80px "Fraunces Variable"', 'italic 800 80px "Fraunces Variable"',
    '700 40px "Manrope Variable"', '800 40px "Manrope Variable"',
  ];
  await Promise.all(fonts.map((f) => document.fonts.load(f, "Rp3.500.000 Catat uang “gajian”")));
  await document.fonts.ready;

  const bg = document.getElementById("bg").getContext("2d");
  const fxCanvas = document.getElementById("fx");
  const fx = fxCanvas.getContext("2d");
  bindLayers({ back: document.getElementById("back"), mid: document.getElementById("mid"), front: document.getElementById("front"), subs: document.getElementById("subs") });
  const maung = createMaungStage(document.getElementById("gl"));
  let last = -1;

  function renderFrame(f) {
    const t = f / FPS;
    fx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    beginFrame();
    const M = renderScenes(t, { bg, fx });
    maung.frame(t, M);
    endFrame();
    last = f;
    return { t, maung: M.visible };
  }
  /** Render frames in order up to f (MAUNG's animation state is continuous). */
  function seek(f) {
    if (f < last) last = -1;
    for (let i = last + 1; i < f; i++) renderFrame(i);
    return renderFrame(f);
  }
  window.__reel = { renderFrame, seek, renderCover: (kind) => renderCover(kind, { maung, bg }), fps: FPS };
  window.__ready = true;
}

init().catch((e) => {
  window.__error = String(e?.stack || e);
  console.error(e);
});
