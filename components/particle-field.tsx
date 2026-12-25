"use client";
import { useEffect, useRef } from "react";

// A ribbon of particles in perspective. The field sleeps offscreen.
export default function ParticleField({ active }: { active: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pulse = useRef(0);
  useEffect(() => {
    pulse.current = 1;
  }, [active]);
  useEffect(() => {
    const el = canvas.current;
    const parent = el?.parentElement;
    const ctx = el?.getContext("2d");
    if (!el || !parent || !ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      seen = false,
      w = 0,
      h = 0,
      x = -999,
      y = -999,
      last = 0;
    const dots = Array.from({ length: 950 }, (_, i) => ({
      u: i / 950,
      layer: ((i * 71) % 101) / 100,
      seed: ((i * 137) % 251) / 251,
    }));
    function render(now: number) {
      frame = 0;
      if (!seen || document.hidden || reduce.matches || !w || !h) return;
      frame = requestAnimationFrame(render);
      if (now - last < 30) return;
      last = now;
      const t = now / 2600;
      const c = ctx!;
      c.clearRect(0, 0, w, h);
      const count = w < 560 ? 475 : 950;
      for (let i = 0; i < count; i++) {
        const d = dots[i * (count === 475 ? 2 : 1)];
        const a = d.u * 7.7 + t * 0.6;
        const twist = d.layer * 3.8 + 2 * a;
        const z = Math.cos(twist) * 0.3 + d.seed * 0.1;
        const lift = Math.sin(a) * 0.14 + Math.sin(twist) * 0.15;
        let px = w * d.u,
          py = h * (0.54 + lift * (1 + z) + 0.14 * (d.seed - 0.5));
        const dx = px - x,
          dy = py - y;
        const push = Math.max(0, 1 - Math.hypot(dx, dy) / 140);
        px += dx * push * 0.8;
        py += dy * push * 0.8 + (d.seed - 0.5) * pulse.current * h * 0.65;
        const radius = 0.8 + d.seed * 1.15 + z + push * 1.8;
        c.globalAlpha = Math.max(
          0.05,
          Math.min(0.95, 0.29 + z + push * 0.6 + pulse.current * 0.3),
        );
        c.fillRect(px, py, radius, radius);
      }
      pulse.current *= 0.91;
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (reduce.matches) ctx!.clearRect(0, 0, w, h);
      else if (seen && !document.hidden) frame = requestAnimationFrame(render);
    }
    const resize = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
      const ratio = Math.min(1.5, devicePixelRatio || 1);
      el.width = w * ratio;
      el.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = getComputedStyle(el).color;
      sync();
    });
    const io = new IntersectionObserver(([v]) => {
      seen = v.isIntersecting;
      sync();
    });
    function pointer(e: PointerEvent) {
      const r = el!.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
    }
    function leave() {
      x = y = -999;
    }
    io.observe(el);
    resize.observe(el);
    parent.addEventListener("pointermove", pointer, { passive: true });
    parent.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      resize.disconnect();
      parent.removeEventListener("pointermove", pointer);
      parent.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
    };
  }, []);
  return <canvas aria-hidden className="proof-particles" ref={canvas} />;
}
