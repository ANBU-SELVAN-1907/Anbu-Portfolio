"use client";
import Image from "next/image";
import { useState, useRef, useEffect, type CSSProperties } from "react";
import AwardCover from "./award-cover";
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Search,
  X,
  Maximize2,
  Award,
  Check,
} from "lucide-react";
import type { Entry } from "@/lib/content";
import ParticleField from "./particle-field";
import { issuerOf, issuerNames, type Issuer } from "@/lib/issuer";
import { IssuerCover, IssuerMark } from "./issuer-art";

type Props = {
  entries: Entry[];
  settings: Record<string, string>;
  open: (entry: Entry) => void;
};
const number = (i: number) => String(i).padStart(2, "0");
const label = (entry: Entry) =>
  entry.title.replace(/^SAP Certified\s*[-–—]\s*/i, "");
const source = (entry: Entry) =>
  entry.image ||
  (!entry.award && /\.(png|jpe?g|webp)(?:\?|$)/i.test(entry.media || "")
    ? entry.media
    : "") ||
  "";

function Artwork({ item, badge = false }: { item: Entry; badge?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [resolved, setResolved] = useState("");
  const src = source(item) || resolved;
  useEffect(() => {
    const url = item.media;
    if (item.image || item.award || !url?.startsWith("/api/media/")) return;
    const controller = new AbortController();
    fetch(url + "?info=1", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!controller.signal.aborted && data?.type?.startsWith("image/"))
          setResolved(url);
      })
      .catch(() => {
        /* Keep the seal if the preview isn't available. */
      });
    return () => controller.abort();
  }, [item.image, item.media, item.award]);
  const [sapPage, setSapPage] = useState(false);
  const crop = badge && sapPage;
  if (src && !failed)
    return (
      <span className={crop ? "proof-art proof-badge" : "proof-art"}>
        <span className="proof-loader" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <Image
          unoptimized
          src={src}
          alt=""
          width={1100}
          height={850}
          loading="lazy"
          onLoad={(e) => {
            const image = e.currentTarget;
            if (
              badge &&
              /\bsap\b/i.test(item.title + " " + item.subtitle) &&
              Math.abs(image.naturalWidth / image.naturalHeight - 22 / 17) <
                0.001
            )
              setSapPage(true);
            image.classList.add("proof-ready");
          }}
          onError={() => setFailed(true)}
        />
      </span>
    );
  if (item.award)
    return (
      <AwardCover place={item.award} title={item.coverTitle || item.title} />
    );
  if (issuerOf(item) !== "neutral")
    return <IssuerCover issuer={issuerOf(item)} />;
  return (
    <span className="proof-seal" aria-hidden>
      <svg
        viewBox="-120 -120 240 240"
        fill="none"
        stroke="currentColor"
        strokeWidth=".65"
      >
        {Array.from({ length: 42 }, (_, i) => (
          <ellipse
            key={i}
            rx="108"
            ry="48"
            transform={"rotate(" + (i * 180) / 42 + ")"}
          />
        ))}
        <circle r="39" strokeDasharray="1 3" />
      </svg>
      <Award size={33} strokeWidth={1.3} />
      <strong>{item.subtitle || item.title}</strong>
    </span>
  );
}

export function AboutCredentials({ entries, settings, open }: Props) {
  const groups = Array.from(new Set(entries.map(issuerOf)));
  const spotlight = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = spotlight.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        node.classList.add("in-view");
        observer.disconnect();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const [selection, setSelection] = useState<Issuer>(groups[0]);
  const issuer = groups.includes(selection) ? selection : groups[0];
  const items = entries.filter((x) => issuerOf(x) === issuer);
  const name = issuerNames[issuer];
  return (
    <div className="spotlight" ref={spotlight} data-issuer={issuer}>
      <div className="spotlight-head">
        <h3 aria-live="polite">
          {settings.spotlightTitle.replaceAll("{issuer}", name)}
        </h3>
        {settings.spotlightNote && (
          <p>{settings.spotlightNote.replaceAll("{issuer}", name)}</p>
        )}
      </div>
      {groups.length > 1 && (
        <div
          className="issuer-tabs"
          role="group"
          aria-label="Certifications by issuer"
        >
          {groups.map((key, i) => (
            <button
              type="button"
              data-issuer={key}
              key={key}
              aria-pressed={issuer === key}
              onClick={() => setSelection(key)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                e.preventDefault();
                const next =
                  (i + (e.key === "ArrowRight" ? 1 : -1) + groups.length) %
                  groups.length;
                setSelection(groups[next]);
                e.currentTarget.parentElement
                  ?.querySelectorAll("button")
                  [next]?.focus({ preventScroll: true });
              }}
            >
              <IssuerMark issuer={key} />
              {issuerNames[key]}
              <small>
                {number(entries.filter((x) => issuerOf(x) === key).length)}
              </small>
            </button>
          ))}
        </div>
      )}
      <div className="spotlight-grid" key={issuer} data-count={items.length}>
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            className="spotlight-item"
            style={{ "--slot": i % 3 } as CSSProperties}
            onClick={() => open(item)}
            aria-label={"View " + item.title}
          >
            <span className="spotlight-print" data-tilt>
              <span className="proof-code mono">
                {number(i + 1)} / {item.subtitle || name}
              </span>
              <span className="spotlight-orbit" aria-hidden />
              <Artwork item={item} badge key={item.image + item.media} />
              <span className="spotlight-launch">
                <ArrowUpRight size={20} />
              </span>
            </span>
            <span className="spotlight-name">{label(item)}</span>
            <span className="mono">{item.issued || item.period}</span>
            {items.length === 1 && (
              <span className="issuer-summary">
                {item.description}
                <strong>
                  View details <ArrowUpRight size={17} />
                </strong>
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AchievementGallery({ entries, settings, open }: Props) {
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [limit, setLimit] = useState(6);
  const touch = useRef<[number, number] | null>(null);
  const swiped = useRef(false);
  const options = Array.from(
    new Set(entries.map((item) => item.awardType || "Award")),
  );
  const results = entries.filter(
    (item) =>
      (!filter || (item.awardType || "Award") === filter) &&
      [
        item.title,
        item.subtitle,
        item.description,
        item.tags,
        item.awardType,
        item.period,
        item.issued,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const position = Math.min(index, results.length - 1);
  const item = results[position];
  const select = (by: number) =>
    setIndex((position + by + results.length) % results.length);
  function reset() {
    setIndex(0);
    setLimit(6);
  }
  const stage = useRef<HTMLDivElement>(null);
  return (
    <div className="archive">
      {entries.length > 1 && (
        <div className="archive-tools">
          <label>
            <Search size={17} />
            <input
              type="search"
              aria-label="Search awards"
              value={query}
              placeholder="Search awards"
              onChange={(e) => {
                setQuery(e.target.value);
                reset();
              }}
            />
          </label>
          {options.length > 1 && (
            <div
              role="group"
              aria-label="Filter awards"
              className="archive-filters"
            >
              {["", ...options].map((tag) => (
                <button
                  key={tag}
                  aria-pressed={filter === tag}
                  onClick={() => {
                    setFilter(tag);
                    reset();
                  }}
                >
                  {tag || "All"}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {!item ? (
        <div className="archive-empty" role="status">
          No awards match these filters.
          <button
            onClick={() => {
              setQuery("");
              setFilter("");
              reset();
            }}
          >
            <X size={16} /> Clear filters
          </button>
        </div>
      ) : (
        <>
          <div
            className="proof-stage"
            data-issuer={issuerOf(item)}
            ref={stage}
            tabIndex={0}
            role="region"
            aria-label="Featured award"
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                select(e.key === "ArrowRight" ? 1 : -1);
              }
            }}
          >
            {settings.motion === "on" && settings.galleryParticles === "on" && (
              <ParticleField key={issuerOf(item)} active={item.id} />
            )}
            <div className="proof-exhibit" key={item.id}>
              <div className="proof-orbits" aria-hidden>
                <i />
                <i />
                <i />
              </div>
              <button
                className="proof-object"
                data-tilt
                aria-label={"Open " + item.title}
                onPointerDown={() => {
                  swiped.current = false;
                }}
                onTouchStart={(e) => {
                  touch.current = [e.touches[0].clientX, e.touches[0].clientY];
                }}
                onTouchEnd={(e) => {
                  if (!touch.current) return;
                  const dx = e.changedTouches[0].clientX - touch.current[0],
                    dy = e.changedTouches[0].clientY - touch.current[1];
                  touch.current = null;
                  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.35) {
                    swiped.current = true;
                    select(dx > 0 ? -1 : 1);
                  }
                }}
                onClick={(e) => {
                  if (!swiped.current || !e.detail) open(item);
                }}
              >
                <Artwork item={item} />
                <span className="proof-expand">
                  <Maximize2 size={18} />
                </span>
              </button>
            </div>
            <div className="proof-info">
              <div
                className="proof-copy"
                key={item.id}
                aria-live="polite"
                aria-atomic="true"
              >
                <p className="mono">
                  {item.awardType} {item.subtitle && " / " + item.subtitle}{" "}
                  {item.issued || item.period
                    ? " / " + (item.issued || item.period)
                    : ""}
                </p>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <button className="proof-details" onClick={() => open(item)}>
                  {item.attachments?.length
                    ? "View gallery"
                    : item.media
                      ? "View evidence"
                      : "View details"}{" "}
                  <ArrowUpRight size={18} />
                </button>
              </div>
              {results.length > 1 && (
                <div className="archive-controls">
                  <button
                    disabled={results.length === 1}
                    aria-label="Previous award"
                    onClick={() => select(-1)}
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <button
                    disabled={results.length === 1}
                    aria-label="Next award"
                    onClick={() => select(1)}
                  >
                    <ArrowRight size={20} />
                  </button>
                  <span className="mono">
                    {number(position + 1)} / {number(results.length)}
                  </span>
                  <span aria-hidden>
                    <i
                      style={{
                        transform:
                          "scaleX(" + (position + 1) / results.length + ")",
                      }}
                    />
                  </span>
                </div>
              )}
            </div>
          </div>
          {results.length > 1 && (
            <div className="archive-index" aria-label="Awards index">
              {results.slice(0, limit).map((entry, i) => (
                <button
                  key={entry.id}
                  aria-pressed={position === i}
                  onClick={() => {
                    setIndex(i);
                    stage.current?.focus({ preventScroll: true });
                    stage.current?.scrollIntoView({
                      block: "center",
                      behavior:
                        settings.motion === "on" &&
                        !matchMedia("(prefers-reduced-motion: reduce)").matches
                          ? "smooth"
                          : "instant",
                    });
                  }}
                >
                  <span className="mono">
                    {position === i ? <Check size={15} /> : number(i + 1)}
                  </span>
                  <span>{label(entry)}</span>
                  <span className="mono">{entry.period}</span>
                  <ArrowUpRight size={16} />
                </button>
              ))}
            </div>
          )}
          {results.length > limit && (
            <button
              className="proof-more"
              onClick={() => setLimit((n) => n + 6)}
            >
              Show more awards ({results.length - limit})
            </button>
          )}
        </>
      )}
    </div>
  );
}
