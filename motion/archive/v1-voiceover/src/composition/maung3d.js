/**
 * The genuine SI-MAUNG mascot: the app's own procedural model and animator
 * (src/three/maung), rendered into a transparent WebGL canvas. Lighting
 * follows tools/maung-preview.js (the app's light-only look) with theme-aware
 * rim light. Placement is in stage pixels: feet position + height.
 */
import { DirectionalLight, HemisphereLight, NeutralToneMapping, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from "three";
import { createMaung, MAUNG_HEIGHT } from "@app/three/maung/createMaung.js";
import { createMaungAnimator } from "@app/three/maung/animateMaung.js";
import { W, H } from "./core.js";

const FOV = 30;
const DIST = 10;
const TARGET_Y = 1.4;
const PX_PER_UNIT = H / (2 * DIST * Math.tan(((FOV / 2) * Math.PI) / 180));

export function createMaungStage(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const sky = new HemisphereLight("#ffffff", "#9a8878", 1.6);
  const front = new DirectionalLight("#ffffff", 1.1);
  front.position.set(0.5, 2.5, 6);
  const themeHemi = new HemisphereLight("#fff4e0", "#3b2a1c", 0.9);
  const key = new DirectionalLight("#ffe3b8", 2.1);
  key.position.set(-3, 5, 4.5);
  const rim = new DirectionalLight("#ffd9a3", 1.2);
  rim.position.set(3.5, 3, -4);
  const fill = new DirectionalLight("#ffffff", 0.6);
  fill.position.set(2, 1.5, 5);
  scene.add(sky, front, themeHemi, key, rim, fill);

  const maung = createMaung({ quality: "high" });
  scene.add(maung.root);
  const animator = createMaungAnimator(maung);
  const camera = new PerspectiveCamera(FOV, W / H, 0.1, 60);
  camera.position.set(0, TARGET_Y, DIST);
  camera.lookAt(0, TARGET_Y, 0);
  const look = new Vector3();
  let lastT = -1;
  let hopAt = -1;

  return {
    /**
     * Call once per frame, in order. o: { visible, x, feetY, height, yaw, pose, expression, night, lookX, lookY, hop }
     */
    frame(t, o) {
      const dt = lastT < 0 ? 1 / 30 : Math.max(0, t - lastT);
      lastT = t;
      // theme lighting (night = cool rim, dawn = warm)
      const n = o.night ?? 0;
      themeHemi.color.setRGB(1 - 0.22 * n, 0.957 - 0.13 * n, 0.878 + 0.12 * n);
      themeHemi.intensity = 0.9 - 0.3 * n;
      rim.color.setRGB(1 - 0.47 * n, 0.85 - 0.22 * n, 0.64 + 0.36 * n);
      rim.intensity = 1.2 + 0.7 * n;
      // placement: stage pixels → world
      const s = (o.height ?? 800) / (MAUNG_HEIGHT * PX_PER_UNIT);
      maung.root.scale.setScalar(s);
      maung.root.position.set(((o.x ?? W / 2) - W / 2) / PX_PER_UNIT, TARGET_Y - ((o.feetY ?? 1500) - H / 2) / PX_PER_UNIT, 0);
      maung.root.rotation.y = o.yaw ?? 0;
      look.set(((o.lookX ?? W / 2) - W / 2) / PX_PER_UNIT, TARGET_Y - ((o.lookY ?? 700) - H / 2) / PX_PER_UNIT, DIST * 0.8);
      if (o.hop !== undefined && o.hop !== hopAt && t >= o.hop) {
        animator.hop(t);
        hopAt = o.hop;
      }
      // the animator always advances (continuous state), rendering only when visible
      const steps = Math.max(1, Math.round(dt * 60));
      for (let i = 0; i < steps; i++) animator.update(dt / steps, t - dt + (dt * (i + 1)) / steps, { expression: o.expression ?? "idle", pose: o.pose ?? {}, look, still: false });
      canvas.style.opacity = String(o.visible ? (o.opacity ?? 1) : 0);
      if (o.visible) renderer.render(scene, camera);
    },
    pxPerUnit: PX_PER_UNIT,
  };
}
