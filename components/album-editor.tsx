"use client";
import { useRef, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Images,
  Trash2,
  Upload,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";
import type { AlbumItem } from "@/lib/content";
import { mediaType } from "@/lib/media";
import MediaAlbum, { AlbumThumb } from "./media-album";
import "./album-editor.css";

export const albumAccept =
  "image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf";
const limit = 60;
function kind(type: string): AlbumItem["kind"] {
  if (!albumAccept.split(",").includes(type))
    throw Error("Choose a JPG, PNG, WebP, MP4, WebM or PDF.");
  return type === "application/pdf"
    ? "pdf"
    : type.startsWith("image/")
      ? "image"
      : "video";
}
type Props = {
  title: string;
  label: string;
  items?: AlbumItem[];
  busy: boolean;
  choose: (
    poster: boolean,
    accept: (url: string, type: string) => void,
  ) => void;
  upload: (file: File) => Promise<string>;
  refresh: () => Promise<void>;
  update: (items: AlbumItem[]) => void;
  act: (fn: () => Promise<void>) => Promise<void>;
};

export default function AlbumEditor({
  title,
  label,
  items = [],
  busy,
  choose,
  upload,
  refresh,
  update,
  act,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState("");
  function add(files: File[]) {
    if (!files.length) return;
    if (items.length + files.length > limit)
      return toast.error(
        "Choose up to " + (limit - items.length) + " more files.",
      );
    void act(async () => {
      const batch = files.map((file) => ({
        file,
        kind: kind(mediaType(file.name, file.type)),
      }));
      const next = [...items];
      try {
        for (const [i, entry] of batch.entries()) {
          setProgress("Uploading " + (i + 1) + " / " + batch.length);
          const url = await upload(entry.file);
          if (!next.some((x) => x.url === url))
            next.push({ url, kind: entry.kind, caption: "" });
        }
      } finally {
        setProgress("");
        if (next.length > items.length) {
          update(next);
          await refresh();
          toast.success(
            "Added " + (next.length - items.length) + " to the gallery.",
          );
        }
      }
    });
  }
  function move(i: number, to: number) {
    const next = items.slice();
    next.splice(to, 0, ...next.splice(i, 1));
    update(next);
  }
  function edit(i: number, patch: Partial<AlbumItem>) {
    update(items.map((x, j) => (i === j ? { ...x, ...patch } : x)));
  }
  return (
    <details className="album-editor wide">
      <summary>
        <Images size={18} />
        <strong>{label}</strong>
        <span>
          {items.length} / {limit}
        </span>
      </summary>
      <p>
        The first file is the cover. Add an optional thumbnail to any file.
        Galleries appear after you publish and disappear when empty.
      </p>
      <div className="album-actions">
        <input
          ref={input}
          type="file"
          hidden
          multiple
          accept={albumAccept}
          disabled={busy}
          onChange={(e) => {
            add(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <button
          className="button"
          type="button"
          disabled={busy || items.length >= limit}
          onClick={() => input.current?.click()}
        >
          <Upload size={16} />
          {progress || "Upload files"}
        </button>
        <button
          className="button"
          type="button"
          disabled={busy || items.length >= limit}
          onClick={() =>
            choose(false, (url, type) => {
              if (items.some((f) => f.url === url))
                return toast.message("Already in this gallery.");
              update([...items, { url, kind: kind(type), caption: "" }]);
            })
          }
        >
          <FolderOpen size={16} />
          Media library
        </button>
      </div>
      <p>JPG, PNG, WebP, MP4, WebM or PDF · up to 100 MiB each</p>
      {items.length > 0 && (
        <>
          <MediaAlbum items={items} title={title} />
          <div className="album-list">
            {items.map((file, i) => (
              <div key={file.url} className="album-edit-row">
                <AlbumThumb item={file} />
                <input
                  type="text"
                  aria-label={"Caption for file " + (i + 1)}
                  maxLength={160}
                  placeholder={i === 0 ? "Cover caption" : "Caption"}
                  disabled={busy}
                  value={file.caption}
                  onChange={(e) => edit(i, { caption: e.target.value })}
                />
                <div className="album-actions">
                  {i > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => move(i, 0)}
                    >
                      Make cover
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      choose(true, (url) => edit(i, { poster: url }))
                    }
                  >
                    Thumbnail
                  </button>
                  {file.poster && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => edit(i, { poster: "" })}
                    >
                      Reset thumbnail
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={"Move file " + (i + 1) + " up"}
                    disabled={busy || !i}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label={"Move file " + (i + 1) + " down"}
                    disabled={busy || i === items.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label={"Remove file " + (i + 1) + " from gallery"}
                    disabled={busy}
                    onClick={() =>
                      update(items.filter((x) => x.url !== file.url))
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </details>
  );
}
