// The film that plays on each board. Three little sets per room:
// ducks building in the studio, the finished product, and the handover at the client's door.
import * as THREE from "three";
import type { Room, RoomId } from "@/data/content";
import {
  ball, canvasTex, clamp, cone, cyl, glowMat, lerp, liveTex, mat, mesh, outBack, outQuad, plant, put, rbox, ring, rnd, roundRect, smooth, span,
} from "./kit";
import { makeDuck, type Duck, type Hat } from "./duck";
import { GLAZES, glazeAt, PHONE, paint, SWARM, swarmColor, swarmMix, swarmPoint, vaseAt, WIDE } from "./screens";

export type Shot = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** p runs 0 to 1 with the scroll, t is seconds, aspect is the board's width / height. */
  update: (p: number, t: number, aspect: number) => void;
};

/* ---------- shared pieces ---------- */

function live(id: RoomId, phone = false) {
  // Sized for how large the product appears on the board, so nothing is painted for nothing.
  const d = phone ? PHONE : WIDE, k = innerWidth * devicePixelRatio > 2200 ? 1 : 0.8;
  const tex = liveTex(d.w * k, d.h * k);
  const canvas = tex.image as HTMLCanvasElement;
  return {
    tex,
    paint(p: number, t: number) {
      paint(id, canvas, p, t, phone);
      tex.needsUpdate = true;
    },
  };
}

function set(bg: string, env: THREE.Texture, floor = bg) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  scene.environment = env;
  scene.environmentIntensity = 0.45;
  scene.fog = new THREE.Fog(bg, 22, 46);
  scene.add(new THREE.HemisphereLight("#ffffff", floor, 1.1));
  const sun = new THREE.DirectionalLight("#fff4e0", 2.3);
  sun.position.set(-5, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(sun);
  const ground = mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshStandardMaterial({ color: floor, roughness: 0.95 }), false);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  return { scene, camera: new THREE.PerspectiveCamera(30, 1.6, 0.1, 80) };
}

const tmp = new THREE.Vector3();
function aim(cam: THREE.PerspectiveCamera, aspect: number, pos: number[], at: number[]) {
  // Keep the same width in view on tall boards, so nothing important is cut off.
  const half = Math.tan((30 * Math.PI) / 360) * 1.6;
  cam.fov = (Math.atan(half / Math.min(1.6, aspect)) * 360) / Math.PI;
  cam.aspect = aspect;
  cam.updateProjectionMatrix();
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(tmp.set(at[0], at[1], at[2]));
}
const mix3 = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));

function vaseMesh(shape: number, color: string) {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0)];
  for (let i = 0; i <= 40; i++) pts.push(new THREE.Vector2(vaseAt(shape, i / 40) * 0.62, (i / 40) * 1.8));
  pts.push(new THREE.Vector2(vaseAt(shape, 1) * 0.5, 1.72), new THREE.Vector2(vaseAt(shape, 0.8) * 0.4, 1.2));
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.28, side: THREE.DoubleSide });
  return mesh(new THREE.LatheGeometry(pts, 48), m);
}

function bowlOfFood() {
  const g = new THREE.Group();
  const pts = [[0.001, 0], [0.42, 0.02], [0.8, 0.28], [0.98, 0.62], [0.92, 0.62], [0.76, 0.32], [0.4, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
  put(g, mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshStandardMaterial({ color: "#fbf3e3", roughness: 0.35, side: THREE.DoubleSide })));
  put(g, cyl(0.88, 0.8, 0.05, mat("#e8641c", 0.35)), 0, 0.5);
  for (let i = 0; i < 9; i++) put(g, ball(mat("#f7b45c", 0.4), 0.15, 0.1, 0.12), Math.cos(i * 2.4) * (0.15 + i * 0.065), 0.55, Math.sin(i * 2.4) * (0.15 + i * 0.065));
  for (let i = 0; i < 7; i++) {
    const l = put(g, ball("#58b548", 0.09, 0.02, 0.05), Math.cos(i * 1.7) * 0.3, 0.63, Math.sin(i * 1.7) * 0.3);
    l.rotation.y = i;
  }
  const chilli = put(g, ring(0.24, 0.05, mat("#d9241b", 0.3), 1.9), 0.18, 0.62, 0.1);
  chilli.rotation.x = Math.PI / 2.3;
  return g;
}

function container(color: string) {
  const g = new THREE.Group();
  put(g, rbox(1.9, 0.8, 0.8, color, 0.04));
  for (let i = 0; i < 8; i++) put(g, rbox(0.08, 0.66, 0.84, color, 0.02), -0.78 + i * 0.222);
  return g;
}

/** A small decoration that tells you what kind of client this is. */
function prop(id: RoomId, n: number): THREE.Group {
  const g = new THREE.Group();
  if (id === "web") {
    if (n) {
      [[0, 0, 2.1], [0.9, 0.5, 1.5], [-0.8, 0.6, 1.3]].forEach(([x, z, h]) => put(g, cone(h), x, 0, z));
    } else {
      const roof = put(g, mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.5, 3, 1), "#6b3a28"), 0, 0.58, 0);
      roof.rotation.set(Math.PI / 2, 0, 0);
      roof.rotation.y = Math.PI;
      const win = put(g, mesh(new THREE.CircleGeometry(0.75, 3), mat("#ffc963", 0.5, 0.7)), 0, 0.56, 0.76);
      win.rotation.z = Math.PI / 2;
      put(g, cone(1.6), 1.4, 0, -0.3);
    }
  } else if (id === "food") {
    if (n) for (let i = 0; i < 4; i++) put(g, cyl(0.75 - i * 0.04, 0.55, 0.16, ["#fbf3e3", "#ffb545", "#fbf3e3", "#c93a22"][i]), 0, 0.1 + i * 0.17);
    const b = put(g, bowlOfFood(), 0, n ? 0.72 : 0.02);
    b.scale.setScalar(n ? 0.85 : 1.2);
  } else if (id === "clinic") {
    if (n) {
      const c = put(g, cyl(0.85, 0.85, 0.18, "#ffffff"), 0, 1.1);
      c.rotation.x = Math.PI / 2;
      put(g, ring(0.85, 0.09, "#0c7569"), 0, 1.1);
      put(g, rbox(0.07, 0.6, 0.05, "#23242e", 0.02), 0, 1.35, 0.13);
      put(g, rbox(0.42, 0.07, 0.05, "#d9583b", 0.02), 0.18, 1.1, 0.13);
      put(g, cyl(0.1, 0.35, 0.3, "#0c7569"), 0, 0.15);
    } else {
      put(g, rbox(0.62, 1.9, 0.5, "#d9583b", 0.14), 0, 1.05);
      put(g, rbox(1.9, 0.62, 0.5, "#d9583b", 0.14), 0, 1.05);
    }
  } else if (id === "store") {
    const v = n ? [[0, 0, 1.15, 1], [0.95, 0.5, 0.75, 3]] : [[0, 0, 1.2, 0], [-0.95, 0.5, 0.8, 2]];
    v.forEach(([x, z, s, k]) => put(g, vaseMesh(k, GLAZES[k].a), x, 0, z).scale.setScalar(s));
  } else if (id === "data") {
    if (n) {
      ["#e8593a", "#1b8ea3", "#ffb545"].forEach((c, i) => {
        const b = put(g, container(c), i === 2 ? 0.2 : 0, 0.42 + (i === 0 ? 0 : i === 1 ? 0.84 : 1.68), 0);
        b.rotation.y = i * 0.12 - 0.1;
      });
    } else {
      put(g, ball("#1b8ea3", 0.8), 0, 1.2);
      put(g, ring(0.95, 0.05, "#ffb545"), 0, 1.2).rotation.set(1.2, 0.3, 0);
      for (let i = 0; i < 6; i++) put(g, ball("#e9dcc0", 0.3, 0.24, 0.3), Math.cos(i * 1.9) * 0.55, 1.2 + Math.sin(i * 2.7) * 0.42, Math.sin(i * 1.9) * 0.55);
      put(g, cyl(0.1, 0.4, 0.4, "#683606"), 0, 0.2);
    }
  } else {
    const k = put(g, mesh(new THREE.TorusKnotGeometry(0.62, 0.2, 140, 20, n ? 3 : 2, n ? 4 : 3), mat(n ? "#7fd8ff" : "#ff6a55", 0.25)), 0, 1.45);
    k.rotation.y = 0.5;
    put(g, cyl(0.6, 0.7, 0.4, "#fbfaf5"), 0, 0.2);
  }
  return g;
}

/* ---------- part one: in the studio ---------- */

function codeTexture(seed: number) {
  return canvasTex(256, 168, (g, w, h) => {
    g.fillStyle = "#1c1d27";
    g.fillRect(0, 0, w, h);
    const c = ["#ffd02e", "#7fd8ff", "#ff8fc0", "#8fe6a8", "#fbfaf5"];
    for (let i = 0; i < 9; i++) {
      let x = 14 + [0, 1, 1, 2, 2, 1, 1, 0, 0][i] * 16;
      for (let j = 0; j < 4; j++) {
        const l = 14 + rnd(seed * 30 + i * 5 + j) * 42;
        if (x + l > w - 14 || (j > 1 && rnd(seed + i * 3 + j) > 0.6)) break;
        g.fillStyle = c[Math.floor(rnd(seed + i * 7 + j * 3) * 5)];
        g.beginPath();
        g.roundRect(x, 13 + i * 17, l, 7, 3.5);
        g.fill();
        x += l + 8;
      }
    }
  });
}

function desk(duck: Duck, seed: number, wood = "#f0c48a") {
  const g = new THREE.Group();
  put(g, rbox(2.1, 0.1, 1, wood, 0.05), 0, 0.98, 1.05);
  for (const x of [-0.92, 0.92]) for (const z of [0.7, 1.42]) put(g, cyl(0.04, 0.03, 0.95, "#fbfaf5", 10), x, 0.48, z);
  const m = put(g, new THREE.Group(), 0.12, 1.5, 1.28);
  m.rotation.set(0.08, Math.PI, 0);
  put(m, rbox(1.16, 0.78, 0.07, "#fbfaf5", 0.05));
  put(m, new THREE.Mesh(roundRect(1.06, 0.68, 0.04), glowMat(codeTexture(seed))), 0, 0, 0.042);
  put(g, cyl(0.04, 0.05, 0.3, "#d9d7cf", 10), 0.12, 1.12, 1.33);
  put(g, rbox(0.75, 0.035, 0.26, "#fbfaf5", 0.015), 0.1, 1.05, 0.78);
  put(g, cyl(0.085, 0.07, 0.17, ["#ff5c4d", "#2453c4", "#2fae66"][seed % 3]), -0.78, 1.11, 0.85);
  put(g, cyl(0.34, 0.34, 0.09, "#ff5c4d"), 0, 0.42);
  put(g, cyl(0.05, 0.22, 0.4, "#d9d7cf", 16), 0, 0.2);
  put(g, duck.root, 0, 0.36, 0);
  return g;
}

function studio(room: Room, env: THREE.Texture, screen: ReturnType<typeof live>): Shot {
  const { scene, camera } = set(room.pop, env);
  put(scene, cyl(8.6, 8.6, 0.2, "#fbfaf5", 72), 0, -0.09, -0.4);
  put(scene, cyl(4.2, 4.2, 0.03, mat(room.wall, 0.9), 64), 0, 0.02, 0);

  // The product comes together from tiles.
  const W = 6.1, H = (W * WIDE.h) / WIDE.w, cols = 6, rows = 4, cy = 2.75, cz = -1.6;
  put(scene, rbox(W + 0.34, H + 0.34, 0.16, room.trim, 0.12), 0, cy, cz - 0.16);
  for (const s of [-1, 1]) {
    put(scene, cyl(0.09, 0.09, 1.2, "#fbfaf5"), s * 2.2, 0.5, cz - 0.16);
    put(scene, rbox(0.5, 0.1, 1.4, "#fbfaf5", 0.04), s * 2.2, 0.07, cz - 0.16);
  }
  const front = glowMat(screen.tex);
  const tiles: { o: THREE.Group; to: THREE.Vector3; from: THREE.Vector3; spin: number; at: number }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const tw = W / cols, th = H / rows, i = r * cols + c, o = new THREE.Group();
    put(o, rbox(tw - 0.03, th - 0.03, 0.18, "#ffffff", 0.04));
    const f = roundRect(tw - 0.03, th - 0.03, 0.04), uv = f.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (c + uv.getX(k)) / cols, 1 - (r + 1 - uv.getY(k)) / rows);
    put(o, new THREE.Mesh(f, front), 0, 0, 0.093);
    scene.add(o);
    const a = rnd(i) * Math.PI * 2;
    tiles.push({
      o,
      to: new THREE.Vector3(-W / 2 + (c + 0.5) * tw, cy + H / 2 - (r + 0.5) * th, cz),
      from: new THREE.Vector3(Math.cos(a) * (5 + rnd(i + 40) * 3), 2.5 + rnd(i + 80) * 5, 1 + Math.sin(a) * 4 + rnd(i + 9) * 3),
      spin: (rnd(i + 20) - 0.5) * 9,
      at: 0.02 + (rows - 1 - r) * 0.13 + rnd(i + 60) * 0.18,
    });
  }

  const dev1 = makeDuck("#fbfaf5", "headphones"), dev2 = makeDuck("#c98f5c", "glasses", "#2f8f5b");
  const builder = makeDuck("#ffd02e", "helmet"), runner = makeDuck("#fbfaf5", "helmet"), pip = makeDuck("#ffd02e", "none", "#ffd02e", true);
  const d1 = put(scene, desk(dev1, 1), -4.2, 0, 2.1), d2 = put(scene, desk(dev2, 2), 4.3, 0, 1.9);
  d1.rotation.y = 2.35;
  d2.rotation.y = -2.35;

  const ladder = put(scene, new THREE.Group(), 3.05, 0, -0.95);
  for (const s of [-1, 1]) put(ladder, cyl(0.045, 0.045, 3.8, "#ff5c4d", 10), s * 0.32, 1.85);
  for (let i = 0; i < 8; i++) put(ladder, cyl(0.03, 0.03, 0.64, "#fbfaf5", 8), 0, 0.4 + i * 0.44).rotation.z = Math.PI / 2;
  ladder.rotation.x = -0.16;
  scene.add(builder.root, runner.root, pip.root);
  const load = put(scene, rbox(0.95, 0.85, 0.16, room.pop, 0.05));

  put(scene, prop(room.id, 0), -5.4, 0, -2.6);
  put(scene, prop(room.id, 1), 5.7, 0, -2.8);
  put(scene, plant("#ff5c4d"), -6.6, 0, 0.6);
  put(scene, plant("#2453c4", "#2f8f5b", 1.2), 6.9, 0, 0.2);

  return {
    scene,
    camera,
    update(p, t, aspect) {
      const k = smooth(p);
      aim(camera, aspect, mix3([-4.2, 4.0, 12.6], [1.9, 3.2, 11.1], k), mix3([-0.4, 2.0, 0], [0.1, 2.45, -0.6], k));
      tiles.forEach((q, i) => {
        const e = span(p, q.at, q.at + 0.24), b = outBack(e), away = 1 - e;
        q.o.position.lerpVectors(q.from, q.to, b);
        q.o.position.y += Math.sin(t * 1.4 + i) * 0.14 * away;
        q.o.rotation.set(q.spin * away * 0.5, q.spin * away, q.spin * away * 0.3);
        q.o.scale.setScalar(lerp(0.72, 1, e));
      });
      const joy = span(p, 0.8, 0.88), hop = (n: number) => Math.abs(Math.sin(t * 5 + n)) * 0.24 * joy;
      const tap = (n: number) => (0.27 + Math.abs(Math.sin(t * 11 + n)) * 0.07) * (1 - joy) + joy * (0.8 + 0.12 * Math.sin(t * 12 + n));
      dev1.pose({ t, left: tap(0), right: tap(1.4), nod: 0.12 - joy * 0.3, look: Math.sin(t * 0.7) * 0.25, hop: hop(0) * 0.5 });
      dev2.pose({ t, left: tap(2), right: tap(0.6), nod: 0.12 - joy * 0.3, look: Math.sin(t * 0.6 + 2) * 0.25, hop: hop(1) * 0.5 });
      builder.root.position.set(3.05, 1.5 + Math.sin(p * 9) * 0.22, -0.5);
      builder.root.rotation.y = -2.25;
      builder.pose({ t, left: 0.5 + Math.sin(t * 9) * 0.16, right: 0.15, nod: -0.1 });
      const w = span(p, 0, 0.62), wx = lerp(-7.2, -2.5, w), going = w > 0 && w < 1 ? 1 : 0;
      runner.root.position.set(wx, 0, lerp(3.2, -0.2, w));
      runner.root.rotation.y = going ? 2.2 : lerp(2.2, 0.5, span(p, 0.62, 0.7));
      runner.pose({ t, phase: w * 44, walk: going, left: going ? 0.5 : joy * 0.9, right: going ? 0.5 : joy * 0.9, hop: hop(2) });
      load.visible = w < 1;
      load.position.set(wx + 0.5, 0.95 + Math.abs(Math.sin(w * 44)) * 0.05, lerp(3.2, -0.2, w) - 0.36);
      load.rotation.y = 2.2;
      pip.root.position.set(0.4, 0.03, 1.9);
      const turn = smooth(span(p, 0.72, 0.8));
      pip.root.rotation.y = lerp(2.75, 0.1, turn);
      pip.pose({ t, right: turn < 1 ? 0.35 + 0.18 * Math.sin(p * 26) : 0.9 + Math.sin(t * 10) * 0.08, left: joy * 0.9, look: turn < 1 ? Math.sin(p * 14) * 0.5 : 0, nod: -0.18, hop: hop(3) });
    },
  };
}

/* ---------- part two: the product ---------- */

const DARK = "#23242e";

function phone(tex: THREE.Texture) {
  const g = new THREE.Group();
  put(g, rbox(1.62, 3.22, 0.17, mat(DARK, 0.35), 0.085));
  put(g, new THREE.Mesh(roundRect(1.5, 3.075, 0.17), glowMat(tex)), 0, 0, 0.088);
  put(g, new THREE.Mesh(roundRect(0.4, 0.1, 0.05), mat("#0b0b10")), 0, 1.42, 0.092);
  return g;
}

function tablet(tex: THREE.Texture, w = 5, frame = DARK) {
  const g = new THREE.Group(), h = (w * WIDE.h) / WIDE.w;
  put(g, rbox(w + 0.26, h + 0.26, 0.16, mat(frame, 0.4), 0.08));
  put(g, new THREE.Mesh(roundRect(w, h, 0.09), glowMat(tex)), 0, 0, 0.083);
  return g;
}

function laptop(tex: THREE.Texture) {
  const g = new THREE.Group();
  const w = 5, h = (w * WIDE.h) / WIDE.w;
  put(g, rbox(w + 0.3, 0.14, 3.3, "#d9dbe0", 0.07), 0, 0.07, 0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) put(g, rbox(0.31, 0.035, 0.29, "#3a3c49", 0.015), -1.98 + c * 0.36, 0.15, -1.0 + r * 0.35);
  put(g, rbox(1.5, 0.012, 0.85, "#c4c7ce", 0.005), 0, 0.143, 1.05);
  const lid = put(g, new THREE.Group(), 0, 0.12, -1.6);
  put(lid, rbox(w + 0.3, h + 0.3, 0.1, "#d9dbe0", 0.05), 0, h / 2 + 0.15);
  put(lid, new THREE.Mesh(roundRect(w + 0.14, h + 0.14, 0.1), mat("#12131a", 0.4)), 0, h / 2 + 0.15, 0.053);
  put(lid, new THREE.Mesh(roundRect(w, h, 0.05), glowMat(tex)), 0, h / 2 + 0.15, 0.056);
  return { root: g, open: (k: number) => (lid.rotation.x = lerp(Math.PI / 2, -0.12, k)) };
}

function product(room: Room, env: THREE.Texture, wide: ReturnType<typeof live>): Shot {
  const id = room.id;
  const bg = { web: "#cfdcf2", food: "#ffb86b", clinic: "#bfeade", store: "#ffb9a3", data: "#f4c983", motion: "#14151c" }[id];
  const { scene, camera } = set(bg, env);
  const hand = id === "data" || id === "motion" ? null : live(id, true);
  const steps: ((p: number, t: number) => void)[] = [];
  // How far through the product's own story we are, once the camera has settled.
  const story = (p: number) => span(p, 0.2, 0.96);
  let from = [-6.5, 4.4, 11], to = [0, 2.3, 9.7], at = [0, 2.0, 0];

  if (id === "web") {
    const l = laptop(wide.tex);
    put(scene, l.root, -1.0, 0, 0.2);
    const ph = put(scene, phone(hand!.tex), 2.85, 1.68, 0.9);
    for (let i = 0; i < 16; i++) {
      const s = i % 2 ? 1 : -1;
      put(scene, cone(1.2 + rnd(i) * 1.8, i % 3 ? "#2a7a5b" : "#1f6b4c"), s * (3.9 + rnd(i + 5) * 4.6), 0, -2 - rnd(i + 9) * 4.5);
    }
    steps.push((p, t) => {
      l.open(outQuad(span(p, 0, 0.2)));
      const k = outBack(span(p, 0.16, 0.34));
      ph.position.y = lerp(-2.4, 1.72, k) + Math.sin(t * 1.3) * 0.03;
      ph.rotation.y = lerp(-1.6, -0.3, k);
    });
    from = [-7, 5.4, 10];
    to = [0.05, 2.2, 10];
    at = [0.05, 1.72, 0];
  } else if (id === "food") {
    const tab = put(scene, tablet(wide.tex, 5.3, "#5a1b10"), 1.15, 2.2, -0.3), ph = put(scene, phone(hand!.tex), -2.5, 1.85, 0.6);
    const b = put(scene, bowlOfFood(), 3.3, 0, 1.9);
    const flying = [0, 1, 2, 3, 4, 5].map((i) => put(scene, i % 2 ? ball("#58b548", 0.16, 0.04, 0.1) : ring(0.2, 0.055, mat("#d9241b", 0.3), 1.8)));
    steps.push((p, t) => {
      tab.rotation.y = lerp(0.7, -0.06, smooth(span(p, 0, 0.24)));
      ph.rotation.set(0, lerp(1.6, 0.22, outBack(span(p, 0.05, 0.28))), Math.sin(t) * 0.012);
      ph.position.y = 1.85 + Math.sin(t * 1.4) * 0.05;
      b.rotation.y = t * 0.35;
      flying.forEach((o, i) => {
        const a = i * 1.05 + t * 0.4;
        o.position.set(3.3 + Math.cos(a) * 0.55, 1.05 + ((t * 0.12 + i / 6) % 1) * 0.9, 1.9 + Math.sin(a) * 0.55);
        o.rotation.set(a, a * 1.4, 0);
        o.scale.multiplyScalar(1);
      });
    });
    from = [-7, 4, 9];
  } else if (id === "clinic") {
    const tab = put(scene, tablet(wide.tex, 5.6, "#ffffff"), -0.8, 2.2, -0.2), ph = put(scene, phone(hand!.tex), 2.95, 1.85, 0.3);
    const cross = put(scene, prop("clinic", 0), -4.7, 0, -2), clock = put(scene, prop("clinic", 1), 5, 0, -1.8);
    steps.push((p, t) => {
      tab.rotation.y = lerp(-0.7, 0.05, smooth(span(p, 0, 0.24)));
      ph.rotation.y = lerp(-1.8, -0.22, outBack(span(p, 0.08, 0.3)));
      ph.position.y = 1.85 + Math.sin(t * 1.3) * 0.05;
      cross.rotation.y = Math.sin(t * 0.8) * 0.4 + 0.3;
      clock.rotation.y = -0.4 + Math.sin(t * 0.7) * 0.15;
    });
    from = [6.5, 4.2, 9.5];
  } else if (id === "store") {
    const tab = put(scene, tablet(wide.tex, 5.4, "#ffffff"), -0.75, 2.15, -0.4), ph = put(scene, phone(hand!.tex), 3.0, 1.8, 0.5);
    const vases = [0, 1, 2, 3].map((i) => {
      const v = put(scene, vaseMesh(i, GLAZES[i].a), 0, 0, 0);
      put(v, cyl(0.7, 0.75, 0.24, "#ffffff"), 0, -0.12);
      return v;
    });
    const a = new THREE.Color(), b = new THREE.Color();
    steps.push((p, t) => {
      const f = glazeAt(story(p)), i = Math.min(2, Math.floor(f));
      a.set(GLAZES[i].bg).lerp(b.set(GLAZES[i + 1].bg), f - i);
      (scene.background as THREE.Color).copy(a);
      (scene.fog as THREE.Fog).color.copy(a);
      ((scene.children.find((c) => (c as THREE.Mesh).geometry?.type === "PlaneGeometry") as THREE.Mesh).material as THREE.MeshStandardMaterial).color.copy(a);
      tab.rotation.y = lerp(0.7, 0.05, smooth(span(p, 0, 0.24)));
      ph.rotation.y = lerp(-1.8, -0.24, outBack(span(p, 0.06, 0.28)));
      ph.position.y = 1.8 + Math.sin(t * 1.3) * 0.05;
      vases.forEach((v, k) => {
        // The vase for the current glaze hops forward.
        const near = Math.max(0, 1 - Math.abs(f - k));
        v.position.set([-4.5, 4.7, -5.7, 5.9][k], 0.24 + Math.sin(near * Math.PI) * 0.35, [0.6, 0, -1.6, -1.8][k]);
        v.scale.setScalar(1 + near * 0.35);
        v.rotation.y = t * 0.4 + near * 2;
      });
    });
    from = [-6.5, 4.2, 9.5];
  } else if (id === "data") {
    const tab = put(scene, tablet(wide.tex, 6.2, DARK), 0, 2.45, -0.5);
    put(scene, cyl(0.2, 0.26, 0.7, DARK), 0, 0.3, -0.7);
    put(scene, cyl(1, 1.1, 0.1, DARK), 0, 0.05, -0.7);
    const bars = [0.5, 0.8, 0.65, 1.05, 1.35].map((h, i) => {
      const m = put(scene, rbox(0.42, h, 0.42, i === 4 ? "#e8593a" : "#1b8ea3", 0.05), 3.75 + (i % 3) * 0.5, 0, i > 2 ? 0.8 : 1.5);
      return { m, h };
    });
    const boxes = ["#e8593a", "#1b8ea3", "#fbfaf5", "#ffb545"].map((c, i) => put(scene, container(c), -4.6 + (i % 2) * 0.35, 0, i < 2 ? 0.2 : -1.1));
    steps.push((p) => {
      tab.rotation.y = lerp(-0.75, 0, smooth(span(p, 0, 0.24)));
      bars.forEach(({ m, h }, i) => {
        const k = Math.max(0.02, outBack(span(p, 0.2 + i * 0.05, 0.42 + i * 0.05)));
        m.scale.y = k;
        m.position.y = (h * k) / 2;
      });
      boxes.forEach((b, i) => (b.position.y = lerp(7, 0.42 + (i % 2) * 0.84, smooth(span(p, 0.1 + i * 0.09, 0.3 + i * 0.09)))));
    });
    from = [6.5, 4.6, 9.5];
    to = [0, 2.5, 10.4];
    at = [0, 2.2, 0];
  } else {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(SWARM * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ size: 0.075, map: canvasTex(64, 64, (g) => {
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(32, 32, 29, 0, 7);
      g.fill();
    }), alphaTest: 0.5, color: "#ffd02e", fog: false });
    const pts = put(scene, new THREE.Points(geo, pm), 0, 2.5, 0);
    pts.frustumCulled = false;
    const halo = put(scene, ring(2.7, 0.03, mat("#ffd02e", 0.5, 1)), 0, 0.05, 0);
    halo.rotation.x = Math.PI / 2;
    const fan = makeDuck("#ffd02e", "none", "#ffd02e", true), fan2 = makeDuck("#fbfaf5", "beret");
    put(scene, fan.root, -2.9, 0, 2.6).rotation.y = 2.4;
    put(scene, fan2.root, 3.1, 0, 2.4).rotation.y = -2.4;
    const glow = new THREE.PointLight("#ffd02e", 30, 9);
    put(scene, glow, 0, 2.4, 0.5);
    scene.children.forEach((c) => {
      if (c instanceof THREE.HemisphereLight) c.intensity = 0.4;
      if (c instanceof THREE.DirectionalLight) c.intensity = 0.7;
    });
    steps.push((p, t) => {
      const s = span(p, 0.03, 0.97), arrive = outQuad(span(p, 0, 0.12));
      for (let i = 0; i < SWARM; i++) {
        const { s: a, n, k } = swarmMix(s, i), A = swarmPoint(a, i, t), B = k > 0 ? swarmPoint(n, i, t) : A;
        const burst = (1 + Math.sin(k * Math.PI) * 1.1 * rnd(i)) * (1 + (1 - arrive) * (1 + rnd(i + 3) * 4)) * 1.95;
        pos[i * 3] = lerp(A[0], B[0], k) * burst;
        pos[i * 3 + 1] = lerp(A[1], B[1], k) * burst;
        pos[i * 3 + 2] = lerp(A[2], B[2], k) * burst;
      }
      geo.attributes.position.needsUpdate = true;
      const c = swarmColor(s);
      pm.color.set(c);
      glow.color.set(c);
      (halo.material as THREE.MeshStandardMaterial).emissive.set(c);
      pts.rotation.y = Math.sin(t * 0.4) * 0.35 + s * Math.PI * 2;
      const wow = Math.abs(Math.sin(t * 4)) * 0.1;
      fan.pose({ t, left: 0.35 + wow, right: 0.35 + wow, nod: -0.3 });
      fan2.pose({ t, left: 0.2, right: 0.5 + wow, nod: -0.3 });
    });
    from = [-5, 3.4, 10.5];
    to = [2, 2.7, 11];
    at = [0, 2.2, 0];
  }

  let turn = 0;
  return {
    scene,
    camera,
    update(p, t, aspect) {
      const k = smooth(span(p, 0, 0.26)), push = p * 0.4;
      const a = mix3(from, to, k);
      aim(camera, aspect, [a[0], a[1], a[2] - push], at);
      steps.forEach((f) => f(p, t));
      // The two devices take turns, so only one screen is repainted per film frame.
      if (id === "motion") return;
      turn++;
      if (hand && turn % 3 === 0) hand.paint(story(p), t);
      else wide.paint(story(p), t);
    },
  };
}

/* ---------- part three: handed over ---------- */

const CLIENT: Record<RoomId, { hat: Hat; duck: string; body: string; roof: string; sky: string; ground: string; awning: string }> = {
  web: { hat: "bell", duck: "#fbfaf5", body: "#7a4530", roof: "#3b2219", sky: "#a9cdf5", ground: "#8fc79a", awning: "#2453c4" },
  food: { hat: "chef", duck: "#fbfaf5", body: "#ffb545", roof: "#8f2413", sky: "#ffd3a6", ground: "#e9b27c", awning: "#c93a22" },
  clinic: { hat: "doctor", duck: "#fbfaf5", body: "#ffffff", roof: "#0c7569", sky: "#bdeee2", ground: "#8fd0b8", awning: "#0c7569" },
  store: { hat: "apron", duck: "#fbfaf5", body: "#ff8fb3", roof: "#8a1c45", sky: "#ffd9e5", ground: "#f2a9c0", awning: "#c22f66" },
  data: { hat: "captain", duck: "#fbfaf5", body: "#1b8ea3", roof: "#0b3440", sky: "#ffe0b0", ground: "#d3bf98", awning: "#e8593a" },
  motion: { hat: "beret", duck: "#fbfaf5", body: "#3a3c55", roof: "#ffd02e", sky: "#232447", ground: "#34365a", awning: "#ff6a55" },
};

function label(s: string, w: number, h: number, bg: string, ink: string, face = "wide") {
  return canvasTex(w, h, (g) => {
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif";
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = ink;
    let size = h * 0.62;
    const font = () => (g.font = `800 ${face === "wide" ? "expanded" : "normal"} ${size}px ${fam}`);
    font();
    const m = g.measureText(s).width;
    if (m > w * 0.88) size *= (w * 0.88) / m;
    font();
    g.fillText(s, w / 2, h * 0.53);
  });
}

function van() {
  const g = new THREE.Group(), wheels: THREE.Object3D[] = [];
  put(g, rbox(2.5, 1.55, 1.5, "#ffd02e", 0.18), -0.45, 1.2);
  put(g, rbox(1.35, 0.95, 1.46, "#ffd02e", 0.2), 1.15, 0.88);
  put(g, rbox(0.85, 0.62, 1.38, mat("#33515e", 0.2), 0.16), 0.98, 1.42);
  put(g, rbox(3.7, 0.2, 1.54, "#0f4f41", 0.08), 0.02, 0.5);
  put(g, new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.42), new THREE.MeshStandardMaterial({ map: label("RestoCraft", 640, 128, "", "#0f4f41"), transparent: true })), -0.45, 1.35, 0.757);
  put(g, ball(mat("#fff6cf", 0.3, 0.8), 0.06, 0.12, 0.12), 1.81, 0.86, 0.5);
  for (const x of [-1.1, 1.15]) for (const z of [-0.68, 0.68]) {
    const w = put(g, new THREE.Group(), x, 0.36, z);
    const tyre = put(w, cyl(0.36, 0.36, 0.24, DARK));
    tyre.rotation.x = Math.PI / 2;
    const hub = put(w, cyl(0.17, 0.17, 0.26, "#fbfaf5", 6));
    hub.rotation.x = Math.PI / 2;
    wheels.push(w);
  }
  return { root: g, wheels };
}

function delivery(room: Room, env: THREE.Texture, screen: ReturnType<typeof live>): Shot {
  const c = CLIENT[room.id], id = room.id;
  const { scene, camera } = set(c.sky, env, c.ground);
  const dark = id === "motion";
  put(scene, rbox(40, 0.06, 2.6, dark ? "#1b1c33" : "#6a6c78", 0.02), 0, 0.02, 2.4);
  for (let i = 0; i < 9; i++) put(scene, rbox(1, 0.02, 0.12, "#fbfaf5", 0.005), -10 + i * 2.5, 0.062, 2.4);
  put(scene, rbox(40, 0.14, 1.7, "#f1ece0", 0.04), 0, 0.05, 0.2);

  // The client's building.
  const b = put(scene, new THREE.Group(), 1.7, 0.1, -1.9);
  put(b, rbox(5.6, 3.1, 2.8, c.body, 0.1), 0, 1.55);
  const lit = new THREE.MeshBasicMaterial({ color: "#26303a" }), show = glowMat(screen.tex);
  const signOn = new THREE.MeshBasicMaterial({ map: label(room.client, 768, 150, dark ? "#12131a" : c.roof, "#fff3d0"), color: "#888888" });
  put(b, rbox(2.75, 1.75, 0.12, "#fbfaf5", 0.05), -1.12, 1.42, 1.4);
  put(b, new THREE.Mesh(roundRect(2.55, 1.55, 0.04), show), -1.12, 1.42, 1.47);
  put(b, rbox(1.3, 2.15, 0.12, "#fbfaf5", 0.05), 1.45, 1.07, 1.4);
  put(b, new THREE.Mesh(roundRect(1.06, 1.95, 0.04), lit), 1.45, 1.02, 1.47);
  const signY = id === "web" ? 3.45 : 3.74;
  put(b, rbox(4, 0.86, 0.16, c.roof, 0.06), 0, signY, 1.42);
  put(b, new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.74), signOn), 0, signY, 1.51);
  for (let i = 0; i < 11; i++) {
    const s = put(b, rbox(0.5, 0.05, 0.95, i % 2 ? "#fbfaf5" : c.awning, 0.02), -2.5 + i * 0.5, 2.62, 1.78);
    s.rotation.x = 0.45;
    const lip = put(b, ball(i % 2 ? "#fbfaf5" : c.awning, 0.25, 0.12, 0.03), -2.5 + i * 0.5, 2.42, 2.2);
    lip.receiveShadow = false;
  }
  if (id === "web") {
    const roof = put(b, mesh(new THREE.CylinderGeometry(2.1, 2.1, 6.1, 3, 1), c.roof), 0, 4.5, 0);
    put(b, rbox(5.7, 0.95, 2.6, c.body, 0.05), 0, 3.5);
    roof.rotation.z = Math.PI / 2;
    roof.scale.set(0.95, 1, 0.55);
    roof.rotation.x = -Math.PI / 2;
    put(b, rbox(0.5, 1.3, 0.5, "#c9c2b4", 0.05), 1.9, 5.0, -0.4);
  } else {
    put(b, rbox(5.9, 0.28, 3.05, c.roof, 0.08), 0, 3.12);
    if (id === "clinic") {
      put(b, rbox(0.36, 1.1, 0.3, "#d9583b", 0.08), 0, 4.5, 0.9);
      put(b, rbox(1.1, 0.36, 0.3, "#d9583b", 0.08), 0, 4.5, 0.9);
    } else if (id === "motion") {
      put(b, prop("motion", 0), 0, 3.2, 0).name = "spin";
    } else if (id === "food") {
      put(b, bowlOfFood(), 0, 3.85, 0.2).name = "spin";
    } else if (id === "store") {
      [0, 1, 2].forEach((i) => put(b, vaseMesh(i, GLAZES[i].a), -1.4 + i * 1.4, 3.3, -0.2).scale.setScalar(i === 1 ? 1 : 0.72));
    } else {
      put(b, container("#e8593a"), -1.6, 3.7, -0.3);
      put(b, container("#fbfaf5"), 0.6, 3.7, -0.4);
      put(b, container("#ffb545"), -0.5, 4.54, -0.3);
    }
  }

  for (let i = 0; i < 12; i++) {
    const x = -13 + i * 2.5 + rnd(i) * 1.2;
    if (Math.abs(x - 1.7) < 3.6) continue;
    if (id === "web") put(scene, cone(2.2 + rnd(i + 3) * 2), x, 0, -3 - rnd(i + 6) * 3);
    else {
      const tree = put(scene, new THREE.Group(), x, 0, -3 - rnd(i + 6) * 3), leaf = dark ? "#565a92" : ["#2f8f5b", "#4aa86a"][i % 2];
      put(tree, cyl(0.1, 0.13, 1.4, "#6b4630", 10), 0, 0.7);
      put(tree, ball(leaf, 0.85, 0.95, 0.85), 0, 1.9);
      put(tree, ball(leaf, 0.55), 0.5, 1.55, 0.2);
    }
  }
  if (dark) for (let i = 0; i < 70; i++) put(scene, ball(mat("#ffffff", 0.5, 1), 0.03), -14 + rnd(i) * 28, 3 + rnd(i + 99) * 9, -12);
  else for (let i = 0; i < 5; i++) {
    const cl = put(scene, new THREE.Group(), -10 + i * 5.4, 6.4 + rnd(i) * 1.6, -11);
    [[0, 0, 1], [0.95, -0.15, 0.7], [-0.9, -0.2, 0.65], [0.3, 0.45, 0.7]].forEach(([x, y, r]) => (put(cl, ball("#ffffff", r * 1.1, r * 0.75, r * 0.6), x, y).castShadow = false));
  }
  for (const x of [-1.9, 5.3]) put(scene, plant("#fbfaf5", "#2f8f5b", 1), x, 0.12, -0.2);

  const v = van(), pip = makeDuck("#ffd02e", "none", "#ffd02e", true), client = makeDuck(c.duck, c.hat);
  const box = new THREE.Group();
  put(box, rbox(0.78, 0.6, 0.62, "#d9a066", 0.04));
  put(box, rbox(0.8, 0.62, 0.13, "#ff5c4d", 0.03));
  scene.add(v.root, pip.root, client.root, box);

  const N = 150, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), N);
  const paintc = new THREE.Color(), o = new THREE.Object3D();
  for (let i = 0; i < N; i++) conf.setColorAt(i, paintc.set(["#ffd02e", "#ff5c4d", "#7fd8ff", "#ffffff", "#2fae66", "#ff8fc0"][i % 6]));
  conf.frustumCulled = false;
  scene.add(conf);
  const off = new THREE.Color("#26303a"), warm = new THREE.Color("#ffd988"), white = new THREE.Color("#ffffff"), dim = new THREE.Color("#9a9a9a");
  const spin = b.getObjectByName("spin");

  return {
    scene,
    camera,
    update(p, t, aspect) {
      const k = smooth(p);
      aim(camera, aspect, mix3([-2.8, 2.6, 13.4], [1.9, 2.5, 11.6], k), mix3([-0.6, 1.7, 0], [1.3, 2.15, 0], k));
      const drive = outQuad(span(p, 0, 0.3)), vx = lerp(-12, -3.4, drive), brake = Math.sin(span(p, 0.24, 0.36) * Math.PI * 2) * 0.03;
      v.root.position.set(vx, 0.06 + Math.abs(Math.sin(vx * 5)) * 0.02 * (1 - drive), 2.1);
      v.root.rotation.z = -brake;
      v.wheels.forEach((w) => (w.rotation.z = -vx / 0.36));
      const w = span(p, 0.32, 0.6), walking = w > 0 && w < 1 ? 1 : 0;
      pip.root.visible = p > 0.3;
      const px = lerp(-2.6, 1.75, w), pz = lerp(1.4, 0.75, smooth(w));
      const out = Math.sin(span(p, 0.3, 0.34) * Math.PI) * 0.4;
      pip.root.position.set(px, 0.12 + out, pz);
      const party = span(p, 0.68, 0.74), face = smooth(span(p, 0.66, 0.74));
      pip.root.rotation.y = lerp(1.6, 0.35, face);
      const cheer = 0.85 + Math.sin(t * 11) * 0.1, jump = Math.abs(Math.sin(t * 5)) * 0.25 * party;
      const give = smooth(span(p, 0.6, 0.67));
      pip.pose({ t, phase: w * 30, walk: walking, left: party ? cheer * party : 0.42, right: party ? cheer * party : 0.42, hop: jump });
      client.root.position.set(3.15, 0.12, 0.6);
      client.root.rotation.y = lerp(-1.5, -0.25, face);
      const wait = p < 0.6 ? Math.abs(Math.sin(t * 4)) * 0.06 : 0;
      client.pose({ t, left: lerp(0.15, 0.42, give), right: lerp(p > 0.3 && p < 0.5 ? 0.8 + Math.sin(t * 9) * 0.1 : 0.15, 0.42, give), hop: wait + Math.abs(Math.sin(t * 5 + 1)) * 0.16 * party });
      box.visible = p > 0.3;
      box.position.set(lerp(px + 0.55, 2.62, give), 0.98 + out + Math.abs(Math.sin(w * 30)) * 0.05 * walking + Math.sin(give * Math.PI) * 0.35, lerp(pz + 0.12, 0.72, give));
      box.position.lerp(tmp.set(2.45, 0.42, 1.0), smooth(span(p, 0.67, 0.73)));
      const flick = p > 0.67 && p < 0.72 ? (Math.sin(p * 900) > 0 ? 1 : 0.2) : 1, on = span(p, 0.66, 0.7) * flick;
      lit.color.lerpColors(off, warm, on);
      show.color.lerpColors(off, white, on);
      signOn.color.lerpColors(dim, white, on);
      if (spin) spin.rotation.y = t * 0.5;
      conf.visible = p > 0.67;
      const f = span(p, 0.67, 1);
      for (let i = 0; i < N; i++) {
        const a = rnd(i) * Math.PI * 2, sp = 1.4 + rnd(i + 50) * 3.4, up = 4.2 + rnd(i + 90) * 3.6;
        const u = f * 1.5;
        o.position.set(2.2 + Math.cos(a) * sp * outQuad(clamp(u)), Math.max(0.08, 1.4 + up * u - 4.6 * u * u * (0.6 + rnd(i + 7) * 0.5)), 1 + Math.sin(a) * sp * 0.5 * outQuad(clamp(u)));
        o.rotation.set(t * (2 + rnd(i) * 3) + i, i, t * 2 + i);
        o.updateMatrix();
        conf.setMatrixAt(i, o.matrix);
      }
      conf.instanceMatrix.needsUpdate = true;
    },
  };
}

/** One room's film. Each part is built the first time it is asked for. */
export function makeFilm(room: Room, env: THREE.Texture) {
  const wide = live(room.id);
  wide.paint(0.3, 1);
  const make = [studio, product, delivery], shots: Shot[] = [];
  return {
    shot: (act: number) => (shots[act] ??= make[act](room, env, wide)),
    /** Studio and handover show a still of the product, chosen to look good at small size. */
    still(act: number) {
      if (act !== 1) wide.paint(act === 0 ? 0.36 : 0.7, 2);
    },
  };
}
export type Film = ReturnType<typeof makeFilm>;
