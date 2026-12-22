/**
 * Reel cover (1080×1920) — a designed still in the film's visual language:
 * night stage, the official lockup, the tagline, the real app and MAUNG.
 * Everything that matters sits inside y 285–1635 so Instagram's 4:5 feed
 * crop and 3:4 grid crop keep it intact.
 */
import { C, IMG, beginFrame, el, endFrame, h, headline, phone, place } from "./core.js";
import { background } from "./reel.js";

export function renderCover({ maung, bg, fx }) {
  const top = document.getElementById("top");
  const back = document.getElementById("back");
  const T = 89.5; // night stage
  // settle MAUNG's pose before the still (his animator is damped)
  for (let i = 60; i >= 0; i--) {
    beginFrame();
    fx.clearRect(0, 0, 1080, 1920);
    background(bg, T);
    maung.frame(T - i / 30, { visible: i === 0, x: 800, feetY: 1590, height: 700, yaw: -0.32, pose: { wave: 1 }, expression: "happy", lookX: 540, lookY: 760, night: 1 });
    if (i === 0) {
      const g = fx.createRadialGradient(560, 1150, 0, 560, 1150, 620);
      g.addColorStop(0, "rgba(242,165,22,0.22)");
      g.addColorStop(1, "rgba(242,165,22,0)");
      fx.fillStyle = g;
      fx.fillRect(0, 500, 1080, 1300);
      phone(back, "cv-phone", { cx: 318, cy: 1180, w: 380, rotY: 14, rot: -4, src: "dash-1-after-voice", shadow: "0 60px 110px -40px rgba(0,0,0,.8)" });
      const lk = el("cv-lockup", top, () => {
        const d = h("div", "lockup");
        d.innerHTML = `<img alt="" width="132" height="108"><div class="wordmark wordmark--night" style="font-size:96px"><span class="si">SI</span> <span class="maung">MAUNG</span></div>`;
        d.firstChild.src = IMG.logo.src;
        return d;
      });
      place(lk, { x: 540, y: 370, w: 900, hgt: 120 });
      headline(top, "cv-title", ["Catat uang,", "*cukup ngomong.*"], 100, { t0: 0, y: 470, size: 104, theme: "night" });
    }
    endFrame();
  }
  void C;
  return { x: 0, y: 0, width: 1080, height: 1920 };
}
