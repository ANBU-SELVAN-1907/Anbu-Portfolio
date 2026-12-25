"use client";
import { useEffect, useRef } from "react";

// Scope all effects to chapters below the introduction. Content remains
// readable without JavaScript and when motion preferences change.
export default function ChapterEffects({
  enabled,
  reveal,
  depth,
}: {
  enabled: boolean;
  reveal: boolean;
  depth: boolean;
}) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = marker.current?.closest("main");
    if (!root || !enabled) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const chapters = root.querySelectorAll<HTMLElement>(".folio-section");
    const visible = new Set<HTMLElement>();
    let frame = 0,
      last: HTMLElement | null = null;
    function update() {
      frame = 0;
      if (reduce.matches) return;
      for (const section of visible) {
        const box = section.getBoundingClientRect();
        const progress = Math.max(
          0,
          Math.min(1, (innerHeight - box.top) / (innerHeight + box.height)),
        );
        section.style.setProperty("--travel", progress.toFixed(4));
      }
    }
    function schedule() {
      if (!frame && visible.size && !reduce.matches)
        frame = requestAnimationFrame(update);
    }
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          visible.add(el);
          if (reveal && !reduce.matches) el.classList.add("chapter-arrived");
        } else visible.delete(el);
      }
      schedule();
    });
    function reset() {
      if (!last) return;
      for (const name of ["--rx", "--ry", "--mx", "--my"])
        last.style.removeProperty(name);
      last = null;
    }
    function move(e: PointerEvent) {
      if (e.pointerType === "touch" || reduce.matches) return;
      const tile =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>(
              ".folio-section [data-tilt], .work-story .project-index-card, .credentials-story .credential, .builder-promo .builder-glyph",
            )
          : null;
      if (tile !== last) reset();
      if (!tile) return;
      last = tile;
      const box = tile.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width,
        y = (e.clientY - box.top) / box.height;
      tile.style.setProperty("--rx", (0.5 - y) * 12 + "deg");
      tile.style.setProperty("--ry", (x - 0.5) * 15 + "deg");
      tile.style.setProperty("--mx", x * 100 + "%");
      tile.style.setProperty("--my", y * 100 + "%");
    }
    function preference() {
      reset();
      for (const el of chapters) {
        el.classList.toggle("chapter-depth", depth && !reduce.matches);
        if (reduce.matches) el.style.removeProperty("--travel");
      }
      schedule();
    }
    preference();
    if (reveal) {
      chapters.forEach((el) => io.observe(el));
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
    }
    if (depth) {
      root.addEventListener("pointermove", move, { passive: true });
      root.addEventListener("pointerleave", reset);
    }
    reduce.addEventListener("change", preference);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      reset();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", reset);
      reduce.removeEventListener("change", preference);
      for (const el of chapters) {
        el.classList.remove("chapter-arrived", "chapter-depth");
        el.style.removeProperty("--travel");
      }
    };
  }, [enabled, reveal, depth]);
  return <span hidden ref={marker} />;
}
