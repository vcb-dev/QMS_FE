import { UI_CONSTANTS } from '../constants';

// Formats redrawn through a canvas. GIF is left out: redrawing drops its animation. HEIC/HEIF only
// decode in Safari; other browsers fail to decode them and the original file is sent as before.
const RESIZABLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

const EXTENSION_BY_TYPE: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/png': '.png',
};

export type ImageResizePlan = { width: number; height: number; type: 'image/jpeg' | 'image/webp' };

/**
 * Output size and format, or null to send the file untouched (GIF, unknown type, or an image already
 * small in both edge and bytes). JPEG and HEIC become JPEG; PNG and WebP become WebP, which keeps
 * a transparent background that JPEG would lose.
 */
export function planImageResize(
  image: { type: string; size: number; width: number; height: number },
  limits: { maxEdge: number; keepBelowBytes: number },
): ImageResizePlan | null {
  if (!RESIZABLE_TYPES.has(image.type)) return null;
  const longest = Math.max(image.width, image.height);
  if (longest <= limits.maxEdge && image.size <= limits.keepBelowBytes) return null;
  const scale = Math.min(1, limits.maxEdge / longest);
  return {
    width: Math.max(1, Math.round(image.width * scale)),
    height: Math.max(1, Math.round(image.height * scale)),
    type: image.type === 'image/png' || image.type === 'image/webp' ? 'image/webp' : 'image/jpeg',
  };
}

/**
 * Shrinks a photo before upload so a phone sends a few hundred KB instead of 3-8 MB; redrawing also
 * drops EXIF data such as the GPS location. Never throws: when the browser cannot decode or export
 * the image, or the result is not smaller, the original file is returned.
 */
export async function prepareUploadImage(file: File): Promise<File> {
  if (!RESIZABLE_TYPES.has(file.type)) return file;
  const { IMAGE_MAX_EDGE, IMAGE_QUALITY, IMAGE_KEEP_BELOW_BYTES } = UI_CONSTANTS.CREATE_QUOTE_REQUEST;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    // naturalWidth/Height already follow the EXIF orientation and drawImage draws it the same way,
    // so portrait phone photos stay upright.
    const plan = planImageResize(
      { type: file.type, size: file.size, width: image.naturalWidth, height: image.naturalHeight },
      { maxEdge: IMAGE_MAX_EDGE, keepBelowBytes: IMAGE_KEEP_BELOW_BYTES },
    );
    if (!plan) return file;
    const canvas = document.createElement('canvas');
    canvas.width = plan.width;
    canvas.height = plan.height;
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, plan.width, plan.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, plan.type, IMAGE_QUALITY));
    // Older Safari cannot export WebP and hands back PNG instead: still used when it is smaller.
    if (!blob || !EXTENSION_BY_TYPE[blob.type] || blob.size >= file.size) return file;
    const name = (file.name || 'image').replace(/\.[^.]*$/, '') + EXTENSION_BY_TYPE[blob.type];
    return new File([blob], name, { type: blob.type, lastModified: file.lastModified });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
