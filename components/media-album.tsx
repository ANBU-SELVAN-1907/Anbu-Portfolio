"use client";
import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  FileText,
  Film,
  ImageOff,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { AlbumItem } from "@/lib/content";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import ResumePdfPreview from "./resume-pdf-preview";
import "./media-album.css";

const number = (n: number) => String(n).padStart(2, "0");
const types = { image: "Photo", video: "Video", pdf: "PDF" };

export function AlbumThumb({ item }: { item: AlbumItem }) {
  const source = item.poster || (item.kind === "image" ? item.url : "");
  const [failed, setFailed] = useState("");
  const Icon =
    item.kind === "pdf" ? FileText : item.kind === "video" ? Film : ImageOff;
  return (
    <span className="album-thumb" data-kind={item.kind} aria-hidden>
      {source && source !== failed ? (
        <Image
          src={source}
          alt=""
          fill
          unoptimized
          loading="lazy"
          onError={() => setFailed(source)}
        />
      ) : (
        <Icon size={22} />
      )}
      {item.kind !== "image" && <small>{types[item.kind]}</small>}
    </span>
  );
}

function Frame({ item, label }: { item: AlbumItem; label: string }) {
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (failed)
    return (
      <div className="album-error" role="status">
        <ImageOff /> Preview unavailable. Open the original file below.
      </div>
    );
  if (item.kind === "pdf")
    return (
      <div className="album-pages">
        <ResumePdfPreview url={item.url} label={label} />
      </div>
    );
  if (item.kind === "video")
    return (
      <video
        controls
        playsInline
        preload="metadata"
        poster={item.poster || undefined}
        aria-label={label}
        src={item.url}
        onError={() => setFailed(true)}
      />
    );
  return (
    <button
      className="album-photo"
      data-zoom={zoom}
      data-loaded={loaded}
      aria-label={zoom ? "Fit photo" : "Enlarge photo"}
      aria-pressed={zoom}
      onClick={(event) => {
        const frame = event.currentTarget;
        setZoom(!zoom);
        if (!zoom) {
          requestAnimationFrame(() =>
            frame.scrollTo({
              left: (frame.scrollWidth - frame.clientWidth) / 2,
              top: (frame.scrollHeight - frame.clientHeight) / 2,
            }),
          );
        } else frame.scrollTo(0, 0);
      }}
    >
      <Image
        src={item.url}
        alt={label}
        unoptimized
        loading="eager"
        width={1600}
        height={1100}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
      <span>{zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}</span>
    </button>
  );
}

export default function MediaAlbum({
  items,
  title,
  motion = true,
  depth = true,
}: {
  items?: AlbumItem[];
  title: string;
  motion?: boolean;
  depth?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const strip = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  if (!items?.length) return null;
  const count = items.length;
  const active = Math.min(index, count - 1);
  const item = items[active];
  const caption = item.caption || title;
  function select(next: number) {
    if (count < 2 || next === active) return;
    const target = (next + count) % count;
    setDirection(next > active ? 1 : -1);
    setIndex(target);
    const rail = strip.current;
    const thumb = rail?.children[target] as HTMLElement | undefined;
    if (rail && thumb)
      rail.scrollTo({
        left: thumb.offsetLeft - (rail.clientWidth - thumb.offsetWidth) / 2,
        behavior:
          motion && !matchMedia("(prefers-reduced-motion:reduce)").matches
            ? "smooth"
            : "instant",
      });
  }
  return (
    <div className="album-mount" data-motion={motion} data-depth={depth}>
      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            setIndex(0);
            setDirection(1);
          }
        }}
      >
        <DialogTrigger asChild>
          <button
            type="button"
            className="album-open"
            aria-label={
              "Open gallery for " +
              title +
              ", " +
              count +
              (count === 1 ? " file" : " files")
            }
            onPointerMove={(e) => {
              if (!motion || !depth || e.pointerType !== "mouse") return;
              const el = e.currentTarget,
                r = el.getBoundingClientRect();
              el.style.setProperty(
                "--ax",
                ((e.clientX - r.left) / r.width - 0.5) * 14 + "deg",
              );
              el.style.setProperty(
                "--ay",
                (0.5 - (e.clientY - r.top) / r.height) * 12 + "deg",
              );
            }}
            onPointerLeave={(e) => {
              e.currentTarget.style.removeProperty("--ax");
              e.currentTarget.style.removeProperty("--ay");
            }}
          >
            <span className="album-fan">
              {items.slice(0, 3).map((file) => (
                <AlbumThumb key={file.url} item={file} />
              ))}
            </span>
            <span className="album-intro">
              <strong>{items[0].caption || title}</strong>
              <span>View gallery · {number(count)}</span>
            </span>
            <span className="album-expand">
              <Expand size={17} />
            </span>
          </button>
        </DialogTrigger>
        <DialogContent
          className="album-view"
          data-motion={motion}
          data-depth={depth}
          onKeyDown={(e) => {
            if (
              e.target instanceof HTMLVideoElement ||
              e.altKey ||
              e.metaKey ||
              e.ctrlKey
            )
              return;
            const next = (
              {
                ArrowLeft: active - 1,
                ArrowRight: active + 1,
                Home: 0,
                End: count - 1,
              } as Record<string, number>
            )[e.key];
            if (typeof next === "number") {
              e.preventDefault();
              e.stopPropagation();
              select(next);
            }
          }}
        >
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Gallery. Use the arrow keys to browse and Escape to close.
          </DialogDescription>
          <div
            className="album-stage"
            style={{ "--slide": direction } as CSSProperties}
            onTouchStart={(e) => {
              const t = e.touches[0];
              touch.current =
                e.touches.length === 1 &&
                item.kind === "image" &&
                !(e.target as Element).closest('[data-zoom="true"]')
                  ? { x: t.clientX, y: t.clientY }
                  : null;
            }}
            onTouchCancel={() => {
              touch.current = null;
            }}
            onTouchEnd={(e) => {
              const start = touch.current;
              touch.current = null;
              if (!start) return;
              const t = e.changedTouches[0],
                dx = start.x - t.clientX;
              if (
                Math.abs(dx) > 48 &&
                Math.abs(dx) > 1.5 * Math.abs(start.y - t.clientY)
              )
                select(active + Math.sign(dx));
            }}
          >
            <div key={item.url} className="album-frame">
              <Frame item={item} label={caption} />
            </div>
          </div>
          <div className="album-toolbar">
            <div className="album-note" aria-live="polite" aria-atomic="true">
              <span>
                {number(active + 1)} / {number(count)} · {types[item.kind]}
              </span>
              {item.caption && <strong>{item.caption}</strong>}
            </div>
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              aria-label="Open original file"
              title="Open original"
            >
              <ArrowUpRight size={20} />
            </a>
            {count > 1 && (
              <>
                <button
                  aria-label="Previous file"
                  onClick={() => select(active - 1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Next file"
                  onClick={() => select(active + 1)}
                >
                  <ChevronRight />
                </button>
              </>
            )}
          </div>
          {count > 1 && (
            <div className="album-strip" ref={strip}>
              {items.map((file, i) => (
                <button
                  key={file.url}
                  aria-label={
                    "View " +
                    types[file.kind] +
                    " " +
                    (i + 1) +
                    (file.caption ? ", " + file.caption : "")
                  }
                  aria-current={i === active}
                  onClick={() => select(i)}
                >
                  <AlbumThumb item={file} />
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
