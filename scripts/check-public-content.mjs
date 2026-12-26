import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const out = path.resolve(".sites-runtime/public-content-tests");
await fs.mkdir(out, { recursive: true });
async function compile(name, replacements = {}) {
  let source = await fs.readFile(`lib/${name}.ts`, "utf8");
  for (const [from, to] of Object.entries(replacements))
    source = source.replaceAll(from, to);
  await fs.writeFile(
    path.join(out, `${name}.mjs`),
    ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
      },
    }).outputText,
  );
}
await compile("hero-story");
await compile("content");
await compile("issuer");
await compile("editorial", {
  '"./issuer"': '"./issuer.mjs"',
  '"./content"': '"./content.mjs"',
  '"./hero-story"': '"./hero-story.mjs"',
});
await fs.writeFile(path.join(out, "env.mjs"), "export const env={};");
await fs.writeFile(
  path.join(out, "auth.mjs"),
  "export async function firebaseOwner(){return null;}",
);
await fs.writeFile(
  path.join(out, "firebase.mjs"),
  `export let configured=false,row=null,failure=null,reads=0;
export function setState(c,r=null,f=null){configured=c;row=r;failure=f;reads=0;}
export function firebaseReady(){return configured;}
export const firebaseBucket={};
export const store={async get(){reads++;if(failure)throw failure;return row;}};`,
);
await fs.writeFile(
  path.join(out, "storage.mjs"),
  "export const fileBucket={};",
);
await compile("firebase-server", {
  '"./storage"': '"./storage.mjs"',
  '"./env"': '"./env.mjs"',
  '"./editorial"': '"./editorial.mjs"',
  '"./firebase"': '"./firebase.mjs"',
  '"./firebase-auth"': '"./auth.mjs"',
});
const load = (name) => import(pathToFileURL(path.join(out, `${name}.mjs`)));
const { published, snapshot } = await load("firebase-server");
const { newEditorialContent, normalizeContent } = await load("editorial");
const backend = await load("firebase");
const fallback = newEditorialContent();
await compile("public-media");
await compile("validation", { '"./editorial"': '"./editorial.mjs"' });
const { isPublishedMedia } = await load("public-media");
const { contentSchema } = await load("validation");
for (const chapterPalette of ["travertine", "oxblood", "nacre", "custom"]) {
  const themed = structuredClone(fallback);
  themed.settings.chapterPalette = chapterPalette;
  const restored = normalizeContent(contentSchema.parse(themed));
  assert.equal(restored.settings.chapterPalette, chapterPalette);
  assert.equal(restored.settings.introFrames, fallback.settings.introFrames);
}
const customized = structuredClone(fallback);
delete customized.settings.chapterPalette;
customized.settings.labColor = "#123456";
assert.equal(normalizeContent(customized).settings.chapterPalette, "custom");
const albums = structuredClone(fallback);
const photo = { kind: "image", url: "/api/media/photo", caption: "Office" };
const clip = { kind: "video", url: "/api/media/clip", poster: "/api/media/poster", caption: "" };
const document = { kind: "pdf", url: "/api/media/document", caption: "Report" };
albums.albums = { about: [photo], builder: [document] };
albums.experience[0].album = [clip, document];
assert.deepEqual(normalizeContent(contentSchema.parse(albums)).experience[0].album, [clip, document]);
for (const id of ["photo", "clip", "poster", "document"]) assert(isPublishedMedia(albums, id));
albums.sections.about = false;
albums.settings.builder = "off";
albums.experience[0].visible = false;
for (const id of ["photo", "clip", "poster", "document"]) assert(!isPublishedMedia(albums, id));
albums.experience[0].visible = true;
albums.sections.experience = false;
assert(!isPublishedMedia(albums, "poster"));
for (const invalid of [[photo, photo], [{ ...clip, poster: "javascript:void(0)" }], [{ ...photo, kind: "audio" }]]) {
  assert(!contentSchema.safeParse({ ...albums, albums: { contact: invalid } }).success);
}
assert(!contentSchema.safeParse({ ...albums, albums: { hero: [photo] } }).success);
const largeAlbum = Array.from({length: 60}, (_, i) => ({...photo, url: "/api/media/photo-" + i}));
assert(contentSchema.safeParse({ ...albums, albums: { experience: largeAlbum } }).success);
assert(!contentSchema.safeParse({ ...albums, albums: { experience: [...largeAlbum, clip] } }).success);
assert.equal(fallback.gallery.length, 1);
assert.equal(fallback.gallery[0].awardType, "Hackathon");
assert.equal(fallback.gallery[0].media, "");
assert(
  !fallback.certifications.some((x) => x.image.startsWith("/certificates/")),
);
const copy = structuredClone(fallback);
const original = copy.certifications.find((x) => x.id === "aws-genai");
copy.gallery.push({
  ...original,
  id: "gallery-aws-genai",
  media: "/api/media/proof",
});
assert(!contentSchema.safeParse(copy).success);
const split = normalizeContent(copy);
assert.equal(split.gallery.length, 1);
assert.equal(
  split.certifications.find((x) => x.id === original.id).media,
  "/api/media/proof",
);
assert.deepEqual(split, normalizeContent(split));
const hidden = structuredClone(copy);
hidden.gallery[1].visible = false;
assert(!isPublishedMedia(normalizeContent(hidden), "proof"));
const legacy = structuredClone(fallback);
delete legacy.spotlightVersion;
legacy.certifications = legacy.certifications.slice(1);
legacy.certifications[0].image = "/api/media/existing";
const upgraded = normalizeContent(legacy);
assert.equal(
  upgraded.certifications.filter((x) => x.featureAbout && x.subtitle === "SAP")
    .length,
  3,
);
const { issuerOf } = await load("issuer");
const isClaude = (item) => issuerOf(item) === "claude";
assert.equal(fallback.certifications.filter(isClaude).length, 1);
const beforeClaude = structuredClone(fallback);
beforeClaude.certifications = beforeClaude.certifications.filter(x => !isClaude(x));
assert(!normalizeContent(beforeClaude).certifications.some(isClaude));
beforeClaude.spotlightVersion = 1;
const migrated = normalizeContent(beforeClaude);
assert.equal(migrated.certifications.filter(isClaude).length,1);
assert(contentSchema.safeParse(migrated).success);
const hiddenClaude = {...migrated.certifications.find(isClaude), id:"uploaded", visible:false,media:"/api/media/claude"};
beforeClaude.certifications.push(hiddenClaude);
assert.deepEqual(normalizeContent(beforeClaude).certifications.filter(isClaude),[hiddenClaude]);
assert(!isPublishedMedia(normalizeContent(beforeClaude),"claude"));
for (const [subtitle, key] of [
  ["SAP", "sap"],
  ["Anthropic", "claude"],
  ["Claude", "claude"],
  ["Amazon Web Services", "aws"],
  ["Google Cloud", "google"],
  ["Oracle University", "oracle"],
  ["IBM SkillsBuild", "ibm"],
  ["Other", "neutral"],
]) {
  const sample = {
    ...upgraded.certifications[0],
    title: "Credential",
    tags: "",
    subtitle,
  };
  assert.equal(issuerOf(sample), key);
  assert.equal(issuerOf({ ...sample, issuerTheme: "neutral" }), "neutral");
  assert(
    contentSchema.safeParse({
      ...upgraded,
      certifications: [{ ...sample, issuerTheme: key }],
    }).success,
  );
}
assert.equal(upgraded.certifications[1].image, "/api/media/existing");
assert.equal(upgraded.gallery.filter((x) => x.id === "hacksprint").length, 1);
const award = upgraded.gallery[0];
award.attachments = [{ url: "/api/media/support", caption: "Team photo" }];
assert(contentSchema.safeParse(upgraded).success);
assert(isPublishedMedia(upgraded, "support"));
award.visible = false;
assert(!isPublishedMedia(upgraded, "support"));
award.visible = true;
upgraded.sections.gallery = false;
assert(!isPublishedMedia(upgraded, "support"));
award.attachments[0].url = "javascript:alert(1)";
assert(!contentSchema.safeParse(upgraded).success);
upgraded.gallery.shift();
upgraded.certifications.shift();
assert.deepEqual(normalizeContent(upgraded), upgraded);
const errors = [];
const originalLog = console.error;
console.error = (...args) => errors.push(args);
try {
  backend.setState(false);
  assert.deepEqual(await published(), fallback);
  assert.equal(backend.reads, 0);
  backend.setState(true);
  assert.deepEqual(await published(), fallback);
  const publicContent = structuredClone(fallback);
  publicContent.profile.intro = "Published content visible to visitors.";
  backend.setState(true, {
    published: JSON.stringify(publicContent),
    draft: "MALFORMED_PRIVATE_DRAFT_SENTINEL",
    revision: 1,
  });
  assert.deepEqual(await published(), publicContent);
  await assert.rejects(snapshot, SyntaxError);
  for (const [failure, reason] of [
    [
      new Error("Firebase configuration mismatch."),
      "firebase_project_mismatch",
    ],
    [new Error("Firebase request failed (403)."), "firestore_http_403"],
    [
      new Error("Firebase server authorization failed."),
      "service_account_authorization_failed",
    ],
    [new Error("PRIVATE_CREDENTIAL_SENTINEL"), "content_read_failed"],
  ]) {
    backend.setState(true, null, failure);
    assert.deepEqual(await published(), fallback);
    assert.equal(errors.at(-1)[1].reason, reason);
    await assert.rejects(snapshot, failure);
  }
  backend.setState(true, {
    published: "MALFORMED_PRIVATE_PUBLISHED_SENTINEL",
    draft: JSON.stringify(publicContent),
  });
  assert.deepEqual(await published(), fallback);
  assert.equal(errors.at(-1)[1].reason, "invalid_json");
  assert.ok(!JSON.stringify(errors).includes("PRIVATE_"));
  await assert.rejects(snapshot, SyntaxError);
} finally {
  console.error = originalLog;
}
console.log(
  "Public content survives Firebase outages and project mismatches; drafts remain private and admin reads stay strict.",
);
