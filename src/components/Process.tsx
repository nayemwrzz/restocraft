"use client";

import { useEffect, useRef, useState } from "react";
import { steps } from "@/data/content";

export default function Process() {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const [vertical, setVertical] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = matchMedia("(max-width:780px)");
    // Progress goes from 0 to 1 as the section scrolls up through the screen.
    const update = () => {
      const r = el.getBoundingClientRect();
      setP(Math.max(0, Math.min(1, (innerHeight * 0.75 - r.top) / r.height)));
      setVertical(mq.matches);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);

  const pct = `${p * 100}%`;

  return (
    <section className="process" id="process">
      <div className="w">
        <h2>How we work</h2>
        <p className="lead">Short loops, real conversations, and something new to open every week.</p>
        <div className="proc" ref={ref}>
          <div className="track">
            <i style={vertical ? { width: "100%", height: pct } : { width: pct, height: "100%" }} />
          </div>
          <ol className="steps">
            {steps.map(([title, text], i) => (
              <li key={title} className={p >= (i / (steps.length - 1)) * 0.98 ? "on" : ""}>
                <span className="dot" />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
