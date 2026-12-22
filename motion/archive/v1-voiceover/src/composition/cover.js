/**
 * Instagram cover (1080×1920) — a designed still, not a frame from the film.
 * Everything that matters sits inside the central 1080×1350 band
 * (y 285–1635) so the 4:5 feed crop and the 3:4 profile-grid crop keep the
 * title, MAUNG and the real app intact. The 1080×1350 feed cover is exactly
 * that band.
 */
import { beginFrame, endFrame, el, h, phone, place, set } from "./core.js";
import { background } from "./scenes.js";

export const FEED_CROP = { x: 0, y: 285, width: 1080, height: 1350 };

export function renderCover(kind, { maung, bg }) {
  const front = document.getElementById("front");
  const back = document.getElementById("back");
  const fx = document.getElementById("fx").getContext("2d");
  fx.clearRect(0, 0, 1080, 1920);
  // settle MAUNG's pose before the still (damped animation needs a few frames)
  const T = 86.2;
  for (let i = 60; i >= 0; i--) {
    beginFrame();
    background(bg, 89.5); // night stage
    maung.frame(T - i / 30, { visible: i === 0, x: 650, feetY: 1575, height: 860, yaw: -0.12, pose: { cheer: 1 }, expression: "happy", lookX: 540, lookY: 700, night: 1 });
    if (i === 0) {
      // warm halo behind MAUNG
      const g = fx.createRadialGradient(650, 1080, 0, 650, 1080, 520);
      g.addColorStop(0, "rgba(242,165,22,0.28)");
      g.addColorStop(1, "rgba(242,165,22,0)");
      fx.fillStyle = g;
      fx.fillRect(0, 500, 1080, 1200);
      fx.strokeStyle = "rgba(242,165,22,0.75)";
      fx.lineWidth = 8;
      fx.beginPath();
      fx.arc(650, 1090, 400, 0, Math.PI * 2);
      fx.stroke();
      // the real app, light theme, beside him
      phone(back, "cv-phone", { src: "dash-1-after-voice", cx: 285, cy: 1190, w: 330, rotY: 16, rot: -5, shadow: "0 50px 100px -30px rgba(0,0,0,.75)" });
      const k = el("cv-k", front, () => h("div", "kicker kicker--night"));
      k.textContent = "Kenalan sama";
      place(k, { x: 540, y: 330, w: 1000 });
      set(k, { textAlign: "center", fontSize: "56px", letterSpacing: "0.28em" });
      const t = el("cv-t", front, () => h("div", "wordmark"));
      t.innerHTML = "SI<b>MAUNG</b>";
      place(t, { x: 540, y: 395, w: 1080 });
      set(t, { textAlign: "center", fontSize: "166px", letterSpacing: "0", lineHeight: "1", textShadow: "0 18px 50px rgba(0,0,0,.45)" });
      const s = el("cv-s", front, () => h("div"));
      s.innerHTML = "Catat uangmu, <span style=\"color:#f2a516\">cukup bicara.</span>";
      place(s, { x: 540, y: 625, w: 1000 });
      set(s, { textAlign: "center", font: '800 54px/1.15 "Manrope Variable"', color: "#fff8ea", letterSpacing: "-0.01em" });
    }
    endFrame();
  }
  return kind === "feed" ? FEED_CROP : { x: 0, y: 0, width: 1080, height: 1920 };
}
