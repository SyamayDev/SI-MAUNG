import "./seed.js";
import "./style.css";
import { beginFrame, endFrame, IMG, LAYOUT, preload, regBox } from "./core.js";
import { createStage } from "./engine3d.js";
import { background, initFilm, poseScene, stageLook, subframes } from "./film.js";
import { renderCover } from "./cover.js";
import { FPS } from "../timeline.js";
import "./data.js"; // fails loudly if the demo numbers ever disagree with the captured UI
import manifest from "../../project/asset-manifest.json";
import qrUrl from "../../public/qr/si-maung-qr-video.png?url";
import logoUrl from "@app/../public/images/logo-simang.webp?url";

const shotUrls = import.meta.glob("../../assets/ui/*.png", { eager: true, query: "?url", import: "default" });

async function init() {
  const urls = { qr: qrUrl, logo: logoUrl };
  for (const [path, url] of Object.entries(shotUrls)) urls[path.split("/").pop().replace(".png", "")] = url;
  await preload(urls);
  IMG.rects = Object.fromEntries(manifest.ui.shots.map((s) => [s.name, s.rects || {}]));
  const fonts = ['800 80px "Fraunces Variable"', '860 80px "Fraunces Variable"', 'italic 800 80px "Fraunces Variable"', '700 40px "Manrope Variable"', '800 40px "Manrope Variable"'];
  await Promise.all(fonts.map((f) => document.fonts.load(f, "Rp3.500.000 Catat uang “gajian” ke mana, ya? 45%")));
  await document.fonts.ready;

  const bg = document.getElementById("bg").getContext("2d");
  const flash = document.getElementById("flash");
  const stage = createStage(document.getElementById("gl"), document.getElementById("out"));
  initFilm(stage, { front: document.getElementById("front"), top: document.getElementById("top") });
  let last = -1;

  function renderFrame(f) {
    const t = f / FPS;
    beginFrame();
    const look = stageLook(t);
    background(bg, t, look);
    flash.style.opacity = String(Math.min(1, look.flash).toFixed(3));
    const M = { visible: false };
    poseScene(t, true, M);
    stage.maungFrame(t, M);
    if (M.visible) {
      const r = stage.screenBox(stage.maung.root);
      if (r) regBox("maung", "mascot", r, { group: "maung", bleed: true });
    }
    const n = subframes(t);
    stage.render(t, (tt) => {
      if (n > 1) {
        poseScene(tt, false, {});
        stage.maung.root.visible = !!M.visible;
      }
    }, n);
    endFrame();
    last = f;
    return { t, sub: n };
  }
  function seek(f) {
    if (f < last) last = -1;
    for (let i = last + 1; i < f; i++) renderFrame(i);
    return renderFrame(f);
  }
  function layout() {
    const out = LAYOUT.map((b) => ({ ...b }));
    document.querySelectorAll("[data-role]").forEach((n) => {
      if (n.style.display === "none" || n.offsetParent === null) return;
      const vis = Number(n.dataset.vis ?? 1);
      if (vis < 0.02) return;
      const role = n.dataset.role;
      let r;
      if (role === "text" && n.classList.contains("hl")) {
        const words = [...n.querySelectorAll(".hl-w")].filter((w) => Number(w.dataset.v ?? 0) > 0.12);
        if (!words.length) return;
        const rs = words.map((w) => {
          const m = w.getBoundingClientRect();
          const g = w.firstChild.getBoundingClientRect();
          return n.classList.contains("hl-pop") ? g : { left: Math.max(m.left, g.left), top: Math.max(m.top, g.top), right: Math.min(m.right, g.right), bottom: Math.min(m.bottom, g.bottom) };
        });
        const x0 = Math.min(...rs.map((q) => q.left));
        const y0 = Math.min(...rs.map((q) => q.top));
        r = { x: x0, y: y0, w: Math.max(...rs.map((q) => q.right)) - x0, h: Math.max(...rs.map((q) => q.bottom)) - y0 };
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
  window.__reel = { renderFrame, seek, layout, renderCover: () => renderCover({ stage, bg }), fps: FPS };
  window.__ready = true;
}

init().catch((e) => {
  window.__error = String(e?.stack || e);
  console.error(e);
});
