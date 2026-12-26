"use client";

import { useEffect, useRef } from "react";

type Pt = { x: number; y: number; z: number; ox: number; oy: number; oz: number };

// Point on a (2,3) torus knot.
const knot = (t: number) => [
  (2 + Math.cos(3 * t)) * Math.cos(2 * t),
  (2 + Math.cos(3 * t)) * Math.sin(2 * t),
  Math.sin(3 * t),
];

// Dots spread around a tube that follows the knot, each with a random "burst" direction.
function makePoints(): Pt[] {
  const pts: Pt[] = [];
  const T = 230, R = 11;
  for (let i = 0; i < T; i++) {
    const t = (i / T) * Math.PI * 2;
    const c = knot(t), c2 = knot(t + 0.01);
    let d = [c2[0] - c[0], c2[1] - c[1], c2[2] - c[2]];
    let l = Math.hypot(...d);
    d = d.map((v) => v / l);
    let n = [d[1], -d[0], 0];
    l = Math.hypot(...n) || 1;
    n = n.map((v) => v / l);
    const b = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]];
    for (let j = 0; j < R; j++) {
      const a = (j / R) * Math.PI * 2 + i * 0.3;
      const ca = Math.cos(a) * 0.5, sa = Math.sin(a) * 0.5;
      const r = Math.random() * 2 + 1.5, u = Math.random() * Math.PI * 2, v = Math.acos(Math.random() * 2 - 1);
      pts.push({
        x: c[0] + ca * n[0] + sa * b[0],
        y: c[1] + ca * n[1] + sa * b[1],
        z: c[2] + ca * n[2] + sa * b[2],
        ox: r * Math.sin(v) * Math.cos(u),
        oy: r * Math.sin(v) * Math.sin(u),
        oz: r * Math.cos(v),
      });
    }
  }
  return pts;
}

export default function KnotCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const cx = cv.getContext("2d");
    if (!cx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pts = makePoints();
    let W = 0, H = 0, raf = 0;
    let ang = 0, mx = 0, my = 0, tx = 0, ty = 0, burst = 0, bt = 0;

    const fit = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * d;
      cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(cv);

    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
    };
    const onLeave = () => { tx = 0; ty = 0; };
    const onDown = () => { bt = 1; };
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerleave", onLeave);
    cv.addEventListener("pointerdown", onDown);

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!W) return;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      ang += reduced ? 0 : 0.004;
      burst += (bt - burst) * 0.08;
      bt *= 0.955;
      const ay = ang + mx * 2.2, ax = 0.6 + my * 1.6;
      const cy = Math.cos(ay), sy = Math.sin(ay), cxa = Math.cos(ax), sxa = Math.sin(ax);
      const s = Math.min(W, H) / 7.4;
      cx.clearRect(0, 0, W, H);
      cx.fillStyle = "#141010";
      for (const p of pts) {
        const x = p.x + p.ox * burst, y = p.y + p.oy * burst, z = p.z + p.oz * burst;
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
        const y1 = y * cxa - z1 * sxa, z2 = y * sxa + z1 * cxa;
        const f = 7 / (7 + z2), r = 2.2 * f;
        cx.globalAlpha = Math.max(0.12, Math.min(1, 0.62 - z2 * 0.16));
        cx.fillRect(W / 2 + x1 * s * f - r / 2, H / 2 + y1 * s * f - r / 2, r, r);
      }
      cx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerleave", onLeave);
      cv.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return <canvas id="knot" ref={ref} aria-label="An interactive 3D knot made of dots" />;
}
