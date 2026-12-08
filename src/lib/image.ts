/**
 * Turn a picked image file into a small square JPEG data URL that can
 * be stored directly in the database (doctor photos, profile
 * pictures). No external file storage: the browser centre-crops and
 * shrinks the image, so a phone photo of several MB becomes a data URL
 * of a few hundred KB at most.
 */
export async function fileToImageDataUrl(
  file: File,
  size = 320,
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("ছবির ফাইল বেছে নিন।");
  }
  const bitmap = await createImageBitmap(file);
  const draw = (px: number, quality: number): string => {
    const canvas = document.createElement("canvas");
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("ছবি তৈরি করা যায়নি।");
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = (bitmap.width - side) / 2;
    const sy = (bitmap.height - side) / 2;
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, px, px);
    return canvas.toDataURL("image/jpeg", quality);
  };
  let url = draw(size, 0.85);
  if (url.length > 380_000) url = draw(224, 0.78);
  if (url.length > 450_000) {
    throw new Error("ছবিটা বেশি বড় — আরেকটা ছবি চেষ্টা করুন।");
  }
  return url;
}
