"use client";

import { useEffect, type ReactNode } from "react";
import { initExperience } from "@/lib/experience";

const links = [
  ["story", "Story"],
  ["pairing", "Pairing"],
  ["space", "Space"],
  ["kitchen", "Kitchen"],
  ["menu", "Menu"],
  ["visit", "Visit"],
] as const;

/**
 * Fixed chrome (loader, progress bar, cursor, WebGL canvas, nav) + the damped-scroll
 * container. All the imperative scroll/WebGL work lives in lib/experience.ts and is
 * started/stopped here.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  useEffect(() => initExperience(), []);

  return (
    <>
      <div
        id="loader"
        className="fixed inset-0 z-[300] flex items-center justify-center bg-bg text-center transition-[opacity,visibility] duration-[900ms] [&.done]:invisible [&.done]:opacity-0"
      >
        <div>
          <p className="font-serif text-[44px] tracking-[.02em]">Lake Street</p>
          <div className="mx-auto mb-3 mt-[18px] h-0.5 w-[200px] overflow-hidden bg-line">
            <span id="l-fill" className="block h-full w-0 bg-caramel transition-[width] duration-[400ms]" />
          </div>
          <p className="text-[12px] uppercase tracking-[.14em]">Pulling the first shot…</p>
        </div>
      </div>

      <div
        id="progress"
        className="fixed left-0 top-0 z-[120] h-[3px] w-0 bg-[linear-gradient(90deg,#8fd0b5,#d9a066)]"
      />
      <div
        id="cursor"
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[250] h-[18px] w-[18px] rounded-full border-[1.5px] border-cream opacity-0 mix-blend-difference transition-[width,height,margin,background-color] duration-300 data-[big=true]:m-[-21px_0_0_-21px] data-[big=true]:h-[60px] data-[big=true]:w-[60px] data-[big=true]:bg-white/90 [@media(hover:none)]:hidden"
      />
      <canvas id="gl" aria-hidden="true" />

      <header
        id="nav"
        className="fixed inset-x-0 top-0 z-[100] flex items-center justify-between px-[4vw] py-5 [transition:transform_.6s_cubic-bezier(.16,1,.3,1),background-color_.4s] data-[hide=true]:-translate-y-[110%] data-[solid=true]:bg-[rgba(18,12,8,.7)] data-[solid=true]:backdrop-blur-[14px] max-[900px]:px-[5vw] max-[900px]:py-[14px]"
      >
        <a className="font-serif text-[24px] font-semibold" href="#top" data-go>
          Lake Street<em className="text-mint">.</em>
        </a>
        <nav aria-label="Primary" className="flex gap-[30px] max-[900px]:hidden">
          {links.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              data-go
              className="text-[12px] uppercase tracking-[.16em] text-dim transition-colors duration-300 hover:text-cream"
            >
              {label}
            </a>
          ))}
        </nav>
        <a className="btn btn-sm" href="#visit" data-go>
          Reserve a table
        </a>
      </header>

      <div id="smooth">{children}</div>
    </>
  );
}
