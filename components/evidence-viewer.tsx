"use client";
import Image from "next/image";
import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  Download,
  LoaderCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  Film,
  Files,
} from "lucide-react";
import "./evidence-viewer.css";
import type { Entry } from "@/lib/content";
import { issuerOf } from "@/lib/issuer";
import { IssuerMark, IssuerCover } from "./issuer-art";
import AwardCover from "./award-cover";
import MediaAlbum from "./media-album";
import ResumePdfPreview from "./resume-pdf-preview";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
export default function EvidenceViewer({
  entry,
  onClose,
  ...effects
}: {
  entry: Entry | null;
  onClose: () => void;
  motion?: boolean;
  depth?: boolean;
}) {
  if (!entry) return null;
  return <MediaDialog key={entry.id} entry={entry} onClose={onClose} {...effects} />;
}

function MediaDialog({
  entry,
  onClose,
  motion,
  depth,
}: {
  entry: Entry;
  onClose: () => void;
  motion?: boolean;
  depth?: boolean;
}) {
  const primary = entry.media || entry.image;
  const issuer = issuerOf(entry);
  const files: NonNullable<Entry["attachments"]> = [
    ...(primary ? [{ url: primary, caption: "Original" }] : []),
    ...(entry.attachments ?? []).filter((file) => file.url !== primary),
  ];
  const [index, setIndex] = useState(0);
  const current = files[index];
  const url = current?.url || "";
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  function select(i: number) {
    if (i === index) return;
    setZoom(false);
    setFailed(false);
    setLoaded(false);
    setIndex((i + files.length) % files.length);
  }
  const [document, setDocument] = useState<{
    url: string;
    type: string;
    bytes?: Uint8Array;
    error?: string;
  } | null>(null);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    if (!url.startsWith("/api/media/") && !/\.pdf(?:\?|$)/i.test(url)) return;
    fetch(url.startsWith("/api/media/") ? `${url}?info=1` : url, {
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw Error("This proof could not load. Please try again.");
        const type = url.startsWith("/api/media/")
          ? String((await r.json()).type)
          : r.headers.get("content-type") || "";
        if (type.includes("pdf")) {
          const pdf = url.startsWith("/api/media/")
            ? await fetch(url, { signal: controller.signal })
            : r;
          if (!pdf.ok) throw Error("The original document could not load.");
          const bytes = new Uint8Array(await pdf.arrayBuffer());
          if (!controller.signal.aborted) setDocument({ url, type, bytes });
        } else if (!controller.signal.aborted) setDocument({ url, type });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setDocument({ url, type: "", error: e.message });
      });
    return () => controller.abort();
  }, [url]);
  const loading =
    url &&
    (url.startsWith("/api/media/") || /\.pdf(?:\?|$)/i.test(url)) &&
    document?.url !== url;
  return (
    <Dialog
      open={!!entry}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent
        className="folio-dialog evidence-dialog"
        data-issuer={issuerOf(entry)}
      >
        {issuer !== "neutral" && (
          <span className="issuer-detail">
            <IssuerMark issuer={issuer} />
            {entry.subtitle || "Credential"}
          </span>
        )}
        <DialogTitle>{entry?.title}</DialogTitle>
        <DialogDescription
          className={issuer !== "neutral" ? "sr-only" : undefined}
        >
          {entry?.subtitle || "Supporting proof"}
        </DialogDescription>
        <div className="evidence-layout">
          <div className="evidence-deck">
            {files.length > 1 && (
              <div className="evidence-navigation">
                <button
                  aria-label="Previous file"
                  onClick={() => select(index - 1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <select
                  aria-label="Choose a supporting file"
                  value={index}
                  onChange={(e) => select(Number(e.target.value))}
                >
                  {files.map((file, i) => (
                    <option key={file.url} value={i}>
                      {i + 1} / {files.length} ·{" "}
                      {file.caption || "Supporting file"}
                    </option>
                  ))}
                </select>
                <button
                  aria-label="Next file"
                  onClick={() => select(index + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
            <div key={url} className="evidence-preview">
              {loading ? (
                <p role="status">
                  <LoaderCircle className="spin" size={18} /> Loading original…
                </p>
              ) : failed ? (
                <p role="alert">
                  Preview unavailable. Try opening the original file.
                </p>
              ) : document?.url === url && document.error ? (
                <p role="alert">{document.error}</p>
              ) : document?.url === url && document.bytes ? (
                <ResumePdfPreview
                  bytes={document.bytes}
                  label="Supporting document"
                />
              ) : (document?.url === url &&
                  document.type.startsWith("video/")) ||
                /\.(mp4|webm|mov)(?:\?|$)/i.test(url) ? (
                <video
                  onError={() => setFailed(true)}
                  controls
                  playsInline
                  preload="metadata"
                  src={url}
                  aria-label={entry?.title}
                />
              ) : document?.url === url &&
                document.type.startsWith("audio/") ? (
                <audio
                  controls
                  preload="metadata"
                  src={url}
                  aria-label={entry?.title}
                />
              ) : document?.url === url &&
                document.type &&
                !document.type.startsWith("image/") ? (
                <p>Use Open original to download this document or data file.</p>
              ) : url ? (
                <button
                  className="evidence-zoom"
                  aria-label={zoom ? "Fit image" : "Zoom in"}
                  aria-pressed={zoom}
                  onClick={() => setZoom(!zoom)}
                >
                  {!loaded && <LoaderCircle className="spin" size={22} />}
                  <Image
                    unoptimized
                    src={url}
                    alt={(index && current?.caption) || entry.title}
                    onLoad={() => setLoaded(true)}
                    onError={() => setFailed(true)}
                    width={1672}
                    height={1200}
                  />
                </button>
              ) : entry.award ? (
                <AwardCover
                  place={entry.award}
                  title={entry.coverTitle || entry.title}
                />
              ) : issuer !== "neutral" ? (
                <IssuerCover issuer={issuer} />
              ) : (
                <p>
                  {entry.link
                    ? "Follow the reference link for details."
                    : "No supporting files attached."}
                </p>
              )}
            </div>
            {files.length > 1 && (
              <div
                className="file-strip"
                role="group"
                aria-label="File thumbnails"
              >
                {files.map((file, i) => (
                  <button
                    key={file.url}
                    type="button"
                    aria-pressed={index === i}
                    aria-label={
                      "File " +
                      (i + 1) +
                      (file.caption ? " · " + file.caption : "")
                    }
                    onClick={() => select(i)}
                  >
                    {file.kind === "image" ? (
                      <Image
                        unoptimized
                        loading="lazy"
                        src={file.url}
                        alt=""
                        width={68}
                        height={48}
                      />
                    ) : file.kind === "video" ? (
                      <Film size={18} />
                    ) : file.kind === "pdf" ? (
                      <FileText size={18} />
                    ) : (
                      <Files size={18} />
                    )}
                    <span>{i + 1}</span>
                  </button>
                ))}
              </div>
            )}
            {files.length > 1 && (
              <p className="evidence-caption" aria-live="polite">
                {current?.caption || "File " + (index + 1)}
              </p>
            )}
          </div>
          <aside className="evidence-details">
            <p>{entry?.description}</p>
            <dl>
              {[
                [
                  entry.awardType ? "Event" : "Issuer / organization",
                  entry?.subtitle,
                ],
                ["Date", entry?.issued || entry?.period],
                ["Credential ID", entry?.credentialId],
                ["Expiry", entry?.expires],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
            {url && (
              <a className="button" href={url} target="_blank" rel="noreferrer">
                <Download size={16} /> Open original
              </a>
            )}
            {entry?.link && !entry.link.includes("linkedin.com/") && (
              <a
                className="underlink"
                href={entry.link}
                target="_blank"
                rel="noreferrer"
              >
                {entry.awardType ? "Event reference" : "Verify credential"}{" "}
                <ArrowUpRight size={16} />
              </a>
            )}
            <MediaAlbum items={entry.album} title={entry.title} motion={motion} depth={depth} />
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}
