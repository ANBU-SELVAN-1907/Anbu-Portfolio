import { z } from "zod";
import { editorialSettings, sameRecord } from "./editorial";
const text = z.string().max(10000);
const url = z
  .string()
  .max(2048)
  .refine(
    (v) =>
      !v ||
      /^\/(?!\/)[a-zA-Z0-9/_?=%.~-]*$/.test(v) ||
      (() => {
        try {
          return new URL(v).protocol === "https:";
        } catch {
          return false;
        }
      })(),
    "Use an HTTPS URL or a local media path.",
  );
const album = z
  .array(
    z
      .object({
        url: url.refine(Boolean, "Select a gallery file."),
        caption: z.string().max(160),
        kind: z.enum(["image", "video", "pdf"]),
        poster: url.optional(),
      })
      .strict(),
  )
  .max(60)
  .refine(
    (files) => new Set(files.map((file) => file.url)).size === files.length,
    "Use each file only once per gallery.",
  );
const item = z
  .object({
    album: album.optional(),
    id: z.string().min(1).max(100),
    title: text,
    subtitle: text,
    period: text,
    description: text,
    tags: text,
    problem: text,
    process: text,
    outcome: text,
    image: url,
    link: url,
    code: url,
    visible: z.boolean(),
    media: url.default(""),
    credentialId: text.default(""),
    issued: text.default(""),
    expires: text.default(""),
    featureAbout: z.boolean().optional(),
    issuerTheme: z
      .enum([
        "auto",
        "sap",
        "claude",
        "google",
        "oracle",
        "ibm",
        "aws",
        "neutral",
      ])
      .optional(),
    awardType: z.enum(["Hackathon", "Award", "Honor", "Prize"]).optional(),
    featureGallery: z.boolean().optional(),
    award: z.string().max(3).optional(),
    coverTitle: z.string().max(40).optional(),
    attachments: z
      .array(
        z
          .object({
            url: url.refine(Boolean, "Select a file."),
            caption: z.string().max(160),
            kind: z.enum(["image", "video", "pdf", "file"]).optional(),
          })
          .strict(),
      )
      .max(20)
      .refine(
        (files) => new Set(files.map((f) => f.url)).size === files.length,
        "Each supporting file must be unique.",
      )
      .optional(),
  })
  .strict();
const list = z
  .array(item)
  .max(100)
  .refine(
    (xs) => new Set(xs.map((x) => x.id)).size === xs.length,
    "Entry IDs must be unique.",
  );
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const storedContentSchema = z
  .object({
    albums: z
      .partialRecord(
        z.enum([
          "about",
          "projects",
          "skills",
          "experience",
          "education",
          "certifications",
          "gallery",
          "testimonials",
          "faq",
          "contact",
          "builder",
        ]),
        album,
      )
      .optional(),
    spotlightVersion: z.union([z.literal(1), z.literal(2)]).optional(),
    profile: z
      .object({
        name: text,
        surname: text,
        role: text,
        eyebrow: text,
        headline: text,
        intro: text,
        bio: text,
        journey: text,
        personality: text,
        email: z.string().email(),
        phone: text,
        location: text,
        timezone: text,
        linkedin: url,
        github: url,
        photo: url,
        resume: url.refine(
          (v) =>
            !v ||
            v === "/api/resume" ||
            v === "/resume.pdf" ||
            /^\/api\/media\/[a-f0-9-]{36}$/.test(v) ||
            v.startsWith("https://"),
          "Choose an uploaded PDF, the bundled resume, or the automatic PDF.",
        ),
        availability: text,
        contactTitle: text,
        contactText: text,
      })
      .strict(),
    sections: z
      .object({
        about: z.boolean(),
        projects: z.boolean(),
        skills: z.boolean(),
        experience: z.boolean(),
        education: z.boolean(),
        testimonials: z.boolean(),
        certifications: z.boolean(),
        contact: z.boolean(),
        faq: z.boolean().default(true),
        gallery: z.boolean().default(true),
        customSections: z.boolean().default(true),
      })
      .strict(),
    projects: list,
    skills: list,
    experience: list,
    education: list,
    testimonials: list,
    certifications: list,
    faq: list.optional(),
    gallery: list.optional(),
    customSections: list
      .refine((xs) => xs.length <= 20, "Use up to 20 custom chapters.")
      .optional(),
    settings: z
      .object({
        introEnabled: z.enum(["on", "off"]).default("on"),
        introGreeting: text.default(editorialSettings.introGreeting),
        introMiddle: text.default(editorialSettings.introMiddle),
        introFinal: text.default(editorialSettings.introFinal),
        introFrames: text
          .default(editorialSettings.introFrames)
          .refine((value) => {
            const frames = value
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean);
            return (
              frames.length >= 2 &&
              frames.length <= 40 &&
              frames.every((frame) => url.safeParse(frame).success)
            );
          }, "Use 2–40 HTTPS or local frame URLs, one per line."),
        visualTheme: z
          .enum(["editorial", "noir", "aurora"])
          .default("editorial"),
        chapterPalette: z.enum(["custom", "travertine", "oxblood", "nacre"]).optional(),
        liveBackground: z.enum(["on", "off"]).default("on"),
        builder: z.enum(["on", "off"]).default("on"),
        galleryTitle: text.default(editorialSettings.galleryTitle),
        galleryNote: text.default(editorialSettings.galleryNote),
        galleryLabel: text.default(editorialSettings.galleryLabel),
        spotlightTitle: text.default(editorialSettings.spotlightTitle),
        spotlightNote: text.default(editorialSettings.spotlightNote),
        galleryColor: color.default(editorialSettings.galleryColor),
        galleryParticles: z.enum(["on", "off"]).default("on"),
        dockMotion: z.enum(["on", "off"]).default("on"),
        depthEffects: z.enum(["on", "off"]).default("on"),
        chapterMotion: z.enum(["on", "off"]).default("on"),
        aboutSpotlight: z.enum(["on", "off"]).default("on"),
        paperColor: color.default(editorialSettings.paperColor),
        inkColor: color.default(editorialSettings.inkColor),
        oliveColor: color.default(editorialSettings.oliveColor),
        journeyColor: color.default(editorialSettings.journeyColor),
        labColor: color.default(editorialSettings.labColor),
        heroStamp: text.default(editorialSettings.heroStamp),
        labLabel: text.default(editorialSettings.labLabel),
        aboutLabel: text.default(editorialSettings.aboutLabel),
        toolkitLabel: text.default(editorialSettings.toolkitLabel),
        journeyLabel: text.default(editorialSettings.journeyLabel),
        credentialLabel: text.default(editorialSettings.credentialLabel),
        contactLabel: text.default(editorialSettings.contactLabel),
        seoTitle: text,
        seoDescription: text,
        accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        motion: z.enum(["on", "off"]),
        analytics: z.enum(["on", "off"]),
        footer: text,
        workTitle: text,
        aboutTitle: text,
        skillsTitle: text,
        experienceTitle: text,
        heroNote: text.default(editorialSettings.heroNote),
        labNote: text.default(editorialSettings.labNote),
        aboutNote: text.default(editorialSettings.aboutNote),
        credentialTitle: text.default(editorialSettings.credentialTitle),
        credentialNote: text.default(editorialSettings.credentialNote),
        faqTitle: text.default(editorialSettings.faqTitle),
        chatbot: z.enum(["on", "off"]).default("on"),
        chatTitle: text.default(editorialSettings.chatTitle),
        chatIntro: text.default(editorialSettings.chatIntro),
        lastUpdated: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .default(editorialSettings.lastUpdated),
        defaultTheme: z.enum(["light", "dark"]).default("light"),
        privacyNotice: z.enum(["on", "off"]).default("on"),
      })
      .strict(),
  })
  .strict();
// Old revisions can contain the original gallery mirrors. Enforce uniqueness on new saves.
export const contentSchema = storedContentSchema.superRefine((c, ctx) => {
  const seen: typeof c.certifications = [];
  for (const key of ["certifications", "gallery"] as const) {
    (c[key] ?? []).forEach((item, i) => {
      if (seen.some((x) => sameRecord(x, item)))
        ctx.addIssue({
          code: "custom",
          path: [key, i, "title"],
          message:
            "Duplicate entry: " +
            item.title +
            ". Edit the existing entry or specify a different title or period.",
        });
      seen.push(item);
    });
  }
});
