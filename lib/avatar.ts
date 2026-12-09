import { AVATAR_MAX_CHARS } from "@/lib/profile";

/** Output edge in px. Shown at 96 px, so this stays sharp on 3x screens. */
export const AVATAR_SIZE = 256;
const MAX_INPUT_BYTES = 10 * 1024 * 1024;

/** Message is Croatian copy, safe to show the user. */
export class AvatarError extends Error {}

type Decoded = { source: CanvasImageSource; width: number; height: number; release: () => void };

async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch {
      // Older Safari: fall through to <img>.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new AvatarError("Ova fotografija se ne može otvoriti. Probaj JPG ili PNG.");
  }
}

/** Center-crops the photo to a square and shrinks it to a small data URL for localStorage. */
export async function avatarFromFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    throw new AvatarError("Odaberi fotografiju (JPG, PNG ili WebP).");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new AvatarError("Fotografija je veća od 10 MB.");
  }

  const image = await decode(file);
  try {
    if (image.width === 0 || image.height === 0) throw new AvatarError("Fotografija je prazna.");
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new AvatarError("Ovaj preglednik ne može obraditi fotografiju.");
    // JPEG has no alpha: give transparent PNGs a light background instead of black.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
    context.imageSmoothingQuality = "high";
    context.drawImage(
      image.source,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      AVATAR_SIZE,
      AVATAR_SIZE,
    );
    let url = canvas.toDataURL("image/webp", 0.85);
    // Safari before 17 cannot encode WebP and silently returns PNG.
    if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", 0.85);
    if (url.length > AVATAR_MAX_CHARS) throw new AvatarError("Fotografija je prevelika nakon obrade.");
    return url;
  } finally {
    image.release();
  }
}
