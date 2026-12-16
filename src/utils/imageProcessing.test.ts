import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_JPEG_QUALITY,
  DEFAULT_MAX_IMAGE_DIMENSION,
  ImageProcessingError,
  computeScaledDimensions,
  formatByteSize,
  normalizeQuality,
  processCircuitImageFile,
  resolveOutputMimeType,
  validateImageFileInput,
} from './imageProcessing';

test('computeScaledDimensions downscales large landscape and portrait photos preserving aspect ratio', () => {
  const landscape = computeScaledDimensions(4000, 3000, DEFAULT_MAX_IMAGE_DIMENSION);
  assert.equal(landscape.width, 1600);
  assert.equal(landscape.height, 1200);
  assert.equal(landscape.wasResized, true);

  const portrait = computeScaledDimensions(2400, 3200, DEFAULT_MAX_IMAGE_DIMENSION);
  assert.equal(portrait.width, 1200);
  assert.equal(portrait.height, 1600);
  assert.equal(portrait.wasResized, true);

  // Small photos are never upscaled
  const small = computeScaledDimensions(1024, 768, DEFAULT_MAX_IMAGE_DIMENSION);
  assert.equal(small.width, 1024);
  assert.equal(small.height, 768);
  assert.equal(small.wasResized, false);
});

test('computeScaledDimensions rejects invalid or corrupted zero/negative dimensions', () => {
  assert.throws(
    () => computeScaledDimensions(0, 1200),
    (err: unknown) => err instanceof ImageProcessingError && err.code === 'INVALID_DIMENSIONS',
  );
  assert.throws(
    () => computeScaledDimensions(1200, -400),
    (err: unknown) => err instanceof ImageProcessingError && err.code === 'INVALID_DIMENSIONS',
  );
  assert.throws(
    () => computeScaledDimensions(Number.NaN, 800),
    (err: unknown) => err instanceof ImageProcessingError && err.code === 'INVALID_DIMENSIONS',
  );
});

test('validateImageFileInput catches empty files, unsupported types, and oversized uploads', () => {
  const empty = validateImageFileInput({ name: 'blank.jpg', type: 'image/jpeg', size: 0 });
  assert.equal(empty.valid, false);
  if (!empty.valid) assert.equal(empty.code, 'EMPTY_FILE');

  const pdf = validateImageFileInput({ name: 'schematic.pdf', type: 'application/pdf', size: 2048 });
  assert.equal(pdf.valid, false);
  if (!pdf.valid) assert.equal(pdf.code, 'INVALID_TYPE');

  const svg = validateImageFileInput({ name: 'diagram.svg', type: 'image/svg+xml', size: 1024 });
  assert.equal(svg.valid, false);
  if (!svg.valid) assert.equal(svg.code, 'INVALID_TYPE');

  const tooBig = validateImageFileInput(
    { name: 'raw-photo.jpg', type: 'image/jpeg', size: 30 * 1024 * 1024 },
    25 * 1024 * 1024,
  );
  assert.equal(tooBig.valid, false);
  if (!tooBig.valid) assert.equal(tooBig.code, 'FILE_TOO_LARGE');

  // Supported extension passes even when mobile browser omits MIME string
  const noMimeJpeg = validateImageFileInput({ name: 'IMG_4021.JPG', type: '', size: 420_000 });
  assert.equal(noMimeJpeg.valid, true);
});

test('normalizeQuality, resolveOutputMimeType, and formatByteSize behave deterministically', () => {
  assert.equal(normalizeQuality(undefined), DEFAULT_JPEG_QUALITY);
  assert.equal(normalizeQuality(Number.NaN), DEFAULT_JPEG_QUALITY);
  assert.equal(normalizeQuality(0.1), 0.4);
  assert.equal(normalizeQuality(1.5), 0.95);
  assert.equal(normalizeQuality(0.82), 0.82);

  assert.equal(resolveOutputMimeType('image/png', true), 'image/jpeg');
  assert.equal(resolveOutputMimeType('image/webp', true), 'image/jpeg');
  assert.equal(resolveOutputMimeType('image/png', false), 'image/png');
  assert.equal(resolveOutputMimeType('image/webp', false), 'image/webp');

  assert.equal(formatByteSize(512), '512 B');
  assert.equal(formatByteSize(45_000), '44 KB');
  assert.equal(formatByteSize(2.5 * 1024 * 1024), '2.5 MB');
});

test('processCircuitImageFile rejects cleanly on invalid inputs and non-browser canvas failure', async () => {
  const badFile = new File(['not an image'], 'notes.txt', { type: 'text/plain' });
  await assert.rejects(
    () => processCircuitImageFile(badFile),
    (err: unknown) => err instanceof ImageProcessingError && err.code === 'INVALID_TYPE',
  );

  const emptyFile = new File([], 'empty.jpg', { type: 'image/jpeg' });
  await assert.rejects(
    () => processCircuitImageFile(emptyFile),
    (err: unknown) => err instanceof ImageProcessingError && err.code === 'EMPTY_FILE',
  );

  // In Node (without browser canvas/document), valid file input fails gracefully with CONVERSION_FAILED
  const fakeJpeg = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'bench.jpg', {
    type: 'image/jpeg',
  });
  await assert.rejects(
    () => processCircuitImageFile(fakeJpeg),
    (err: unknown) => err instanceof ImageProcessingError && err.code === 'CONVERSION_FAILED',
  );
});
