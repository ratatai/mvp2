import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_BYTES } from '@/domain/listing.contract';

export function targetSize(width: number, height: number) {
  if (![width, height].every(n => Number.isSafeInteger(n) && n > 0)) throw Error('Invalid dimensions');
  const scale = Math.min(1, 2560 / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Upload only a new raster, never the camera file or the original filename. */
export async function cleanListingPhoto(source: File): Promise<Blob> {
  if (!source.size || source.size > MAX_IMAGE_BYTES ||
      !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(source.type)) {
    throw Error('Unsupported photo');
  }
  const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  try {
    const size = targetSize(bitmap.width, bitmap.height);
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) throw Error('Canvas unavailable');
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, source.type, 0.92));
    // Some browsers encode WebP as PNG. Use the actual encoded MIME for Storage.
    if (!blob?.size || blob.size > MAX_IMAGE_BYTES ||
        !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(blob.type)) {
      throw Error('Unable to encode photo');
    }
    return blob;
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
