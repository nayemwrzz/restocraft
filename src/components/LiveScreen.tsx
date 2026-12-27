"use client";

import { useEffect, useRef } from "react";
import type { RoomId } from "@/data/content";
import { loadScreenFonts, paint } from "@/tour/screens";

const LOOP = 11; // seconds for one run through a sample's story

/** A sample product, drawn live. It only runs while it is on screen. */
export default function LiveScreen({ id, fps = 20, offset = 0, onTime, at }: {
  id: RoomId;
  fps?: number;
  offset?: number;
  /** Reports story progress, for a scrubber. */
  onTime?: (p: number) => void;
  /** Holds the story at this point instead of playing. */
  at?: number | null;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ fps, onTime, at });
  useEffect(() => {
    live.current = { fps, onTime, at };
  });

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let raf = 0, last = 0, alive = true, seen = false, ready = false, story = offset * LOOP;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = () => {
      const w = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2));
      if (w && c.width !== w) {
        c.width = w;
        c.height = Math.round((w * 750) / 1200);
      }
    };
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const { fps, onTime, at } = live.current;
      if (now - last < 1000 / fps - 2) return;
      const dt = Math.min(0.2, (now - last) / 1000);
      last = now;
      size();
      const held = at !== null && at !== undefined;
      if (held) story = at * 9;
      else story = (story + dt) % LOOP;
      const p = Math.min(1, story / 9);
      paint(id, c, p, now / 1000);
      if (!held) onTime?.(p);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      if (!ready || !seen) return;
      if (reduced && live.current.at === undefined) {
        size();
        paint(id, c, 0.62, 1);
      } else raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    }, { rootMargin: "80px" });
    io.observe(c);
    loadScreenFonts().then(() => {
      if (!alive) return;
      ready = true;
      sync();
    });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [id, offset]);

  return <canvas ref={ref} width={1200} height={750} />;
}
