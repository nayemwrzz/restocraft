// Small helpers shared by everything in the 3D tour.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** How far v is between a and b, from 0 to 1. */
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const inQuad = (t: number) => t * t;
export const outQuad = (t: number) => 1 - (1 - t) * (1 - t);
export const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
/** Repeatable "random" number from 0 to 1, so scenes look the same on every visit. */
export const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

const mats = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, rough = 0.72, glow = 0) {
  const key = `${color}|${rough}|${glow}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough });
    if (glow) {
      m.emissive.set(color);
      m.emissiveIntensity = glow;
    }
    mats.set(key, m);
  }
  return m;
}

type M = string | THREE.Material;
const asMat = (m: M) => (typeof m === "string" ? mat(m) : m);

export function mesh(geo: THREE.BufferGeometry, m: M, cast = true) {
  const o = new THREE.Mesh(geo, asMat(m));
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
}

export const rbox = (w: number, h: number, d: number, m: M, r = 0.06) =>
  mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m);

const sphere = new THREE.SphereGeometry(1, 28, 20), small = new THREE.SphereGeometry(1, 14, 10);
export function ball(m: M, sx: number, sy = sx, sz = sx) {
  const tiny = Math.max(sx, sy, sz) < 0.13, o = mesh(tiny ? small : sphere, m, !tiny);
  o.scale.set(sx, sy, sz);
  return o;
}

export const cyl = (rt: number, rb: number, h: number, m: M, seg = 32) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);

export const ring = (r: number, tube: number, m: M, arc = Math.PI * 2) =>
  mesh(new THREE.TorusGeometry(r, tube, 12, 40, arc), m);

export function put<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T {
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Flat rectangle with rounded corners and 0..1 texture coordinates. */
export function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ShapeGeometry(s, 8);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

/** A lit screen: shows its texture at full brightness whatever the lighting. */
export function glowMat(map: THREE.Texture) {
  const m = new THREE.MeshBasicMaterial({ map });
  if (map.userData.live) {
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb / 12.92, pow((diffuseColor.rgb + .055) / 1.055, vec3(2.4)), step(.04045, diffuseColor.rgb));",
      );
    };
    m.customProgramCacheKey = () => "live";
  }
  return m;
}

/**
 * A canvas that is repainted many times a second. The browser can only hand it to the graphics card
 * quickly when it is opaque, unflipped and not colour-converted, so the flip happens in the texture
 * coordinates and the colour conversion in glowMat.
 */
export function liveTex(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  c.getContext("2d", { alpha: false });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.flipY = false;
  t.repeat.y = -1;
  t.offset.y = 1;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.userData.live = true;
  return t;
}

export function plant(pot = "#f4f1e8", leaf = "#2f8f5b", size = 1) {
  const g = new THREE.Group();
  put(g, cyl(0.3, 0.22, 0.5, pot), 0, 0.25);
  put(g, cyl(0.26, 0.26, 0.04, "#4a3527"), 0, 0.49);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, tilt = 0.25 + rnd(i) * 0.55, len = 0.55 + rnd(i + 9) * 0.45;
    const l = ball(leaf, 0.11, len / 2, 0.035);
    l.geometry = l.geometry.clone().translate(0, 1, 0);
    l.rotation.set(0, a, 0);
    l.rotateX(tilt);
    put(g, l, 0, 0.45);
  }
  g.scale.setScalar(size);
  return g;
}

export function cone(h = 1.4, leaf = "#1f6b4c") {
  const g = new THREE.Group();
  put(g, cyl(0.07, 0.09, 0.4, "#6b4630", 10), 0, 0.2);
  for (let i = 0; i < 3; i++) put(g, cyl(0.02, (0.52 - i * 0.13) * h * 0.7, h * 0.45, leaf, 20), 0, 0.35 + h * (0.2 + i * 0.25));
  return g;
}
