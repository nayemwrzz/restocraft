"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { rooms, site, type Room } from "@/data/content";
import LiveScreen from "./LiveScreen";

function Bar({ name }: { name: string }) {
  return (
    <div className="bar" aria-hidden="true">
      <i /><i /><i />
      <span>{name}</span>
    </div>
  );
}

// Every sample again, side by side, as small working windows. Click one to open it large.
export default function Windows() {
  const [open, setOpen] = useState<Room | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const range = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  return (
    <section className="windows" id="work">
      <div className="w">
        <div className="head">
          <h2>Every window, side by side</h2>
          <p>These are sample products we designed and built to show our range. They’re running live. Open one and drag through it.</p>
        </div>
        <ul className="grid">
          {rooms.map((r, i) => (
            <li key={r.id} className="rv" style={{ "--wall": r.wall, "--pop": r.pop } as CSSProperties}>
              <button
                type="button"
                className="win"
                onClick={() => {
                  setHeld(null);
                  setOpen(r);
                }}
                onPointerEnter={() => setHot(r.id)}
                onPointerLeave={() => setHot(null)}
                aria-label={`Open ${r.client}: ${r.summary}`}
              >
                <Bar name={r.client} />
                <LiveScreen id={r.id} fps={hot === r.id ? 60 : 18} offset={(i * 0.23 + 0.15) % 1} />
              </button>
              <h3>{r.nav}</h3>
              <p>{r.summary}</p>
            </li>
          ))}
        </ul>
      </div>

      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        aria-label={open ? open.client : undefined}
      >
        {open && (
          <div className="sheet" style={{ "--wall": open.wall, "--pop": open.pop } as CSSProperties}>
            <div className="win">
              <Bar name={open.client} />
              <LiveScreen
                id={open.id}
                fps={60}
                at={held}
                onTime={(p) => {
                  if (range.current) range.current.value = String(p);
                }}
              />
            </div>
            <div className="about">
              <div>
                <h3>{open.title}</h3>
                <p>{open.summary}</p>
              </div>
              <label>
                Drag to play it yourself
                <input
                  ref={range}
                  type="range"
                  min={0}
                  max={1}
                  step={0.001}
                  defaultValue={0}
                  onInput={(e) => setHeld(+e.currentTarget.value)}
                  onPointerUp={() => setHeld(null)}
                  onBlur={() => setHeld(null)}
                />
              </label>
              <div className="ctas">
                <a className="btn pop" href={`mailto:${site.email}?subject=${encodeURIComponent(`Something like ${open.client}`)}`}>
                  Ask for one like this
                </a>
                <button type="button" className="btn line" onClick={() => dialog.current?.close()}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
