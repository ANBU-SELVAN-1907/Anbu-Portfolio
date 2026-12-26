"use client";
import Image from "next/image";
import { useEffect, useEffectEvent, useLayoutEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Toaster, toast } from "sonner";
import {
  Plus,
  Copy,
  ChevronDown,
  Undo2,
  Redo2,
  Search,
  LogOut,
  ArrowUp,
  ArrowDown,
  Trash2,
  Save,
  ArrowUpRight,
  Check,
  LayoutDashboard,
  User,
  Layers,
  Cpu,
  Briefcase,
  GraduationCap,
  MessageSquare,
  Settings,
  History,
  Folder,
  Quote,
  Award,
  Eye,
  Upload,
} from "lucide-react";
import StoragePanel from "./storage-panel";
import EvidenceEditor from "./evidence-editor";
import AlbumEditor, { albumAccept } from "./album-editor";
import PalettePicker from "./palette-picker";
import type { AlbumSection, Entry } from "@/lib/content";
import { MAX_MEDIA_BYTES, MEDIA_ACCEPT, mediaType } from "@/lib/media";
import { entry, type Content } from "@/lib/content";
import { contentSchema } from "@/lib/validation";
import {
  normalizeContent,
  themePresets,
  newEditorialContent,
} from "@/lib/editorial";
type Collection =
  | "projects"
  | "skills"
  | "experience"
  | "education"
  | "testimonials"
  | "certifications"
  | "faq"
  | "gallery"
  | "customSections";
type Media = {
  id: string;
  name: string;
  type: string;
  size: number;
  created: string;
};
type Message = {
  id: string;
  name: string;
  email: string;
  message: string;
  created: string;
  read: number;
};
type State = {
  draft: Content;
  published: Content;
  revision: number;
  updated: string;
  media: Media[];
  messages: Message[];
  history: { id: string; created: string }[];
  analytics: {
    day: string;
    views: number;
    contacts: number;
    resumes: number;
    attempts: number;
  }[];
  sources: { source: string; views: number }[];
};
const groups = [
  ["overview", "Overview", LayoutDashboard],
  ["profile", "Profile & hero", User],
  ["resume", "Resume download", Upload],
  ["projects", "Projects", Layers],
  ["skills", "Skills", Cpu],
  ["experience", "Experience", Briefcase],
  ["education", "Education", GraduationCap],
  ["testimonials", "Testimonials", Quote],
  ["certifications", "Certifications", Award],
  ["faq", "Frequently asked questions", MessageSquare],
  ["gallery", "Awards & honors", Award],
  ["customSections", "Custom chapters", Layers],
  ["media", "Media library", Folder],
  ["inbox", "Contact inbox", MessageSquare],
  ["history", "Version history", History],
  ["settings", "Site settings", Settings],
] as const;
const labels: Record<string, string> = {
  name: "Full name",
  surname: "Name suffix",
  role: "Professional title",
  eyebrow: "Hero eyebrow",
  headline: "Hero headline",
  intro: "Value proposition",
  bio: "About you",
  journey: "Your journey",
  personality: "What drives you",
  email: "Contact email",
  phone: "Phone",
  location: "Location",
  timezone: "Timezone",
  linkedin: "LinkedIn URL",
  github: "GitHub URL",
  photo: "Profile photo",
  resume: "Resume PDF",
  availability: "Contact invitation",
  contactTitle: "Contact headline",
  contactText: "Contact introduction",
  seoTitle: "Search engine title",
  seoDescription: "Search engine description",
  accent: "Accent color",
  motion: "Animated effects",
  analytics: "Aggregate visitor analytics",
  footer: "Footer line",
  workTitle: "Projects heading",
  aboutTitle: "About heading",
  skillsTitle: "Skills heading",
  experienceTitle: "Journey heading",
  title: "Title / name",
  subtitle: "Subtitle / role",
  period: "Dates / period",
  description: "Description / quote",
  tags: "Technologies / skills (comma-separated)",
  problem: "Problem & context",
  process: "Your role & process",
  outcome: "Outcome / impact",
  image: "Image",
  link: "Live demo / credential URL",
  code: "Source code URL",
};
Object.assign(labels, {
  paperColor: "Paper background color",
  inkColor: "Primary text color",
  oliveColor: "About section color",
  journeyColor: "Journey section color",
  labColor: "Projects and contact background",
  heroStamp: "Portrait stamp (one line per word)",
  labLabel: "Work chapter label",
  aboutLabel: "About chapter label",
  toolkitLabel: "Skills chapter label",
  journeyLabel: "Journey chapter label",
  credentialLabel: "Credentials chapter label",
  contactLabel: "Contact chapter label",
  heroNote: "Hero footnote",
  labNote: "Project section introduction",
  aboutNote: "About chapter note",
  credentialTitle: "Credentials heading",
  credentialNote: "Credentials introduction",
  faqTitle: "FAQ heading",
  chatbot: "Enable AI guide",
  chatTitle: "AI guide title",
  chatIntro: "AI guide introduction",
  lastUpdated: "Last updated (YYYY-MM-DD)",
  defaultTheme: "Default theme (light or dark)",
  privacyNotice: "Privacy preferences banner",
  visualTheme: "Visual theme (editorial, noir, aurora)",
  liveBackground: "Live background",
  builder: "Show resume builder app",
  introEnabled: "Fullscreen scroll introduction",
  introGreeting: "Intro greeting",
  introMiddle: "Intro middle saying",
  introFinal: "Intro closing line",
  introFrames: "Ordered intro frames (one URL per line)",
  media: "Primary file (PDF, image or video)",
  credentialId: "Credential ID",
  issued: "Issued date",
  expires: "Expiry date (optional)",
  galleryTitle: "Awards headline",
  galleryLabel: "Awards chapter label",
  spotlightTitle: "About · title ({issuer} changes with the selected theme)",
  spotlightNote: "About · featured credentials introduction",
  galleryColor: "Awards light and particle color",
  aboutSpotlight: "Place certificates in About instead of a standalone section",
  dockMotion: "Floating dock magnification",
  galleryParticles: "Interactive award particles",
  depthEffects: "3D tilt and reflections",
  chapterMotion: "Chapter entrance animations",
  galleryNote: "Awards introduction",
});
const collectionFields: Record<Collection, string[]> = {
  projects: [
    "title",
    "subtitle",
    "period",
    "description",
    "tags",
    "problem",
    "process",
    "outcome",
    "image",
    "link",
    "code",
  ],
  skills: ["title", "description", "tags"],
  experience: [
    "title",
    "subtitle",
    "period",
    "description",
    "tags",
    "media",
    "link",
  ],
  education: ["title", "subtitle", "period", "description", "tags", "link"],
  testimonials: ["title", "subtitle", "description"],
  certifications: [
    "image",
    "media",
    "credentialId",
    "issued",
    "expires",
    "title",
    "subtitle",
    "period",
    "description",
    "tags",
    "link",
  ],
  faq: ["title", "description"],
  gallery: [
    "media",
    "title",
    "subtitle",
    "period",
    "description",
    "tags",
    "image",
    "link",
  ],
  customSections: ["title", "subtitle", "description", "image", "link", "tags"],
};
const longFields = [
  "introFrames",
  "headline",
  "intro",
  "bio",
  "journey",
  "personality",
  "contactText",
  "description",
  "problem",
  "process",
  "outcome",
  "seoDescription",
  "contactTitle",
  "aboutTitle",
  "heroStamp",
  "heroNote",
  "aboutNote",
  "chatIntro",
  "credentialNote",
];
export default function Studio({ email }: { email: string }) {
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const [editHistory, setEditHistory] = useState<{
    past: Content[];
    future: Content[];
  }>({ past: [], future: [] });
  const [recovered, setRecovered] = useState<Content | null>(null);
  const [entryQuery, setEntryQuery] = useState("");
  const [entryLimit, setEntryLimit] = useState(8);
  const [openEntry, setOpenEntry] = useState("");
  const recoveryKey = "anbu-admin-draft:" + email;
  function preserveDraft(next: Content) {
    try {
      sessionStorage.setItem(
        recoveryKey,
        JSON.stringify({ content: next, revision: revision }),
      );
    } catch {}
  }
  function acceptLoaded(b: State) {
    setData(b);
    setDraft(b.draft);
    setRevision(b.revision);
    setDirty(false);
    setError("");
    setEditHistory({ past: [], future: [] });
    try {
      const raw = sessionStorage.getItem(recoveryKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const candidate = contentSchema.safeParse(parsed.content);
        if (
          candidate.success &&
          JSON.stringify(candidate.data) !== JSON.stringify(b.draft)
        )
          setRecovered(candidate.data);
      }
    } catch {}
  }
  const [data, setData] = useState<State | null>(null),
    [draft, setDraft] = useState<Content | null>(null),
    [tab, setTab] = useState("overview"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [dirty, setDirty] = useState(false),
    [confirm, setConfirm] = useState<{
      title: string;
      description: string;
      run: () => void;
    } | null>(null),
    [picker, setPicker] = useState<((url: string, type: string) => void) | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);
  const resumeUploadRef = useRef<HTMLInputElement>(null);
  const [pickerKind, setPickerKind] = useState("image");
  async function load() {
    const r = await fetch("/api/admin");
    const b = (await r.json()) as State & {
      error: string;
      revision: number;
      updated: string;
      url: string;
    };
    if (!r.ok) throw Error(b.error);
    acceptLoaded(b);
  }
  const loaded = useEffectEvent((b: State) => acceptLoaded(b));
  useEffect(() => {
    let active = true;
    fetch("/api/admin")
      .then(async (r) => {
        const b = (await r.json()) as State & { error: string };
        if (!r.ok) throw Error(b.error);
        return b;
      })
      .then((b) => {
        if (active) loaded(b);
      })
      .catch((e) => {
        if (active) setError((e as Error).message);
      });
    return () => {
      active = false;
    };
  }, [email]);
  useEffect(() => {
    const prevent = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  async function api(body: unknown) {
    const r = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const b = (await r.json()) as State & {
      error: string;
      revision: number;
      updated: string;
      url: string;
    };
    if (!r.ok) throw Error(b.error || "Unable to save.");
    return b;
  }
  async function save() {
    if (!draft) throw Error("Content not loaded");
    const b = await api({
      action: "save",
      content: draft,
      revision: revision,
    });
    setRevision(b.revision);
    setDirty(false);
    setRecovered(null);
    try {
      sessionStorage.removeItem(recoveryKey);
    } catch {}
    setData((d) =>
      d ? { ...d, updated: b.updated, draft, revision: b.revision } : d,
    );
    return b;
  }
  async function act(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
      setError("");
    } catch (e) {
      setError((e as Error).message);
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function change(next: Content) {
    if (draft)
      setEditHistory((h) => ({
        past: [...h.past, draft].slice(-30),
        future: [],
      }));
    setDraft(next);
    setDirty(JSON.stringify(next) !== JSON.stringify(data?.draft));
    preserveDraft(next);
  }
  function undoEdit() {
    const next = editHistory.past.at(-1);
    if (!next || !draft) return;
    setEditHistory({
      past: editHistory.past.slice(0, -1),
      future: [draft, ...editHistory.future].slice(0, 30),
    });
    setDraft(next);
    setDirty(JSON.stringify(next) !== JSON.stringify(data?.draft));
    preserveDraft(next);
  }
  function redoEdit() {
    const next = editHistory.future[0];
    if (!next || !draft) return;
    setEditHistory({
      past: [...editHistory.past, draft].slice(-30),
      future: editHistory.future.slice(1),
    });
    setDraft(next);
    setDirty(JSON.stringify(next) !== JSON.stringify(data?.draft));
    preserveDraft(next);
  }
  async function signOut() {
    const r = await fetch("/api/auth/session", { method: "DELETE" });
    if (!r.ok) throw Error("Sign-out failed. Please try again.");
    router.replace("/admin");
    router.refresh();
  }
  async function downloadDraftResume() {
    if (dirty) await save();
    const r = await fetch("/api/resume?preview=1");
    if (!r.ok)
      throw Error(
        "The selected resume could not download. Check the PDF or sign in again.",
      );
    const blob = await r.blob(),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "Anbu-Selvan-T-Resume.pdf";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      if (!busy && dirty)
        act(async () => {
          await save();
          toast.success("Draft saved");
        });
    }
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  function exportContent() {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download =
      "portfolio-draft-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importContent(file: File) {
    if (file.size > 250000)
      throw Error("Portfolio backups must be under 250 KB.");
    const content = normalizeContent(JSON.parse(await file.text()));
    const result = contentSchema.safeParse(content);
    if (!result.success)
      throw Error(
        "This backup does not match the portfolio format: " +
          result.error.issues[0]?.message,
      );
    setConfirm({
      title: "Replace the current draft?",
      description:
        "This imports the backup into your draft. Review its content and media links before saving or publishing. Published content stays available.",
      run: () => {
        change(result.data);
        toast.success("Backup loaded into draft. Review before publishing.");
      },
    });
  }
  async function publish() {
    const currentRevision = dirty ? (await save()).revision : revision;
    const b = await api({ action: "publish", revision: currentRevision });
    setRevision(b.revision);
    try {
      await load();
      toast.success("Portfolio published. Your changes are live.");
    } catch {
      throw Error(
        "Your portfolio was published, but refreshing the editor failed. Reload before editing again.",
      );
    }
  }
  async function refreshMedia() {
    try {
      const refresh = await fetch("/api/admin");
      if (!refresh.ok) throw Error();
      const fresh = (await refresh.json()) as State;
      setData((d) => (d ? { ...d, media: fresh.media } : d));
    } catch {
      toast.message("Your files were uploaded. Reload the library after saving your draft.");
    }
  }
  async function upload(file: File, purpose = "media", batch = false) {
    if (file.size > MAX_MEDIA_BYTES)
      throw Error(
        "Choose an original file up to 100 MiB. Files are stored without compression.",
      );
    const type = mediaType(file.name, file.type);
    if (!type)
      throw Error(
        "Unsupported file type. Choose a supported image, video, audio, document or data file.",
      );
    if (!batch) toast.message("Preparing original file…");
    const digest = await crypto.subtle.digest(
      "SHA-256",
      await file.arrayBuffer(),
    );
    const sha256 = [...new Uint8Array(digest)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
    const request = await fetch("/api/media/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "prepare",
        name: file.name,
        type,
        size: file.size,
        sha256,
        purpose,
      }),
    });
    const prepared = await request.json();
    if (!request.ok) throw Error(prepared.error);
    const put = await fetch(prepared.uploadUrl, {
      method: "PUT",
      headers: prepared.headers,
      body: file,
    }).catch(() => {
      throw Error(
        `The browser could not reach R2. In Cloudflare, open your bucket → Settings → CORS policy and allow ${window.location.origin}, PUT, content-type and x-amz-meta-sha256. Save the policy and retry. Also check your network connection.`,
      );
    });
    if (!put.ok)
      throw Error(
        "R2 upload failed. Check your bucket CORS settings and retry.",
      );
    if (!batch) toast.message("Verifying original bytes…");
    const r = await fetch("/api/media/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "finish", id: prepared.id }),
    });
    const b = await r.json();
    if (!r.ok) throw Error(b.error);
    if (!batch) {
      await refreshMedia();
      toast.success("File uploaded");
    }
    return b.url;
  }
  function field(key: string, value: string, onChange: (v: string) => void) {
    if (key === "resume") {
      const current = data?.media.find((m) => value === "/api/media/" + m.id);
      return (
        <div className="field wide resume-upload-card" key={key}>
          <span>Public resume PDF</span>
          <p>
            Visitors get this PDF when they click “Get my resume”. Upload a
            replacement, then save and publish when ready.
          </p>
          <input
            ref={resumeUploadRef}
            hidden
            type="file"
            accept=".pdf,application/pdf"
            aria-label="Upload resume PDF"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              act(async () => {
                if (
                  file.type !== "application/pdf" ||
                  !file.name.toLowerCase().endsWith(".pdf")
                )
                  throw Error("Choose a PDF resume.");
                const url = await upload(file, "resume");
                onChange(url);
                toast.success(
                  "Resume selected for your draft. Save and publish to update the download.",
                );
              });
            }}
          />
          <div className="actions">
            <button
              className="button primary"
              type="button"
              onClick={() => resumeUploadRef.current?.click()}
            >
              <Upload size={16} />
              Upload / replace resume
            </button>
            <button
              className="button"
              type="button"
              onClick={() => {
                setPickerKind("resume");
                setPicker(() => onChange);
              }}
            >
              Choose an existing PDF
            </button>
          </div>
          <strong>
            {current?.name ||
              (value === "/api/resume"
                ? "Automatic PDF from your portfolio"
                : value === "/resume.pdf"
                  ? "Bundled original resume"
                  : value || "No resume selected")}
          </strong>
          <small>
            PDF only · maximum 100 MiB for the R2 setup. Draft uploads remain
            private until published.
          </small>
          <div className="field-tools">
            {value && (
              <button type="button" onClick={() => act(downloadDraftResume)}>
                Download draft resume
              </button>
            )}
            <button type="button" onClick={() => onChange("/api/resume")}>
              Use automatic PDF
            </button>
            <button type="button" onClick={() => onChange("")}>
              Hide resume download
            </button>
          </div>
        </div>
      );
    }
    const file = ["photo", "image", "media"].includes(key);
    return (
      <label
        className={longFields.includes(key) ? "field wide" : "field"}
        key={key}
      >
        <span>
          {key === "image" && (tab === "gallery" || tab === "certifications")
            ? "Cover / thumbnail image"
            : key === "subtitle" && tab === "gallery"
              ? "Event / organization"
              : key === "subtitle" && tab === "certifications"
                ? "Issuer"
                : key === "period" && tab === "gallery"
                  ? "Date / year"
                  : labels[key] || key}
        </span>
        {["defaultTheme", "visualTheme"].includes(key) ||
        (key === "tags" && tab === "customSections") ? (
          <select
            value={value || (key === "tags" ? "paper" : "light")}
            onChange={(e) => onChange(e.target.value)}
          >
            {(key === "defaultTheme"
              ? ["light", "dark"]
              : key === "visualTheme"
                ? ["editorial", "noir", "aurora"]
                : ["paper", "lab", "journey"]
            ).map((option) => (
              <option value={option} key={option}>
                {option}
              </option>
            ))}
          </select>
        ) : longFields.includes(key) ? (
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={key === "bio" ? 5 : 3}
          />
        ) : (
          <Input
            value={value}
            type={
              key === "accent" || key.endsWith("Color")
                ? "color"
                : key === "lastUpdated"
                  ? "date"
                  : key === "email"
                    ? "email"
                    : "text"
            }
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        {file && (
          <div className="field-tools">
            <button
              type="button"
              onClick={() => {
                setPickerKind(key === "media" ? "proof" : "image");
                setPicker(() => onChange);
              }}
            >
              Upload or choose a file
            </button>
          </div>
        )}

        {["headline", "contactTitle"].includes(key) && (
          <small>Use a new line for a deliberate line break.</small>
        )}
      </label>
    );
  }
  // Uploads may finish after another edit or tab change. Keep the current draft.
  const editor = useRef<{draft: Content | null; change: typeof change} | null>(null);
  useLayoutEffect(() => { editor.current = { draft, change }; });
  function albumEditor(target: {section: AlbumSection; label:string} | {collection:Collection; item:Entry}) {
    if (!draft) return null;
    const section = "section" in target;
    const label = section ? target.label + " gallery" : "Entry gallery";
    return <AlbumEditor
      title={section ? target.label : target.item.title}
      label={label}
      items={section ? draft.albums?.[target.section] : target.item.album}
      busy={busy} act={act} upload={file=>upload(file,"media",true)}
      refresh={refreshMedia}
      choose={(poster,accept)=>{
        setPickerKind(poster ? "image" : "album");
        setPicker(()=>accept);
      }}
      update={(album)=>{
        const state = editor.current;
        if (!state?.draft) return;
        const current = state.draft;
        if ("section" in target) {
          state.change({...current,albums:{...current.albums,[target.section]:album}});
        } else {
          const entries = current[target.collection] ?? [];
          if(!entries.some(x=>x.id===target.item.id)) return;
          state.change({...current,[target.collection]:entries.map(x=>x.id===target.item.id?{...x,album}:x)});
        }
      }}
    />;
  }
  const collection = (name: Collection) =>
    draft && (
      <>
        {name !== "customSections" && albumEditor({section:name,label:"Section"})}
        {(name === "gallery" || name === "certifications") && (
          <p className="muted">
            {name === "gallery"
              ? "Add hackathon wins, awards, honors and prizes here. Upload the primary file, choose a cover and add supporting media."
              : "Each visible certificate appears once, grouped by issuer. Select a file from your library or upload the original."}
          </p>
        )}
        <div className="editor-intro">
          <p>
            Add, edit, reorder, or hide entries. Changes stay in your draft
            until you publish.
          </p>
          <button
            className="button primary"
            disabled={
              (draft[name]?.length || 0) >=
              (name === "customSections" ? 20 : 100)
            }
            onClick={() => {
              const next = entry({
                title:
                  name === "gallery"
                    ? "New award"
                    : "New " + name.replace(/s$/, ""),
                ...(name === "gallery" ? { awardType: "Award" as const } : {}),
              });
              change({ ...draft, [name]: [...(draft[name] || []), next] });
              setOpenEntry(next.id);
              setEntryQuery("");
              setEntryLimit((draft[name]?.length || 0) + 1);
            }}
          >
            <Plus size={16} />
            Add entry
          </button>
        </div>
        {(draft[name] ?? []).length === 0 && (
          <div className="empty-state">
            No entries yet. Add your first one when you&apos;re ready.
          </div>
        )}
        <div className="collection-toolbar">
          <label>
            <Search size={16} />
            <Input
              aria-label="Search entries"
              value={entryQuery}
              onChange={(e) => {
                setEntryQuery(e.target.value);
                setEntryLimit(8);
              }}
              placeholder="Find an entry…"
            />
          </label>
          <span>
            {draft[name]?.length || 0} entries ·{" "}
            {draft[name]?.filter((x) => x.visible).length || 0} visible
          </span>
        </div>
        {(draft[name] ?? [])
          .map((x, i) => ({ x, i }))
          .filter(({ x }) =>
            [x.title, x.subtitle, x.tags]
              .join(" ")
              .toLowerCase()
              .includes(entryQuery.toLowerCase()),
          )
          .slice(0, entryLimit)
          .map(({ x, i }) => (
            <article
              className="entry-editor"
              data-open={openEntry === x.id}
              key={x.id}
            >
              <div className="entry-header">
                <button
                  className="entry-disclosure"
                  aria-expanded={openEntry === x.id}
                  aria-controls={"edit-" + x.id}
                  onClick={() => setOpenEntry(openEntry === x.id ? "" : x.id)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <h3>{x.title || "Untitled"}</h3>
                  <ChevronDown size={18} />
                </button>
                <div>
                  <label className="switch-label">
                    <Switch
                      checked={x.visible}
                      onCheckedChange={(v) =>
                        change({
                          ...draft,
                          [name]: (draft[name] ?? []).map((a) =>
                            a.id === x.id ? { ...a, visible: v } : a,
                          ),
                        })
                      }
                    />
                    Visible
                  </label>
                  <button
                    aria-label="Move entry up"
                    disabled={i === 0}
                    onClick={() => {
                      const items = [...(draft[name] ?? [])];
                      [items[i - 1], items[i]] = [items[i], items[i - 1]];
                      change({ ...draft, [name]: items });
                    }}
                  >
                    <ArrowUp size={17} />
                  </button>
                  <button
                    aria-label="Move entry down"
                    disabled={i === (draft[name] ?? []).length - 1}
                    onClick={() => {
                      const items = [...(draft[name] ?? [])];
                      [items[i + 1], items[i]] = [items[i], items[i + 1]];
                      change({ ...draft, [name]: items });
                    }}
                  >
                    <ArrowDown size={17} />
                  </button>
                  {name !== "gallery" && name !== "certifications" && (
                    <button
                      aria-label={"Duplicate " + (x.title || "entry")}
                      disabled={
                        (draft[name]?.length || 0) >=
                        (name === "customSections" ? 20 : 100)
                      }
                      onClick={() => {
                        const next = {
                          ...x,
                          id: crypto.randomUUID(),
                          title: x.title + " copy",
                        };
                        const items = [...(draft[name] || [])];
                        items.splice(i + 1, 0, next);
                        change({ ...draft, [name]: items });
                        setOpenEntry(next.id);
                        setEntryLimit(items.length);
                      }}
                    >
                      <Copy size={16} />
                    </button>
                  )}
                  <button
                    aria-label="Delete entry"
                    onClick={() =>
                      setConfirm({
                        title: "Remove this entry?",
                        description:
                          "This removes the entry from your draft. The live portfolio stays unchanged until you publish.",
                        run: () =>
                          change({
                            ...draft,
                            [name]: (draft[name] ?? []).filter(
                              (a) => a.id !== x.id,
                            ),
                          }),
                      })
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
              {openEntry === x.id && (
                <div className="fields entry-fields" id={"edit-" + x.id}>
                  {Object.entries(x)
                    .filter(([k]) => collectionFields[name].includes(k))
                    .map(([k, v]) =>
                      field(k, String(v), (value) =>
                        change({
                          ...draft,
                          [name]: (draft[name] ?? []).map((a) =>
                            a.id === x.id ? { ...a, [k]: value } : a,
                          ),
                        }),
                      ),
                    )}
                  {albumEditor({collection:name,item:x})}
                  {(name === "gallery" || name === "certifications") && (
                    <EvidenceEditor
                      key={x.id}
                      item={x}
                      gallery={name === "gallery"}
                      busy={busy}
                      media={data?.media ?? []}
                      upload={upload}
                      act={act}
                      choose={(fn) => {
                        setPickerKind("proof");
                        setPicker(() => fn);
                      }}
                      patch={(edits) =>
                        change({
                          ...draft,
                          [name]: (draft[name] ?? []).map((a) =>
                            a.id === x.id ? { ...a, ...edits } : a,
                          ),
                        })
                      }
                    />
                  )}
                </div>
              )}
            </article>
          ))}
        {(draft[name] || []).filter((x) =>
          [x.title, x.subtitle, x.tags]
            .join(" ")
            .toLowerCase()
            .includes(entryQuery.toLowerCase()),
        ).length > entryLimit && (
          <button
            className="button"
            onClick={() => setEntryLimit((v) => v + 8)}
          >
            Show 8 more entries
          </button>
        )}
        {entryQuery &&
          !(draft[name] || []).some((x) =>
            [x.title, x.subtitle, x.tags]
              .join(" ")
              .toLowerCase()
              .includes(entryQuery.toLowerCase()),
          ) && <p className="empty-state">No matching entries.</p>}
      </>
    );
  useEffect(() => {
    const mc = (
      document as unknown as {
        modelContext?: {
          registerTool: (
            definition: {
              name: string;
              description: string;
              inputSchema: Record<string, unknown>;
              annotations: { readOnlyHint: boolean };
              execute: (input: { section: string }) => {
                section: string;
                status: string;
              };
            },
            options: { signal: AbortSignal },
          ) => unknown;
        };
      }
    ).modelContext;
    if (!mc?.registerTool) return;
    const abort = new AbortController();
    try {
      Promise.resolve(
        mc.registerTool(
          {
            name: "open_portfolio_editor",
            description:
              "Open a content category in the portfolio studio. Does not save or publish changes.",
            inputSchema: {
              type: "object",
              properties: {
                section: { type: "string", enum: groups.map((g) => g[0]) },
              },
              required: ["section"],
              additionalProperties: false,
            },
            annotations: { readOnlyHint: false },
            execute(input: { section: string }) {
              if (!groups.some((g) => g[0] === input.section))
                throw Error("Unknown studio section");
              setTab(input.section);
              return { section: input.section, status: "editor opened" };
            },
          },
          { signal: abort.signal },
        ),
      ).catch(() => {});
    } catch {}
    return () => abort.abort();
  }, []);
  if (!data || !draft)
    return (
      <main className="error-page">
        <p>{error || "Opening your studio…"}</p>
        {error && (
          <button className="button" onClick={() => act(load)}>
            Try again
          </button>
        )}
      </main>
    );
  const total = (key: "views" | "contacts" | "resumes" | "attempts") =>
    data.analytics.reduce((n, d) => n + d[key], 0);
  return (
    <div className="studio">
      <Toaster theme="light" richColors />
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value);
          setEntryQuery("");
          setEntryLimit(8);
          setOpenEntry("");
        }}
        className="studio-layout"
      >
        <aside className="studio-sidebar">
          <Link className="brand" href="/">
            anbu<span> / T</span>
          </Link>
          <p className="eyebrow">CONTENT STUDIO</p>
          <TabsList className="studio-nav">
            {groups.map(([id, title, Icon]) => (
              <TabsTrigger key={id} value={id}>
                <Icon size={17} />
                <span className="studio-tab-label">{title}</span>
                {id === "inbox" && data.messages.some((m) => !m.read) && (
                  <span className="inbox-dot" />
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="studio-account">
            <span>{email}</span>
            <button
              className="studio-signout"
              disabled={busy}
              onClick={() =>
                dirty
                  ? setConfirm({
                      title: "Save your draft and sign out?",
                      description:
                        "Your current edits will be saved before ending the admin session.",
                      run: () =>
                        act(async () => {
                          await save();
                          await signOut();
                        }),
                    })
                  : act(signOut)
              }
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </aside>
        <div className="studio-main">
          <header className="studio-header">
            <div>
              <p className="eyebrow">YOUR SPACE TO BUILD</p>
              <h1>{groups.find((g) => g[0] === tab)?.[1]}</h1>
            </div>
            <div className="studio-actions">
              <span>
                {dirty
                  ? "Unsaved changes"
                  : data.updated
                    ? "Draft saved"
                    : "Ready to edit"}
              </span>
              <button
                className="studio-icon"
                aria-label="Undo last edit"
                disabled={busy || !editHistory.past.length}
                onClick={undoEdit}
              >
                <Undo2 size={17} />
              </button>
              <button
                className="studio-icon"
                aria-label="Redo edit"
                disabled={busy || !editHistory.future.length}
                onClick={redoEdit}
              >
                <Redo2 size={17} />
              </button>
              <button
                className="button"
                disabled={busy || !dirty}
                onClick={() =>
                  act(async () => {
                    await save();
                    toast.success("Draft saved");
                  })
                }
              >
                <Save size={15} />
                Save draft
              </button>
              <button
                className="button primary"
                disabled={busy}
                onClick={() =>
                  setConfirm({
                    title: "Publish your portfolio?",
                    description:
                      "Your saved draft and any current edits will replace the content visitors see.",
                    run: () => act(publish),
                  })
                }
              >
                Publish <ArrowUpRight size={16} />
              </button>
            </div>
          </header>
          {error && (
            <div className="error-notice" role="alert">
              {error}
            </div>
          )}
          {recovered && (
            <div className="draft-recovery" role="status">
              <div>
                <strong>An unsaved draft was recovered on this tab.</strong>
                <p>
                  Review it before saving. The published portfolio stays
                  available.
                </p>
              </div>
              <button
                className="button"
                onClick={() => {
                  change(recovered);
                  setRecovered(null);
                  toast.success("Recovered draft loaded for review");
                }}
              >
                Review recovered draft
              </button>
              <button
                className="text-button"
                onClick={() => {
                  setRecovered(null);
                  sessionStorage.removeItem(recoveryKey);
                }}
              >
                Keep server draft
              </button>
            </div>
          )}
          {busy && (
            <div className="studio-working" role="status">
              Working on your update…
            </div>
          )}
          <div className="studio-body" inert={busy}>
            <TabsContent value="overview">
              <div className="welcome-panel">
                <p className="eyebrow">THE NEXT CHAPTER STARTS HERE</p>
                <h2>
                  Your work.
                  <br />
                  <span className="accent">Always evolving.</span>
                </h2>
                <p>
                  Everything you need to keep your portfolio current, in one
                  place.
                </p>
                <div className="actions">
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() =>
                      act(async () => {
                        if (dirty) await save();
                        router.push("/admin/preview");
                      })
                    }
                  >
                    <Eye size={16} />
                    Preview draft
                  </button>
                  <a
                    className="text-button"
                    href="/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    View live portfolio ↗
                  </a>
                </div>
              </div>
              <div className="studio-card">
                <h3>Content backups</h3>
                <p>
                  Keep an offline copy of your draft or restore a content kit.
                  Imports remain drafts until you publish. Media files are
                  backed up separately.
                </p>
                <input
                  hidden
                  type="file"
                  accept=".json,application/json"
                  ref={backupRef}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) act(() => importContent(file));
                  }}
                />
                <div className="actions">
                  <button className="button" onClick={exportContent}>
                    Export draft JSON
                  </button>
                  <button
                    className="button"
                    onClick={() => backupRef.current?.click()}
                  >
                    Import content backup
                  </button>
                </div>
              </div>
              <div className="stat-grid">
                {[
                  [
                    "Published projects",
                    data.published.projects.filter((x) => x.visible).length,
                  ],
                  ["Page views · last 30 days", total("views")],
                  ["Resume downloads · 30 days", total("resumes")],
                  [
                    "Unread messages",
                    data.messages.filter((m) => !m.read).length,
                  ],
                ].map(([l, n]) => (
                  <div key={l}>
                    <span>{l}</span>
                    <strong>{n}</strong>
                  </div>
                ))}
              </div>
              <div className="analytics-extra">
                <div className="studio-card">
                  <h3>Contact form delivery</h3>
                  <strong>
                    {total("attempts")
                      ? Math.min(
                          100,
                          Math.round(
                            (total("contacts") / total("attempts")) * 100,
                          ),
                        ) + "%"
                      : "—"}
                  </strong>
                  <p>
                    {total("contacts")} delivered / {total("attempts")} attempts
                    · Last 30 days, opted-in visitors only. Counts are
                    approximate.
                  </p>
                </div>
                <div className="studio-card">
                  <h3>Campaign sources</h3>
                  {data.sources?.length ? (
                    data.sources.map((x) => (
                      <div className="source-row" key={x.source}>
                        <span>{x.source}</span>
                        <span>{x.views} views</span>
                      </div>
                    ))
                  ) : (
                    <p>
                      No opted-in campaign traffic yet. Use ?utm_source=linkedin
                      on shared links.
                    </p>
                  )}
                </div>
              </div>
              <div className="studio-card">
                <h3>Make it yours</h3>
                <div className="quick-links">
                  <button onClick={() => setTab("profile")}>
                    Edit your introduction <ArrowUpRight />
                  </button>
                  <button onClick={() => setTab("projects")}>
                    Add your next project <ArrowUpRight />
                  </button>
                  <button onClick={() => setTab("media")}>
                    Upload a photo or resume <ArrowUpRight />
                  </button>
                </div>
              </div>
              <p className="muted">
                Analytics count opted-in page views and form submissions, not
                unique visitors. No advertising cookies or visitor profiles are
                created. Visitors can change their privacy choice at any time.
              </p>
            </TabsContent>
            <TabsContent value="profile">
              <div className="studio-card">
                {albumEditor({section:"about",label:"About me"})}
                {albumEditor({section:"contact",label:"Contact"})}
                <p className="muted">
                  Your name, story, contact details, and first impression.
                </p>
                <div className="fields">
                  {Object.entries(draft.profile)
                    .filter(([k]) => k !== "resume")
                    .map(([k, v]) =>
                      field(k, v, (value) =>
                        change({
                          ...draft,
                          profile: { ...draft.profile, [k]: value },
                        }),
                      ),
                    )}
                </div>
              </div>
            </TabsContent>
            <TabsContent value="resume">
              <div className="studio-card">
                {albumEditor({section:"builder",label:"Résumé studio"})}
                <h3>Your downloadable resume</h3>
                {field("resume", draft.profile.resume, (value) =>
                  change({
                    ...draft,
                    profile: { ...draft.profile, resume: value },
                  }),
                )}
                <p className="muted">
                  The current published PDF stays available while you work on a
                  replacement. Upload → Save draft → Publish.
                </p>
                <a className="text-button" href="/api/resume">
                  Download the current public resume ↗
                </a>
              </div>
            </TabsContent>
            {(
              [
                "projects",
                "skills",
                "experience",
                "education",
                "testimonials",
                "certifications",
                "faq",
                "gallery",
                "customSections",
              ] as Collection[]
            ).map((n) => (
              <TabsContent value={n} key={n}>
                {collection(n)}
              </TabsContent>
            ))}
            <TabsContent value="settings">
              <div className="studio-card">
                <h3>Section colors</h3>
                <p>Choose the default palette after the introduction. Visitors can switch colors on their own device. Choose Custom to use the individual colors below.</p>
                <PalettePicker admin active={draft.settings.chapterPalette || "custom"} select={(chapterPalette)=>change({...draft,settings:{...draft.settings, chapterPalette}})} />
              </div>
              <div className="studio-card">
                <h3>Base theme</h3>
                <p>
                  Choose a theme, then fine-tune its colors below. Save and
                  publish to apply it.
                </p>
                <div className="theme-presets">
                  {Object.entries(themePresets).map(([id, preset]) => (
                    <button
                      key={id}
                      aria-pressed={draft.settings.visualTheme === id}
                      onClick={() =>
                        change({
                          ...draft,
                          settings: {
                            ...draft.settings,
                            ...Object.fromEntries(
                              Object.entries(preset).filter(
                                ([k]) => !["label", "description"].includes(k),
                              ),
                            ),
                            visualTheme: id,
                            chapterPalette: "custom",
                          },
                        })
                      }
                    >
                      <span
                        className="theme-swatch"
                        style={{
                          background: preset.paperColor,
                          color: preset.accent,
                        }}
                      >
                        Aa / 01
                      </span>
                      <strong>{preset.label}</strong>
                      <small>{preset.description}</small>
                    </button>
                  ))}
                </div>
              </div>
              <div className="studio-card">
                <h3>Editorial content kit</h3>
                <p className="muted">
                  Apply the original portrait, updated LinkedIn URL, verified
                  credentials, and new editorial headings. Review the saved
                  draft before publishing.
                </p>
                <button
                  className="button"
                  onClick={() =>
                    setConfirm({
                      title: "Apply the new editorial content?",
                      description:
                        "This updates your photo, LinkedIn URL, hero and section headings, and certification entries in the draft. Other profile details and projects stay as they are.",
                      run: () => change(newEditorialContent(draft)),
                    })
                  }
                >
                  Apply verified content kit <Check size={16} />
                </button>
              </div>
              <div className="studio-card">
                <h3>Section visibility</h3>
                <div className="visibility-grid">
                  {Object.entries(draft.sections).map(([k, v]) => (
                    <label className="switch-label" key={k}>
                      <Switch
                        checked={v}
                        onCheckedChange={(value) =>
                          change({
                            ...draft,
                            sections: { ...draft.sections, [k]: value },
                          })
                        }
                      />
                      {k === "gallery" ? "Awards & honors" : k}
                    </label>
                  ))}
                </div>
              </div>
              <div className="studio-card">
                <h3>Brand & search</h3>
                <div className="fields">
                  {Object.entries(draft.settings).filter(([key])=>key!=="chapterPalette").map(([k, v]) =>
                    [
                      "motion",
                      "analytics",
                      "chatbot",
                      "privacyNotice",
                      "liveBackground",
                      "galleryParticles",
                      "dockMotion",
                      "depthEffects",
                      "chapterMotion",
                      "aboutSpotlight",
                      "builder",
                    ].includes(k) ? (
                      <label className="switch-label" key={k}>
                        <Switch
                          checked={v === "on"}
                          onCheckedChange={(value) =>
                            change({
                              ...draft,
                              settings: {
                                ...draft.settings,
                                [k]: value ? "on" : "off",
                              },
                            })
                          }
                        />
                        {labels[k]}
                      </label>
                    ) : (
                      field(k, v, (value) =>
                        change({
                          ...draft,
                          settings: { ...draft.settings, ...(["paperColor","inkColor","oliveColor","journeyColor","labColor","galleryColor"].includes(k) ? {chapterPalette:"custom"} : {}), [k]: value },
                        }),
                      )
                    ),
                  )}
                </div>
              </div>
            </TabsContent>
            <TabsContent value="media">
              <StoragePanel />
              <div className="editor-intro">
                <p>
                  Images, videos, audio, documents and data files · Up to 100
                  MiB per file.
                  <br />
                  Files become public when used in published content.
                </p>
                <input
                  ref={fileRef}
                  hidden
                  type="file"
                  accept={MEDIA_ACCEPT}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f)
                      act(async () => {
                        await upload(f);
                      });
                    e.target.value = "";
                  }}
                />
                <button
                  className="button primary"
                  disabled={busy}
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={16} />
                  Upload file
                </button>
              </div>
              {!data.media.length && (
                <div className="empty-state">
                  Your media library is ready for its first upload.
                </div>
              )}
              <div className="media-grid">
                {data.media.map((m) => (
                  <article key={m.id}>
                    <div className="media-thumb">
                      {m.type.startsWith("image/") ? (
                        <Image
                          unoptimized
                          src={"/api/media/" + m.id}
                          alt={m.name}
                          width={600}
                          height={450}
                        />
                      ) : (
                        <span>
                          {m.type.startsWith("video/")
                            ? "VIDEO"
                            : m.type.startsWith("audio/")
                              ? "AUDIO"
                              : m.type === "application/pdf"
                                ? "PDF"
                                : "FILE"}
                        </span>
                      )}
                    </div>
                    <h3>{m.name}</h3>
                    <small>{(m.size / 1024).toFixed(0)} KB</small>
                    <div className="field-tools">
                      <button
                        onClick={() =>
                          navigator.clipboard
                            .writeText("/api/media/" + m.id)
                            .then(() => toast.success("File path copied"))
                            .catch(() => toast.error("Clipboard unavailable"))
                        }
                      >
                        Copy path
                      </button>
                      <button
                        onClick={() =>
                          setConfirm({
                            title: "Delete this file?",
                            description:
                              "Files used in your draft, published portfolio, or retained version history cannot be deleted.",
                            run: () =>
                              act(async () => {
                                const r = await fetch("/api/media?id=" + m.id, {
                                  method: "DELETE",
                                });
                                const b = (await r.json()) as State & {
                                  error: string;
                                  revision: number;
                                  updated: string;
                                  url: string;
                                };
                                if (!r.ok) throw Error(b.error);
                                setData({
                                  ...data,
                                  media: data.media.filter(
                                    (a) => a.id !== m.id,
                                  ),
                                });
                                toast.success("File deleted");
                              }),
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </TabsContent>
            <TabsContent value="inbox">
              <p className="muted">
                Messages sent through your portfolio. Replies open in your email
                app.
              </p>
              {!data.messages.length && (
                <div className="empty-state">
                  No messages yet. New inquiries will appear here.
                </div>
              )}
              {data.messages.map((m) => (
                <article className="studio-card message-card" key={m.id}>
                  <div className="entry-header">
                    <h3>
                      {m.name}
                      {!m.read && <span className="new-badge">New</span>}
                    </h3>
                    <small>{new Date(m.created).toLocaleString()}</small>
                  </div>
                  <a href={"mailto:" + m.email}>{m.email}</a>
                  <p>{m.message}</p>
                  <div className="actions">
                    <a
                      className="button"
                      href={
                        "mailto:" +
                        m.email +
                        "?subject=" +
                        encodeURIComponent("Re: Your portfolio inquiry")
                      }
                    >
                      Reply ↗
                    </a>
                    {!m.read && (
                      <button
                        className="text-button"
                        disabled={busy}
                        onClick={() =>
                          act(async () => {
                            await api({ action: "read", id: m.id });
                            setData({
                              ...data,
                              messages: data.messages.map((a) =>
                                a.id === m.id ? { ...a, read: 1 } : a,
                              ),
                            });
                          })
                        }
                      >
                        Mark read
                      </button>
                    )}
                    <button
                      className="text-button"
                      onClick={() =>
                        setConfirm({
                          title: "Delete this message?",
                          description:
                            "This permanently removes the message from your inbox.",
                          run: () =>
                            act(async () => {
                              await api({ action: "delete-message", id: m.id });
                              setData({
                                ...data,
                                messages: data.messages.filter(
                                  (a) => a.id !== m.id,
                                ),
                              });
                            }),
                        })
                      }
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </TabsContent>
            <TabsContent value="history">
              <p className="muted">
                Your 20 most recent published versions. Restoring creates a
                draft for review before you publish again.
              </p>
              {!data.history.length && (
                <div className="empty-state">
                  Publish your first update to start version history.
                </div>
              )}
              {data.history.map((h, i) => (
                <div className="history-row" key={h.id}>
                  <div>
                    <h3>Published version {data.history.length - i}</h3>
                    <span>{new Date(h.created).toLocaleString()}</span>
                  </div>
                  <button
                    className="button"
                    onClick={() =>
                      setConfirm({
                        title: "Restore this version to your draft?",
                        description:
                          "This replaces your draft, including unsaved changes. Your live portfolio stays as it is.",
                        run: () =>
                          act(async () => {
                            await api({
                              action: "restore",
                              id: h.id,
                              revision: revision,
                            });
                            await load();
                            toast.success("Version restored to draft");
                          }),
                      })
                    }
                  >
                    Restore draft
                  </button>
                </div>
              ))}
            </TabsContent>
          </div>
        </div>
      </Tabs>
      <AlertDialog
        open={!!confirm}
        onOpenChange={(v) => {
          if (!v) setConfirm(null);
        }}
      >
        <AlertDialogContent className="studio-confirm">
          <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {confirm?.description}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                confirm?.run();
                setConfirm(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog
        open={!!picker}
        onOpenChange={(v) => {
          if (!v) setPicker(null);
        }}
      >
        <DialogContent className="media-picker">
          <DialogTitle>
            {pickerKind === "resume"
              ? "Choose a resume PDF"
              : pickerKind === "proof"
                ? "Choose supporting proof"
                : pickerKind === "album" ? "Choose a gallery file" : "Choose an image"}
          </DialogTitle>
          <DialogDescription>
            Select an uploaded file, or upload one now.
          </DialogDescription>
          <input
            type="file"
            accept={
              pickerKind === "resume"
                ? ".pdf,application/pdf"
                : pickerKind === "proof"
                  ? MEDIA_ACCEPT
                  : pickerKind === "album" ? albumAccept : "image/png,image/jpeg,image/webp"
            }
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f)
                act(async () => {
                  const type = mediaType(f.name,f.type);
                  if ((pickerKind === "album" && !albumAccept.split(",").includes(type)) ||
                      (pickerKind === "image" && !type.startsWith("image/"))) throw Error("Select a supported file.");
                  const url = await upload(
                    f,
                    pickerKind === "resume" ? "resume" : "media",
                  );
                  picker?.(url,type);
                  setPicker(null);
                });
            }}
          />
          <div className="media-grid">
            {data.media
              .filter((m) =>
                pickerKind === "resume"
                  ? m.type === "application/pdf"
                  : pickerKind === "album" ? albumAccept.split(",").includes(m.type)
                  : pickerKind === "proof" || m.type.startsWith("image/"),
              )
              .map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    picker?.("/api/media/" + m.id,m.type);
                    setPicker(null);
                  }}
                >
                  {m.type.startsWith("image/") ? (
                    <Image
                      unoptimized
                      src={"/api/media/" + m.id}
                      alt={m.name}
                      width={600}
                      height={450}
                    />
                  ) : (
                    <span>
                      {m.type.startsWith("video/")
                        ? "VIDEO"
                        : m.type.startsWith("audio/")
                          ? "AUDIO"
                          : m.type === "application/pdf"
                            ? "PDF"
                            : "FILE"}
                    </span>
                  )}
                  <span>{m.name}</span>
                </button>
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
