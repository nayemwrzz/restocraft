"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { actNames, hero, rooms, site } from "@/data/content";
import { INTRO, PER_ROOM, STOP } from "@/tour/timing";
import type { Tour as Engine, TourState } from "@/tour/stage";

const TOTAL = INTRO + rooms.length * PER_ROOM;
const ask = (subject: string) => `mailto:${site.email}?subject=${encodeURIComponent(subject)}`;

// The pinned 3D walk. The page scrolls normally; this component only reads how far it has gone.
export default function Tour() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const [at, setAt] = useState<TourState>({ room: -1, act: 0, copy: true });
  // "wait" while 3D loads, "on" when it runs, "flat" for reduced motion or no WebGL.
  const [mode, setMode] = useState<"wait" | "on" | "flat">("wait");

  useEffect(() => {
    const el = section.current, box = pin.current, cv = canvas.current;
    if (!el || !box || !cv) return;
    let alive = true;
    const root = document.documentElement;

    const read = (snap = false) => {
      const u = -el.getBoundingClientRect().top / box.clientHeight;
      root.dataset.tone = u > TOTAL - 0.12 ? "paper" : "tour";
      box.style.setProperty("--walk", String(Math.min(1, Math.max(0, (u - INTRO) / (TOTAL - INTRO)))));
      box.classList.toggle("done", u > TOTAL - 0.35);
      engine.current?.scroll(Math.min(TOTAL, Math.max(0, u)), snap);
    };
    const onScroll = () => read();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);

    const seen = new IntersectionObserver(([e]) => engine.current?.run(e.isIntersecting));

    const start = async () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) throw new Error("reduced motion");
      const { createTour } = await import("@/tour/stage");
      const tour = await createTour(cv, rooms, setAt, (n) => box.style.setProperty("--act", n.toFixed(3)));
      if (!alive) return tour.dispose();
      engine.current = tour;
      read(true);
      seen.observe(el);
      setMode("on");
    };
    start().catch(() => {
      if (!alive) return;
      setMode("flat");
      requestAnimationFrame(() => read());
    });

    return () => {
      alive = false;
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      seen.disconnect();
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);

  // Jumping between rooms: close the curtain, move, open it again.
  const go = (room: number) => {
    const el = section.current, box = pin.current, v = veil.current;
    if (!el || !box || !v) return;
    v.classList.add("on");
    setTimeout(() => {
      const u = room < 0 ? 0 : INTRO + (room + STOP) * PER_ROOM;
      scrollTo({ top: el.offsetTop + u * box.clientHeight, behavior: "instant" });
      engine.current?.scroll(u, true);
      setTimeout(() => v.classList.remove("on"), 220);
    }, 260);
  };

  return (
    <section
      ref={section}
      id="top"
      className={`tour ${mode}`}
      style={{ "--screens": TOTAL + 1 } as CSSProperties}
      aria-label="A walk through our work"
    >
      <div className="pin" ref={pin}>
        <canvas ref={canvas} aria-hidden="true" />

        <div className={"hello" + (at.room < 0 && at.copy ? " on" : "")}>
          <h1>{hero.title}</h1>
          <p>{hero.text}</p>
          <div className="ctas">
            <a className="btn" href={ask("New project")}>Start a project</a>
            <a className="btn line" href="#work">See all the work</a>
          </div>
          <p className="follow">
            <i aria-hidden="true" />
            {hero.hint}
          </p>
        </div>

        {rooms.map((r, i) => (
          <article
            key={r.id}
            className={"wall" + (at.room === i && at.copy ? " on" : "")}
            style={{ "--wall": r.wall, "--pop": r.pop } as CSSProperties}
          >
            <h2>{r.title}</h2>
            <ol>
              {r.acts.map((text, a) => (
                <li key={a} className={at.act === a ? "now" : at.act > a ? "past" : ""} style={{ "--n": a } as CSSProperties}>
                  <b>{actNames[a]}</b>
                  <span>
                    <em>{text}</em>
                  </span>
                </li>
              ))}
            </ol>
            <a className="btn pop" href={ask(`Something like ${r.client}`)}>Ask for one like this</a>
          </article>
        ))}

        <nav className="rooms" aria-label="Rooms">
          {rooms.map((r, i) => (
            <button key={r.id} type="button" aria-current={at.room === i} className={at.room > i ? "past" : ""} onClick={() => go(i)}>
              <span>{r.nav}</span>
            </button>
          ))}
        </nav>
        <div className="veil" ref={veil} aria-hidden="true" />
      </div>
    </section>
  );
}
