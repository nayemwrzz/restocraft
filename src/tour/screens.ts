// The six sample products, drawn live on canvas. The same drawings play on the board in the
// corridor, in the frames on its walls and in the mini windows further down the page.
// Every screen takes p (story progress, 0 to 1) and t (seconds, for small ambient movement).
import type { RoomId } from "@/data/content";

type G = CanvasRenderingContext2D;
export type Screen = (g: G, w: number, h: number, p: number, t: number) => void;

/** Design sizes. Draw at any size by scaling the context first. */
export const WIDE = { w: 1200, h: 750 };
export const PHONE = { w: 400, h: 820 };

let sans = "sans-serif", serif = "serif", script = "serif";

/** Reads the page's fonts and waits until they can be used on canvas. */
export async function loadScreenFonts() {
  const css = getComputedStyle(document.documentElement);
  const get = (v: string, fallback: string) => css.getPropertyValue(v).trim() || fallback;
  sans = get("--font-archivo", sans);
  serif = get("--font-serif", serif);
  script = get("--font-script", script);
  await Promise.all(
    [`700 20px ${sans}`, `400 20px ${serif}`, `400 20px ${script}`].map((f) => document.fonts.load(f).catch(() => [])),
  );
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const back = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const TAU = Math.PI * 2;
const noise = (n: number) => {
  const x = Math.sin(n * 91.7 + 3.1) * 9301.33;
  return x - Math.floor(x);
};

function mix(a: string, b: string, t: number) {
  const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  const c = [1, 3, 5].map((i) => Math.round(lerp(n(a, i), n(b, i), t)).toString(16).padStart(2, "0"));
  return "#" + c.join("");
}
/** Picks a colour along a list of stops. */
function along(stops: string[], t: number) {
  const f = clamp(t) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f));
  return mix(stops[i], stops[i + 1], f - i);
}

function box(g: G, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function dot(g: G, x: number, y: number, r: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.fill();
}
type T = { size: number; weight?: number; color?: string; align?: CanvasTextAlign; face?: "sans" | "wide" | "narrow" | "serif" | "script" };
function text(g: G, s: string, x: number, y: number, { size, weight = 600, color = "#111111", align = "left", face = "sans" }: T) {
  const fam = face === "serif" ? serif : face === "script" ? script : sans;
  const stretch = face === "wide" ? "expanded" : face === "narrow" ? "extra-condensed" : "normal";
  g.font = `${face === "serif" || face === "script" ? 400 : weight} ${stretch} ${size}px ${fam}`;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillStyle = color;
  g.fillText(s, x, y);
}
/** Soft box shadow from a few stacked shapes. Canvas blur is far too slow to repaint live. */
function softShadow(g: G, x: number, y: number, w: number, h: number, r: number, spread: number, alpha: number, ink = "0,20,20") {
  g.fillStyle = `rgba(${ink},${alpha / 5})`;
  for (let i = 1; i <= 5; i++) {
    const e = (spread * i) / 5;
    g.beginPath();
    g.roundRect(x - e, y - e + spread * 0.45, w + e * 2, h + e * 2, r + e);
    g.fill();
  }
}

function pointer(g: G, x: number, y: number, press = 0) {
  g.save();
  g.translate(x, y);
  g.scale(1.5 - press * 0.25, 1.5 - press * 0.25);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, 22);
  g.lineTo(5.5, 17);
  g.lineTo(9.5, 26);
  g.lineTo(13.5, 24);
  g.lineTo(9.5, 15.5);
  g.lineTo(17, 15.5);
  g.closePath();
  g.fillStyle = "#111";
  g.lineWidth = 3;
  g.lineJoin = "round";
  g.strokeStyle = "#fff";
  g.stroke();
  g.fill();
  g.restore();
}

/* ---------- Norrvik: a landscape that moves through the day ---------- */

const DAY = {
  top: ["#6d8fc7", "#3f8fd0", "#3d2f6b", "#07122e"],
  mid: ["#f3b9a8", "#9fd3ee", "#e0674f", "#0f2a4f"],
  low: ["#ffe1b0", "#e9f6f6", "#ffc06a", "#1d5166"],
  far: ["#a88fae", "#7fa9c4", "#7b4668", "#17324f"],
  near: ["#3f4a63", "#2d5a5e", "#2b2240", "#081626"],
};

function ridge(g: G, w: number, base: number, amp: number, seed: number, fill: string, foot: number) {
  g.beginPath();
  g.moveTo(-5, foot);
  const n = 90;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 1.6 * (w / 1200 > 0.6 ? 1 : 0.55);
    const peak = 1 - Math.abs((((x * 2.3 + seed * 0.37) % 1) + 1) % 1 - 0.5) * 2;
    const small = 1 - Math.abs((((x * 6.1 + seed * 0.71) % 1) + 1) % 1 - 0.5) * 2;
    const rough = noise(Math.round(i * 1.7 + seed * 50)) * 0.07;
    g.lineTo((i / n) * w, base - amp * (peak * 0.68 + small * 0.25 + rough));
  }
  g.lineTo(w + 5, foot);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

function pine(g: G, x: number, y: number, h: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(x, y - h);
  for (let i = 1; i <= 6; i++) {
    const yy = y - h + (h * i) / 6, ww = h * 0.05 * i + h * 0.03;
    g.lineTo(x + ww, yy);
    if (i < 6) g.lineTo(x + ww * 0.45, yy - h * 0.02);
  }
  for (let i = 6; i >= 1; i--) {
    const yy = y - h + (h * i) / 6, ww = h * 0.05 * i + h * 0.03;
    if (i < 6) g.lineTo(x - ww * 0.45, yy - h * 0.02);
    g.lineTo(x - ww, yy);
  }
  g.closePath();
  g.fill();
}

function landscape(g: G, w: number, h: number, day: number, t: number) {
  const hz = h * 0.66, night = span(day, 0.72, 0.95), u = Math.min(w / 1200, 1) * 0.5 + 0.5;
  const sky = g.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, along(DAY.top, day));
  sky.addColorStop(0.62, along(DAY.mid, day));
  sky.addColorStop(1, along(DAY.low, day));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, hz + 2);

  if (night > 0) {
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = night * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + i)));
      dot(g, noise(i) * w, noise(i + 200) * hz * 0.7, 0.8 + noise(i + 400) * 1.5, "#ffffff");
    }
    // Northern lights: soft vertical curtains.
    g.globalCompositeOperation = "lighter";
    for (let b = 0; b < 2; b++) {
      for (let i = 0; i < 48; i++) {
        const fx = i / 47;
        const x = fx * w * 1.1 - w * 0.05;
        const y = hz * (0.42 + b * 0.09) + Math.sin(fx * 6 + t * 0.35 + b * 1.7) * hz * 0.12 + Math.sin(fx * 13 - t * 0.2) * hz * 0.03;
        const len = hz * (0.3 + 0.13 * Math.sin(fx * 9 + b + t * 0.5));
        const l = g.createLinearGradient(0, y - len, 0, y + 8);
        const c = b === 1 ? "120,140,255" : "70,255,170";
        l.addColorStop(0, `rgba(${c},0)`);
        l.addColorStop(0.75, `rgba(${c},${0.24 * night})`);
        l.addColorStop(1, `rgba(${c},0)`);
        g.globalAlpha = 1;
        g.fillStyle = l;
        g.fillRect(x, y - len, (w * 1.1) / 47 + 0.4, len + 8);
      }
    }
    g.globalCompositeOperation = "source-over";
  }
  g.globalAlpha = 1;

  // Sun climbs, then sinks behind the ridge.
  const sy = hz * (1.02 - Math.sin(span(day, 0, 0.78) * Math.PI) * 0.72), sx = w * lerp(0.5, 0.74, span(day, 0, 0.78));
  const halo = g.createRadialGradient(sx, sy, 0, sx, sy, 260 * u);
  halo.addColorStop(0, `rgba(255,240,205,${0.75 * (1 - night)})`);
  halo.addColorStop(1, "rgba(255,240,205,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, w, hz);
  g.globalAlpha = 1 - night;
  dot(g, sx, sy, 40 * u, "#fff6dc");
  g.globalAlpha = 1;

  const far = along(DAY.far, day), near = along(DAY.near, day);
  ridge(g, w, hz * 0.93, hz * 0.42, 1.3, mix(far, along(DAY.low, day), 0.45), hz + 2);
  ridge(g, w, hz * 0.97, hz * 0.34, 4.1, mix(far, near, 0.25), hz + 2);
  ridge(g, w, hz, hz * 0.2, 7.7, mix(far, near, 0.62), hz + 2);
  for (let i = 0; i < 46; i++) pine(g, (i / 45) * w + noise(i) * 14, hz + 2, (16 + noise(i + 70) * 24) * u, mix(far, near, 0.84));

  // Lake: the same sky and mountains upside down, plus shimmer.
  g.save();
  g.translate(0, hz * 2);
  g.scale(1, -1);
  g.fillStyle = sky;
  g.fillRect(0, 2 * hz - h, w, h - hz);
  if (night < 1) {
    g.globalAlpha = 1 - night;
    dot(g, sx, sy, 40 * u, "#fff6dc");
    g.globalAlpha = 1;
  }
  ridge(g, w, hz * 0.93, hz * 0.42, 1.3, mix(far, along(DAY.low, day), 0.45), hz + 2);
  ridge(g, w, hz * 0.97, hz * 0.34, 4.1, mix(far, near, 0.25), hz + 2);
  ridge(g, w, hz, hz * 0.2, 7.7, mix(far, near, 0.62), hz + 2);
  g.restore();
  const lake = g.createLinearGradient(0, hz, 0, h);
  lake.addColorStop(0, mix(near, along(DAY.mid, day), 0.55) + "66");
  lake.addColorStop(1, near + "e6");
  g.fillStyle = lake;
  g.fillRect(0, hz, w, h - hz);
  for (let i = 0; i < 26; i++) {
    const y = hz + 5 + Math.pow(i / 26, 1.5) * (h - hz);
    const len = (30 + noise(i) * 120) * u;
    g.globalAlpha = 0.1 + 0.18 * Math.abs(Math.sin(t * 0.9 + i * 1.7));
    box(g, ((noise(i + 30) * w + t * 5) % (w + 160)) - 120, y, len, 1.6 + i * 0.05, 1, along(DAY.low, day));
  }
  g.globalAlpha = 1;

  // The cabin, lights on once the sun goes.
  const cx = w * (w < 600 ? 0.66 : 0.79), cy = hz + 14 * u, s = 84 * u;
  const lit = span(day, 0.45, 0.72);
  box(g, cx - s * 1.5, cy - 4, s * 3.1, 10 * u, 5, near);
  g.fillStyle = mix("#2a1d1b", near, 0.5);
  g.beginPath();
  g.moveTo(cx - s * 0.78, cy);
  g.lineTo(cx, cy - s * 1.32);
  g.lineTo(cx + s * 0.78, cy);
  g.fill();
  g.fillStyle = mix("#8fa6ad", "#ffc963", lit);
  g.beginPath();
  g.moveTo(cx - s * 0.52, cy);
  g.lineTo(cx, cy - s * 0.95);
  g.lineTo(cx + s * 0.52, cy);
  g.fill();
  if (lit > 0) {
    const warm = g.createRadialGradient(cx, cy - s * 0.4, 0, cx, cy - s * 0.4, s * 1.7);
    warm.addColorStop(0, `rgba(255,180,70,${0.55 * lit})`);
    warm.addColorStop(1, "rgba(255,180,70,0)");
    g.fillStyle = warm;
    g.fillRect(cx - s * 1.7, cy - s * 2.1, s * 3.4, s * 2.1);
  }
  g.fillStyle = mix("#2a1d1b", near, 0.5);
  g.fillRect(cx - 2 * u, cy - s, 4 * u, s);
  g.fillRect(cx - s * 0.5, cy - s * 0.42, s, 4 * u);
  g.globalAlpha = 0.5 * lit;
  for (let i = 0; i < 9; i++) box(g, cx - s * (0.42 - i * 0.03) + Math.sin(t * 1.6 + i) * 5, cy + 12 + i * 11 * u, s * (0.84 - i * 0.06), 4 * u, 2, "#ffc963");
  g.globalAlpha = 1;
  const front = mix(near, "#04080f", 0.45);
  [0.01, 0.055, 0.1, 0.93, 0.975, 1.01].forEach((x, i) => pine(g, x * w, h + 30, (240 + noise(i + 5) * 210) * u, front));
}

const norrvik: Screen = (g, w, h, p, t) => {
  const tall = w < 600, day = ease(span(p, 0.04, 0.72));
  landscape(g, w, h, day, t);
  const m = tall ? 26 : 52, white = "#ffffff";
  text(g, "Norrvik", m, tall ? 62 : 66, { size: tall ? 26 : 32, face: "serif", color: white });
  if (!tall) {
    ["Cabins", "The lake", "Getting here"].forEach((s, i) => text(g, s, 660 + [0, 100, 210][i], 63, { size: 19, color: white }));
    box(g, 1010, 36, 138, 44, 22, white);
    text(g, "Book a stay", 1079, 64, { size: 18, weight: 700, color: "#16243a", align: "center" });
  } else {
    box(g, w - 62, 46, 34, 3, 2, white);
    box(g, w - 62, 56, 34, 3, 2, white);
  }
  const up = ease(span(p, 0.62, 0.8));
  const ty = (tall ? 170 : 208) - up * (tall ? 8 : 14);
  if (tall) {
    text(g, "Sleep where", m, ty, { size: 50, face: "serif", color: white });
    text(g, "the road ends", m, ty + 54, { size: 50, face: "serif", color: white });
  } else {
    text(g, "Sleep where", m, ty, { size: 92, face: "serif", color: white });
    text(g, "the road ends", m, ty + 92, { size: 92, face: "serif", color: white });
  }
  const mood = ["Sunrise 05:12", "Lake 17° today", "Sunset 21:48", "Northern lights tonight"][Math.min(3, Math.floor(day * 3.35))];
  const my = ty + (tall ? 80 : 124);
  text(g, mood, m + 22, my + 7, { size: tall ? 18 : 22, color: white });
  dot(g, m + 7, my, 6, along(["#ffb48a", "#ffe58a", "#ff8a5a", "#5dffb4"], day));

  // Cabins slide up once it is dark.
  if (up > 0) {
    const names = [["Shore cabin", "Sleeps 2", 0.55], ["Pine house", "Sleeps 4", 0.18], ["Boat house", "Sleeps 6", 0.36]] as const;
    const n = tall ? 1 : 3, cw = tall ? w - m * 2 : 350, ch = tall ? 270 : 232;
    for (let i = 0; i < n; i++) {
      const e = back(span(p, 0.64 + i * 0.05, 0.82 + i * 0.05)), x = m + i * (cw + 23), y = lerp(h + 30, h - ch - (tall ? 40 : 48), e);
      box(g, x, y, cw, ch, 20, white);
      g.save();
      g.beginPath();
      g.roundRect(x + 10, y + 10, cw - 20, ch - 88, 12);
      g.clip();
      const v = along(DAY.mid, names[i][2]), n2 = along(DAY.near, names[i][2]);
      g.fillStyle = v;
      g.fillRect(x, y, cw, ch);
      dot(g, x + cw * 0.7, y + 60, 20, along(DAY.low, names[i][2]));
      g.translate(x, y);
      ridge(g, cw, ch - 100, 90, i * 3.3 + 2, mix(v, n2, 0.45), ch);
      ridge(g, cw, ch - 80, 46, i * 2 + 5, n2, ch);
      g.restore();
      text(g, names[i][0], x + 20, y + ch - 42, { size: 24, face: "serif", color: "#16243a" });
      text(g, names[i][1], x + 20, y + ch - 17, { size: 17, color: "#5b6a80" });
      box(g, x + cw - 108, y + ch - 60, 90, 40, 20, "#16243a");
      text(g, "Pick", x + cw - 63, y + ch - 34, { size: 17, weight: 700, color: white, align: "center" });
    }
  }
};

/* ---------- Spice House: food you can almost smell ---------- */

type Dish = { name: [string, string]; note: string; price: number; bg: string; sauce: [string, string]; bits: string; kind: number };
const DISHES: Dish[] = [
  { name: ["Butter", "chicken"], note: "Tomato, cream, fenugreek", price: 14, bg: "#7d1d14", sauce: ["#ff9a3c", "#d6480f"], bits: "#f7b45c", kind: 0 },
  { name: ["Palak", "paneer"], note: "Spinach, garlic, fresh cheese", price: 12, bg: "#123f2b", sauce: ["#7fb341", "#2f6d22"], bits: "#fff3d6", kind: 1 },
  { name: ["Beetroot", "raita"], note: "Yoghurt, mint, roast cumin", price: 6, bg: "#5b123f", sauce: ["#ff8cc0", "#d13a86"], bits: "#a3195b", kind: 2 },
];

const plates = new Map<Dish, HTMLCanvasElement>();
/** The food itself is painted once per dish, then only turned. */
function plate(d: Dish) {
  let c = plates.get(d);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = c.height = 640;
  const g = c.getContext("2d")!, r = 318, t = 0;
  g.translate(320, 320);
  dot(g, 0, 0, r * 0.86, "#8d7550");
  for (let i = 0; i < 28; i++) {
    g.save();
    g.rotate((i / 28) * TAU);
    box(g, r * 0.91, -r * 0.012, r * 0.05, r * 0.024, r * 0.01, d.sauce[1]);
    g.restore();
  }
  const s = g.createRadialGradient(-r * 0.2, -r * 0.2, 0, 0, 0, r * 0.84);
  s.addColorStop(0, d.sauce[0]);
  s.addColorStop(1, d.sauce[1]);
  dot(g, 0, 0, r * 0.83, "#000");
  g.fillStyle = s;
  g.beginPath();
  g.arc(0, 0, r * 0.83, 0, TAU);
  g.fill();
  g.save();
  g.clip();
  // Oil and spice speckle.
  for (let i = 0; i < 60; i++) {
    const a = noise(i) * TAU, q = Math.sqrt(noise(i + 60)) * r * 0.8;
    g.globalAlpha = 0.35;
    dot(g, Math.cos(a) * q, Math.sin(a) * q, r * (0.006 + noise(i + 90) * 0.016), i % 3 ? d.sauce[1] : "#ffe2a0");
  }
  g.globalAlpha = 1;
  // Pieces.
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + 0.3, q = r * (0.16 + 0.17 * Math.sqrt(i));
    const px = Math.cos(a) * q, py = Math.sin(a) * q + Math.sin(t + i) * r * 0.004, z = r * (0.11 + noise(i + 7) * 0.05);
    g.save();
    g.translate(px, py);
    g.rotate(a * 1.7);
    g.shadowBlur = r * 0.05;
    g.shadowColor = "rgba(60,10,0,.5)";
    g.shadowOffsetY = r * 0.02;
    if (d.kind === 1) box(g, -z, -z, z * 2, z * 1.8, z * 0.25, d.bits);
    else if (d.kind === 2) dot(g, 0, 0, z * 0.75, d.bits);
    else {
      g.fillStyle = d.bits;
      g.beginPath();
      g.ellipse(0, 0, z * 1.25, z * 0.85, 0, 0, TAU);
      g.fill();
    }
    g.shadowColor = "transparent";
    g.globalAlpha = 0.35;
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.ellipse(-z * 0.3, -z * 0.3, z * 0.5, z * 0.2, -0.5, 0, TAU);
    g.fill();
    g.restore();
  }
  // A ribbon of cream.
  g.strokeStyle = "rgba(255,248,232,.92)";
  g.lineCap = "round";
  g.lineWidth = r * 0.034;
  g.beginPath();
  for (let i = 0; i <= 70; i++) {
    const a = i * 0.17, q = r * (0.05 + i * 0.0098);
    g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  g.stroke();
  g.restore();
  // Coriander leaves and a chilli.
  for (let i = 0; i < 7; i++) {
    const a = i * 0.93 + 2, q = r * (0.14 + noise(i + 3) * 0.32);
    g.save();
    g.translate(Math.cos(a) * q, Math.sin(a) * q);
    g.rotate(a * 3);
    for (let j = -1; j <= 1; j++) {
      g.fillStyle = j ? "#4fa83d" : "#6cc552";
      g.beginPath();
      g.ellipse(j * r * 0.035, -Math.abs(j) * r * -0.012, r * 0.03, r * 0.055, j * 0.7, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  g.strokeStyle = "#d9241b";
  g.lineWidth = r * 0.06;
  g.beginPath();
  g.arc(r * 0.24, r * 0.3, r * 0.26, 3.5, 4.9);
  g.stroke();
  g.strokeStyle = "#3d8a34";
  g.lineWidth = r * 0.035;
  g.beginPath();
  g.arc(r * 0.24, r * 0.3, r * 0.26, 4.95, 5.15);
  g.stroke();
  plates.set(d, c);
  return c;
}

function bowl(g: G, x: number, y: number, r: number, d: Dish, rot: number) {
  g.save();
  g.translate(x, y);
  const under = g.createRadialGradient(0, r * 0.14, r * 0.8, 0, r * 0.14, r * 1.22);
  under.addColorStop(0, "rgba(0,0,0,.42)");
  under.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = under;
  g.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.7);
  const rim = g.createLinearGradient(-r, -r, r, r);
  rim.addColorStop(0, "#fffaf0");
  rim.addColorStop(1, "#cbb895");
  g.fillStyle = rim;
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fill();
  g.rotate(rot);
  const s = (r * 640) / 318;
  g.drawImage(plate(d), -s / 2, -s / 2, s, s);
  g.restore();
}

const spice: Screen = (g, w, h, p, t) => {
  if (w < 600) return spicePhone(g, w, h, p, t);
  const f = Math.min(2.999, p * 3.15), i = Math.floor(f), swap = ease(span(f - i, 0.8, 1)), next = Math.min(2, i + 1);
  const d = DISHES[i], n = DISHES[next], sw = i === 2 ? 0 : swap;
  g.fillStyle = mix(d.bg, n.bg, sw);
  g.fillRect(0, 0, w, h);
  // Sun-ray pattern turning slowly behind the bowl.
  g.save();
  g.translate(668, 400);
  g.rotate(t * 0.04);
  g.fillStyle = "rgba(255,220,160,.07)";
  for (let k = 0; k < 18; k++) {
    g.rotate(TAU / 18);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(1000, -88);
    g.lineTo(1000, 88);
    g.fill();
  }
  g.restore();
  bowl(g, lerp(668, 1500, sw), 400, 262, d, p * 5 + t * 0.05);
  if (sw > 0) bowl(g, lerp(-320, 668, sw), 400, 262, n, p * 5 + t * 0.05);

  const cream = "#ffeccb";
  text(g, "Spice House", 48, 70, { size: 34, face: "script", color: "#ffb545" });
  text(g, "Table 7", 312, 68, { size: 20, color: cream });
  const show = (dish: Dish, a: number, y: number) => {
    g.globalAlpha = a;
    text(g, dish.name[0], 48, 330 + y, { size: 84, face: "script", color: cream });
    text(g, dish.name[1], 48, 422 + y, { size: 84, face: "script", color: cream });
    text(g, dish.note, 52, 478 + y, { size: 23, color: cream });
    g.globalAlpha = 1;
  };
  show(d, 1 - sw, -sw * 60);
  if (sw > 0.4) show(n, span(sw, 0.4, 1), (1 - sw) * 60);
  const added = Math.floor(f + 0.45), press = 1 - Math.abs(span(f - i, 0.45, 0.62) * 2 - 1);
  box(g, 50 + press * 3, 530 + press * 3, 272 - press * 6, 66 - press * 6, 33, "#ffb545");
  text(g, `Add to order`, 80, 571, { size: 23, weight: 800, color: "#3a0d06" });
  text(g, `$${d.price}`, 294, 571, { size: 23, weight: 800, color: "#3a0d06", align: "right" });
  DISHES.forEach((_, k) => box(g, 52 + k * 30, 664, k === (sw > 0.5 ? next : i) ? 24 : 10, 10, 5, k === (sw > 0.5 ? next : i) ? "#ffb545" : "rgba(255,236,203,.4)"));

  // The kitchen ticket prints longer with every dish.
  const lines = DISHES.slice(0, Math.min(3, added));
  const grow = 190 + lines.length * 74, tx = 926, ty = -10;
  softShadow(g, tx, ty, 230, grow, 4, 22, 0.4, "0,0,0");
  g.fillStyle = "#fffaf0";
  g.beginPath();
  g.moveTo(tx, ty);
  g.lineTo(tx + 230, ty);
  g.lineTo(tx + 230, ty + grow);
  for (let k = 0; k <= 11; k++) g.lineTo(tx + 230 - (k + 0.5) * (230 / 12), ty + grow + (k % 2 ? 0 : 12));
  g.lineTo(tx, ty + grow);
  g.fill();
  text(g, "Kitchen", tx + 22, ty + 66, { size: 27, weight: 800, color: "#2b140c", face: "wide" });
  text(g, "Table 7, just now", tx + 22, ty + 94, { size: 17, color: "#7a6252" });
  g.fillStyle = "#e4d6c2";
  g.fillRect(tx + 22, ty + 112, 186, 2);
  lines.forEach((l, k) => {
    text(g, `1 × ${l.name[0]}`, tx + 22, ty + 150 + k * 74, { size: 21, weight: 700, color: "#2b140c" });
    text(g, l.name[1], tx + 50, ty + 175 + k * 74, { size: 19, color: "#7a6252" });
  });
  text(g, lines.length ? `Total $${lines.reduce((a, l) => a + l.price, 0)}` : "Waiting for order", tx + 22, ty + grow - 24, { size: 20, weight: 800, color: "#c93a22" });
};

const spicePhone: Screen = (g, w, h, p, t) => {
  g.fillStyle = "#fff4e2";
  g.fillRect(0, 0, w, h);
  box(g, 0, -30, w, 178, 30, "#7d1d14");
  text(g, "Spice House", 24, 88, { size: 34, face: "script", color: "#ffb545" });
  text(g, "Table 7", w - 24, 86, { size: 18, color: "#ffeccb", align: "right" });
  text(g, "What are you hungry for?", 24, 122, { size: 17, color: "#ffeccb" });
  const got = [0.18, 0.36, 0.54].map((s) => p > s);
  DISHES.forEach((d, i) => {
    const y = 172 + i * 158, hit = 1 - Math.abs(span(p, 0.14 + i * 0.18, 0.24 + i * 0.18) * 2 - 1);
    softShadow(g, 18, y, w - 36, 142, 22, 10, 0.16, "120,50,10");
    box(g, 18, y, w - 36, 142, 22, got[i] ? "#ffe3b8" : "#ffffff");
    bowl(g, 88, y + 71, 56 + hit * 5, d, t * 0.1 + i);
    text(g, d.name.join(" "), 160, y + 48, { size: 22, weight: 800, color: "#2b140c" });
    text(g, d.note.split(",").slice(0, 2).join(","), 160, y + 74, { size: 15, color: "#7a6252" });
    text(g, `$${d.price}`, 160, y + 112, { size: 22, weight: 800, color: "#c93a22" });
    dot(g, w - 52, y + 104, 21 + hit * 5, got[i] ? "#2f8f3f" : "#c93a22");
    text(g, got[i] ? "1" : "+", w - 52, y + 112, { size: 23, weight: 800, color: "#ffffff", align: "center" });
  });
  const total = DISHES.reduce((a, d, i) => a + (got[i] ? d.price : 0), 0);
  const sent = ease(span(p, 0.68, 0.76));
  box(g, 18, h - 122, w - 36, 74, 24, "#c93a22");
  text(g, "Send to kitchen", 44, h - 77, { size: 21, weight: 800, color: "#ffffff" });
  text(g, `$${total}`, w - 44, h - 77, { size: 21, weight: 800, color: "#ffffff", align: "right" });
  if (sent > 0) {
    const y = lerp(h, 420, sent);
    box(g, 0, y, w, h - y + 40, 34, "#2b140c");
    text(g, "On the stove", w / 2, y + 268, { size: 40, face: "script", color: "#ffb545", align: "center" });
    text(g, "Ready in about 12 minutes", w / 2, y + 304, { size: 18, color: "#ffeccb", align: "center" });
    bowl(g, w / 2, y + 122, 86, DISHES[0], t * 0.7);
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = `rgba(255,236,203,${0.4 * sent})`;
      g.lineWidth = 5;
      g.beginPath();
      for (let k = 0; k < 20; k++) g.lineTo(w / 2 - 44 + i * 44 + Math.sin(k * 0.45 + t * 3 + i) * 6, y + 40 - k * 3.4);
      g.stroke();
    }
    box(g, 50, y + 334, w - 100, 10, 5, "#5a3a2c");
    box(g, 50, y + 334, (w - 100) * (0.15 + 0.85 * span(p, 0.74, 1)), 10, 5, "#ffb545");
  }
};

/* ---------- Marlow Clinic: a calm week ---------- */

const DOCS = [
  { name: "Dr. Marlow", role: "Family doctor", fill: "#0c7569", soft: "#bfe9df", hair: "#4a2c1d", skin: "#e9b48f" },
  { name: "Dr. Osei", role: "Children", fill: "#d9583b", soft: "#ffd9cc", hair: "#1d1614", skin: "#8a5a3c" },
  { name: "Dr. Lindqvist", role: "Skin", fill: "#b8860b", soft: "#ffeab0", hair: "#d9a94f", skin: "#f3cbb0" },
];
// day, start (half hours after 9:00), length, doctor, patient
const VISITS: [number, number, number, number, string][] = [
  [0, 0, 2, 0, "Ines R."], [0, 3, 2, 1, "Theo B."], [0, 6, 3, 2, "Maya K."], [1, 1, 2, 2, "Jonah P."], [1, 8, 2, 1, "Lucia V."],
  [2, 0, 3, 1, "Sami H."], [2, 4, 2, 0, "Elif T."], [2, 7, 2, 2, "Noor A."], [3, 1, 2, 0, "Ben W."], [3, 8, 2, 1, "Zoe M."],
  [4, 0, 2, 2, "Omar D."], [4, 3, 3, 0, "Freya S."], [4, 7, 3, 1, "Leo C."],
];

function face(g: G, x: number, y: number, r: number, d: (typeof DOCS)[number]) {
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.clip();
  g.fillStyle = d.soft;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  dot(g, x, y - r * 0.16, r * 0.52, d.hair);
  box(g, x - r * 0.16, y + r * 0.1, r * 0.32, r * 0.6, 4, d.skin);
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.ellipse(x, y + r * 1.05, r * 0.78, r * 0.55, 0, 0, TAU);
  g.fill();
  g.fillStyle = d.skin;
  g.beginPath();
  g.ellipse(x, y + r * 0.02, r * 0.36, r * 0.43, 0, 0, TAU);
  g.fill();
  g.fillStyle = d.hair;
  g.beginPath();
  g.ellipse(x - r * 0.05, y - r * 0.36, r * 0.42, r * 0.2, -0.15, 0, TAU);
  g.fill();
  g.restore();
}

function tick(g: G, x: number, y: number, s: number, color: string, k = 1) {
  g.strokeStyle = color;
  g.lineWidth = s * 0.26;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  g.moveTo(x - s * 0.5, y);
  const a = span(k, 0, 0.4), b = span(k, 0.4, 1);
  g.lineTo(x - s * 0.5 + s * 0.35 * a, y + s * 0.35 * a);
  if (b > 0) g.lineTo(x - s * 0.15 + s * 0.7 * b, y + s * 0.35 - s * 0.75 * b);
  g.stroke();
}

const marlow: Screen = (g, w, h, p, t) => {
  if (w < 600) return marlowPhone(g, w, h, p, t);
  g.fillStyle = "#f1f8f6";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#083f39";
  g.fillRect(0, 0, 268, h);
  box(g, 30, 34, 38, 38, 11, "#a4ecd9");
  box(g, 45, 42, 8, 22, 2, "#083f39");
  box(g, 38, 49, 22, 8, 2, "#083f39");
  text(g, "Marlow", 80, 61, { size: 26, weight: 800, color: "#ffffff", face: "wide" });
  DOCS.forEach((d, i) => {
    const y = 128 + i * 92;
    box(g, 18, y, 232, 78, 18, i === 0 ? "#125b52" : "#0b4d45");
    face(g, 58, y + 39, 26, d);
    text(g, d.name, 96, y + 35, { size: 18, weight: 700, color: "#ffffff" });
    text(g, d.role, 96, y + 58, { size: 16, weight: 500, color: "#a9d3ca" });
    dot(g, 230, y + 20, 6, d.fill === "#0c7569" ? "#5fe0c0" : d.fill);
  });
  const booked = VISITS.filter((_, i) => p > 0.03 + i * 0.028).length;
  text(g, String(booked), 32, 540, { size: 84, weight: 800, color: "#a4ecd9", face: "wide" });
  text(g, "visits booked", 34, 574, { size: 19, color: "#ffffff" });
  text(g, "this week", 34, 598, { size: 19, color: "#ffffff" });
  const free = 1 - booked / 22;
  box(g, 34, 626, 200, 12, 6, "#0b5a50");
  box(g, 34, 626, 200 * (1 - free), 12, 6, "#a4ecd9");

  text(g, "12 to 16 May", 304, 66, { size: 32, weight: 800, color: "#083f39", face: "wide" });
  box(g, 1010, 34, 150, 46, 23, "#0c7569");
  text(g, "New visit", 1085, 64, { size: 19, weight: 700, color: "#ffffff", align: "center" });
  const X = 366, Y = 142, CW = 160, RH = 52;
  ["Mon 12", "Tue 13", "Wed 14", "Thu 15", "Fri 16"].forEach((d, i) =>
    text(g, d, X + i * CW + 8, 124, { size: 19, weight: 700, color: "#3d6b64" }));
  for (let r = 0; r <= 11; r++) {
    g.fillStyle = r % 2 ? "#e6f1ee" : "#d3e5e0";
    g.fillRect(X, Y + r * RH, CW * 5, 1.5);
    if (r % 2 === 0 && r < 11) text(g, `${9 + r / 2}:00`, X - 14, Y + r * RH + 7, { size: 16, weight: 600, color: "#6a8f88", align: "right" });
  }
  const visit = (x: number, y: number, len: number, doc: number, name: string, k: number, lift = 0) => {
    const d = DOCS[doc], bw = CW - 12, bh = len * RH - 7;
    g.save();
    g.translate(x + bw / 2, y + bh / 2);
    g.scale(k, k);
    g.rotate(lift * 0.045);
    if (lift > 0) softShadow(g, -bw / 2, -bh / 2, bw, bh, 12, 22 * lift, 0.4, "8,63,57");
    box(g, -bw / 2, -bh / 2, bw, bh, 12, d.soft);
    box(g, -bw / 2, -bh / 2, 7, bh, 4, d.fill);
    text(g, name, -bw / 2 + 20, -bh / 2 + 32, { size: 19, weight: 700, color: "#0d2f2b" });
    text(g, d.role, -bw / 2 + 20, -bh / 2 + 56, { size: 15, weight: 500, color: "#3d5b56" });
    g.restore();
  };
  VISITS.forEach(([d, s, l, doc, name], i) => {
    const k = span(p, 0.03 + i * 0.028, 0.1 + i * 0.028);
    if (k > 0) visit(X + d * CW + 6, Y + s * RH + 3, l, doc, name, back(k));
  });
  // One visit is picked up and moved.
  const grab = ease(span(p, 0.5, 0.56)), go = ease(span(p, 0.56, 0.72)), drop = ease(span(p, 0.72, 0.77));
  const from = { x: X + CW + 6, y: Y + 4 * RH + 3 }, to = { x: X + 3 * CW + 6, y: Y + 4 * RH + 3 };
  const seen = span(p, 0.4, 0.46);
  if (grab > 0) {
    g.setLineDash([8, 7]);
    g.strokeStyle = "#0c7569";
    g.lineWidth = 2.5;
    g.beginPath();
    g.roundRect(to.x, to.y, CW - 12, 2 * RH - 7, 12);
    g.stroke();
    g.setLineDash([]);
  }
  const vx = lerp(from.x, to.x, go), vy = lerp(from.y, to.y, go) - Math.sin(go * Math.PI) * 40;
  if (seen > 0) visit(vx, vy, 2, 0, "Amara N.", back(seen), grab - drop);
  if (p > 0.44) {
    const inn = ease(span(p, 0.44, 0.52));
    pointer(g, lerp(1130, vx + 96, inn), lerp(740, vy + 60, inn), grab - drop);
  }
  const toast = back(span(p, 0.8, 0.88));
  if (p > 0.8) {
    const y = lerp(h + 20, h - 104, toast);
    softShadow(g, 646, y, 516, 74, 22, 22, 0.35, "8,63,57");
    box(g, 646, y, 516, 74, 22, "#083f39");
    dot(g, 686, y + 37, 19, "#5fe0c0");
    tick(g, 686, y + 37, 17, "#083f39", span(p, 0.84, 0.92));
    text(g, "Amara got a message: Thursday, 11:00", 720, y + 44, { size: 21, weight: 700, color: "#ffffff" });
  }
};

const marlowPhone: Screen = (g, w, h, p) => {
  g.fillStyle = "#f1f8f6";
  g.fillRect(0, 0, w, h);
  text(g, "Pick a time", 26, 98, { size: 34, weight: 800, color: "#083f39", face: "wide" });
  box(g, 22, 124, w - 44, 96, 22, "#ffffff");
  face(g, 72, 172, 32, DOCS[0]);
  text(g, "Dr. Marlow", 120, 166, { size: 21, weight: 800, color: "#083f39" });
  text(g, "Check-up, 30 minutes", 120, 191, { size: 16, weight: 500, color: "#4d736c" });
  ["Mon", "Tue", "Wed", "Thu", "Fri"].forEach((d, i) => {
    const on = i === (p > 0.2 ? 3 : 1);
    box(g, 22 + i * 73, 244, 64, 84, 18, on ? "#0c7569" : "#ffffff");
    text(g, d, 54 + i * 73, 276, { size: 16, color: on ? "#a4ecd9" : "#4d736c", align: "center" });
    text(g, String(12 + i), 54 + i * 73, 308, { size: 24, weight: 800, color: on ? "#ffffff" : "#083f39", align: "center" });
  });
  ["9:00", "9:30", "10:00", "11:00", "11:30", "13:00", "14:00", "14:30", "15:30"].forEach((s, i) => {
    const x = 22 + (i % 3) * 122, y = 356 + Math.floor(i / 3) * 76, on = i === 3 && p > 0.38, gone = [1, 5, 6].includes(i);
    box(g, x, y, 112, 62, 18, on ? "#0c7569" : gone ? "#e3efec" : "#ffffff");
    text(g, s, x + 56, y + 39, { size: 20, weight: 700, color: on ? "#ffffff" : gone ? "#9bb7b1" : "#083f39", align: "center" });
  });
  const press = 1 - Math.abs(span(p, 0.52, 0.6) * 2 - 1);
  box(g, 22 + press * 5, h - 170 + press * 3, w - 44 - press * 10, 70 - press * 6, 24, p > 0.38 ? "#d9583b" : "#b9cfca");
  text(g, "Book Thursday 11:00", w / 2, h - 127, { size: 21, weight: 800, color: "#ffffff", align: "center" });
  const ok = ease(span(p, 0.62, 0.74));
  if (ok > 0) {
    g.save();
    g.beginPath();
    g.arc(w / 2, h - 135, ok * h * 1.1, 0, TAU);
    g.clip();
    g.fillStyle = "#0c7569";
    g.fillRect(0, 0, w, h);
    const k = back(span(p, 0.7, 0.82));
    dot(g, w / 2, 320, 78 * k, "#a4ecd9");
    tick(g, w / 2, 322, 66, "#083f39", span(p, 0.76, 0.88));
    text(g, "You’re booked", w / 2, 468, { size: 36, weight: 800, color: "#ffffff", align: "center", face: "wide" });
    text(g, "Thursday 15 May, 11:00", w / 2, 510, { size: 20, color: "#d3f5ec", align: "center" });
    text(g, "We’ll remind you the day before.", w / 2, 540, { size: 17, weight: 500, color: "#d3f5ec", align: "center" });
    g.restore();
  }
};

/* ---------- Wobble: crooked vases, loud colours ---------- */

export const GLAZES = [
  { name: "Tomato", bg: "#ffb9a3", ink: "#5c1206", a: "#ff6a45", b: "#b8280c", drip: "#ffe9d6" },
  { name: "Lagoon", bg: "#a9e3df", ink: "#06403f", a: "#20a7a4", b: "#066063", drip: "#fff3b8" },
  { name: "Butter", bg: "#ffe28a", ink: "#573b00", a: "#ffc928", b: "#cf8a00", drip: "#ff7d9c" },
  { name: "Plum jam", bg: "#f5b5d3", ink: "#4e0a34", a: "#b32a73", b: "#5f0c3d", drip: "#9fe8d2" },
];
const SHAPES = [
  [0.42, 0.66, 0.8, 0.78, 0.6, 0.36, 0.26, 0.28, 0.4],
  [0.5, 0.54, 0.4, 0.62, 0.72, 0.5, 0.34, 0.5, 0.56],
  [0.36, 0.44, 0.62, 0.84, 0.9, 0.72, 0.3, 0.22, 0.34],
  [0.6, 0.76, 0.56, 0.44, 0.58, 0.66, 0.46, 0.3, 0.46],
];
/** Radius of the vase at height v (0 bottom, 1 top). */
export function vaseAt(shape: number, v: number) {
  const s0 = Math.floor(shape) % 4, s1 = (s0 + 1) % 4, m = shape - Math.floor(shape);
  const f = clamp(v) * 8, i = Math.min(7, Math.floor(f)), k = f - i;
  // Catmull-Rom curve through the listed radii.
  const at = (s: number[]) => {
    const a = s[Math.max(0, i - 1)], b = s[i], c = s[i + 1], d = s[Math.min(8, i + 2)];
    return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)));
  };
  return lerp(at(SHAPES[s0]), at(SHAPES[s1]), m);
}

function vase(g: G, x: number, y: number, h: number, shape: number, c: { a: string; b: string; drip: string }, lean: number) {
  const n = 48, r = h * 0.36;
  const mid = (v: number) => x + Math.sin(v * 3 + 0.4) * lean * h * 0.09 * v * 2;
  const outline = () => {
    g.beginPath();
    for (let i = 0; i <= n; i++) g.lineTo(mid(i / n) + vaseAt(shape, i / n) * r, y - (i / n) * h);
    for (let i = n; i >= 0; i--) g.lineTo(mid(i / n) - vaseAt(shape, i / n) * r, y - (i / n) * h);
    g.closePath();
  };
  g.globalAlpha = 0.22;
  g.fillStyle = "#000000";
  g.beginPath();
  g.ellipse(x + h * 0.08, y, h * 0.36, h * 0.045, 0, 0, TAU);
  g.fill();
  g.globalAlpha = 1;
  g.save();
  outline();
  const s = g.createLinearGradient(x - r, 0, x + r, 0);
  s.addColorStop(0, mix(c.a, c.b, 0.55));
  s.addColorStop(0.3, c.a);
  s.addColorStop(0.62, mix(c.a, c.b, 0.35));
  s.addColorStop(1, c.b);
  g.fillStyle = s;
  g.fill();
  g.clip();
  // Glaze running down from the lip.
  const dr = g.createLinearGradient(x - r, 0, x + r, 0);
  dr.addColorStop(0, mix(c.drip, "#000000", 0.12));
  dr.addColorStop(0.35, c.drip);
  dr.addColorStop(1, mix(c.drip, "#000000", 0.3));
  g.fillStyle = dr;
  g.beginPath();
  g.moveTo(x - h, y - h * 1.1);
  for (let i = 0; i <= 60; i++) {
    const q = i / 60, wob = Math.pow(Math.abs(Math.sin(q * 19 + shape * 1.3)), 3);
    g.lineTo(x - r * 1.2 + q * r * 2.4, y - h * (0.8 - wob * (0.1 + 0.2 * noise(Math.floor((q * 19 + shape * 1.3) / Math.PI) + 4))));
  }
  g.lineTo(x + h, y - h * 1.1);
  g.fill();
  g.globalAlpha = 0.5;
  g.strokeStyle = "#ffffff";
  g.lineCap = "round";
  g.lineWidth = h * 0.024;
  g.beginPath();
  for (let i = 8; i <= 38; i++) g.lineTo(mid(i / n) - vaseAt(shape, i / n) * r * 0.68, y - (i / n) * h);
  g.stroke();
  g.restore();
  g.fillStyle = mix(c.b, "#000000", 0.35);
  g.beginPath();
  g.ellipse(mid(1), y - h, vaseAt(shape, 1) * r * 0.93, h * 0.026, 0, 0, TAU);
  g.fill();
}

function stem(g: G, x: number, y: number, h: number, sway: number, c: string, kind: number) {
  const tx = x + sway, ty = y - h;
  g.strokeStyle = "#3c7a43";
  g.lineWidth = 6;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x, y - h * 0.6, tx, ty);
  g.stroke();
  if (kind) for (let i = 0; i < 8; i++) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(tx + Math.cos(i * 0.785) * 24, ty + Math.sin(i * 0.785) * 24, 20, 12, i * 0.785, 0, TAU);
    g.fill();
  }
  dot(g, tx, ty, kind ? 15 : 24, kind ? "#ffcf3d" : c);
}

/** Which glaze shows at p, as a position between list entries. */
export const glazeAt = (p: number) => {
  const f = clamp(p * 1.05) * 3.4;
  return Math.min(3, Math.floor(f) + ease(span(f % 1, 0.62, 1)));
};

const wobble: Screen = (g, w, h, p, t) => {
  const f = glazeAt(p), i = Math.min(2, Math.floor(f)), k = f - i, A = GLAZES[i], B = GLAZES[i + 1];
  const c = { bg: mix(A.bg, B.bg, k), ink: mix(A.ink, B.ink, k), a: mix(A.a, B.a, k), b: mix(A.b, B.b, k), drip: mix(A.drip, B.drip, k) };
  const tall = w < 600, cx = tall ? w / 2 : 600, base = tall ? 590 : 664, H = tall ? 300 : 430;
  g.fillStyle = c.bg;
  g.fillRect(0, 0, w, h);
  // Oversized name behind the vase.
  g.save();
  g.globalAlpha = 0.95;
  g.translate(w / 2, tall ? 330 : 596);
  text(g, "WOBBLE", 0, 0, { size: 100, weight: 900, face: "narrow", color: c.a, align: "center" });
  const tw = g.measureText("WOBBLE").width;
  g.restore();
  g.fillStyle = c.bg;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, tall ? 350 : 604);
  g.scale((w * (tall ? 0.94 : 0.965)) / tw, tall ? 3.1 : 7.1);
  text(g, "WOBBLE", 0, 0, { size: 100, weight: 900, face: "narrow", color: mix(c.bg, c.a, 0.42), align: "center" });
  g.restore();
  g.fillStyle = mix(c.bg, c.b, 0.2);
  g.fillRect(0, base - (tall ? 24 : 30), w, h);

  const sway = Math.sin(t * 1.1) * 8, top = base - H;
  stem(g, cx - 8, top + 12, tall ? 90 : 128, -60 + sway, c.drip, 1);
  stem(g, cx + 4, top + 12, tall ? 120 : 168, 18 + sway * 1.3, mix(c.a, "#ffffff", 0.35), 0);
  stem(g, cx + 14, top + 12, tall ? 80 : 108, 78 + sway, c.a, 1);
  vase(g, cx, base, H, f, c, Math.sin(t * 0.9) * 0.25 + Math.sin(k * Math.PI) * 0.9);

  const m = tall ? 24 : 48;
  text(g, "Wobble", m, tall ? 62 : 66, { size: 28, weight: 900, face: "wide", color: c.ink });
  if (!tall) ["Vases", "Lamps", "Seconds"].forEach((s, j) => text(g, s, 230 + j * 96, 64, { size: 19, color: c.ink }));
  const inBag = p > 0.86 ? 1 : 0;
  box(g, w - m - 98, tall ? 34 : 34, 98, 46, 23, c.ink);
  text(g, `Bag ${inBag}`, w - m - 49, 64, { size: 19, weight: 700, color: c.bg, align: "center" });
  const glaze = k > 0.5 ? B : A;
  if (tall) {
    text(g, `Wonky no. 4, ${glaze.name}`, m, 636, { size: 22, weight: 800, color: c.ink });
    text(g, "$68", w - m, 636, { size: 22, weight: 800, color: c.ink, align: "right" });
    box(g, m, h - 118, w - m * 2, 66, 33, c.ink);
    text(g, "Add to bag", w / 2, h - 77, { size: 21, weight: 800, color: c.bg, align: "center" });
    GLAZES.forEach((z, j) => dot(g, m + 14 + j * 40, 668, 13, z.a));
    return;
  }
  text(g, "Wonky no. 4", m, 596, { size: 34, weight: 800, face: "wide", color: c.ink });
  text(g, "Stoneware, leans a little", m, 630, { size: 20, color: c.ink });
  text(g, "$68", m, 690, { size: 40, weight: 800, face: "wide", color: c.ink });
  GLAZES.forEach((z, j) => {
    const near = 1 - Math.min(1, Math.abs(f - j)), x = 884 + j * 74;
    if (near > 0) {
      g.strokeStyle = c.ink;
      g.lineWidth = 4 * near;
      g.beginPath();
      g.arc(x, 580, 31, 0, TAU);
      g.stroke();
    }
    dot(g, x, 580, 22, z.a);
  });
  text(g, glaze.name, 1137, 536, { size: 21, weight: 700, color: c.ink, align: "right" });
  const press = 1 - Math.abs(span(p, 0.82, 0.9) * 2 - 1);
  box(g, 862 + press * 4, 640 + press * 3, 290 - press * 8, 70 - press * 6, 35, c.ink);
  text(g, inBag ? "In your bag" : "Add to bag", 1007, 683, { size: 23, weight: 800, color: c.bg, align: "center" });
  const px = p > 0.78 ? lerp(884 + f * 74, 1096, ease(span(p, 0.78, 0.84))) : 884 + f * 74;
  pointer(g, px + 4, p > 0.78 ? lerp(588, 676, ease(span(p, 0.78, 0.84))) : 588, press);
};

/* ---------- Tidewater: ships on a live map ---------- */

const PORTS: [string, number, number][] = [
  ["Bergen", 470, 150], ["Aarhus", 640, 290], ["Hull", 330, 390], ["Gdansk", 850, 330], ["Rotterdam", 480, 560], ["Tallinn", 1010, 130],
];
const ROUTES: [number, number, number, boolean][] = [
  [0, 2, 60, false], [2, 1, -110, false], [1, 3, 60, false], [3, 5, 70, true], [4, 0, -60, false], [4, 2, -50, false], [1, 5, -90, false],
];
const LAND = [
  [[-20, 180], [90, 210], [170, 300], [230, 360], [300, 392], [280, 470], [210, 520], [250, 610], [180, 700], [60, 780], [-20, 780]],
  [[420, -20], [430, 90], [462, 140], [520, 190], [600, 170], [660, 90], [740, 150], [800, 60], [860, -20]],
  [[600, 250], [650, 230], [680, 300], [650, 370], [690, 420], [850, 350], [980, 372], [1080, 300], [1220, 320], [1220, 780], [330, 780], [440, 640], [470, 570], [540, 500], [610, 430], [590, 340]],
  [[960, -20], [980, 80], [1020, 126], [1120, 150], [1220, 130], [1220, -20]],
];

/** Land outline with its corners rounded off. */
function coast(g: G, l: number[][]) {
  g.beginPath();
  l.forEach(([x, y], i) => {
    const [nx, ny] = l[(i + 1) % l.length], mx = (x + nx) / 2, my = (y + ny) / 2;
    if (i) g.quadraticCurveTo(x, y, mx, my);
    else g.moveTo(mx, my);
  });
  g.quadraticCurveTo(l[0][0], l[0][1], (l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2);
  g.closePath();
}

const curve = (r: (typeof ROUTES)[number], k: number) => {
  const [, ax, ay] = PORTS[r[0]], [, bx, by] = PORTS[r[1]];
  const mx = (ax + bx) / 2 - ((by - ay) / 300) * r[2], my = (ay + by) / 2 + ((bx - ax) / 300) * r[2], q = 1 - k;
  return [q * q * ax + 2 * q * k * mx + k * k * bx, q * q * ay + 2 * q * k * my + k * k * by];
};

const tidewater: Screen = (g, w, h, p, t) => {
  g.fillStyle = "#0b3440";
  g.fillRect(0, 0, w, h);
  g.save();
  // Depth lines around every coast, then the land itself.
  g.lineJoin = "round";
  for (const [width, col] of [[92, "#0d3a47"], [56, "#104350"], [26, "#144d5b"]] as const)
    LAND.forEach((l) => {
      coast(g, l);
      g.lineWidth = width;
      g.strokeStyle = col;
      g.stroke();
    });
  LAND.forEach((l) => {
    coast(g, l);
    g.lineWidth = 10;
    g.strokeStyle = g.fillStyle = "#e9dcc0";
    g.stroke();
    g.fill();
  });
  const drawn = ease(span(p, 0.02, 0.3));
  ROUTES.forEach((r, i) => {
    const late = r[3] && p > 0.52;
    g.strokeStyle = late ? "#ff7a59" : "rgba(190,235,240,.65)";
    g.lineWidth = late ? 4.5 : 3;
    g.setLineDash([4, 10]);
    g.lineDashOffset = -t * 14;
    g.beginPath();
    for (let k = 0; k <= 40 * drawn; k++) g.lineTo(...(curve(r, k / 40) as [number, number]));
    g.stroke();
    g.setLineDash([]);
    if (drawn < 1) return;
    for (let s = 0; s < 2; s++) {
      const k = (p * 1.3 + t * 0.012 + i * 0.31 + s * 0.5) % 1, [x, y] = curve(r, k), [x2, y2] = curve(r, k + 0.01);
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(y2 - y, x2 - x));
      g.fillStyle = "rgba(255,255,255,.25)";
      g.beginPath();
      g.moveTo(-6, 0);
      g.lineTo(-46, -9);
      g.lineTo(-46, 9);
      g.fill();
      g.fillStyle = late ? "#ff7a59" : "#ffffff";
      g.beginPath();
      g.moveTo(20, 0);
      g.quadraticCurveTo(10, -9, -14, -8);
      g.lineTo(-14, 8);
      g.quadraticCurveTo(10, 9, 20, 0);
      g.fill();
      box(g, -9, -4.5, 6, 9, 1, "#ffb545");
      box(g, -1, -4.5, 6, 9, 1, "#1b8ea3");
      g.restore();
    }
  });
  PORTS.forEach(([name, x, y]) => {
    dot(g, x, y, 11, "#0b3440");
    dot(g, x, y, 6.5, "#ffb545");
    g.font = `700 19px ${sans}`;
    const tw = g.measureText(name).width;
    box(g, x + 16, y - 16, tw + 20, 32, 9, "#0b3440");
    text(g, name, x + 26, y + 7, { size: 19, weight: 700, color: "#ffffff" });
  });
  g.restore();

  // Panels float over the map.
  const panel = (x: number, y: number, pw: number, ph: number, k: number) => {
    g.save();
    g.globalAlpha = clamp(k * 1.6);
    g.translate(0, (1 - back(k)) * 40);
    softShadow(g, x, y, pw, ph, 22, 22, 0.42, "3,20,26");
    box(g, x, y, pw, ph, 22, "#fffdf6");
  };
  const ink = "#0b3440", soft = "#55707a";
  panel(34, 34, 300, 74, 1);
  dot(g, 72, 71, 17, ink);
  g.fillStyle = "#ffb545";
  g.beginPath();
  g.moveTo(60, 72);
  g.quadraticCurveTo(66, 62, 72, 72);
  g.quadraticCurveTo(78, 82, 84, 72);
  g.lineTo(84, 78);
  g.quadraticCurveTo(78, 88, 72, 78);
  g.quadraticCurveTo(66, 68, 60, 78);
  g.fill();
  text(g, "Tidewater", 102, 81, { size: 27, weight: 800, face: "wide", color: ink });
  g.restore();

  panel(34, 474, 330, 242, span(p, 0.12, 0.26));
  text(g, "Containers moved", 60, 514, { size: 19, weight: 700, color: ink });
  const loads = [52, 61, 48, 70, 66, 82, 91], rise = span(p, 0.2, 0.46);
  text(g, Math.round(4180 * ease(rise) + 520).toLocaleString("en-US"), 60, 560, { size: 38, weight: 800, face: "wide", color: ink });
  loads.forEach((v, i) => {
    const bh = v * 1.0 * back(span(rise, i * 0.08, 0.5 + i * 0.08));
    box(g, 60 + i * 40, 676 - bh, 30, bh, 5, i === 6 ? "#e8593a" : "#1b8ea3");
    text(g, "MTWTFSS"[i], 75 + i * 40, 700, { size: 15, weight: 600, color: soft, align: "center" });
  });
  g.restore();

  panel(846, 440, 320, 276, span(p, 0.26, 0.4));
  text(g, "Arriving today", 872, 482, { size: 19, weight: 700, color: ink });
  ([["Fjordline", "Bergen", "14:20"], ["Sea Otter", "Hull", "15:05"], ["Old Marit", "Tallinn", "16:40"]] as const).forEach(([ship, port, at], i) => {
    const y = 502 + i * 68, late = i === 2 && p > 0.52;
    box(g, 862, y, 288, 60, 14, late ? "#ffe0d6" : "#f0f3ec");
    text(g, ship, 880, y + 27, { size: 19, weight: 700, color: ink });
    text(g, port, 880, y + 48, { size: 16, weight: 500, color: soft });
    text(g, late ? "18:10" : at, 1134, y + 37, { size: 21, weight: 800, color: late ? "#b8341a" : ink, align: "right" });
  });
  g.restore();
  if (p > 0.55) {
    panel(690, 34, 476, 78, span(p, 0.55, 0.64));
    dot(g, 730, 73, 9 + Math.sin(t * 4) * 2, "#e8593a");
    text(g, "Old Marit is 90 min late.", 754, 80, { size: 20, weight: 700, color: ink });
    const done = p > 0.8, press = 1 - Math.abs(span(p, 0.76, 0.84) * 2 - 1);
    box(g, 1006 + press * 3, 50 + press * 3, 144 - press * 6, 46 - press * 6, 23, done ? "#1b7f4b" : ink);
    text(g, done ? "Dock moved" : "Move dock", 1078, 80, { size: 18, weight: 700, color: "#ffffff", align: "center" });
    g.restore();
    if (p > 0.66) {
      const k = ease(span(p, 0.66, 0.76));
      pointer(g, lerp(900, 1096, k), lerp(330, 82, k), press);
    }
  }
};

/* ---------- Swarm: dots that change shape ---------- */

export const SWARM = 2000;
/** Where dot i sits in shape s: 0 globe, 1 knot, 2 waves, 3 heart. Roughly within -1..1. */
export function swarmPoint(s: number, i: number, t: number): [number, number, number] {
  const q = (i + 0.5) / SWARM;
  if (s === 0) {
    const y = 1 - 2 * q, r = Math.sqrt(1 - y * y), a = i * 2.39996, b = 1 + 0.07 * Math.sin(a * 0 + y * 9 + t * 2);
    return [Math.cos(a) * r * b, y * b, Math.sin(a) * r * b];
  }
  if (s === 1) {
    const a = q * TAU * 2, b = i * 2.39996, r = 0.62 + 0.24 * Math.cos(1.5 * a), tube = 0.17;
    return [Math.cos(a) * (r + tube * Math.cos(b)), Math.sin(a) * (r + tube * Math.cos(b)), 0.34 * Math.sin(1.5 * a) + tube * Math.sin(b)];
  }
  if (s === 2) {
    const n = 45, x = (i % n) / (n - 1) * 2 - 1, z = Math.floor(i / n) / (SWARM / n - 1) * 2 - 1;
    return [x * 1.25, 0.2 * Math.sin(x * 5 + t * 1.8) + 0.16 * Math.cos(z * 4.4 + t * 1.3), z * 1.25];
  }
  const a = q * TAU * 25, v = q * 2 - 1, r = Math.sqrt(1 - v * v);
  const hx = 0.95 * Math.pow(Math.sin(a), 3), hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16;
  const beat = 1 + 0.05 * Math.max(0, Math.sin(t * 4));
  return [hx * r * beat, (hy * r + 0.08) * beat, v * 0.42 * beat];
}
const SWARM_COLORS = ["#ffd02e", "#ff6a55", "#7fd8ff", "#ff8fc0"];
export const swarmMix = (p: number, i: number) => {
  const f = clamp(p) * 3.6, s = Math.min(3, Math.floor(f)), n = Math.min(3, s + 1);
  return { s, n, k: ease(span(f - s, 0.55 + 0.2 * ((i * 0.618) % 1), 0.8 + 0.2 * ((i * 0.618) % 1))) };
};
export const swarmColor = (p: number) => {
  const { s, n, k } = swarmMix(p, 0);
  return mix(SWARM_COLORS[s], SWARM_COLORS[n], k);
};

const swarm: Screen = (g, w, h, p, t) => {
  g.fillStyle = "#14151c";
  g.fillRect(0, 0, w, h);
  const cx = w * 0.62, cy = h * 0.52, R = Math.min(w, h) * 0.4, col = swarmColor(p);
  const glow = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.7);
  glow.addColorStop(0, col + "2e");
  glow.addColorStop(1, col + "00");
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);
  const ry = t * 0.35 + p * 5, rx = 0.32, cr = Math.cos(ry), sr = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
  g.fillStyle = col;
  for (let i = 0; i < SWARM; i++) {
    const { s, n, k } = swarmMix(p, i);
    let [x, y, z] = swarmPoint(s, i, t);
    if (k > 0) {
      const b = swarmPoint(n, i, t), burst = 1 + Math.sin(k * Math.PI) * 0.55 * noise(i);
      x = lerp(x, b[0], k) * burst;
      y = lerp(y, b[1], k) * burst;
      z = lerp(z, b[2], k) * burst;
    }
    // Heart and knot read best from the front, so they only sway.
    const X = x * cr + z * sr, Z = z * cr - x * sr, Y = y * cX - Z * sX, ZZ = Z * cX + y * sX, d = 3.1 / (3.1 - ZZ);
    const r = Math.max(0.6, (1.3 + ZZ * 1.2) * 1.9 * d);
    g.globalAlpha = clamp(0.35 + (ZZ + 1) * 0.36);
    g.fillRect(cx + X * R * d - r / 2, cy - Y * R * d - r / 2, r, r);
  }
  g.globalAlpha = 1;
  const word = ["Globe", "Knot", "Tide", "Heart"], f = swarmMix(p, 0), now = f.k > 0.5 ? f.n : f.s;
  text(g, "Swarm", 52, 70, { size: 28, weight: 800, face: "wide", color: "#ffffff" });
  word.forEach((s, i) => text(g, s, 52, h - 250 + i * 60, { size: 50, weight: 800, face: "wide", color: i === now ? col : "#4a4c5c" }));
};

export const screens: Record<RoomId, Screen> = { web: norrvik, food: spice, clinic: marlow, store: wobble, data: tidewater, motion: swarm };

/** Draws a sample at any pixel size, filling the canvas. */
export function paint(id: RoomId, canvas: HTMLCanvasElement, p: number, t: number, phone = false) {
  const g = canvas.getContext("2d");
  if (!g) return;
  const d = phone ? PHONE : WIDE;
  g.setTransform(canvas.width / d.w, 0, 0, canvas.height / d.h, 0, 0);
  screens[id](g, d.w, d.h, p, t);
}

/** A sample inside a small window frame, for the corridor walls. */
export function paintWindow(id: RoomId, name: string, w: number, h: number, p: number) {
  const inner = document.createElement("canvas"), bar = Math.round(h * 0.085);
  inner.width = w;
  inner.height = Math.round((w * WIDE.h) / WIDE.w);
  paint(id, inner, p, 1.3);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbfaf5";
  g.fillRect(0, 0, w, h);
  g.drawImage(inner, 0, bar);
  ["#ff5c4d", "#ffd02e", "#2fae66"].forEach((col, i) => dot(g, bar * (0.6 + i * 0.55), bar / 2, bar * 0.17, col));
  text(g, name, w / 2, bar * 0.68, { size: bar * 0.5, weight: 700, color: "#23242e", align: "center" });
  return c;
}
