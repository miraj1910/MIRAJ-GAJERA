export const maxProjectImages = 8;
export const maxProjectImageBytes = 5 * 1024 * 1024;
export const maxProjectFormBytes =
  maxProjectImages * maxProjectImageBytes + 1024 * 1024;
export const projectImageMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp"
] as const;
export const projectImageAccept = projectImageMimeTypes.join(",");
