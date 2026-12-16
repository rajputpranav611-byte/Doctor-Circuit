import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampAnnotationPoint,
  computeContainedImageRect,
  containerPixelToImagePercent,
  imagePercentToContainerPixel,
} from './annotationGeometry';

test('computeContainedImageRect handles portrait photos inside a 4:3 landscape container (pillarboxing)', () => {
  // Container 800x600 (4:3), portrait image 900x1600 (9:16)
  const rect = computeContainedImageRect(800, 600, 900, 1600);
  assert.equal(rect.height, 600);
  assert.equal(rect.width, 337.5);
  assert.equal(rect.top, 0);
  assert.equal(rect.left, 231.25);

  // Image point at (50%, 50%) maps to container center (400, 300)
  const center = imagePercentToContainerPixel({ x: 50, y: 50 }, rect);
  assert.equal(center.x, 400);
  assert.equal(center.y, 300);

  // Image point at (0%, 0%) starts at the pillarbox boundary, not container x=0
  const topLeft = imagePercentToContainerPixel({ x: 0, y: 0 }, rect);
  assert.equal(topLeft.x, 231.25);
  assert.equal(topLeft.y, 0);

  // Clicking on the dark left pillarbox bar returns null
  assert.equal(containerPixelToImagePercent(100, 300, rect), null);

  // Round-trip inside portrait image returns exact normalized coordinates
  const point = { x: 24, y: 78 };
  const px = imagePercentToContainerPixel(point, rect);
  const back = containerPixelToImagePercent(px.x, px.y, rect);
  assert.deepEqual(back, point);
});

test('computeContainedImageRect handles ultra-wide landscape photos inside a 4:3 container (letterboxing)', () => {
  // Container 800x600 (4:3), landscape image 1600x800 (2:1)
  const rect = computeContainedImageRect(800, 600, 1600, 800);
  assert.equal(rect.width, 800);
  assert.equal(rect.height, 400);
  assert.equal(rect.left, 0);
  assert.equal(rect.top, 100);

  // Image point at (25%, 50%) maps to (200, 300)
  const px = imagePercentToContainerPixel({ x: 25, y: 50 }, rect);
  assert.equal(px.x, 200);
  assert.equal(px.y, 300);

  // Top and bottom letterbox bands return null
  assert.equal(containerPixelToImagePercent(400, 40, rect), null);
  assert.equal(containerPixelToImagePercent(400, 560, rect), null);

  // Round-trip inside landscape image
  const back = containerPixelToImagePercent(px.x, px.y, rect);
  assert.deepEqual(back, { x: 25, y: 50 });
});

test('computeContainedImageRect fills exact-aspect containers with zero offset', () => {
  const rect = computeContainedImageRect(1200, 900, 1600, 1200);
  assert.equal(rect.left, 0);
  assert.equal(rect.top, 0);
  assert.equal(rect.width, 1200);
  assert.equal(rect.height, 900);
  assert.equal(rect.scale, 0.75);
});

test('computeContainedImageRect handles responsive mobile viewport widths for portrait and landscape photos', () => {
  // Mobile container 358x268.5 with portrait 3:4 photo (1200x1600)
  const portraitRect = computeContainedImageRect(358, 268.5, 1200, 1600);
  assert.ok(portraitRect.width < 358);
  assert.ok(portraitRect.left > 0);
  assert.equal(portraitRect.top, 0);

  const markerPx = imagePercentToContainerPixel({ x: 80, y: 20 }, portraitRect);
  assert.ok(markerPx.x >= portraitRect.left && markerPx.x <= portraitRect.left + portraitRect.width);
  assert.ok(markerPx.y >= 0 && markerPx.y <= portraitRect.height);
});

test('computeContainedImageRect and clampAnnotationPoint guard against zero, negative, and NaN inputs', () => {
  assert.deepEqual(computeContainedImageRect(0, 600, 1600, 1200), {
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    scale: 1,
  });

  // Unknown natural dimensions fall back safely to full container
  assert.deepEqual(computeContainedImageRect(800, 600, 0, 0), {
    left: 0,
    top: 0,
    width: 800,
    height: 600,
    scale: 1,
  });

  const clamped = clampAnnotationPoint({ x: -12, y: 145, radius: 7 });
  assert.equal(clamped.x, 0);
  assert.equal(clamped.y, 100);
  assert.equal(clamped.radius, 7);

  const nanClamped = clampAnnotationPoint({ x: Number.NaN, y: Number.POSITIVE_INFINITY });
  assert.equal(nanClamped.x, 50);
  assert.equal(nanClamped.y, 50);
});
