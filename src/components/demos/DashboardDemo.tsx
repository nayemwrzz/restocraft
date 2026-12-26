"use client";

import { useEffect, useState } from "react";

// Fixed starting values so server and browser render the same thing; random updates start after load.
const start = [38, 45, 41, 52, 49, 58, 55, 63, 60, 68, 72, 80];

const randomBars = () => start.map((_, i) => Math.min(100, 25 + Math.random() * 70 * (0.5 + i / 22)));

export default function DashboardDemo() {
  const [bars, setBars] = useState(start);

  useEffect(() => {
    const id = setInterval(() => setBars(randomBars()), 2000);
    return () => clearInterval(id);
  }, []);

  const total = bars.reduce((s, v) => s + Math.round(v), 0);

  return (
    <div className="demo d-dash">
      <div className="kpi">
        <div>
          <small>Orders this week</small>
          <br />
          <b>{total.toLocaleString("en-US")}</b>
        </div>
        <small>Live</small>
      </div>
      <div className="bars">
        {bars.map((h, i) => (
          <i key={i} style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}
