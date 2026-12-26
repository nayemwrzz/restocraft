import { Fragment, type CSSProperties } from "react";
import KnotCanvas from "./KnotCanvas";

const headline = "Software made to measure.";

export default function Hero() {
  return (
    <section className="hero" id="top">
      <div className="w">
        <div>
          <h1 aria-label={headline}>
            {headline.split(" ").map((word, i) => (
              <Fragment key={i}>
                {i > 0 && " "}
                <span className="wd" aria-hidden="true">
                  <span style={{ "--d": `${150 + i * 90}ms` } as CSSProperties}>{word}</span>
                </span>
              </Fragment>
            ))}
          </h1>
          <p>
            We&apos;re a small team of developers and designers. We build websites, booking and ordering
            systems and web apps around how your business actually runs, not around a template.
          </p>
          <div className="ctas">
            <a className="btn" href="#work">See our work →</a>
            <a className="btn ghost" href="#contact">Start a project</a>
          </div>
        </div>
        <div className="stage">
          <KnotCanvas />
          <span className="hint">Drag it. Tap it.</span>
        </div>
      </div>
    </section>
  );
}
