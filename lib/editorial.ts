import { entry, initialContent, type Content, type Entry } from "./content";
import { originalHeroFrames } from "./hero-story";
import { issuerOf } from "./issuer";

// Content defaults are versioned separately from presentation. Existing edits survive.
export const editorialSettings = {
  introEnabled: "on",
  introGreeting: "Hi, welcome.",
  introMiddle: "Curiosity. Turned into something real.",
  introFinal: "This is Anbu Selvan.",
  introFrames: originalHeroFrames.join("\n"),
  visualTheme: "editorial",
  chapterPalette: "travertine",
  liveBackground: "on",
  galleryTitle: "Awards & honors.",
  galleryNote: "Hackathon wins, prizes and recognition.",
  galleryLabel: "05 / RECOGNITION",
  spotlightTitle: "{issuer} certifications",
  spotlightNote: "",
  galleryColor: "#97e4ff",
  galleryParticles: "on",
  dockMotion: "on",
  depthEffects: "on",
  chapterMotion: "on",
  aboutSpotlight: "on",
  builder: "on",
  heroNote: "Software meets the physical world.",
  labNote: "Open a project. Follow the signal.",
  aboutNote: "A little curiosity goes a long way.",
  credentialTitle: "Learning, with receipts.",
  credentialNote: "Cloud, AI, and the work of staying curious.",
  faqTitle: "Before we build.",
  chatbot: "on",
  chatTitle: "Ask about my work",
  chatIntro: "Explore my projects, experience, and skills with an AI guide.",
  lastUpdated: "2026-10-11",
  defaultTheme: "light",
  privacyNotice: "on",
  paperColor: "#f1eee7",
  inkColor: "#22241f",
  oliveColor: "#d8dfc6",
  journeyColor: "#2345c6",
  labColor: "#202621",
  heroStamp: "AI\n×\nIoT",
  labLabel: "01 / THE ENGINEERING LAB",
  aboutLabel: "02 / BEHIND THE SYSTEMS",
  toolkitLabel: "03 / THE TOOLKIT",
  journeyLabel: "04 / FIELD NOTES",
  credentialLabel: "02B / CREDENTIALS",
  contactLabel: "06 / YOUR NEXT IDEA",
};
const sap = [
  entry({
    id: "sap-joule",
    title: "SAP Certified - Joule Studio Developer",
    subtitle: "SAP",
    period: "Dec 2026",
    issued: "Dec 20, 2026",
    expires: "Dec 21, 2027",
    description: "Developing with Joule Studio as part of an SAP project team.",
    tags: "SAP, Joule Studio",
    link: "https://www.credly.com/badges/2cead0e0-67ce-4c5a-92bd-71b08aa7a16e",
  }),
  entry({
    id: "sap-data-architect",
    title: "SAP Certified - Data Architect - SAP Business Data Cloud",
    subtitle: "SAP",
    period: "Aug 2026",
    issued: "Aug 11, 2026",
    expires: "Aug 12, 2027",
    description: "Data architecture and modeling in SAP Business Data Cloud.",
    tags: "SAP, Data architecture",
    link: "https://www.credly.com/badges/b23966cd-52a5-4ebd-b190-2d9c885bbdb7",
  }),
  entry({
    id: "sap-genai",
    title: "SAP Certified - SAP Generative AI Developer",
    subtitle: "SAP",
    period: "Aug 2026",
    issued: "Aug 07, 2026",
    expires: "Aug 08, 2027",
    description:
      "Extending SAP BTP applications with SAP AI Core, AI Launchpad and the generative AI hub.",
    tags: "SAP, Generative AI",
    link: "https://www.credly.com/badges/b1f16dd5-3c5e-4ceb-aa99-57c4daedabe0",
  }),
].map((x) => ({ ...x, featureAbout: true }));

export const verifiedCredentials = [
  ...sap,
  entry({
    id: "aws-genai",
    title: "AWS Educate Introduction to Generative AI",
    subtitle: "Amazon Web Services",
    period: "Jul 2026",
    description: "Training badge · Introduction to Generative AI.",
    tags: "AWS, Generative AI",
    link: "https://www.linkedin.com/in/anbu-selvan-t",
  }),
  entry({
    id: "google-cloud",
    title: "Associate Cloud Engineer Certification",
    subtitle: "Google",
    period: "Jan 2026",
    description:
      "Cloud engineering certification listed on my LinkedIn profile.",
    tags: "Google Cloud",
    link: "https://www.linkedin.com/in/anbu-selvan-t",
  }),
  entry({
    id: "oracle-agentic",
    title: "Agentic AI Certified Foundations Associate",
    subtitle: "Oracle",
    period: "Aug 2026 · Expires Aug 2028",
    description: "Foundations of agentic AI.",
    tags: "Oracle, Agentic AI",
    link: "https://www.linkedin.com/in/anbu-selvan-t",
  }),
];

function matchesCredential(x: Entry, template: Entry) {
  const badge = template.link.split("/").pop()!;
  if (
    x.id === template.id ||
    x.credentialId === badge ||
    x.link?.includes(badge)
  )
    return true;
  const title = x.title.toLowerCase();
  if (!/\bsap\b/i.test(x.subtitle + " " + title + " " + x.tags)) return false;
  if (template.id === "sap-joule") return title.includes("joule studio");
  if (template.id === "sap-data-architect")
    return /data architect|business data cloud/.test(title);
  return /generative ai developer|genai developer/.test(title);
}

export function sameRecord(a: Entry, b: Entry) {
  const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (a.id === b.id || "gallery-" + a.id === b.id || "gallery-" + b.id === a.id)
    return true;
  if (
    a.credentialId &&
    a.credentialId === b.credentialId &&
    clean(a.subtitle) === clean(b.subtitle)
  )
    return true;
  if (
    a.link &&
    a.link === b.link &&
    /credly\.com\/badges\/|credentials\//i.test(a.link)
  )
    return true;
  if (!clean(a.title) || clean(a.title) !== clean(b.title)) return false;
  if (a.period && b.period && clean(a.period) !== clean(b.period)) return false;
  return !a.subtitle || !b.subtitle || clean(a.subtitle) === clean(b.subtitle);
}

function mergeRecord(target: Entry, copy: Entry) {
  // A hidden record must never lend its private uploads to a public entry.
  if (target.visible !== copy.visible) return;
  for (const key of [
    "media",
    "image",
    "credentialId",
    "link",
    "issued",
    "expires",
    "description",
    "period",
    "tags",
    "subtitle",
  ] as const) {
    if (!target[key] && copy[key]) target[key] = copy[key];
  }
  const extra = [...(target.attachments ?? [])];
  for (const f of [
    ...(copy.attachments ?? []),
    { url: copy.media || "", caption: "" },
    { url: copy.image, caption: "" },
  ]) {
    if (
      f.url &&
      f.url !== target.media &&
      f.url !== target.image &&
      !extra.some((x) => x.url === f.url) &&
      extra.length < 20
    )
      extra.push(f);
  }
  if (extra.length) target.attachments = extra;
}

// Upgrade old drafts once. Keep user IDs, order, visibility, media and edits.
// A saved deletion or a disabled feature must survive future reads.
function spotlightContent(c: Content) {
  const certifications: Entry[] = [];
  const gallery: Entry[] = [];
  // Older releases created gallery copies of certificates. Collapse them
  // before rendering, saving or checking published media permissions.
  function insert(raw: Entry, fromGallery: boolean) {
    const x = entry(raw);
    if (
      /^\/certificates\/(joule-studio\.jpg|data-architect\.png|generative-ai\.png)$/.test(
        x.image,
      )
    )
      x.image = "";
    if (x.media === "/certificates/hacksprint.pdf") x.media = "";
    const existing = [...certifications, ...gallery].find((old) =>
      sameRecord(old, x),
    );
    if (existing) {
      if (!fromGallery || c.sections.gallery !== false)
        mergeRecord(existing, x);
      return;
    }
    const award =
      !!x.awardType ||
      !!x.award ||
      /\b(hackathon|hacksprint|honou?rs?|awards?|prizes?|winner|runner[- ]up)\b/i.test(
        x.title,
      );
    const isCredential =
      !award &&
      (!fromGallery ||
        x.featureGallery ||
        /^gallery-(aws-genai|google-cloud|oracle-agentic)$/.test(x.id) ||
        sap.some((t) => matchesCredential(x, t)) ||
        /\b(certified|certification|credential)\b/i.test(x.title));
    delete x.featureGallery;
    if (isCredential) {
      if (fromGallery && c.sections.gallery === false) x.visible = false;
      certifications.push(x);
    } else {
      if (!fromGallery && c.sections.certifications === false)
        x.visible = false;
      delete x.featureAbout;
      x.awardType ??= /hackathon|hacksprint/i.test(x.title + " " + x.tags)
        ? "Hackathon"
        : /prize/i.test(x.title)
          ? "Prize"
          : /honou?r/i.test(x.title)
            ? "Honor"
            : "Award";
      gallery.push(x);
    }
  }
  for (const x of c.certifications) insert(x, false);
  for (const x of c.gallery ?? []) insert(x, true);
  if (!c.spotlightVersion) {
    const added: Entry[] = [];
    for (const template of sap) {
      const cert = certifications.find((x) => matchesCredential(x, template));
      if (!cert && certifications.length + added.length < 100)
        added.push({ ...template });
      if (cert) {
        cert.issued ||= template.issued;
        cert.expires ||= template.expires;
        cert.link ||= template.link;
      }
    }
    certifications.unshift(...added);
    if (
      gallery.length < 100 &&
      !gallery.some(
        (x) =>
          x.id === "hacksprint" ||
          /hack\s*sprint|digital campus 2\.0/i.test(
            x.title + " " + x.coverTitle,
          ),
      )
    ) {
      gallery.unshift(
        entry({
          id: "hacksprint",
          title: "Second place at #HackSprint",
          subtitle: "Digital Campus 2.0 on Google Cloud",
          description:
            "Our team won second place in the hackathon held in collaboration with Google Cloud and Hindustan Institute of Technology and Science.",
          tags: "Hackathon, Google Cloud",
          award: "2",
          coverTitle: "#HackSprint",
          awardType: "Hackathon",
        }),
      );
    }
  }
  // Seed the reported credential once, without inventing a course or attaching evidence.
  // Include hidden entries in the check so a hidden certificate stays hidden.
  if (
    c.spotlightVersion !== 2 &&
    certifications.length < 100 &&
    !certifications.some((x) => x.id === "anthropic-claude" || issuerOf(x) === "claude" ||
      /\b(anthropic|claude)\b/i.test(x.title + " " + x.subtitle))
  ) {
    certifications.push(entry({
      id: "anthropic-claude",
      title: "Claude certification",
      subtitle: "Anthropic",
      tags: "Claude, Anthropic",
      issuerTheme: "claude",
    }));
  }
  for (const x of certifications) x.featureAbout ??= true;
  return { certifications, gallery, spotlightVersion: 2 as const };
}
export const starterFaq = [
  entry({
    id: "collaboration",
    title: "What kind of work interests you?",
    description:
      "AI applications, agent workflows, connected devices, and real-time voice systems. If your idea brings intelligence into a useful real-world experience, let’s talk.",
  }),
  entry({
    id: "remote",
    title: "Where are you based?",
    description:
      "Chennai, India (UTC +05:30). Tell me your location, timeline, and collaboration needs when you get in touch.",
  }),
  entry({
    id: "source",
    title: "Can I see the source code?",
    description:
      "Public repositories are linked on GitHub. Some enterprise internship work is confidential; the case studies describe my process without exposing proprietary code.",
  }),
];
export function normalizeContent(c: Content): Content {
  return {
    ...c,
    projects: c.projects.map(entry),
    skills: c.skills.map(entry),
    experience: c.experience.map(entry),
    education: c.education.map(entry),
    testimonials: c.testimonials.map(entry),
    ...spotlightContent(c),
    profile: {
      ...c.profile,
      ...(c.profile.name === "Anbu Selvan" && c.profile.surname === "T"
        ? { name: "Anbu Selvan T", surname: "" }
        : {}),
    },
    settings: {
      ...editorialSettings,
      ...(c.settings.visualTheme && c.settings.visualTheme !== "editorial" ||
        ["paperColor", "inkColor", "oliveColor", "journeyColor", "labColor", "galleryColor"].some(
          k => c.settings[k] && c.settings[k] !== editorialSettings[k as keyof typeof editorialSettings],
        ) ? {chapterPalette:"custom"} : {}),
      ...c.settings,
      ...Object.fromEntries(
        Object.entries({
          galleryTitle: "Moments that moved me forward.",
          galleryNote: "Projects, credentials, and the work behind them.",
          galleryLabel: "06 / ACHIEVEMENTS",
          credentialLabel: "05 / CREDENTIALS",
          contactLabel: "07 / YOUR NEXT IDEA",
        })
          .filter(([key, old]) => c.settings[key] === old)
          .map(([key]) => [
            key,
            editorialSettings[key as keyof typeof editorialSettings],
          ]),
      ),
    },
    sections: { faq: true, gallery: true, customSections: true, ...c.sections },
    faq: (c.faq ?? starterFaq).map(entry),
    customSections: (c.customSections ?? []).map(entry),
  };
}
export function newEditorialContent(c: Content = initialContent): Content {
  return normalizeContent({
    ...c,
    profile: {
      ...c.profile,
      photo: "/anbu-original.png",
      linkedin: "https://www.linkedin.com/in/anbu-selvan-t",
      headline: "Intelligence.\nIn the real world.",
      eyebrow: "ANBU SELVAN T / ENGINEERING INTELLIGENCE",
    },
    education: c.education.map((x) =>
      x.id === "hits"
        ? {
            ...x,
            tags:
              x.tags ||
              "AI-IoT, LLM fine-tuning, AI on embedded systems, AI agents, Robotics & automation, BLE technology",
          }
        : x,
    ),
    sections: { ...c.sections, certifications: true },
    certifications:
      c.spotlightVersion || c.certifications.length
        ? c.certifications
        : verifiedCredentials,
    gallery: c.gallery ?? [],
    settings: {
      ...c.settings,
      accent: "#ed6a32",
      workTitle: "Ideas, put to work.",
      aboutTitle: "Curious by nature.\nEngineer by choice.",
      skillsTitle: "From model to machine.",
      experienceTitle: "The story so far.",
    },
  });
}
export const themePresets = {
  editorial: {
    label: "Studio Paper",
    description: "Warm paper, orange signals, cobalt field notes.",
    paperColor: "#f1eee7",
    inkColor: "#22241f",
    accent: "#ed6a32",
    oliveColor: "#d8dfc6",
    journeyColor: "#2345c6",
    labColor: "#202621",
    defaultTheme: "light",
  },
  noir: {
    label: "Midnight Atlas",
    description: "Graphite, silver typography, electric lime.",
    paperColor: "#171a1c",
    inkColor: "#f2f3eb",
    accent: "#d1f16b",
    oliveColor: "#29322c",
    journeyColor: "#273b44",
    labColor: "#0f1416",
    defaultTheme: "light",
  },
  aurora: {
    label: "Indigo Current",
    description: "Ice blue, violet accents, a luminous technical mood.",
    paperColor: "#edf2fc",
    inkColor: "#17273f",
    accent: "#7046df",
    oliveColor: "#dae5f5",
    journeyColor: "#413386",
    labColor: "#19293a",
    defaultTheme: "light",
  },
} as const;
