/**
 * Menu photos live in the public "menu-photos" Storage bucket at
 * "<restaurant_id>/<random>.webp". The database stores the path; this turns it
 * into the URL guests load. Safe on both server and client.
 */
export const PHOTO_BUCKET = "menu-photos";

export const photoUrl = (path: string) =>
  path.startsWith("demo/") ? `/${path}` : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;

/** A path this restaurant may point an item at. Mirrors the check on items.photo. */
export const isOwnPhotoPath = (path: string, restaurantId: string) => new RegExp(`^${restaurantId}/[a-z0-9]+\\.webp$`).test(path);

const MAX_EDGE = 1200;

/**
 * Shrinks a phone photo (often 4–12 MB) to a WebP of at most 1200 px on its
 * long edge, usually 80–250 KB. Done in the browser so uploads are fast on
 * restaurant Wi-Fi and storage stays inside the free tier.
 */
export const preparePhoto = async (file: File): Promise<Blob> => {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (!blob || blob.type !== "image/webp") throw new Error("WebP not supported");
    if (blob.size <= 950_000) return blob;
  }
  throw new Error("Photo too large");
};

export const newPhotoPath = (restaurantId: string) => {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return `${restaurantId}/${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}.webp`;
};
