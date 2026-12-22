/**
 * The film's 3D stage (three.js, GPU): a real-looking phone that shows the
 * real captures, UI panels cut from the same captures as 3D cards, gold
 * coins, data-driven 3D charts, the savings ring and the app's own MAUNG —
 * all in one scene, one camera.
 *
 * Motion blur: a frame can be rendered as N sub-frames across a 180°
 * shutter and averaged (accumulated in a 2D canvas), so fast camera moves
 * and flying objects smear like a real camera instead of strobing.
 * Every value is set by the caller from the film time t (deterministic).
 */
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight,
  InstancedMesh, LinearMipmapLinearFilter, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping,
  Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, Shape, ShaderMaterial, SRGBColorSpace, TorusGeometry, Vector3, Vector4, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createMaung, MAUNG_HEIGHT } from "@app/three/maung/createMaung.js";
import { createMaungAnimator } from "@app/three/maung/animateMaung.js";
import { IMG } from "./core.js";

export const W = 1080;
export const H = 1920;
export const SHOT = { w: 1170, h: 2532 };
export const SCREEN_W = 1.0;
export const SCREEN_H = (SCREEN_W * SHOT.h) / SHOT.w; // 2.164

/* ------------------------------------------------------------------ shared GLSL */
const ROUND = /* glsl */ `
  float sdRound(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
`;
const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/* ------------------------------------------------------------------ textures */
const texCache = new Map();
let maxAniso = 8;
export function tex(name) {
  if (texCache.has(name)) return texCache.get(name);
  const img = IMG[name];
  if (!img) throw new Error(`gambar ${name} tidak ada`);
  const c = new CanvasTexture(img);
  c.colorSpace = SRGBColorSpace;
  c.anisotropy = maxAniso;
  c.minFilter = LinearMipmapLinearFilter;
  c.needsUpdate = true;
  texCache.set(name, c);
  return c;
}
/** screenshot px rect [x, y, w, h] → uv rect vec4(u0, v0, du, dv) (v from the bottom) */
export const uvRect = ([x, y, w, h]) => [x / SHOT.w, 1 - (y + h) / SHOT.h, w / SHOT.w, h / SHOT.h];

/* ------------------------------------------------------------------ phone */
function phoneScreenMaterial() {
  return new ShaderMaterial({
    uniforms: {
      mapA: { value: null }, mapB: { value: null }, uMix: { value: 0 }, uWipe: { value: -1 }, uWipeTop: { value: 0 },
      uSlideA: { value: 0 }, uSlideB: { value: 0 },
      uRollMapA: { value: null }, uRollMapB: { value: null }, uRoll: { value: [0, 0, 0, 0] }, uRollK: { value: 0 },
      uHoles: { value: [new Vector4(), new Vector4(), new Vector4(), new Vector4()] }, uHoleK: { value: [0, 0, 0, 0] },
      uRadius: { value: 0.085 }, uDim: { value: 1 }, uAspect: { value: SCREEN_H / SCREEN_W },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D mapA, mapB, uRollMapA, uRollMapB;
      uniform float uMix, uWipe, uWipeTop, uSlideA, uSlideB, uRollK, uRadius, uDim, uAspect;
      uniform vec4 uRoll; uniform vec4 uHoles[4]; uniform float uHoleK[4];
      varying vec2 vUv;
      ${ROUND}
      vec4 sampleA(vec2 uv) { vec2 q = uv + vec2(uSlideA, 0.0); return (q.x < 0.0 || q.x > 1.0) ? vec4(0.0) : texture2D(mapA, q); }
      vec4 sampleB(vec2 uv) { vec2 q = uv + vec2(uSlideB, 0.0); return (q.x < 0.0 || q.x > 1.0) ? vec4(0.0) : texture2D(mapB, q); }
      void main() {
        vec4 a = sampleA(vUv);
        // rolling patch (e.g. a balance changing): A slides up, B comes from below
        if (uRollK > 0.0 && vUv.x > uRoll.x && vUv.x < uRoll.x + uRoll.z && vUv.y > uRoll.y && vUv.y < uRoll.y + uRoll.w) {
          float k = uRollK;
          vec2 pa = vec2(vUv.x, vUv.y - k * uRoll.w);
          vec2 pb = vec2(vUv.x, vUv.y + (1.0 - k) * uRoll.w);
          a = pa.y >= uRoll.y ? texture2D(uRollMapA, pa) : texture2D(uRollMapB, pb);
        }
        vec4 b = sampleB(vUv);
        float m = uMix;
        if (uWipe >= 0.0) m = uWipeTop > 0.5 ? step(1.0 - uWipe, vUv.y) : step(vUv.y, uWipe);
        vec4 c = mix(a, b, m * b.a + (1.0 - b.a) * 0.0);
        if (uSlideA != 0.0 || uSlideB != 0.0) c = a.a > 0.0 && b.a > 0.0 ? mix(a, b, m) : (b.a > 0.0 ? b : a);
        // holes: where a layer was lifted off, the slot dims
        for (int i = 0; i < 4; i++) {
          vec4 hr = uHoles[i];
          if (uHoleK[i] > 0.0 && vUv.x > hr.x && vUv.x < hr.x + hr.z && vUv.y > hr.y && vUv.y < hr.y + hr.w) c.rgb = mix(c.rgb, vec3(0.93, 0.89, 0.82) * 0.92, uHoleK[i] * 0.86);
        }
        vec2 p = (vUv - 0.5) * vec2(1.0, uAspect);
        float d = sdRound(p, vec2(0.5, 0.5 * uAspect), uRadius);
        float aa = fwidth(d);
        float alpha = 1.0 - smoothstep(-aa, aa, d);
        gl_FragColor = vec4(c.rgb * uDim, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    toneMapped: false,
  });
}
function glassMaterial() {
  return new ShaderMaterial({
    uniforms: { uSweep: { value: -1 }, uStrength: { value: 0.18 }, uRadius: { value: 0.085 }, uAspect: { value: SCREEN_H / SCREEN_W } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform float uSweep, uStrength, uRadius, uAspect; varying vec2 vUv;
      ${ROUND}
      void main() {
        vec2 p = (vUv - 0.5) * vec2(1.0, uAspect);
        float d = sdRound(p, vec2(0.5, 0.5 * uAspect), uRadius);
        float alpha = 1.0 - smoothstep(-0.002, 0.002, d);
        float diag = vUv.x * 0.8 + vUv.y * 0.6;
        float band = exp(-pow((diag - uSweep) / 0.07, 2.0)) * uStrength + smoothstep(0.55, 1.4, diag) * 0.035;
        gl_FragColor = vec4(vec3(1.0), band * alpha);
      }
    `,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
}

export function makePhone(env) {
  const group = new Group();
  const bezel = 0.045;
  const body = new Mesh(
    new RoundedBoxGeometry(SCREEN_W + bezel * 2, SCREEN_H + bezel * 2, 0.1, 8, 0.13),
    new MeshPhysicalMaterial({ color: new Color("#182152"), metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: 0.9 })
  );
  const screen = new Mesh(new PlaneGeometry(SCREEN_W, SCREEN_H), phoneScreenMaterial());
  screen.position.z = 0.0505;
  const glass = new Mesh(new PlaneGeometry(SCREEN_W, SCREEN_H), glassMaterial());
  glass.position.z = 0.052;
  glass.renderOrder = 5;
  group.add(body, screen, glass);
  const u = screen.material.uniforms;
  return {
    group,
    screen,
    /** o: { a, b, mix, wipe, wipeTop, slideA, slideB, roll: {rect, a, b, k}, holes: [{rect, k}], dim, sweep } */
    set(o) {
      u.mapA.value = tex(o.a);
      u.mapB.value = tex(o.b ?? o.a);
      u.uMix.value = o.mix ?? 0;
      u.uWipe.value = o.wipe ?? -1;
      u.uWipeTop.value = o.wipeTop ? 1 : 0;
      u.uSlideA.value = o.slideA ?? 0;
      u.uSlideB.value = o.slideB ?? 0;
      if (o.roll) {
        u.uRollMapA.value = tex(o.roll.a);
        u.uRollMapB.value = tex(o.roll.b);
        u.uRoll.value = uvRect(o.roll.rect);
        u.uRollK.value = Math.max(0.0001, o.roll.k);
      } else u.uRollK.value = 0;
      const holes = o.holes || [];
      for (let i = 0; i < 4; i++) {
        u.uHoles.value[i].set(...(holes[i] ? uvRect(holes[i].rect) : [0, 0, 0, 0]));
        u.uHoleK.value[i] = holes[i] ? holes[i].k : 0;
      }
      u.uDim.value = o.dim ?? 1;
      glass.material.uniforms.uSweep.value = o.sweep ?? -1;
    },
    /** local position (in the phone group) of a screenshot point */
    local(sx, sy, z = 0.06) {
      return new Vector3((sx / SHOT.w - 0.5) * SCREEN_W, (0.5 - sy / SHOT.h) * SCREEN_H, z);
    },
  };
}

/* ------------------------------------------------------------------ cards: panels cut from the real captures */
function cardMaterial() {
  return new ShaderMaterial({
    uniforms: {
      map: { value: null }, uRect: { value: [0, 0, 1, 1] }, uSize: { value: [1, 1] }, uRadius: { value: 0.06 }, uOpacity: { value: 1 },
      map2: { value: null }, uRect2: { value: [0, 0, 1, 1] }, uMix: { value: 0 }, uSlide: { value: -1 }, uBg: { value: new Color("#fffdf8") },
      uPan: { value: 0 }, uPan2: { value: 0 }, uSolid: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D map, map2; uniform vec4 uRect, uRect2; uniform vec2 uSize; uniform float uRadius, uOpacity, uMix, uSlide, uPan, uPan2, uSolid; uniform vec3 uBg;
      varying vec2 vUv;
      ${ROUND}
      vec4 crop(sampler2D m, vec4 r, vec2 uv, float pan) {
        // the crop keeps its own aspect; it is anchored to the top of the card
        float cardAspect = uSize.y / uSize.x;
        float cropAspect = (r.w * ${SHOT.h.toFixed(1)}) / (r.z * ${SHOT.w.toFixed(1)});
        float v = 1.0 - (1.0 - uv.y) * cardAspect / cropAspect; // 1 at the top
        vec2 q = vec2(r.x + uv.x * r.z, r.y + v * r.w - pan);
        if (v < 0.0 || q.y < 0.0 || q.y > 1.0) return vec4(uBg, 1.0);
        return texture2D(m, q);
      }
      void main() {
        vec4 a = crop(map, uRect, vUv, uPan);
        vec4 c = a;
        if (uSlide >= 0.0) {
          // B rises from below while A rises out (a push inside the card)
          vec2 ua = vUv + vec2(0.0, -uSlide);
          vec2 ub = vUv + vec2(0.0, 1.0 - uSlide);
          c = ua.y >= 0.0 ? crop(map, uRect, ua, uPan) : crop(map2, uRect2, ub, uPan2);
        } else if (uMix > 0.0) {
          vec4 b = crop(map2, uRect2, vUv, uPan2);
          float ma = 1.0 - clamp(uMix * 2.0, 0.0, 1.0);
          float mb = clamp(uMix * 2.0 - 1.0, 0.0, 1.0);
          c = vec4(mix(uBg, a.rgb, ma) * (1.0 - mb) + b.rgb * mb, 1.0);
        }
        if (uSolid > 0.5) c = vec4(uBg, 1.0);
        vec2 p = (vUv - 0.5) * uSize;
        float d = sdRound(p, uSize * 0.5, uRadius);
        float aa = fwidth(d) * 1.2;
        float alpha = (1.0 - smoothstep(-aa, aa, d)) * uOpacity;
        // a fine light edge, like a real panel catching the light
        float edge = (1.0 - smoothstep(0.0, aa * 2.5, -d)) * 0.18;
        gl_FragColor = vec4(c.rgb + edge, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    toneMapped: false,
  });
}
function shadowMaterial() {
  return new ShaderMaterial({
    uniforms: { uSize: { value: [1, 1] }, uRadius: { value: 0.06 }, uOpacity: { value: 0.45 }, uBlur: { value: 0.12 } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform vec2 uSize; uniform float uRadius, uOpacity, uBlur; varying vec2 vUv;
      ${ROUND}
      void main() {
        vec2 p = (vUv - 0.5) * (uSize + uBlur * 4.0);
        float d = sdRound(p, uSize * 0.5, uRadius);
        float a = (1.0 - smoothstep(-uBlur, uBlur * 1.6, d)) * uOpacity;
        gl_FragColor = vec4(0.02, 0.03, 0.09, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
}
function outlineMaterial() {
  return new ShaderMaterial({
    uniforms: { uSize: { value: [1, 1] }, uRadius: { value: 0.04 }, uWidth: { value: 0.012 }, uOpacity: { value: 1 }, uColor: { value: new Color("#f2a516") } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform vec2 uSize; uniform float uRadius, uWidth, uOpacity; uniform vec3 uColor; varying vec2 vUv;
      ${ROUND}
      void main() {
        vec2 p = (vUv - 0.5) * uSize;
        float d = sdRound(p, uSize * 0.5 - uWidth * 2.0, uRadius);
        float aa = fwidth(d);
        float ring = 1.0 - smoothstep(uWidth * 0.5 - aa, uWidth * 0.5 + aa, abs(d));
        float glow = exp(-max(d, 0.0) / (uWidth * 2.5)) * 0.25 * step(0.0, d);
        gl_FragColor = vec4(uColor, (ring + glow) * uOpacity);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
}

/**
 * A UI panel cut from a capture. Width in world units; height follows the
 * crop's aspect unless given. Children: shadow, face, optional back face (for
 * flips), focus outline and tap ripple — all in the card's own plane.
 */
export function makeCard() {
  const group = new Group();
  const shadow = new Mesh(new PlaneGeometry(1, 1), shadowMaterial());
  shadow.position.set(0.03, -0.08, -0.06);
  shadow.renderOrder = 1;
  const face = new Mesh(new PlaneGeometry(1, 1), cardMaterial());
  face.renderOrder = 2;
  const back = new Mesh(new PlaneGeometry(1, 1), cardMaterial());
  back.rotation.y = Math.PI;
  back.position.z = -0.004;
  back.renderOrder = 2;
  const outline = new Mesh(new PlaneGeometry(1, 1), outlineMaterial());
  outline.renderOrder = 4;
  const ripple = new Mesh(new PlaneGeometry(1, 1), rippleMaterial());
  ripple.renderOrder = 4;
  shadow.userData.noBox = outline.userData.noBox = ripple.userData.noBox = true;
  group.add(shadow, face, back, outline, ripple);
  let geom = { w: 1, h: 1, rect: [0, 0, 1, 1], pan: 0 };
  const api = {
    group,
    face,
    /** o: { src, rect, w, h?, radius, opacity, src2, rect2, mix, slide, pan, pan2, back: {src, rect}, shadow, bg } */
    set(o) {
      const h = o.h ?? (o.rect[3] / o.rect[2]) * o.w;
      geom = { w: o.w, h, rect: o.rect, pan: o.pan ?? 0 };
      for (const m of [face, back, outline]) m.scale.set(o.w, h, 1);
      const fu = face.material.uniforms;
      fu.map.value = tex(o.src);
      fu.uRect.value = uvRect(o.rect);
      fu.uSize.value = [o.w, h];
      fu.uRadius.value = o.radius ?? 0.07;
      fu.uOpacity.value = o.opacity ?? 1;
      fu.map2.value = tex(o.src2 ?? o.src);
      fu.uRect2.value = uvRect(o.rect2 ?? o.rect);
      fu.uMix.value = o.mix ?? 0;
      fu.uSlide.value = o.slide ?? -1;
      fu.uPan.value = (o.pan ?? 0) / SHOT.h;
      fu.uPan2.value = (o.pan2 ?? 0) / SHOT.h;
      fu.uBg.value.set(o.bg ?? "#fffdf8");
      fu.uSolid.value = o.solid ? 1 : 0;
      if (o.back) {
        back.visible = true;
        const h2 = h;
        back.scale.set(o.w, h2, 1);
        const bu = back.material.uniforms;
        bu.map.value = tex(o.back.src);
        bu.uRect.value = uvRect(o.back.rect);
        bu.uSize.value = [o.w, h2];
        bu.uRadius.value = o.radius ?? 0.07;
        bu.uOpacity.value = o.opacity ?? 1;
        bu.uBg.value.set(o.back.bg ?? "#fffdf8");
      } else back.visible = false;
      const so = o.shadow ?? 1;
      shadow.visible = so > 0.001;
      shadow.scale.set(o.w * 1.06 + 0.25, h * 1.04 + 0.25, 1);
      shadow.material.uniforms.uSize.value = [o.w * 1.06, h * 1.04];
      shadow.material.uniforms.uOpacity.value = 0.42 * so * (o.opacity ?? 1);
      outline.visible = false;
      ripple.visible = false;
      return api;
    },
    /** screenshot rect → card-local center + size (world units) */
    local(rect) {
      const k = geom.w / geom.rect[2];
      const x0 = (rect[0] - geom.rect[0]) * k - geom.w / 2;
      const y0 = geom.h / 2 - (rect[1] - geom.rect[1] - geom.pan) * k;
      return { x: x0 + (rect[2] * k) / 2, y: y0 - (rect[3] * k) / 2, w: rect[2] * k, h: rect[3] * k };
    },
    /** focus outline on a screenshot rect of the face, opacity k */
    focus(rect, k, pad = 0.025) {
      if (k <= 0.001) return;
      const r = api.local(rect);
      outline.visible = true;
      outline.position.set(r.x, r.y, 0.006);
      outline.scale.set(r.w + pad * 2 + 0.05, r.h + pad * 2 + 0.05, 1);
      const ou = outline.material.uniforms;
      ou.uSize.value = [r.w + pad * 2 + 0.05, r.h + pad * 2 + 0.05];
      ou.uRadius.value = Math.min(0.05, (r.h + pad * 2) / 2);
      ou.uOpacity.value = k;
    },
    focusRect(r, k) {
      if (k <= 0.001) return;
      outline.visible = true;
      outline.position.set(r.x, r.y, 0.006);
      outline.scale.set(r.w + 0.1, r.h + 0.1, 1);
      outline.material.uniforms.uSize.value = [r.w + 0.1, r.h + 0.1];
      outline.material.uniforms.uRadius.value = Math.min(0.05, r.h / 2 + 0.03);
      outline.material.uniforms.uOpacity.value = k;
    },
    /** tap ripple at a screenshot rect centre, progress k 0→1 */
    tap(rect, k) {
      if (k <= 0 || k >= 1) return;
      const r = api.local(rect);
      ripple.visible = true;
      const s = 0.12 + 0.28 * (1 - (1 - k) ** 3);
      ripple.position.set(r.x, r.y, 0.008);
      ripple.scale.set(s, s, 1);
      ripple.material.uniforms.uK.value = k;
    },
    get size() {
      return { w: geom.w, h: geom.h };
    },
  };
  return api;
}
function rippleMaterial() {
  return new ShaderMaterial({
    uniforms: { uK: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform float uK; varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float ring = smoothstep(0.08, 0.0, abs(d - 0.86)) * (1.0 - uK);
        float fill = smoothstep(1.0, 0.0, d) * 0.28 * (1.0 - uK);
        vec3 col = mix(vec3(0.055, 0.082, 0.2), vec3(0.95, 0.65, 0.09), ring);
        gl_FragColor = vec4(col, max(ring, fill) * min(1.0, uK * 6.0));
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
}

/* ------------------------------------------------------------------ coins (instanced, gold, embossed "Rp") */
function coinFaceTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(110, 100, 10, 128, 128, 128);
  grd.addColorStop(0, "#ffe08a");
  grd.addColorStop(0.55, "#f2b52a");
  grd.addColorStop(1, "#c98a06");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(135,79,0,.55)";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 104, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "rgba(135,79,0,.8)";
  g.font = '800 96px "Fraunces Variable", Georgia, serif';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("Rp", 128, 136);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
export function makeCoins(count, env) {
  const geo = new CylinderGeometry(0.16, 0.16, 0.035, 48);
  geo.rotateX(Math.PI / 2); // faces look at +z
  const face = coinFaceTexture();
  const mats = [
    new MeshStandardMaterial({ color: new Color("#e9a521"), metalness: 1, roughness: 0.28, envMap: env, envMapIntensity: 1.3 }),
    new MeshStandardMaterial({ map: face, metalness: 0.85, roughness: 0.3, envMap: env, envMapIntensity: 1.1 }),
    new MeshStandardMaterial({ map: face, metalness: 0.85, roughness: 0.3, envMap: env, envMapIntensity: 1.1 }),
  ];
  const mesh = new InstancedMesh(geo, mats, count);
  mesh.frustumCulled = false;
  const dummy = new Object3D();
  return {
    mesh,
    /** list of { p:[x,y,z], r:[x,y,z], s } ; others hidden */
    set(list) {
      for (let i = 0; i < count; i++) {
        const c = list[i];
        if (c) {
          dummy.position.set(c.p[0], c.p[1], c.p[2]);
          dummy.rotation.set(c.r[0], c.r[1], c.r[2]);
          dummy.scale.setScalar(c.s ?? 1);
        } else {
          dummy.position.set(0, -999, 0);
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = list.length > 0;
    },
  };
}

/* ------------------------------------------------------------------ bars (instanced boxes) */
export function makeBars(count, env) {
  const geo = new RoundedBoxGeometry(1, 1, 1, 3, 0.12);
  geo.translate(0, 0.5, 0); // grows from its base
  const mat = new MeshStandardMaterial({ color: 0xffffff, metalness: 0.15, roughness: 0.35, envMap: env, envMapIntensity: 0.5 });
  const mesh = new InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const dummy = new Object3D();
  const col = new Color();
  return {
    mesh,
    /** list of { p, size:[w,h,d], color, r? } */
    set(list) {
      for (let i = 0; i < count; i++) {
        const b = list[i];
        if (b && b.size[1] > 0.0005) {
          dummy.position.set(b.p[0], b.p[1], b.p[2]);
          dummy.rotation.set(...(b.r || [0, 0, 0]));
          dummy.scale.set(b.size[0], b.size[1], b.size[2]);
          col.set(b.color);
        } else {
          dummy.position.set(0, -999, 0);
          dummy.scale.setScalar(0.0001);
          col.set("#000000");
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, col);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.visible = list.length > 0;
    },
  };
}

/* ------------------------------------------------------------------ donut (one extruded sector per category) */
export function makeDonut(segments, env) {
  const group = new Group();
  const total = segments.reduce((s, x) => s + x.value, 0);
  let a0 = Math.PI / 2;
  const parts = segments.map((seg) => {
    const span = (seg.value / total) * Math.PI * 2;
    const gap = Math.min(0.03, span * 0.2);
    const s = new Shape();
    const R = 1;
    const r = 0.58;
    const from = a0 - gap / 2;
    const to = a0 - span + gap / 2;
    s.absarc(0, 0, R, from, to, true);
    s.absarc(0, 0, r, to, from, false);
    s.closePath();
    const geo = new ExtrudeGeometry(s, { depth: 1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 48 });
    const mesh = new Mesh(geo, new MeshStandardMaterial({ color: new Color(seg.color), metalness: 0.1, roughness: 0.4, envMap: env, envMapIntensity: 0.4 }));
    group.add(mesh);
    const mid = a0 - span / 2;
    a0 -= span;
    return { mesh, mid, share: seg.value / total };
  });
  return {
    group,
    parts,
    /** heights: per-segment extrusion depth (world units); pop: radial pop-out */
    set({ heights, pop = 0 }) {
      parts.forEach((p, i) => {
        p.mesh.scale.set(1, 1, Math.max(0.001, heights[i]));
        p.mesh.position.set(Math.cos(p.mid) * pop * (i === 0 ? 1 : 0.15), Math.sin(p.mid) * pop * (i === 0 ? 1 : 0.15), 0);
      });
    },
  };
}

/* ------------------------------------------------------------------ the savings ring (track + glowing arc) */
export function makeRing(env) {
  const group = new Group();
  const track = new Mesh(new TorusGeometry(1, 0.11, 24, 160), new MeshStandardMaterial({ color: new Color("#2a3470"), metalness: 0.3, roughness: 0.6, envMap: env, envMapIntensity: 0.4 }));
  const arcMat = new MeshStandardMaterial({ color: new Color("#f2a516"), emissive: new Color("#f2a516"), emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.25, envMap: env, envMapIntensity: 1.1 });
  arcMat.defines = { USE_UV: "" };
  const uProgress = { value: 0 };
  arcMat.onBeforeCompile = (sh) => {
    sh.uniforms.uProgress = uProgress;
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "uniform float uProgress;\nvoid main() {\n if (vUv.x > uProgress) discard;");
  };
  const arc = new Mesh(new TorusGeometry(1, 0.135, 24, 220), arcMat);
  arc.rotation.z = Math.PI / 2; // start at 12 o'clock
  arc.scale.x = -1; // clockwise
  group.add(track, arc);
  return {
    group,
    set({ progress, glow = 0.35 }) {
      uProgress.value = Math.max(0.0001, Math.min(1, progress));
      arcMat.emissiveIntensity = glow;
    },
  };
}

/* ------------------------------------------------------------------ a flat textured plane (logo, sprites) */
export function makeSprite(texture, { additive = false, toneMapped = false } = {}) {
  const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped, side: DoubleSide }));
  if (additive) m.material.blending = AdditiveBlending;
  return m;
}
export function glowTexture(color = "255,190,90") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, `rgba(${color},1)`);
  grd.addColorStop(0.25, `rgba(${color},0.45)`);
  grd.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
export function ringTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.strokeStyle = "rgba(255,190,90,1)";
  g.lineWidth = 7;
  g.shadowColor = "rgba(255,170,60,1)";
  g.shadowBlur = 18;
  g.beginPath();
  g.arc(128, 128, 100, 0, Math.PI * 2);
  g.stroke();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
export function canvasTexture(canvas) {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = maxAniso;
  t.minFilter = LinearMipmapLinearFilter;
  return t;
}
export function imageTexture(img) {
  const t = new CanvasTexture(img);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = maxAniso;
  t.minFilter = LinearMipmapLinearFilter;
  return t;
}

/* ------------------------------------------------------------------ the stage */
export function createStage(glCanvas, outCanvas) {
  const renderer = new WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);
  maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new PerspectiveCamera(30, W / H, 0.05, 200);

  // light rig: warm key, cool rim, soft sky (MAUNG's look follows the app)
  const sky = new HemisphereLight("#fff4e6", "#2a2140", 1.5);
  const key = new DirectionalLight("#ffe3b8", 2.4);
  key.position.set(-3, 5, 6);
  const rim = new DirectionalLight("#9fb7ff", 1.6);
  rim.position.set(4, 3, -5);
  const fill = new DirectionalLight("#ffffff", 0.7);
  fill.position.set(2, 1, 6);
  scene.add(sky, key, rim, fill);

  // MAUNG — the app's own model and animator
  const maung = createMaung({ quality: "high" });
  scene.add(maung.root);
  const animator = createMaungAnimator(maung);

  const out = outCanvas.getContext("2d");
  const look = new Vector3();
  let lastT = -1;
  let hopAt = -1;
  const tmpV = new Vector3();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const m4 = new Matrix4();

  const stage = {
    renderer, scene, camera, env, maung, animator,
    /** cam: { pos:[x,y,z], target:[x,y,z], fov, roll } */
    setCamera(cam) {
      camera.position.set(...cam.pos);
      camera.fov = cam.fov ?? 30;
      camera.updateProjectionMatrix();
      m4.lookAt(camera.position, tmpV.set(...cam.target), up);
      q.setFromRotationMatrix(m4);
      camera.quaternion.copy(q);
      if (cam.roll) camera.rotateZ(cam.roll);
      camera.updateMatrixWorld();
    },
    /** advance MAUNG once per frame (continuous animation state) */
    maungFrame(t, o) {
      const dt = lastT < 0 ? 1 / 30 : Math.max(0, t - lastT);
      lastT = t;
      maung.root.visible = !!o.visible;
      const s = (o.height ?? 2) / MAUNG_HEIGHT;
      maung.root.scale.setScalar(s);
      maung.root.position.set(...(o.pos ?? [0, 0, 0]));
      maung.root.rotation.set(0, o.yaw ?? 0, 0);
      look.set(...(o.look ?? [0, 1, 8]));
      if (o.hop !== undefined && o.hop !== hopAt && t >= o.hop) {
        animator.hop(t);
        hopAt = o.hop;
      }
      const steps = Math.max(1, Math.round(dt * 60));
      for (let i = 0; i < steps; i++) animator.update(dt / steps, t - dt + (dt * (i + 1)) / steps, { expression: o.expression ?? "happy", pose: o.pose ?? {}, look, still: false });
    },
    /**
     * Render the frame. apply(tt) poses the scene at time tt; with sub > 1 the
     * frame is the average of `sub` renders across a 180° shutter.
     */
    render(t, apply, sub = 1, fps = 30) {
      const shutter = 0.5 / fps;
      out.globalCompositeOperation = "copy";
      for (let i = 0; i < sub; i++) {
        const tt = sub === 1 ? t : t + (i / (sub - 1) - 0.5) * shutter;
        apply(tt);
        renderer.render(scene, camera);
        out.globalAlpha = 1 / (i + 1);
        out.drawImage(glCanvas, 0, 0);
        out.globalCompositeOperation = "source-over";
      }
      out.globalAlpha = 1;
    },
    /** screen-space bounding box (px) of an object, or null when behind the camera */
    screenBox(obj) {
      obj.updateWorldMatrix(true, true);
      const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      let any = false;
      obj.traverse((o) => {
        if (!o.visible || !o.geometry || o.isInstancedMesh || o.userData.noBox) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const bb = o.geometry.boundingBox;
        for (let i = 0; i < 8; i++) {
          tmpV.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld).project(camera);
          if (tmpV.z > 1) continue;
          any = true;
          const x = (tmpV.x * 0.5 + 0.5) * W;
          const y = (0.5 - tmpV.y * 0.5) * H;
          box.x0 = Math.min(box.x0, x);
          box.y0 = Math.min(box.y0, y);
          box.x1 = Math.max(box.x1, x);
          box.y1 = Math.max(box.y1, y);
        }
      });
      return any ? { x: box.x0, y: box.y0, w: box.x1 - box.x0, h: box.y1 - box.y0 } : null;
    },
    /** world point → screen px */
    toScreen(v) {
      tmpV.copy(v).project(camera);
      return { x: (tmpV.x * 0.5 + 0.5) * W, y: (0.5 - tmpV.y * 0.5) * H };
    },
  };
  return stage;
}
export { MathUtils, Group, Vector3, Color };
