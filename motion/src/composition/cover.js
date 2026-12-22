/**
 * Reel cover (1080×1920), in the film's language: night stage, the 3D phone
 * with the real app, MAUNG, the official lockup and the app's tagline.
 * Everything important sits inside y 285–1635 (Instagram's 4:5 / 3:4 crops).
 */
import { IMG, beginFrame, el, endFrame, h, headline, place } from "./core.js";
import { background, poseCover } from "./film.js";

export function renderCover({ stage, bg }) {
  const top = document.getElementById("top");
  const T = 60;
  for (let i = 60; i >= 0; i--) {
    beginFrame();
    background(bg, T, { rays: 0.5 });
    poseCover();
    stage.maungFrame(T - i / 30, { visible: i === 0, pos: [0.66, -1.95, 0.6], height: 1.85, yaw: -0.5, pose: { wave: 1 }, expression: "happy", look: [0, 0.6, 9] });
    if (i === 0) {
      stage.render(T, () => {}, 1);
      const lk = el("cv-lockup", top, () => {
        const d = h("div", "lockup");
        d.innerHTML = `<img alt="" width="132" height="108"><div class="wordmark wordmark--night" style="font-size:96px"><span class="si">SI</span> <span class="maung">MAUNG</span></div>`;
        d.firstChild.src = IMG.logo.src;
        return d;
      });
      place(lk, { x: 540, y: 370, w: 900, hgt: 120 });
      headline(top, "cv-title", ["Catat uang,", "*cukup ngomong.*"], 100, { t0: 0, y: 455, size: 104, theme: "night" });
    }
    endFrame();
  }
  return stage;
}
