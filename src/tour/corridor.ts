// The building: shop front, vaulted corridors, and a gallery room with a board at the end of each.
// Everything runs along -Z. One corridor plus its room is SEG long.
import * as THREE from "three";
import type { Room } from "@/data/content";
import { canvasTex, cone, cyl, ball, glowMat, mat, mesh, plant, put, rbox, ring, rnd, roundRect } from "./kit";
import { paintWindow } from "./screens";

export const HALL = 12;
export const DEEP = 11;
export const SEG = HALL + DEEP;
const HW = 2.4; // half the corridor's width
const WALL = 2.5; // height where the vault starts
const RW = 11; // half the room's width
export const RH = 7.4; // room height
const DW = 1.3; // half the door's width
const DH = 2.4; // height where the door's arch starts

function font(size: number, weight = 800, stretch = "expanded") {
  const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo") || "sans-serif";
  return `${weight} ${stretch} ${size}px ${fam}`;
}

export function wallText(lines: [string, number][], w: number, h: number, ink: string, bg = "") {
  return canvasTex(w, h, (g) => {
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const total = lines.reduce((a, [, s]) => a + s * 1.12, 0);
    let y = (h - total) / 2;
    for (const [s, size] of lines) {
      g.font = font(size);
      const m = g.measureText(s).width, k = Math.min(1, (w * 0.9) / m);
      g.font = font(size * k);
      g.fillText(s, w / 2, y + size * 0.6);
      y += size * 1.12;
    }
  });
}

const plane = (w: number, h: number, m: THREE.Material | string) => {
  const o = mesh(new THREE.PlaneGeometry(w, h), m, false);
  return o;
};

/** Wall with an arched hole for the door, floor line at y = 0. */
function archedWall(halfW: number, h: number, m: THREE.Material) {
  const s = new THREE.Shape();
  s.moveTo(-halfW, 0);
  s.lineTo(-DW, 0);
  s.lineTo(-DW, DH);
  s.absarc(0, DH, DW, Math.PI, 0, true);
  s.lineTo(DW, 0);
  s.lineTo(halfW, 0);
  s.lineTo(halfW, h);
  s.lineTo(-halfW, h);
  s.closePath();
  return mesh(new THREE.ShapeGeometry(s, 32), m, false);
}

function archTrim(r: number, h: number, tube: number, m: string) {
  const g = new THREE.Group();
  put(g, ring(r, tube, m, Math.PI), 0, h);
  for (const s of [-1, 1]) put(g, cyl(tube, tube, h, m, 14), s * r, h / 2);
  return g;
}

/** Two arched leaves that swing away from the viewer. */
function doors(color: string, trim: string, knob = "#ffd02e") {
  const g = new THREE.Group(), leaves: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const hinge = put(g, new THREE.Group(), s * DW, 0, 0);
    const leaf = put(hinge, new THREE.Group());
    leaf.scale.x = s;
    const shape = (pad: number) => {
      const r = DW - pad, sh = new THREE.Shape();
      sh.moveTo(-DW + pad * 0.6, pad);
      sh.lineTo(-pad, pad);
      sh.lineTo(-pad, DH);
      const cx = -DW, a = Math.acos(Math.min(1, (pad * 0.6) / r));
      sh.absarc(cx, DH, r, 0, a, false);
      sh.closePath();
      return sh;
    };
    const ex = (pad: number, d: number) => new THREE.ExtrudeGeometry(shape(pad), { depth: d, bevelEnabled: false, curveSegments: 24 });
    put(leaf, mesh(ex(0.001, 0.1), color), 0, 0, -0.05);
    put(leaf, mesh(ex(0.24, 0.13), trim), 0, 0, -0.065);
    put(leaf, mesh(ex(0.32, 0.15), color), 0, 0, -0.075);
    put(leaf, ball(mat(knob, 0.25), 0.075), -DW + 0.13, 1.25, 0.12);
    leaves.push(hinge);
  }
  return {
    group: g,
    open(k: number) {
      leaves[0].rotation.y = k * 1.75;
      leaves[1].rotation.y = -k * 1.75;
    },
  };
}

function floorTexture(a: string, b: string, kind: number) {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = b;
    if (kind === 0) {
      g.fillRect(0, 0, 128, 128);
      g.fillRect(128, 128, 128, 128);
    } else if (kind === 1) {
      for (const [x, y] of [[64, 64], [192, 192]]) {
        g.beginPath();
        g.moveTo(x, y - 60);
        g.lineTo(x + 60, y);
        g.lineTo(x, y + 60);
        g.lineTo(x - 60, y);
        g.fill();
      }
    } else {
      for (let i = 0; i < 46; i++) {
        g.save();
        g.translate(rnd(i) * 256, rnd(i + 50) * 256);
        g.rotate(rnd(i + 99) * 6);
        g.fillRect(-7, -5, 8 + rnd(i + 7) * 12, 6 + rnd(i + 3) * 8);
        g.restore();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Soft pool of light painted onto a surface. */
let glowTex: THREE.Texture | null = null;
function lightPool(size: number, strength = 0.5) {
  glowTex ??= canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,240,205,1)");
    r.addColorStop(0.5, "rgba(255,232,185,.35)");
    r.addColorStop(1, "rgba(255,232,185,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: strength, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
}

const lampGlow = () => mat("#fff0c9", 0.4, 1.2);

export type Board = ReturnType<typeof makeBoard>;

/** The big screen: frame, chasing bulbs, and a shader that handles wipes and the roller shutter. */
function makeBoard(room: Room, next: Room | undefined, w: number, h: number) {
  const group = new THREE.Group();
  const art = (closing: boolean) => {
    const cw = 1024, ch = Math.round((cw * h) / w);
    const big = cw * (h > w ? 0.17 : 0.13);
    const lines: [string, number][] = closing
      ? next ? [["Next door", big * 0.5], [next.nav, big]] : [["Last door", big * 0.5], ["Your project", big]]
      : [[room.nav, big]];
    return wallText(lines, cw, ch, "#ffffff", room.trim);
  };
  const uniforms = {
    uFilm: { value: null as THREE.Texture | null },
    uShutter: { value: art(false) },
    uShut: { value: 1 },
    uWipe: { value: 1 },
    uWipeColor: { value: new THREE.Color(room.pop) },
    uDim: { value: 1 },
  };
  const opening = uniforms.uShutter.value, closing = art(true);
  const screen = put(group, new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D uFilm, uShutter; uniform float uShut, uWipe, uDim; uniform vec3 uWipeColor;
        void main(){
          vec3 c = texture2D(uFilm, vUv).rgb;
          float d = vUv.x + (vUv.y - .5) * .28;
          float a = uWipe * 2.;
          float cover = a < 1. ? step(d, mix(-.16, 1.16, a)) : step(mix(-.16, 1.16, a - 1.), d);
          c = mix(c, uWipeColor, cover);
          float edge = 1. - uShut;
          c *= 1. - .55 * smoothstep(.12, 0., edge - vUv.y) * step(vUv.y, edge) * step(.001, uShut);
          if (vUv.y > edge) {
            float v = vUv.y - edge, slat = fract(v * 22.);
            c = texture2D(uShutter, vec2(vUv.x, v)).rgb;
            c *= .78 + .3 * sin(slat * 3.1416) - .35 * smoothstep(.93, 1., slat);
            c *= mix(.72, 1., smoothstep(0., .02, v));
          }
          vec2 q = abs(vUv - .5) * 2.;
          c *= 1. - .1 * pow(max(q.x, q.y), 8.);
          gl_FragColor = vec4(c * uDim, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  ), 0, 0, 0.17);

  const f = 0.24, frame = mat("#fbfaf5", 0.6), dark = mat(room.trim, 0.6);
  put(group, rbox(w + f * 2.6, h + f * 2.6, 0.2, dark, 0.09), 0, 0, -0.02);
  for (const s of [-1, 1]) {
    put(group, rbox(w + f * 2, f, 0.3, frame, 0.1), 0, s * (h / 2 + f / 2), 0.08);
    put(group, rbox(f, h + f * 2, 0.3, frame, 0.1), s * (w / 2 + f / 2), 0, 0.08);
    put(group, cyl(0.035, 0.035, 9, dark, 8), s * w * 0.36, h / 2 + 4.6, -0.02);
  }

  // Bulbs around the frame, chasing like a theatre sign.
  const spots: [number, number][] = [], step = 0.52;
  const nx = Math.round((w + f) / step), ny = Math.round((h + f) / step);
  for (let i = 0; i < nx; i++) spots.push([-(w + f) / 2 + ((w + f) * i) / nx, (h + f) / 2]);
  for (let i = 0; i < ny; i++) spots.push([(w + f) / 2, (h + f) / 2 - ((h + f) * i) / ny]);
  for (let i = 0; i < nx; i++) spots.push([(w + f) / 2 - ((w + f) * i) / nx, -(h + f) / 2]);
  for (let i = 0; i < ny; i++) spots.push([-(w + f) / 2, -(h + f) / 2 + ((h + f) * i) / ny]);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.062, 12, 10), new THREE.MeshBasicMaterial(), spots.length);
  const o = new THREE.Object3D(), on = new THREE.Color("#fff3c4"), off = new THREE.Color(room.pop).multiplyScalar(0.55), c = new THREE.Color();
  spots.forEach(([x, y], i) => {
    o.position.set(x, y, 0.25);
    o.updateMatrix();
    bulbs.setMatrixAt(i, o.matrix);
    bulbs.setColorAt(i, on);
  });
  group.add(bulbs);

  return {
    group,
    uniforms,
    screen,
    art: [opening, closing],
    setShutter(isClosing: boolean) {
      uniforms.uShutter.value = isClosing ? closing : opening;
    },
    chase(t: number) {
      for (let i = 0; i < spots.length; i++) {
        const k = 0.5 + 0.5 * Math.sin(i * 0.9 - t * 5);
        bulbs.setColorAt(i, c.lerpColors(off, on, k * k));
      }
      bulbs.instanceColor!.needsUpdate = true;
    },
  };
}

/** One corridor and its room. */
export function makeSegment(room: Room, next: Room | undefined, index: number, boardW: number, boardH: number) {
  const g = new THREE.Group();
  g.position.z = -index * SEG;
  // A shade under the paint colour, because the lamps brighten it again.
  const paintColor = new THREE.Color(room.wall).multiplyScalar(room.id === "motion" ? 1 : 0.74);
  const wall = new THREE.MeshStandardMaterial({ color: paintColor, roughness: 0.88 });
  const vault = new THREE.MeshStandardMaterial({ color: paintColor, roughness: 0.88, side: THREE.BackSide });
  const trim = mat(room.trim, 0.8), light = mat(room.pop, 0.7);
  const dark = room.id === "motion";

  // Floor and carpet.
  const ft = floorTexture(room.floor, dark ? "#2c2e39" : new THREE.Color(room.floor).lerp(new THREE.Color(room.wall), 0.22).getStyle(), index % 3);
  const floor = put(g, plane(RW * 2, SEG, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.5 })), 0, 0, -SEG / 2);
  ft.repeat.set((RW * 2) / 1.6, SEG / 1.6);
  floor.rotation.x = -Math.PI / 2;
  const rug = put(g, plane(1.9, SEG - 0.5, light), 0, 0.012, -SEG / 2);
  rug.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    const e = put(g, plane(0.1, SEG - 0.5, trim), s * 0.8, 0.018, -SEG / 2);
    e.rotation.x = -Math.PI / 2;
  }

  // Corridor walls, panelling and vault.
  for (const s of [-1, 1]) {
    const w = put(g, plane(HALL, WALL, wall), s * HW, WALL / 2, -HALL / 2);
    w.rotation.y = -s * Math.PI / 2;
    const dado = put(g, rbox(0.08, 0.86, HALL - 0.4, trim, 0.02), s * (HW - 0.03), 0.43, -HALL / 2 - 0.2);
    const rail = put(g, rbox(0.14, 0.07, HALL - 0.4, light, 0.03), s * (HW - 0.05), 0.88, -HALL / 2 - 0.2);
    const cornice = put(g, rbox(0.14, 0.09, HALL - 0.4, light, 0.03), s * (HW - 0.05), WALL, -HALL / 2 - 0.2);
    dado.castShadow = rail.castShadow = cornice.castShadow = false;
  }
  const roof = put(g, mesh(new THREE.CylinderGeometry(HW, HW, HALL, 48, 1, true, -Math.PI / 2, Math.PI), vault, false), 0, WALL, -HALL / 2);
  roof.rotation.x = -Math.PI / 2;
  for (let i = 0; i <= 4; i++) {
    const rib = put(g, archTrim(HW - 0.03, WALL, 0.085, room.pop), 0, 0, -0.35 - i * ((HALL - 0.45) / 4));
    rib.traverse((o) => (o.castShadow = false));
  }

  // Mini windows on both walls, each with its own picture light.
  const pics = [0.12, 0.55, 0.96].map((p) => {
    const t = new THREE.CanvasTexture(paintWindow(room.id, room.client, 640, 436, p));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return glowMat(t);
  });
  const zs = [-1.8, -4.7, -7.6, -10.4];
  for (const s of [-1, 1]) zs.forEach((z, i) => {
    const f = put(g, new THREE.Group(), s * (HW - 0.05), 1.72, z);
    f.rotation.y = -s * Math.PI / 2;
    put(f, rbox(1.86, 1.3, 0.09, "#fbfaf5", 0.05));
    put(f, new THREE.Mesh(roundRect(1.74, 1.185, 0.04), pics[(i + (s > 0 ? 1 : 0)) % 3]), 0, 0, 0.048);
    put(f, cyl(0.03, 0.03, 0.7, mat("#ffd02e", 0.3), 10), 0, 0.79, 0.2).rotation.z = Math.PI / 2;
    put(f, lightPool(3, dark ? 0.35 : 0.28), 0, 0.2, 0.055);
  });
  const lamps = put(g, new THREE.Group());
  for (let i = 0; i < 4; i++) {
    const z = -1.8 - i * 2.88;
    put(lamps, cyl(0.012, 0.012, 0.75, trim, 6), 0, WALL + HW - 0.38, z);
    put(lamps, ball(lampGlow(), 0.17), 0, WALL + HW - 0.82, z);
    put(lamps, lightPool(2.6, 0.3), 0, WALL + HW - 0.82, z + 0.05);
  }

  // The room.
  const back = put(g, archedWall(RW, RH, wall), 0, 0, -SEG);
  back.receiveShadow = true;
  for (const s of [-1, 1]) {
    const w = put(g, plane(DEEP, RH, wall), s * RW, RH / 2, -HALL - DEEP / 2);
    w.rotation.y = -s * Math.PI / 2;
    put(g, rbox(RW - DW - 0.1, 0.34, 0.1, trim, 0.02), s * (DW + (RW - DW) / 2 + 0.05), 0.17, -SEG + 0.05);
    // Entrance side of the room, either side of the corridor mouth.
    const front = put(g, plane(RW - HW, RH, wall), s * (HW + (RW - HW) / 2), RH / 2, -HALL);
    front.rotation.y = Math.PI;
  }
  const ceil = put(g, plane(RW * 2, DEEP, new THREE.MeshStandardMaterial({ color: room.trim, roughness: 0.9 })), 0, RH, -HALL - DEEP / 2);
  ceil.rotation.x = Math.PI / 2;
  const wash = put(g, lightPool(15, dark ? 0.16 : 0.2), 0, 4.6, -SEG + 0.03);
  wash.scale.y = 0.75;

  for (const [x, z, s] of [[-8.6, 1.3, 1.7], [6.6, 1.2, 1.5], [8.1, 2.6, 1.9]]) put(g, plant(room.pop, dark ? "#4d8f77" : "#2f8f5b", s), x, 0, -SEG + z);
  put(g, rbox(2.1, 0.16, 0.6, light, 0.06), 6.9, 0.52, -SEG + 3);
  for (const x of [6.1, 7.7]) put(g, rbox(0.12, 0.46, 0.5, trim, 0.03), x, 0.23, -SEG + 3);

  // Door to the next room, waiting behind the board.
  const next1 = next ?? { wall: "#ffd02e", trim: "#e0a800", nav: "Your project" };
  const door = doors(next1.wall, next1.trim, next ? "#ffd02e" : "#ff5c4d");
  put(g, door.group, 0, 0, -SEG - 0.05);
  put(g, archTrim(DW + 0.06, DH, 0.13, "#fbfaf5"), 0, 0, -SEG + 0.03);
  const sign = put(g, rbox(3.5, 0.62, 0.12, "#fbfaf5", 0.06), 0, 4.55, -SEG + 0.12);
  put(sign, new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.5), new THREE.MeshBasicMaterial({ map: wallText([[next1.nav, 90]], 924, 140, "#23242e", "#fbfaf5") })), 0, 0, 0.065);

  // The corridor's own trim lies flat against its walls, so it needs no shadows.
  g.traverse((o) => {
    if (o.position.z > -HALL && o.parent === g) o.traverse((c) => (c.castShadow = false));
  });

  let board = makeBoard(room, next, boardW, boardH), boardY = 0;
  const seat = (h: number) => {
    boardY = 1.0 + h / 2;
    put(g, board.group, 0, boardY, -SEG + 0.42);
  };
  seat(boardH);

  return {
    group: g,
    door,
    lamps,
    get board() {
      return board;
    },
    lift(k: number) {
      board.group.position.y = boardY + k * 7.6;
      board.group.visible = k < 0.999;
    },
    resize(w: number, h: number) {
      g.remove(board.group);
      board = makeBoard(room, next, w, h);
      seat(h);
    },
  };
}
export type Segment = ReturnType<typeof makeSegment>;

/** The studio's front, seen from the street. */
export function makeFront(rooms: Room[]) {
  const g = new THREE.Group(), pine = "#0f4f41", deep = "#0a3a30", cream = "#fbfaf5";
  const boards = canvasTex(128, 16, (c) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 128, 16);
    c.fillStyle = "#d3ddd9";
    c.fillRect(0, 0, 3, 16);
  });
  boards.wrapS = boards.wrapT = THREE.RepeatWrapping;
  boards.repeat.set(1.6, 1);
  put(g, archedWall(24, 16, new THREE.MeshStandardMaterial({ color: pine, map: boards, roughness: 0.85 })), 0, 0, 0.02);

  const street = put(g, plane(60, 26, new THREE.MeshStandardMaterial({ color: "#e9e2d2", roughness: 0.95 })), 0, -0.01, 13);
  street.rotation.x = -Math.PI / 2;
  for (let i = -7; i <= 7; i++) put(g, plane(0.03, 24, mat("#cfc6b2")), i * 2, 0.001, 12).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 6; i++) put(g, plane(40, 0.03, mat("#cfc6b2")), 0, 0.001, 1.4 + i * 1.7).rotation.x = -Math.PI / 2;
  put(g, rbox(3.6, 0.12, 1.2, cream, 0.05), 0, 0.04, 0.62);
  const mat1 = put(g, plane(1.8, 0.8, mat("#ff5c4d")), 0, 0.108, 0.66);
  mat1.rotation.x = -Math.PI / 2;

  const door = doors("#ff5c4d", "#d43d2f");
  put(g, door.group, 0, 0, -0.04);
  put(g, archTrim(DW + 0.08, DH, 0.15, cream), 0, 0, 0.05);
  put(g, rbox(24, 0.5, 0.14, deep, 0.03), 13.6, 0.25, 0.08);
  put(g, rbox(24, 0.5, 0.14, deep, 0.03), -13.6, 0.25, 0.08);

  // Name over the door.
  const name = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.86), new THREE.MeshBasicMaterial({ map: wallText([["RestoCraft", 150]], 1130, 180, "#fff3d0"), transparent: true }));
  put(g, name, 0, 4.75, 0.1);
  put(g, lightPool(8, 0.22), 0, 4.6, 0.06).scale.y = 0.45;
  for (const x of [-2.05, 2.05]) {
    put(g, cyl(0.03, 0.03, 0.4, cream, 8), x, 3.1, 0.2).rotation.x = Math.PI / 2;
    put(g, ball(lampGlow(), 0.17), x, 2.98, 0.42);
    put(g, lightPool(2.6, 0.45), x, 2.98, 0.09);
  }

  // Shop window with the work inside.
  const shop = put(g, new THREE.Group(), 4.95, 0, 0);
  put(shop, rbox(4.3, 2.7, 0.2, cream, 0.06), 0, 2.05, 0.06);
  put(shop, plane(4, 2.4, mat("#ffe6b0", 0.9, 0.35)), 0, 2.05, 0.17);
  const pic = (r: Room, p: number) => {
    const t = new THREE.CanvasTexture(paintWindow(r.id, r.client, 640, 436, p));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return glowMat(t);
  };
  const shots: [number, number, number, number, number][] = [[0, 0.5, -0.86, 2.52, 0], [3, 0.6, 1.0, 2.62, 0.1], [1, 0.15, 0.82, 1.48, 0.2], [4, 0.6, -1.12, 1.4, 0.25]];
  const cards = shots.map(([i, p, x, y, z], k) => {
    const s = [1.0, 0.86, 1, 0.78][k], c = put(shop, new THREE.Group(), x, y, 0.24 + z);
    put(c, rbox(1.76 * s, 1.2 * s, 0.06, cream, 0.03));
    put(c, new THREE.Mesh(roundRect(1.7 * s, 1.14 * s, 0.04), pic(rooms[i], p)), 0, 0, 0.034);
    return c;
  });
  put(shop, rbox(4.5, 0.16, 0.55, cream, 0.05), 0, 0.66, 0.24);
  for (let i = 0; i < 9; i++) {
    const s = put(shop, rbox(0.52, 0.05, 1.05, i % 2 ? cream : "#ff5c4d", 0.02), -2.08 + i * 0.52, 3.56, 0.52);
    s.rotation.x = 0.5;
    put(shop, ball(i % 2 ? cream : "#ff5c4d", 0.26, 0.13, 0.03), -2.08 + i * 0.52, 3.31, 0.98);
  }

  for (const [x, z, h] of [[2.25, 0.95, 1.4]]) {
    put(g, cyl(0.36, 0.27, 0.6, "#ffd02e"), x, 0.3, z);
    put(g, cone(h, "#2a8a63"), x, 0.45, z);
  }
  return {
    group: g,
    door,
    update(t: number) {
      cards.forEach((c, i) => {
        c.position.y = shots[i][3] + Math.sin(t * 1.2 + i * 1.7) * 0.035;
        c.rotation.z = Math.sin(t * 0.8 + i) * 0.015;
      });
    },
  };
}
