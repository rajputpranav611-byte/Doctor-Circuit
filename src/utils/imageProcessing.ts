import type { CircuitImageMetadata } from '../types/circuit';

export const DEFAULT_MAX_IMAGE_DIMENSION = 1600;
export const DEFAULT_JPEG_QUALITY = 0.82;
export const DEFAULT_MAX_INPUT_BYTES = 25 * 1024 * 1024; // 25 MB safety cap

export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export type ImageProcessingErrorCode =
  | 'EMPTY_FILE'
  | 'INVALID_TYPE'
  | 'FILE_TOO_LARGE'
  | 'INVALID_DIMENSIONS'
  | 'LOAD_FAILED'
  | 'CONVERSION_FAILED';

export class ImageProcessingError extends Error {
  readonly code: ImageProcessingErrorCode;

  constructor(code: ImageProcessingErrorCode, message: string) {
    super(message);
    this.name = 'ImageProcessingError';
    this.code = code;
  }
}

export interface ImageProcessingOptions {
  maxDimension?: number;
  quality?: number;
  maxInputBytes?: number;
  convertToJpeg?: boolean;
}

export interface ProcessedCircuitImage {
  dataUrl: string;
  blob: Blob;
  metadata: CircuitImageMetadata;
}

export interface ScaledDimensions {
  width: number;
  height: number;
  wasResized: boolean;
}

export function normalizeQuality(quality: number | undefined): number {
  if (typeof quality !== 'number' || !Number.isFinite(quality)) {
    return DEFAULT_JPEG_QUALITY;
  }
  return Math.min(0.95, Math.max(0.4, quality));
}

export function computeScaledDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxDimension: number = DEFAULT_MAX_IMAGE_DIMENSION,
): ScaledDimensions {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    throw new ImageProcessingError(
      'INVALID_DIMENSIONS',
      'The selected image has invalid dimensions and could not be processed.',
    );
  }

  const safeMax = Number.isFinite(maxDimension) && maxDimension > 0
    ? Math.round(maxDimension)
    : DEFAULT_MAX_IMAGE_DIMENSION;

  const longestSide = Math.max(naturalWidth, naturalHeight);
  if (longestSide <= safeMax) {
    return {
      width: Math.round(naturalWidth),
      height: Math.round(naturalHeight),
      wasResized: false,
    };
  }

  const ratio = safeMax / longestSide;
  return {
    width: Math.max(1, Math.round(naturalWidth * ratio)),
    height: Math.max(1, Math.round(naturalHeight * ratio)),
    wasResized: true,
  };
}

export function resolveOutputMimeType(
  inputMimeType: string,
  convertToJpeg: boolean = true,
): 'image/jpeg' | 'image/png' | 'image/webp' {
  const normalized = inputMimeType.trim().toLowerCase();
  if (convertToJpeg) {
    return 'image/jpeg';
  }
  if (normalized === 'image/png') return 'image/png';
  if (normalized === 'image/webp') return 'image/webp';
  return 'image/jpeg';
}

export function validateImageFileInput(
  file: { name: string; type: string; size: number },
  maxInputBytes: number = DEFAULT_MAX_INPUT_BYTES,
): { valid: true } | { valid: false; code: ImageProcessingErrorCode; message: string } {
  if (!file || file.size <= 0) {
    return {
      valid: false,
      code: 'EMPTY_FILE',
      message: 'The selected image file is empty. Please choose a valid photograph.',
    };
  }

  const normalizedType = (file.type || '').trim().toLowerCase();
  const hasSupportedMime = (SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(normalizedType);
  const hasSupportedExt = /\.(jpe?g|png|webp)$/i.test(file.name || '');

  if (!hasSupportedMime && !hasSupportedExt) {
    return {
      valid: false,
      code: 'INVALID_TYPE',
      message: 'Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.',
    };
  }

  if (file.size > maxInputBytes) {
    const limitMb = Math.round(maxInputBytes / (1024 * 1024));
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: `Image exceeds the ${limitMb} MB upload limit. Please select a smaller photograph.`,
    };
  }

  return { valid: true };
}

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new ImageProcessingError(
          'LOAD_FAILED',
          'Could not decode this image file. It may be corrupted or in an unsupported format.',
        ),
      );
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(
            new ImageProcessingError(
              'CONVERSION_FAILED',
              'Failed to compress the photograph in this browser. Please try another image.',
            ),
          );
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(
          new ImageProcessingError(
            'CONVERSION_FAILED',
            'Could not read the processed image data.',
          ),
        );
      }
    };
    reader.onerror = () =>
      reject(
        new ImageProcessingError(
          'CONVERSION_FAILED',
          'Could not read the processed image data.',
        ),
      );
    reader.readAsDataURL(blob);
  });
}

/**
 * Compresses and resizes a circuit photograph into an upload-ready JPEG/Blob + DataURL
 * without modifying the user's original local File.
 */
export async function processCircuitImageFile(
  file: File,
  options: ImageProcessingOptions = {},
): Promise<ProcessedCircuitImage> {
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_IMAGE_DIMENSION;
  const quality = normalizeQuality(options.quality);
  const maxInputBytes = options.maxInputBytes ?? DEFAULT_MAX_INPUT_BYTES;
  const convertToJpeg = options.convertToJpeg ?? true;

  const validation = validateImageFileInput(file, maxInputBytes);
  if (!validation.valid) {
    throw new ImageProcessingError(validation.code, validation.message);
  }

  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new ImageProcessingError(
      'CONVERSION_FAILED',
      'Image compression requires a browser canvas environment.',
    );
  }

  const objectUrl = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');

  try {
    const img = await loadImageElement(objectUrl);
    const originalWidth = img.naturalWidth;
    const originalHeight = img.naturalHeight;

    const scaled = computeScaledDimensions(originalWidth, originalHeight, maxDimension);
    const outputMimeType = resolveOutputMimeType(file.type || 'image/jpeg', convertToJpeg);

    canvas.width = scaled.width;
    canvas.height = scaled.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new ImageProcessingError(
        'CONVERSION_FAILED',
        'Canvas 2D context is unavailable for image processing.',
      );
    }

    // Fill with white before drawing so transparent PNGs convert cleanly to JPEG.
    if (outputMimeType === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, scaled.width, scaled.height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, scaled.width, scaled.height);

    const blob = await canvasToBlob(canvas, outputMimeType, quality);
    const dataUrl = await blobToDataUrl(blob);

    return {
      dataUrl,
      blob,
      metadata: {
        originalFilename: file.name || 'circuit-capture.jpg',
        originalMimeType: file.type || 'image/jpeg',
        outputMimeType,
        originalSizeBytes: file.size,
        processedSizeBytes: blob.size,
        originalWidth,
        originalHeight,
        width: scaled.width,
        height: scaled.height,
        quality,
        wasResized: scaled.wasResized,
        wasCompressed: blob.size < file.size || outputMimeType !== file.type,
      },
    };
  } finally {
    // Explicitly release object URL and backing canvas buffer to prevent memory pressure on mobile.
    URL.revokeObjectURL(objectUrl);
    canvas.width = 0;
    canvas.height = 0;
  }
}
