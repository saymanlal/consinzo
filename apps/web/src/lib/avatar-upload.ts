import { MAX_CUSTOM_PHOTO_LENGTH } from "./avatars";

/** Browser-only helpers for custom profile pictures. */

const AVATAR_SIZE = 256;

/**
 * Centre-crops a picked image to a square, scales it to 256px and encodes it small enough to
 * store with the profile. Returns a data URL.
 */
export async function compressAvatarFile(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
    throw new Error("Choose a PNG, JPG or WebP image.");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("That file could not be read as an image."));
      el.src = objectUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot process images.");

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = Math.floor((img.naturalWidth - side) / 2);
    const sy = Math.floor((img.naturalHeight - side) / 2);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

    for (const quality of [0.86, 0.72, 0.56, 0.4]) {
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      if (dataUrl.startsWith("data:image/jpeg;base64,") && dataUrl.length <= MAX_CUSTOM_PHOTO_LENGTH) {
        return dataUrl;
      }
    }
    throw new Error("That image is too detailed to compress. Try a simpler one.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Resolves when `url` loads as an image in this browser, rejects otherwise. */
export function probeImageUrl(url: string, timeoutMs = 8000): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = window.setTimeout(() => {
      img.src = "";
      reject(new Error("timeout"));
    }, timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error("load"));
    };
    img.referrerPolicy = "no-referrer";
    img.src = url;
  });
}
