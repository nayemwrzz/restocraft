"use client";

import { useEffect, useState } from "react";

const menu = ["Margherita", "Chicken biryani", "Lemon tart"];

type Ticket = { id: number; dish: string };

export default function RestaurantDemo() {
  const [count, setCount] = useState(0);
  const [hit, setHit] = useState(-1);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    let n = 0;
    const id = setInterval(() => {
      const i = Math.floor(Math.random() * menu.length);
      n++;
      setHit(i);
      setCount(n);
      setTickets((t) => [{ id: n, dish: menu[i] }, ...t].slice(0, 3));
    }, 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="demo d-rest">
      <div className="phone">
        <b>Spice House</b>
        <ul>
          {menu.map((m, i) => (
            <li key={m} className={i === hit ? "hit" : ""}>
              {m}
              <span>+</span>
            </li>
          ))}
        </ul>
        <div className="cart">
          Order <em key={count} className={count ? "pop" : ""}>{count}</em>
        </div>
      </div>
      <div className="kitchen">
        <small>Kitchen screen</small>
        <div style={{ display: "grid", gap: 6 }}>
          {tickets.map((t) => (
            <div className="tk" key={t.id}>
              <b>Order {100 + t.id}</b>
              {t.dish}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
