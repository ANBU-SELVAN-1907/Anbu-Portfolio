import type { Content } from "./content";
export function isPublishedMedia(content: Content, id: string) {
  const path = "/api/media/" + id;
  if ([content.profile.photo, content.profile.resume].includes(path))
    return true;
  if (
    content.settings.introEnabled === "on" &&
    content.settings.introFrames
      ?.split("\n")
      .some((frame) => frame.trim() === path)
  )
    return true;
  for (const collection of [
    "projects",
    "experience",
    "education",
    "skills",
    "testimonials",
    "certifications",
    "gallery",
    "customSections",
  ] as const) {
    if (!content.sections[collection]) continue;
    if (
      content[collection]?.some(
        (x) =>
          x.visible &&
          ([x.image, x.media, x.link, x.code].includes(path) ||
            ((collection === "gallery" || collection === "certifications") &&
              x.attachments?.some((file) => file.url === path))),
      )
    )
      return true;
  }
  return false;
}
