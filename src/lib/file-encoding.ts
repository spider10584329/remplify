const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const AVATAR_UPLOAD_MAX_BYTES = 1.5 * 1024 * 1024;
const AVATAR_MAX_DIMENSION = 800;

export function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Failed to read file'));
        return;
      }
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function estimateBase64Size(base64: string) {
  return Math.floor((base64.length * 3) / 4);
}

export function validateImageBase64(base64: string, maxBytes = MAX_AVATAR_BYTES) {
  if (!base64.trim()) {
    return 'Image data is required';
  }
  if (estimateBase64Size(base64) > maxBytes) {
    return `Image must not exceed ${Math.round(maxBytes / (1024 * 1024))} MB`;
  }
  return null;
}

export function validateAttachmentBase64(base64: string) {
  return validateImageBase64(base64, MAX_ATTACHMENT_BYTES);
}

export interface CompressedImagePayload {
  fileName: string;
  mimeType: string;
  base64: string;
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, mimeType, quality);
  });
}

/**
 * Resize and compress any supported image to JPEG before base64 storage.
 * PNG/WebP/GIF inputs are normalized so output size and MIME type are consistent.
 */
export async function compressImageForAvatar(file: File): Promise<CompressedImagePayload> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = objectUrl;
    });

    const scale = Math.min(1, AVATAR_MAX_DIMENSION / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to process image');
    }

    // Flatten PNG/WebP transparency onto white so JPEG export is reliable.
    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const outputMime = 'image/jpeg';
    let quality = 0.88;
    let blob: Blob | null = null;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      blob = await canvasToBlob(canvas, outputMime, quality);
      if (blob && blob.size > 0 && blob.size <= AVATAR_UPLOAD_MAX_BYTES) {
        break;
      }
      quality = Math.max(0.35, quality - 0.1);
    }

    if (!blob || blob.size === 0) {
      throw new Error('Failed to convert image. Please try another file.');
    }

    if (blob.size > AVATAR_UPLOAD_MAX_BYTES) {
      throw new Error('Image is too large after compression. Please choose a smaller file.');
    }

    const base64 = await readFileAsBase64(new File([blob], 'avatar.jpg', { type: outputMime }));
    if (!base64.trim()) {
      throw new Error('Failed to encode image data.');
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'avatar';

    return {
      fileName: `${baseName}.jpg`,
      mimeType: outputMime,
      base64,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export { MAX_AVATAR_BYTES, MAX_ATTACHMENT_BYTES, AVATAR_UPLOAD_MAX_BYTES };
