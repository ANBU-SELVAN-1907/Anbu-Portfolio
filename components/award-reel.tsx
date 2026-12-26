"use client";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Entry } from "@/lib/content";
import ParticleField from "./particle-field";
import { printAward, projectPrint } from "./reel-art";
import "./award-reel.css";

type Props = {
  viewing: boolean;
  items: Entry[];
  active: number;
  settings: Record<string, string>;
  select: (by: number) => void;
  open: (item: Entry) => void;
  fallback: ReactNode;
};
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
const number = (i: number) => String(i).padStart(2, "0");

export default function AwardReel({
  viewing,
  items,
  active,
  settings,
  select,
  open,
  fallback,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<{
    resume: () => void;
    jump: (delta: number) => void;
    expand: () => void;
  } | null>(null);
  const latest = useRef({ items, active, select, open });
  useEffect(() => {
    if (!viewing) controller.current?.resume();
  }, [viewing]);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const item = items[active];
  const motion = settings.motion === "on",
    depth = settings.depthEffects === "on";
  const key = JSON.stringify(
    items.map((x) => [
      x.id,
      x.title,
      x.image,
      x.media,
      x.album?.[0],
      x.award,
      x.coverTitle,
      x.awardType,
    ]),
  );
  useLayoutEffect(() => {
    const before = latest.current.active;
    latest.current = { items, active, select, open };
    if (before !== active) {
      let by = active - before;
      if (Math.abs(by) > items.length / 2) by -= Math.sign(by) * items.length;
      controller.current?.jump(by);
    }
  });
  useEffect(() => {
    const block = root.current,
      sheet = canvas.current,
      ctx = sheet?.getContext("2d");
    if (!block || !sheet || !ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion:reduce)");
    const enabled = () => motion && !reduce.matches;
    const cache = new Map<string, HTMLCanvasElement>();
    let width = 0,
      height = 0,
      visible = false,
      disposed = false,
      raf = 0,
      last = 0,
      first = true;
    let remaining = 0,
      entry = 0,
      tilt = 0,
      targetTilt = 0,
      scroll = 0,
      scrollGoal = 0,
      opening = 0,
      opened = false;
    let wheel = 0,
      wheelTime = 0,
      blockedUntil = 0;
    const abort = new AbortController();
    function queue() {
      if (visible && !disposed && !raf) raf = requestAnimationFrame(render);
    }
    function getPrint(x: Entry) {
      const existing = cache.get(x.id);
      if (existing) return existing;
      const base = printAward(x, settings.galleryColor, width < 650);
      cache.set(x.id, base);
      function load(src: string) {
        const photo = new Image();
        photo.decoding = "async";
        photo.onload = () => {
          if (!disposed && cache.get(x.id) === base) {
            cache.set(
              x.id,
              printAward(x, settings.galleryColor, width < 650, photo),
            );
            queue();
          }
        };
        photo.src = src;
      }
      const firstPhoto = x.album?.[0];
      const art =
        x.image ||
        firstPhoto?.poster ||
        (firstPhoto?.kind === "image" ? firstPhoto.url : "");
      if (art) load(art);
      else if (!x.award && x.media) {
        const url = x.media;
        if (/\.(jpe?g|png|webp)(\?|$)/i.test(url)) load(url);
        else if (url.startsWith("/api/media/"))
          fetch(url + "?info=1", { signal: abort.signal })
            .then((r) => (r.ok ? r.json() : null))
            .then((result) => {
              if (result?.type?.startsWith("image/") && !disposed) load(url);
            })
            .catch(() => {});
      }
      return base;
    }
    function render(time: number) {
      raf = 0;
      if (!width || !height || !visible || disposed || opened) return;
      const { items: list, active: index, open: show } = latest.current;
      const dt = clamp(time - last, 1, 40);
      last = time;
      const animate = enabled();
      const inertia = animate ? Math.exp(-dt / 132) : 0;
      remaining *= inertia;
      entry *= inertia;
      tilt = animate ? targetTilt + (tilt - targetTilt) * inertia : 0;
      scroll = animate ? scrollGoal + (scroll - scrollGoal) * inertia : 0;
      const elapsed = opening ? (time - opening) / 610 : 0;
      const grow = opening ? 1 - Math.pow(1 - clamp(elapsed, 0, 1), 3) : 0;
      const shift = (remaining + entry + scroll) * (1 - grow);
      const bend =
        (remaining + entry + 3 * (scrollGoal - scroll)) * (1 - grow) +
        Math.sin(grow * Math.PI) * 0.65;
      ctx!.clearRect(0, 0, width, height);
      const offsets =
        list.length === 1
          ? [0]
          : list.length === 2
            ? [0, index === 0 ? 1 : -1]
            : [-1, 1, 0];
      const keep = new Set<string>();
      for (const delta of offsets) {
        const record = list[(index + list.length + delta) % list.length];
        keep.add(record.id);
        if (delta && grow > 0.25) continue;
        projectPrint(
          ctx!,
          getPrint(record),
          width,
          height,
          delta + shift,
          bend,
          tilt,
          delta ? 0 : grow,
          depth && animate,
        );
      }
      if (cache.size > 6)
        for (const id of cache.keys()) if (!keep.has(id)) cache.delete(id);
      block!.style.setProperty(
        "--roll",
        String(clamp(remaining + entry, -1, 1)),
      );
      block!.style.setProperty("--expand", String(grow));
      block!.style.setProperty("--drift", String(scroll));
      block!.dataset.drawn = "true";
      if (opening && (elapsed >= 1 || !animate)) {
        opening = 0;
        opened = true;
        show(list[index]);
        return;
      }
      if (
        opening ||
        (Math.abs(remaining) +
          Math.abs(entry) +
          Math.abs(tilt - targetTilt) +
          Math.abs(scroll - scrollGoal) >
          0.0008 &&
          animate)
      )
        queue();
    }
    function measure() {
      const rect = block!.getBoundingClientRect();
      if (width < 650 !== rect.width < 650) cache.clear();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(2, devicePixelRatio || 1);
      sheet!.width = Math.round(width * dpr);
      sheet!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      onScroll();
      queue();
    }
    function onScroll() {
      if (!visible || !enabled()) return;
      const r = block!.getBoundingClientRect();
      scrollGoal =
        clamp(
          (r.top + r.height / 2 - innerHeight * 0.5) / innerHeight,
          -0.72,
          0.72,
        ) * 0.4;
      queue();
    }
    function onWheel(e: WheelEvent) {
      const state = latest.current;
      if (
        state.items.length < 2 ||
        e.ctrlKey ||
        e.shiftKey ||
        !enabled() ||
        opening ||
        !e.cancelable
      )
        return;
      const r = block!.getBoundingClientRect();
      if (
        Math.abs(r.top + r.height / 2 - innerHeight * 0.5) >
        innerHeight * 0.25
      )
        return;
      const delta =
        e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1);
      const now = performance.now();
      if (!delta || Math.abs(e.deltaX) > Math.abs(delta)) return;
      if (now < blockedUntil) {
        e.preventDefault();
        return;
      }
      if (
        state.active + Math.sign(delta) < 0 ||
        state.active + Math.sign(delta) >= state.items.length
      )
        return;
      e.preventDefault();
      if (now - wheelTime > 170 || Math.sign(delta) !== Math.sign(wheel))
        wheel = 0;
      wheelTime = now;
      wheel += delta;
      if (Math.abs(wheel) >= 48) {
        state.select(Math.sign(wheel));
        wheel = 0;
        blockedUntil = now + 280;
      }
    }
    function pointer(e: PointerEvent) {
      if (!enabled() || !depth || e.pointerType !== "mouse") return;
      targetTilt =
        ((e.clientX - block!.getBoundingClientRect().left) / width) * 2 - 1;
      queue();
    }
    function leave() {
      targetTilt = 0;
      queue();
    }
    function resume() {
      if (!opened) return;
      opened = false;
      entry = enabled() ? 0.26 : 0;
      targetTilt = 0;
      queue();
    }
    controller.current = {
      resume,
      jump(by) {
        remaining = clamp(remaining + by, -1, 1);
        block.style.setProperty("--roll", String(enabled() ? remaining : 0));
        entry = 0;
        opening = 0;
        queue();
      },
      expand() {
        if (opening) return;
        if (!enabled() || !visible) {
          const state = latest.current;
          state.open(state.items[state.active]);
          return;
        }
        opening = performance.now();
        queue();
      },
    };
    const io = new IntersectionObserver(([event]) => {
      visible = event.isIntersecting;
      if (visible) {
        if (first && enabled()) entry = 0.73;
        first = false;
        onScroll();
        queue();
      } else {
        opening = 0;
        targetTilt = 0;
      }
    });
    const resize = new ResizeObserver(measure);
    io.observe(block);
    resize.observe(block);
    window.addEventListener("scroll", onScroll, { passive: true });
    block.addEventListener("pointermove", pointer);
    block.addEventListener("pointerleave", leave);
    block.addEventListener("wheel", onWheel, { passive: false });
    reduce.addEventListener("change", queue);
    return () => {
      disposed = true;
      controller.current = null;
      cancelAnimationFrame(raf);
      abort.abort();
      io.disconnect();
      resize.disconnect();
      cache.clear();
      window.removeEventListener("scroll", onScroll);
      block.removeEventListener("wheel", onWheel);
      block.removeEventListener("pointermove", pointer);
      block.removeEventListener("pointerleave", leave);
      reduce.removeEventListener("change", queue);
    };
  }, [key, depth, motion, settings.galleryColor]);
  const headline = (x: Entry) => {
    const text = (x.coverTitle || x.title).trim();
    return text.length <= 22 ? text : text.slice(0, 21).trimEnd() + "…";
  };
  const lines = items.length > 1 ? [-1, 0, 1] : [0];
  return (
    <div className="award-reel" ref={root}>
      {motion && settings.galleryParticles === "on" && (
        <ParticleField active={item.id} />
      )}
      <canvas className="reel-surface" ref={canvas} aria-hidden />
      <div className="reel-fallback" aria-hidden>
        {fallback}
      </div>
      <span className="reel-number" aria-hidden>
        {number(Math.floor((active + 1) / 10))}.{(active + 1) % 10}
      </span>
      <div className="reel-window" aria-hidden>
        {lines.map((offset) => {
          const title = headline(
            items[(active + items.length + offset) % items.length],
          );
          return (
            <span
              key={offset}
              style={{
                transform:
                  "translateY(calc((" + offset + " + var(--roll,0)) * 100%))",
                fontSize:
                  Math.min(9.8, 116 / Math.max(title.length, 1)) + "cqw",
              }}
            >
              {title}
            </span>
          );
        })}
      </div>
      <button
        className="reel-target"
        aria-label={"Open " + item.title}
        onPointerDown={(e) => {
          swiped.current = false;
          drag.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onPointerUp={(e) => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current.x,
            dy = e.clientY - drag.current.y;
          drag.current = null;
          const dist = Math.abs(dx) > Math.abs(dy) ? dx : dy;
          if (Math.abs(dist) > 35 && items.length > 1) {
            swiped.current = true;
            select(dist < 0 ? 1 : -1);
          }
        }}
        onClick={(e) => {
          if (swiped.current && e.detail) return;
          if (controller.current) controller.current.expand();
          else open(item);
        }}
      >
        <span>
          <ArrowUpRight size={21} />
        </span>
      </button>
      {items.length > 1 && (
        <div className="reel-notches">
          {items.map((entry, i) =>
            Math.abs(i - active) <= 5 ? (
              <button
                key={entry.id}
                aria-current={active === i}
                aria-label={"Show " + entry.title}
                onClick={() => select(i - active)}
              />
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
