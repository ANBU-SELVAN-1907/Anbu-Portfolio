"use client";
import { useState, useRef } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Eye, Folder, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { Entry } from "@/lib/content";
import { mediaType } from "@/lib/media";
import AwardCover from "./award-cover";
import { issuerNames, issuerOf, type Issuer } from "@/lib/issuer";
import { IssuerCover, IssuerMark } from "./issuer-art";
import EvidenceViewer from "./evidence-viewer";
import "./evidence-editor.css";

function kind(type = "") {
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  return type === "application/pdf" ? "pdf" : "file";
}
type Props = {
  item: Entry;
  gallery: boolean;
  busy: boolean;
  media: { id: string; name: string; type: string }[];
  patch: (edits: Partial<Entry>) => void;
  choose: (accept: (url: string) => void) => void;
  upload: (file: File) => Promise<string>;
  act: (run: () => Promise<void>) => Promise<void>;
};

export default function EvidenceEditor({
  item,
  gallery,
  busy,
  media,
  patch,
  choose,
  upload,
  act,
}: Props) {
  const [preview, setPreview] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const files = item.attachments ?? [];
  const issuer = issuerOf(item);
  const automatic = issuerOf({ ...item, issuerTheme: "auto" });
  const meta = (url: string) => media.find((m) => url === "/api/media/" + m.id);
  function move(i: number, by: number) {
    const next = [...files];
    next.splice(i + by, 0, ...next.splice(i, 1));
    patch({ attachments: next });
  }
  function addExisting(url: string) {
    if (files.some((f) => f.url === url) || url === item.media)
      return toast.message("This file is already linked.");
    patch({
      attachments: [
        ...files,
        { url, caption: "", kind: kind(meta(url)?.type) },
      ],
    });
  }
  function addFiles(selection: File[]) {
    if (selection.length + files.length > 20)
      return toast.error(
        "Choose up to " + (20 - files.length) + " more files.",
      );
    void act(async () => {
      const next = [...files];
      try {
        for (const file of selection) {
          const url = await upload(file);
          if (!next.some((f) => f.url === url) && url !== item.media)
            next.push({
              url,
              caption: "",
              kind: kind(mediaType(file.name, file.type) || ""),
            });
        }
      } finally {
        if (next.length > files.length) patch({ attachments: next });
      }
    });
  }
  return (
    <div className="evidence-editor wide">
      {gallery && (
        <label className="theme-pick" data-issuer="neutral">
          <span>Recognition type</span>
          <select
            value={item.awardType || "Award"}
            onChange={(e) =>
              patch({ awardType: e.target.value as Entry["awardType"] })
            }
          >
            {["Hackathon", "Award", "Honor", "Prize"].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
      )}
      <label className="theme-pick" data-issuer={issuer}>
        <IssuerMark issuer={issuer} />
        <span>{gallery ? "Event theme" : "Issuer theme"}</span>
        <select
          value={item.issuerTheme || "auto"}
          onChange={(e) =>
            patch({ issuerTheme: e.target.value as Entry["issuerTheme"] })
          }
        >
          <option value="auto">Automatic · {issuerNames[automatic]}</option>
          {(Object.keys(issuerNames) as Issuer[]).map((key) => (
            <option key={key} value={key}>
              {issuerNames[key]}
            </option>
          ))}
        </select>
      </label>
      <p>
        Automatic uses the issuer, title and tags, in that order. Ranked awards
        use the medal design unless you choose a theme.
      </p>
      <div className="cover-tools">
        <div className="cover-sample">
          {item.image ? (
            <Image
              unoptimized
              src={item.image}
              width={220}
              height={170}
              alt="Custom thumbnail"
            />
          ) : item.award ? (
            <AwardCover
              place={item.award}
              title={item.coverTitle || item.title}
            />
          ) : issuer !== "neutral" ? (
            <IssuerCover key={issuer} issuer={issuer} />
          ) : (
            <span>Auto cover</span>
          )}
        </div>
        <div>
          <strong>Thumbnail</strong>
          <p>
            {gallery
              ? "Choose a cover image above or enter a rank for an illustrated medal. A custom image takes priority."
              : "Choose a cover above. The primary file opens when visitors select it."}
          </p>
          {gallery && (
            <div className="award-inputs">
              <label>
                Rank
                <input
                  value={item.award ?? ""}
                  maxLength={3}
                  placeholder="2"
                  onChange={(e) => patch({ award: e.target.value })}
                />
              </label>
              <label>
                Medal title
                <input
                  value={item.coverTitle ?? ""}
                  maxLength={40}
                  placeholder={item.title}
                  onChange={(e) => patch({ coverTitle: e.target.value })}
                />
              </label>
            </div>
          )}
          {item.image && (
            <button type="button" onClick={() => patch({ image: "" })}>
              Clear cover
            </button>
          )}
        </div>
      </div>
      <strong>Supporting files · {files.length} / 20</strong>
      <p>
        The primary file opens first. Add JPG, PNG, WebP, PDF, MP4 or WebM files
        in viewing order. Up to 100 MiB per file. Removing a link keeps the
        original in your library.
      </p>
      {files.map((f, i) => {
        const file = meta(f.url);
        return (
          <div className="support-row" key={f.url}>
            <div>
              <a target="_blank" rel="noreferrer" href={f.url}>
                {i + 1}. {file?.name || f.url} ↗
              </a>
              <input
                maxLength={160}
                aria-label={"Caption for file " + (i + 1)}
                placeholder="Add a caption"
                value={f.caption}
                onChange={(e) =>
                  patch({
                    attachments: files.map((a, j) =>
                      i === j ? { ...a, caption: e.target.value } : a,
                    ),
                  })
                }
              />
            </div>
            <div>
              {file?.type.startsWith("image/") && (
                <button
                  type="button"
                  disabled={item.image === f.url}
                  onClick={() => patch({ image: f.url })}
                >
                  {item.image === f.url ? "Cover" : "Use as cover"}
                </button>
              )}
              <button
                type="button"
                aria-label={"Move file " + (i + 1) + " up"}
                disabled={!i}
                onClick={() => move(i, -1)}
              >
                <ArrowUp size={16} />
              </button>
              <button
                type="button"
                aria-label={"Move file " + (i + 1) + " down"}
                disabled={i === files.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown size={16} />
              </button>
              <button
                type="button"
                aria-label={"Unlink file " + (i + 1)}
                onClick={() =>
                  patch({ attachments: files.filter((_, j) => i !== j) })
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        );
      })}
      <input
        hidden
        ref={input}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,application/pdf"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) addFiles(files);
        }}
      />
      <div className="field-tools">
        <button
          type="button"
          disabled={busy || files.length >= 20}
          onClick={() => input.current?.click()}
        >
          <Upload size={15} /> Upload files
        </button>
        <button
          type="button"
          disabled={busy || files.length >= 20}
          onClick={() => choose(addExisting)}
        >
          <Folder size={15} /> From library
        </button>
        <button type="button" onClick={() => setPreview(true)}>
          <Eye size={15} /> Preview
        </button>
      </div>
      <EvidenceViewer
        entry={preview ? item : null}
        onClose={() => setPreview(false)}
      />
    </div>
  );
}
