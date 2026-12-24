export type UploadImageKind = 'avatar' | 'banner';
export type UploadImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
export type UploadImageExt = 'png' | 'jpg' | 'webp' | 'gif';

export interface DetectedImage {
  mime: UploadImageMime;
  ext: UploadImageExt;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const BANNER_STATIC_MAX_BYTES = 3 * 1024 * 1024;
export const BANNER_GIF_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MAX_DIMENSION = 2048;
export const BANNER_MAX_WIDTH = 1920;
export const BANNER_MAX_HEIGHT = 1080;

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.slice(start, end));
}

/** Detecta o formato real pelos magic bytes, sem confiar no MIME/extensão enviados. */
export async function detectImageFile(file: File): Promise<DetectedImage | null> {
  try {
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (bytes.length < 12) return null;

    const isPng =
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
    if (isPng) return { mime: 'image/png', ext: 'png' };

    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return { mime: 'image/jpeg', ext: 'jpg' };
    }

    const header6 = ascii(bytes, 0, 6);
    if (header6 === 'GIF87a' || header6 === 'GIF89a') {
      return { mime: 'image/gif', ext: 'gif' };
    }

    if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') {
      return { mime: 'image/webp', ext: 'webp' };
    }

    return null;
  } catch {
    return null;
  }
}

/** Decodifica a imagem para validar que não está corrompida e obter as dimensões. */
export function readImageDimensions(file: File): Promise<ImageDimensions | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(objectUrl);
      resolve(dims.width > 0 && dims.height > 0 ? dims : null);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

export function validateUploadedImage(
  kind: UploadImageKind,
  info: DetectedImage,
  bytes: number,
  dims: ImageDimensions
): 'ok' | 'type' | 'size' | 'dimensions' {
  if (kind === 'avatar' && info.mime === 'image/gif') return 'type';

  if (kind === 'avatar') {
    if (bytes > AVATAR_MAX_BYTES) return 'size';
    if (dims.width > AVATAR_MAX_DIMENSION || dims.height > AVATAR_MAX_DIMENSION) return 'dimensions';
    return 'ok';
  }

  const maxBytes = info.mime === 'image/gif' ? BANNER_GIF_MAX_BYTES : BANNER_STATIC_MAX_BYTES;
  if (bytes > maxBytes) return 'size';
  if (dims.width > BANNER_MAX_WIDTH || dims.height > BANNER_MAX_HEIGHT) return 'dimensions';
  return 'ok';
}
