import type { ImageAnnotationPoint } from '../types/circuit';

export interface ContainedImageRect {
  left: number;
  top: number;
  width: number;
  height: number;
  scale: number;
}

/**
 * Computes the exact rendered rectangle of an `object-contain` image inside a container,
 * accounting for horizontal pillarbox bars (portrait photos) or vertical letterbox bars
 * (ultra-wide landscape photos).
 */
export function computeContainedImageRect(
  containerWidth: number,
  containerHeight: number,
  naturalWidth: number,
  naturalHeight: number,
): ContainedImageRect {
  if (
    !Number.isFinite(containerWidth) ||
    !Number.isFinite(containerHeight) ||
    containerWidth <= 0 ||
    containerHeight <= 0
  ) {
    return { left: 0, top: 0, width: 0, height: 0, scale: 1 };
  }

  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return {
      left: 0,
      top: 0,
      width: containerWidth,
      height: containerHeight,
      scale: 1,
    };
  }

  const scale = Math.min(containerWidth / naturalWidth, containerHeight / naturalHeight);
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  const left = (containerWidth - width) / 2;
  const top = (containerHeight - height) / 2;

  return { left, top, width, height, scale };
}

export function clampAnnotationPoint(point: ImageAnnotationPoint): ImageAnnotationPoint {
  const clamp = (v: number) =>
    Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 50;
  return {
    ...point,
    x: clamp(point.x),
    y: clamp(point.y),
  };
}

/**
 * Projects a normalized image-relative percentage coordinate (0..100) into
 * container-relative CSS pixels accounting for letterboxing.
 */
export function imagePercentToContainerPixel(
  point: ImageAnnotationPoint,
  rect: ContainedImageRect,
): { x: number; y: number } {
  const safe = clampAnnotationPoint(point);
  return {
    x: rect.left + (safe.x / 100) * rect.width,
    y: rect.top + (safe.y / 100) * rect.height,
  };
}

/**
 * Inverse-projects a container-relative pointer coordinate back into normalized
 * image-relative percentages (0..100). Returns null if the point falls on letterbox bars.
 */
export function containerPixelToImagePercent(
  px: number,
  py: number,
  rect: ContainedImageRect,
): ImageAnnotationPoint | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  if (
    px < rect.left ||
    px > rect.left + rect.width ||
    py < rect.top ||
    py > rect.top + rect.height
  ) {
    return null;
  }

  return {
    x: Number((((px - rect.left) / rect.width) * 100).toFixed(2)),
    y: Number((((py - rect.top) / rect.height) * 100).toFixed(2)),
  };
}
