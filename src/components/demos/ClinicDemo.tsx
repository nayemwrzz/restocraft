"use client";

import { useEffect, useState } from "react";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const times = ["9:00", "10:30", "12:00", "15:00"];
const patients = ["A. Rahman", "S. Karim", "M. Chowdhury", "J. Lee", "R. Das", "F. Ahmed", "T. Noor"];
const SLOTS = days.length * times.length;

export default function ClinicDemo() {
  const [booked, setBooked] = useState<boolean[]>(() => Array(SLOTS).fill(false));
  const [last, setLast] = useState({ name: "—", when: "—" });

  useEffect(() => {
    let b: boolean[] = Array(SLOTS).fill(false);
    const id = setInterval(() => {
      const free = b.flatMap((x, i) => (x ? [] : [i]));
      if (!free.length) {
        b = Array(SLOTS).fill(false);
      } else {
        const k = free[Math.floor(Math.random() * free.length)];
        b = b.slice();
        b[k] = true;
        setLast({
          name: patients[Math.floor(Math.random() * patients.length)],
          when: `${days[k % 5]} · ${times[Math.floor(k / 5)]}`,
        });
      }
      setBooked(b);
    }, 1100);
    return () => clearInterval(id);
  }, []);

  const filled = booked.filter(Boolean).length;

  return (
    <div className="demo d-doc">
      <div className="cal">
        {days.map((d) => (
          <small key={d}>{d}</small>
        ))}
        {booked.map((b, i) => (
          <i key={i} className={b ? "bk" : ""} />
        ))}
      </div>
      <div className="doc-side">
        <small>Just booked</small>
        <b>{last.name}</b>
        <span>{last.when}</span>
        <small style={{ marginTop: "auto" }}>Week filled</small>
        <div className="bar">
          <i style={{ width: `${(filled / SLOTS) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
