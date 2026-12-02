"use client";

import { useState } from "react";
import type { Menu } from "@/data/menu";
import { delay } from "@/lib/utils";

export function MenuSection({ menu }: { menu: Menu }) {
  const categories = Object.keys(menu);
  const [active, setActive] = useState(categories[0]);
  const items = menu[active] ?? [];

  return (
    <section className="split rev" id="menu">
      <div className="col menu-col" data-reveal>
        <p className="eyebrow fade">The menu</p>
        <h2>
          <span className="line">
            <span>Short menu,</span>
          </span>
          <span className="line">
            <span style={delay(".1s")}>
              long <em>mornings</em>
            </span>
          </span>
        </h2>
        <p className="fade" style={delay(".18s")}>
          Thoughtful ingredients. Familiar favourites. A few reasons to stay for another cup.
        </p>
        <div className="tabs fade" id="tabs">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={`tab${c === active ? " on" : ""}`}
              aria-pressed={c === active}
              onClick={() => setActive(c)}
            >
              {c}
            </button>
          ))}
        </div>
        {/* keyed by category so the staggered entrance replays on every tab change */}
        <ul className="menu fade" id="menu-list" key={active}>
          {items.map((item, i) => (
            <li key={item.name} style={{ "--i": i } as React.CSSProperties}>
              <span>
                <b>{item.name}</b>
                <small>{item.description}</small>
              </span>
              <span className="dots" />
              <span className="price">£{item.price}</span>
            </li>
          ))}
        </ul>
        <p className="note fade">Oat, whole or skim milk included.</p>
      </div>
    </section>
  );
}
