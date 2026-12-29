export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const MAX_EDGE_PX = 800;

/** Scale (w, h) down so the longest edge fits `max`, keeping the aspect ratio. */
export function fitWithin(width: number, height: number, max = MAX_EDGE_PX): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function checkImageFile(file: File): string | undefined {
  if (!file.type.startsWith("image/")) return "Choose an image file (JPEG, PNG or WebP).";
  if (file.size > MAX_UPLOAD_BYTES) return "That photo is over 8 MB. Choose a smaller one.";
  return undefined;
}

/**
 * Shrink a photo in the browser and return it as a compact data URL, so
 * listings with photos still fit comfortably in localStorage.
 */
export async function resizeImage(file: File, max = MAX_EDGE_PX): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't process images.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.8);
}
