// Pip the duck and the rest of the flock, built from simple shapes. Ducks face +Z.
import * as THREE from "three";
import { ball, cyl, mat, put, rbox, ring } from "./kit";

export type Hat = "chef" | "doctor" | "bell" | "captain" | "beret" | "headphones" | "glasses" | "helmet" | "apron" | "none";

export type Pose = {
  /** Footstep phase; grows with distance walked. */
  phase?: number;
  /** 0 standing, 1 walking. */
  walk?: number;
  /** Seconds, for blinking and breathing. */
  t: number;
  /** Wing lift, 0 folded, 1 straight up. */
  left?: number;
  right?: number;
  /** Head turn and nod in radians. */
  look?: number;
  nod?: number;
  hop?: number;
};

export type Duck = { root: THREE.Group; pose: (p: Pose) => void };

const BEAK = "#ff8a1f";

function hat(kind: Hat, head: THREE.Group, body: THREE.Group) {
  const white = "#fbfaf5";
  if (kind === "chef") {
    put(head, cyl(0.2, 0.2, 0.2, white), 0, 0.36, -0.02);
    for (let i = 0; i < 5; i++) put(head, ball(white, 0.14), Math.cos(i * 1.26) * 0.13, 0.52, Math.sin(i * 1.26) * 0.13 - 0.02);
    put(head, ball(white, 0.17), 0, 0.58, -0.02);
  } else if (kind === "doctor") {
    const band = put(head, ring(0.3, 0.03, "#30424a"), 0, 0.15, 0);
    band.rotation.x = Math.PI / 2 - 0.2;
    const disc = put(head, cyl(0.1, 0.1, 0.03, mat("#dfe9ee", 0.2)), 0, 0.26, 0.29);
    disc.rotation.x = Math.PI / 2 - 0.4;
    const steth = put(body, ring(0.3, 0.025, "#30424a"), 0, 0.84, 0.16);
    steth.rotation.x = Math.PI / 2 + 0.6;
    put(body, ball("#dfe9ee", 0.06, 0.06, 0.03), 0, 0.64, 0.47);
  } else if (kind === "bell") {
    put(head, cyl(0.2, 0.23, 0.18, "#c93a22"), 0, 0.34, -0.03);
    put(head, cyl(0.235, 0.235, 0.05, "#ffd02e"), 0, 0.27, -0.03);
    put(head, ball("#ffd02e", 0.04), 0, 0.45, -0.03);
  } else if (kind === "captain") {
    put(head, cyl(0.31, 0.24, 0.13, white), 0, 0.38, -0.02);
    put(head, cyl(0.25, 0.25, 0.09, "#173247"), 0, 0.29, -0.02);
    put(head, ball("#173247", 0.2, 0.02, 0.14), 0, 0.26, 0.2);
    put(head, ball("#ffd02e", 0.045, 0.045, 0.02), 0, 0.31, 0.23);
  } else if (kind === "beret") {
    const b = put(head, ball("#c22f66", 0.32, 0.1, 0.3), 0.07, 0.31, -0.03);
    b.rotation.z = -0.25;
    put(head, cyl(0.015, 0.015, 0.08, "#c22f66"), 0.1, 0.42, -0.03);
  } else if (kind === "headphones") {
    put(head, ring(0.35, 0.03, "#23242e", Math.PI), 0, 0.03, 0);
    for (const s of [-1, 1]) {
      const c = put(head, cyl(0.12, 0.12, 0.09, "#ff5c4d"), s * 0.35, 0, 0);
      c.rotation.z = Math.PI / 2;
    }
  } else if (kind === "glasses") {
    for (const s of [-1, 1]) put(head, ring(0.1, 0.018, "#23242e"), s * 0.135, 0.07, 0.335);
    const bar = put(head, cyl(0.014, 0.014, 0.09, "#23242e", 8), 0, 0.08, 0.35);
    bar.rotation.z = Math.PI / 2;
  } else if (kind === "helmet") {
    const h = put(head, ball("#fbfaf5", 0.33, 0.26, 0.34), 0, 0.17, -0.03);
    h.rotation.x = -0.12;
    put(head, cyl(0.38, 0.38, 0.03, "#fbfaf5"), 0, 0.17, 0).rotation.x = -0.12;
    put(head, rbox(0.08, 0.05, 0.6, "#ff5c4d", 0.02), 0, 0.41, -0.05);
  } else if (kind === "apron") {
    const a = put(body, ball("#c22f66", 0.36, 0.3, 0.2), 0, 0.5, 0.36);
    a.rotation.x = 0.25;
  }
}

export function makeDuck(color = "#ffd02e", kind: Hat = "none", headColor = color, pack = false): Duck {
  const root = new THREE.Group();
  const body = put(root, new THREE.Group());
  const feather = mat(color, 0.62);

  // Body, chest and perky tail.
  const trunk = put(body, ball(feather, 0.45, 0.4, 0.54), 0, 0.56, -0.02);
  trunk.rotation.x = -0.18;
  put(body, ball(feather, 0.33, 0.36, 0.32), 0, 0.72, 0.18);
  const tail = put(body, new THREE.Group(), 0, 0.68, -0.42);
  const t1 = put(tail, ball(feather, 0.17, 0.12, 0.28), 0, 0.07, -0.1);
  t1.rotation.x = 0.75;

  // Head.
  const head = put(body, new THREE.Group(), 0, 1.16, 0.2);
  put(head, ball(mat(headColor, 0.62), 0.345, 0.335, 0.335));
  for (let i = 0; i < 3; i++) {
    const tuft = put(head, ball(mat(headColor, 0.62), 0.03, 0.12, 0.03), (i - 1) * 0.04, 0.36, -0.06);
    tuft.rotation.set(-0.5, 0, (1 - i) * 0.4);
  }
  put(head, ball(BEAK, 0.17, 0.06, 0.19), 0, -0.02, 0.38).rotation.x = -0.12;
  put(head, ball("#ee7110", 0.13, 0.045, 0.14), 0, -0.075, 0.35);
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const eye = put(head, new THREE.Group(), s * 0.145, 0.075, 0.285);
    put(eye, ball(mat("#17171d", 0.15), 0.058, 0.07, 0.045));
    put(eye, ball(mat("#ffffff", 0.3, 0.9), 0.02), s * 0.012 + 0.012, 0.028, 0.035);
    eyes.push(eye);
    put(head, ball("#ff9d7a", 0.055, 0.035, 0.02), s * 0.225, -0.035, 0.235).rotation.y = s * 0.75;
  }

  // Wings hang from the shoulder so they can flap.
  const wings = [-1, 1].map((s) => {
    const w = put(body, new THREE.Group(), s * 0.38, 0.76, 0.04);
    const f = put(w, ball(feather, 0.09, 0.27, 0.2), s * 0.05, -0.2, -0.05);
    f.rotation.x = 0.35;
    return w;
  });

  const feet = [-1, 1].map((s) => {
    const f = put(root, new THREE.Group(), s * 0.17, 0, 0);
    put(f, cyl(0.035, 0.035, 0.26, BEAK, 10), 0, 0.17, 0);
    put(f, ball(BEAK, 0.1, 0.035, 0.13), 0, 0.035, 0.07);
    for (let i = -1; i <= 1; i++) put(f, ball(BEAK, 0.04, 0.034, 0.07), i * 0.07, 0.035, 0.17 - Math.abs(i) * 0.02);
    return f;
  });

  if (pack) {
    const scarf = put(body, ring(0.27, 0.075, "#0f4f41"), 0, 0.93, 0.18);
    scarf.rotation.x = Math.PI / 2 - 0.12;
    const end = put(body, rbox(0.13, 0.3, 0.06, "#0f4f41", 0.03), 0.18, 0.8, 0.46);
    end.rotation.z = 0.25;
    const bag = put(body, new THREE.Group(), 0, 0.92, -0.26);
    bag.rotation.x = 0.28;
    put(bag, rbox(0.5, 0.46, 0.24, "#ff5c4d", 0.1));
    put(bag, rbox(0.36, 0.2, 0.08, "#e0452f", 0.04), 0, -0.07, -0.13);
    put(bag, ball("#ffd02e", 0.03), 0, 0.0, -0.18);
    const roll = put(bag, cyl(0.075, 0.075, 0.72, "#f7f5ec"), 0, 0.28, 0);
    roll.rotation.z = Math.PI / 2;
    put(bag, cyl(0.08, 0.08, 0.06, "#2453c4"), 0, 0.28, 0).rotation.z = Math.PI / 2;
  }
  hat(kind, head, body);

  const seed = color.charCodeAt(2) + kind.length;
  const pose = ({ phase = 0, walk = 0, t, left = 0, right = 0, look = 0, nod = 0, hop = 0 }: Pose) => {
    const s = Math.sin(phase), c = Math.cos(phase);
    const breathe = Math.sin(t * 2.4 + seed) * 0.012;
    feet[0].position.set(-0.17, Math.max(0, c) * 0.13 * walk + hop, s * 0.2 * walk);
    feet[1].position.set(0.17, Math.max(0, -c) * 0.13 * walk + hop, -s * 0.2 * walk);
    feet[0].rotation.x = hop * 0.8;
    feet[1].rotation.x = hop * 0.8;
    body.position.y = Math.abs(s) * 0.05 * walk + breathe + hop;
    body.rotation.set(walk * 0.05, s * 0.07 * walk, c * 0.13 * walk);
    head.rotation.set(nod + breathe, look - s * 0.05 * walk, -c * 0.09 * walk);
    tail.rotation.y = Math.sin(t * 7 + seed) * (0.12 + walk * 0.25);
    wings[0].rotation.z = -left * 2.5 - Math.abs(s) * 0.18 * walk - 0.05;
    wings[1].rotation.z = right * 2.5 + Math.abs(s) * 0.18 * walk + 0.05;
    const blink = (t + seed) % 3.7 < 0.13 ? 0.1 : 1;
    eyes.forEach((e) => (e.scale.y = blink));
  };
  pose({ t: 0 });
  return { root, pose };
}
