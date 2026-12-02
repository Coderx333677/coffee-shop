import { createGL, type GLHandle, type PointerState } from "./webgl/createGL";
import { initRing } from "./webgl/initRing";

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/**
 * Boots the whole scroll experience: WebGL video planes + cup + beans, the damped
 * "smooth" transform, one-gesture-one-section paging (large screens only), reveals, counters, cursor, nav and loader.
 * Returns a cleanup function (React effect friendly, safe under StrictMode).
 */
export function initExperience(): () => void {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* one-gesture-one-section paging only on laptops / big screens; small screens scroll freely */
  const pageMQ = matchMedia("(min-width: 900px)");
  const canPage = () => pageMQ.matches;
  const cleanups: Array<() => void> = [];
  const on = <K extends keyof WindowEventMap>(
    type: K,
    fn: (e: WindowEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ) => {
    addEventListener(type, fn as EventListener, opts);
    cleanups.push(() => removeEventListener(type, fn as EventListener, opts));
  };
  let disposed = false;

  const smooth = $("#smooth")!;
  const nav = $("#nav")!;
  const progress = $("#progress")!;
  const cursor = $("#cursor")!;

  /* WebGL */
  let gl: GLHandle | null = null;
  const addedVideos: HTMLVideoElement[] = [];
  try {
    gl = createGL($<HTMLCanvasElement>("#gl")!, $$(".media"), $$(".cup-anchor"));
    cleanups.push(() => gl?.dispose());
  } catch (e) {
    console.warn("WebGL unavailable", e);
    $$(".media").forEach((m) => {
      const v = document.createElement("video");
      v.src = m.dataset.video ?? "";
      v.muted = v.loop = v.autoplay = v.playsInline = true;
      v.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:inherit";
      m.appendChild(v);
      addedVideos.push(v);
    });
    cleanups.push(() => addedVideos.forEach((v) => v.remove()));
  }

  /* smooth scroll: native scroll drives a damped transform */
  const setHeight = () => {
    document.body.style.height = smooth.getBoundingClientRect().height + "px";
  };
  const ro = new ResizeObserver(() => {
    setHeight();
    gl?.resize();
  });
  ro.observe(smooth);
  cleanups.push(() => {
    ro.disconnect();
    document.body.style.height = "";
  });
  on("resize", () => {
    setHeight();
    gl?.resize();
  });
  setHeight();
  document.fonts?.ready.then(() => {
    if (disposed) return;
    setHeight();
    gl?.resize();
  });

  let cur = scrollY;
  let vel = 0;
  let last = performance.now();
  const mouse: PointerState = { x: -1, y: -1, nx: 0, ny: 0 };
  const marq = $$("[data-speed]");

  on("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.nx = (e.clientX / innerWidth) * 2 - 1;
    mouse.ny = (e.clientY / innerHeight) * 2 - 1;
    cursor.style.opacity = "1";
    cursor.style.transform = `translate(${e.clientX - 9}px,${e.clientY - 9}px)`;
  });
  $$("a,button,.media").forEach((el) => {
    const enter = () => (cursor.dataset.big = "true");
    const leave = () => delete cursor.dataset.big;
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    cleanups.push(() => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
    });
  });

  /* ---- paging: one gesture = one section, with an eased glide (same smooth feel) ---- */
  let tw: { from: number; to: number; t0: number; ms: number } | null = null;
  let lockUntil = 0;
  let lastT = 0;
  let lastA = 0;
  const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const maxScroll = () => document.body.scrollHeight - innerHeight;
  function animTo(y: number) {
    y = Math.max(0, Math.min(y, maxScroll()));
    const dist = Math.abs(y - cur);
    if (reduced || dist < 2) {
      scrollTo({ top: y, behavior: "auto" });
      return 0;
    }
    const ms = Math.min(1500, 900 + (dist / innerHeight) * 260);
    tw = { from: cur, to: y, t0: performance.now(), ms };
    return ms;
  }
  function stops() {
    const max = maxScroll();
    return [...new Set($$("#smooth > section").map((el) => Math.min(el.offsetTop, max)).concat(max))].sort(
      (p, q) => p - q,
    );
  }
  function page(dir: number, at = performance.now()) {
    if (tw || at < lockUntil) return;
    const t = stops();
    const to = dir > 0 ? t.find((v) => v > cur + 8) : [...t].reverse().find((v) => v < cur - 8);
    if (to === undefined) return;
    lockUntil = at + animTo(to) + 160;
  }
  const goTo = (y: number) => {
    lockUntil = performance.now() + animTo(y) + 160;
  };

  /* anchors */
  $$("[data-go]").forEach((a) => {
    const click = (e: Event) => {
      e.preventDefault();
      const el = document.querySelector<HTMLElement>(a.getAttribute("href") ?? "");
      if (el) goTo(el.offsetTop);
    };
    a.addEventListener("click", click);
    cleanups.push(() => a.removeEventListener("click", click));
  });

  /* wheel / trackpad — paging only on large screens; elsewhere let native scroll through */
  on(
    "wheel",
    (e) => {
      if (!canPage()) return;
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const at = e.timeStamp;
      const gap = at - lastT;
      const a = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : 1);
      const prevA = lastA;
      lastT = at;
      lastA = a;
      if (tw || at < lockUntil || gap < 200 || a < 4) return;
      if (gap < 500 && a < prevA * 0.8) return; // decaying = momentum tail, not a new gesture
      page(e.deltaY > 0 ? 1 : -1, at);
    },
    { passive: false },
  );

  /* keyboard */
  on("keydown", (e) => {
    if (!canPage()) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target as HTMLElement | null)?.tagName ?? "";
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.key === " " && /^(BUTTON|A)$/.test(tag))) return;
    const k = e.key;
    const dn = k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey);
    const up = k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey);
    if (dn || up) {
      e.preventDefault();
      if (!e.repeat) page(dn ? 1 : -1);
    } else if (k === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (k === "End") {
      e.preventDefault();
      goTo(maxScroll());
    }
  });

  /* touch: swipe pages only on large screens — small screens keep native free scroll */
  let tx = 0;
  let ty = 0;
  let tOK = false;
  on(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      tx = t.clientX;
      ty = t.clientY;
      tOK = canPage() && e.touches.length === 1 && !(e.target as HTMLElement).closest("#tabs, input, textarea");
    },
    { passive: true },
  );
  on(
    "touchmove",
    (e) => {
      if (!canPage()) return;
      if (e.touches.length === 1 && !(e.target as HTMLElement).closest("#tabs")) e.preventDefault();
    },
    { passive: false },
  );
  on(
    "touchend",
    (e) => {
      if (!canPage() || !tOK) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - tx;
      const dy = t.clientY - ty;
      if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx) * 1.3) page(dy < 0 ? 1 : -1);
    },
    { passive: true },
  );

  /* reveal */
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }),
    { threshold: 0.2 },
  );
  $$("[data-reveal]").forEach((el) => io.observe(el));
  cleanups.push(() => io.disconnect());

  /* counters */
  const cio = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        const end = Number((e.target as HTMLElement).dataset.count);
        const t0 = performance.now();
        const tick = (n: number) => {
          if (disposed) return;
          const k = Math.min((n - t0) / 1800, 1);
          e.target.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 4))));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    { threshold: 0.6 },
  );
  $$("[data-count]").forEach((el) => cio.observe(el));
  cleanups.push(() => cio.disconnect());

  /* card tilt — pointer only (skip touch / small screens) */
  const tiltOK = () => matchMedia("(hover: hover) and (min-width: 900px)").matches;
  $$(".vcard").forEach((c) => {
    const move = (e: PointerEvent) => {
      if (!tiltOK() || e.pointerType !== "mouse") return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `perspective(800px) rotateX(${-y * 6}deg) rotateY(${x * 8}deg) translateY(-4px)`;
    };
    const leave = () => (c.style.transform = "");
    c.addEventListener("pointermove", move as EventListener);
    c.addEventListener("pointerleave", leave);
    cleanups.push(() => {
      c.removeEventListener("pointermove", move as EventListener);
      c.removeEventListener("pointerleave", leave);
    });
  });

  /* loop */
  let navY = 0;
  let raf = 0;
  function frame(now: number) {
    if (disposed) return;
    const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
    last = now;
    let target = scrollY;
    const prev = cur;
    if (tw) {
      const k = Math.max(0, Math.min((now - tw.t0) / tw.ms, 1));
      target = cur = tw.from + (tw.to - tw.from) * ease(k);
      if (k >= 1) {
        scrollTo({ top: tw.to, behavior: "auto" });
        tw = null;
      }
    } else {
      cur += (target - cur) * (reduced ? 1 : 1 - Math.exp(-dt * 6.5));
      if (Math.abs(target - cur) < 0.05) cur = target;
    }
    smooth.style.transform = `translate3d(0,${-cur}px,0)`;

    const v = Math.max(-1, Math.min(1, ((cur - prev) / (dt * 1000)) * 0.35));
    vel += (v - vel) * 0.15;

    const max = document.body.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? (cur / max) * 100 : 0) + "%";
    nav.dataset.solid = String(cur > 60);
    if (Math.abs(target - navY) > 6) {
      nav.dataset.hide = String(target > navY && target > 200);
      navY = target;
    }

    marq.forEach((m) => {
      m.style.transform = `translate3d(${-(cur * Number(m.dataset.speed)) % (m.scrollWidth / 3)}px,0,0)`;
    });

    gl?.render(cur, vel, mouse, now / 1000, dt);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  cleanups.push(() => cancelAnimationFrame(raf));

  /* loader */
  const fill = $("#l-fill");
  const loader = $("#loader");
  if (fill) fill.style.width = "35%";
  let loaderTimer: ReturnType<typeof setTimeout> | undefined;
  const done = () => {
    if (disposed) return;
    if (fill) fill.style.width = "100%";
    loaderTimer = setTimeout(() => {
      loader?.classList.add("done");
      $(".hero-in")?.classList.add("in");
    }, 350);
  };
  Promise.race([gl ? gl.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 4000))]).then(done);
  cleanups.push(() => clearTimeout(loaderTimer));

  cleanups.push(initRing($<HTMLCanvasElement>("#ring")));

  return () => {
    disposed = true;
    cleanups.forEach((fn) => fn());
  };
}
