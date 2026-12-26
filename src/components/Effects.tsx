"use client";

import { useEffect, useRef } from "react";

// Page-wide effects: scroll reveal for every .rv element, and on desktop
// a custom cursor plus 3D tilt on the project cards.
export default function Effects() {
  const cur = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 },
    );
    document.querySelectorAll(".rv").forEach((el) => io.observe(el));

    const fine = matchMedia("(pointer:fine)").matches;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return () => io.disconnect();

    const cleanups: (() => void)[] = [];
    document.querySelectorAll<HTMLElement>(".card").forEach((c) => {
      const move = (e: PointerEvent) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg)`;
      };
      const leave = () => (c.style.transform = "");
      c.addEventListener("pointermove", move);
      c.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        c.removeEventListener("pointermove", move);
        c.removeEventListener("pointerleave", leave);
      });
    });

    let px = 0, py = 0, qx = 0, qy = 0, raf = 0;
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      const t = e.target as Element | null;
      cur.current?.classList.toggle("big", !!t?.closest?.("a,button,.card,#knot"));
    };
    addEventListener("pointermove", onMove);
    const loop = () => {
      qx += (px - qx) * 0.2;
      qy += (py - qy) * 0.2;
      if (cur.current) cur.current.style.transform = `translate(${qx}px,${qy}px)`;
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      io.disconnect();
      cleanups.forEach((f) => f());
      removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div className="cur" ref={cur} />;
}
