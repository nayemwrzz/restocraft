"use client";

import { useEffect, useRef, useState } from "react";
import { buildLines, site } from "@/data/content";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function LiveBuild() {
  const [typed, setTyped] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const pvRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pv = pvRef.current;
    if (!pv) return;
    let alive = true;

    // Types each line, then reveals the matching part of the preview. Loops forever.
    const run = async () => {
      while (alive) {
        setTyped([]);
        setStep(0);
        await wait(700);
        for (const [s, line] of buildLines) {
          for (let i = 1; i <= line.length && alive; i++) {
            const part = line.slice(0, i);
            setTyped((prev) => {
              const next = prev.slice();
              if (i === 1) next.push(part);
              else next[next.length - 1] = part;
              return next;
            });
            await wait(26);
          }
          if (!alive) return;
          setStep(s);
          await wait(450);
        }
        await wait(3600);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
          setTyped(buildLines.map(([, l]) => l));
          setStep(7);
        } else run();
      },
      { threshold: 0.3 },
    );
    io.observe(pv);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, []);

  const on = (n: number) => (step >= n ? " on" : "");

  return (
    <section className="build">
      <div className="w">
        <h2 className="rv">Watch a page build itself.</h2>
        <p className="lead rv">
          Each line of code on the left changes the page on the right. It&apos;s a small version of how we work: fast,
          visible and in front of you.
        </p>
        <div className="bgrid rv">
          <div className="code" aria-label="Code being typed">
            {typed.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
          <div className="pv" ref={pvRef}>
            <div className="pv-bar">
              <i /><i /><i />
              <span>{site.domain}</span>
            </div>
            <div className="pv-page">
              <nav data-s="1" className={on(1)}>
                <b>{site.name}</b>
                <span>Work</span>
                <span>Contact</span>
              </nav>
              <div className={"pv-hero" + on(3)}>
                <small data-s="2" className={on(2)}>Digital studio</small>
                <h4 data-s="2" className={on(2)}>Software made to measure</h4>
                <button data-s="4" className={on(4)} tabIndex={-1}>Start a project</button>
              </div>
              <div className={"pv-cards" + on(5) + (step >= 6 ? " go" : "")}>
                <i><s className="t1" /><b>Restaurant ordering</b><em>Web app</em></i>
                <i><s className="t2" /><b>Clinic booking</b><em>Scheduling</em></i>
                <i><s className="t3" /><b>Live dashboards</b><em>Reports</em></i>
              </div>
              <em data-s="7" className={"pv-live" + on(7)}>● {site.domain} is live</em>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
