"use client";
import { useRef } from "react";
import {
  House,
  Layers3,
  UserRound,
  BadgeCheck,
  Route,
  Trophy,
  Send,
} from "lucide-react";
import "./section-dock.css";

const icons: Record<string, typeof House> = {
  home: House,
  work: Layers3,
  about: UserRound,
  credentials: BadgeCheck,
  experience: Route,
  awards: Trophy,
  contact: Send,
};

export default function SectionDock({
  links,
  active,
  motion,
}: {
  links: { id: string; label: string }[];
  active: string;
  motion: boolean;
}) {
  const dock = useRef<HTMLElement>(null);
  // Measure stable link targets, then magnify only their inner artwork.
  function focusAt(clientX?: number) {
    if (!dock.current || !motion) return;
    const nodes = Array.from(dock.current.querySelectorAll("a"));
    const weights = nodes.map((node) => {
      if (clientX === undefined) return 0;
      const box = node.getBoundingClientRect();
      const distance = Math.min(
        1,
        Math.abs(clientX - box.left - box.width / 2) / (box.width * 1.72),
      );
      return (1 + Math.cos(Math.PI * distance)) / 2;
    });
    nodes.forEach((node, i) =>
      node.style.setProperty("--lift", weights[i].toFixed(3)),
    );
  }
  return (
    <nav
      ref={dock}
      aria-label="Section navigation"
      className="magnetic-dock section-dock"
      data-lift={motion}
      onPointerMove={(e) => {
        if (e.pointerType !== "touch") focusAt(e.clientX);
      }}
      onPointerLeave={() => focusAt()}
      onBlur={() => focusAt()}
    >
      {links.map(({ id, label }) => {
        const Icon = icons[id] ?? Layers3;
        return (
          <a
            key={id}
            href={"#" + id}
            aria-label={id === "credentials" ? "Certifications" : label}
            aria-current={active === id ? "location" : undefined}
            onFocus={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              focusAt(r.left + r.width / 2);
            }}
          >
            <span className="dock-tile">
              <Icon aria-hidden size={19} strokeWidth={1.7} />
              <span>{label}</span>
            </span>
          </a>
        );
      })}
    </nav>
  );
}
