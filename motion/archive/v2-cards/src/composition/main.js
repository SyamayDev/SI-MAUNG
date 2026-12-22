import "./seed.js";
import "./style.css";
import { beginFrame, endFrame, IMG, LAYOUT, preload } from "./core.js";
import { bindLayers, renderReel } from "./reel.js";
import { createMaungStage } from "./maung3d.js";
import { renderCover } from "./cover.js";
import "./data.js"; // fails loudly if the demo numbers ever disagree with the captured UI
import { FPS } from "../timeline.js";
import manifest from "../../project/asset-manifest.json";
import qrUrl from "../../public/qr/si-maung-qr-video.png?url";
import logoUrl from "@app/../public/images/logo-simang.webp?url";

const shotUrls = import.meta.glob("../../assets/ui/*.png", { eager: true, query: "?url", import: "default" });

async function init() {
  const urls = { qr: qrUrl, logo: logoUrl };
  for (const [path, url] of Object.entries(shotUrls)) urls[path.split("/").pop().replace(".png", "")] = url;
  await preload(urls);
  IMG.rects = Object.fromEntries(manifest.ui.shots.map((s) => [s.name, s.rects || {}]));
  const fonts = [
    '800 80px "Fraunces Variable"', '860 80px "Fraunces Variable"', 'italic 800 80px "Fraunces Variable"',
    '700 40px "Manrope Variable"', '800 40px "Manrope Variable"',
  ];
  await Promise.all(fonts.map((f) => document.fonts.load(f, "Rp3.500.000 Catat uang “gajian” ke mana, ya? 45%")));
  await document.fonts.ready;

  const bg = document.getElementById("bg").getContext("2d");
  const fxCanvas = document.getElementById("fx");
  const fx = fxCanvas.getContext("2d");
  bindLayers({ back: document.getElementById("back"), mid: document.getElementById("mid"), front: document.getElementById("front"), top: document.getElementById("top") });
  const maung = createMaungStage(document.getElementById("gl"));
  let last = -1;

  function renderFrame(f) {
    const t = f / FPS;
    fx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    beginFrame();
    const M = renderReel(t, { bg, fx });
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
  /** Layout boxes of everything visible in the current frame (for validate-layout). */
  function layout() {
    const out = LAYOUT.map((b) => ({ ...b }));
    document.querySelectorAll("[data-role]").forEach((n) => {
      if (n.style.display === "none" || n.offsetParent === null) return;
      const vis = Number(n.dataset.vis ?? 1);
      if (vis < 0.02) return;
      const role = n.dataset.role;
      let r;
      if (role === "text" && n.classList.contains("hl")) {
        // headline: union of the word masks that are actually showing
        // glyph boxes = word line box ∩ its mask (what is actually visible)
        const words = [...n.querySelectorAll(".hl-w")].filter((w) => Number(w.dataset.v ?? 0) > 0.12);
        if (!words.length) return;
        const rs = words.map((w) => {
          const m = w.getBoundingClientRect();
          const g = w.firstChild.getBoundingClientRect();
          return { left: Math.max(m.left, g.left), top: Math.max(m.top, g.top), right: Math.min(m.right, g.right), bottom: Math.min(m.bottom, g.bottom) };
        });
        const x0 = Math.min(...rs.map((q) => q.left));
        const y0 = Math.min(...rs.map((q) => q.top));
        const x1 = Math.max(...rs.map((q) => q.right));
        const y1 = Math.max(...rs.map((q) => q.bottom));
        r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      } else if (role === "text") {
        const range = document.createRange();
        range.selectNodeContents(n);
        const q = range.getBoundingClientRect();
        r = { x: q.left, y: q.top, w: q.width, h: q.height };
      } else {
        const q = n.getBoundingClientRect();
        r = { x: q.left, y: q.top, w: q.width, h: q.height };
      }
      out.push({ id: n.dataset.id, role, group: n.dataset.group || "", vis, bleed: n.dataset.bleed === "1", ...r });
    });
    return out;
  }
  window.__reel = { renderFrame, seek, layout, renderCover: () => renderCover({ maung, bg, fx }), fps: FPS };
  window.__ready = true;
}

init().catch((e) => {
  window.__error = String(e?.stack || e);
  console.error(e);
});
