import React, { useCallback, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Camera, Upload, Trash2, RefreshCw, ZoomIn, Image as ImageIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { cn } from '@/src/lib/utils';
import {
  DEFAULT_JPEG_QUALITY,
  DEFAULT_MAX_IMAGE_DIMENSION,
  formatByteSize,
  ImageProcessingError,
  processCircuitImageFile,
} from '@/src/utils/imageProcessing';
import type { CircuitImageMetadata } from '@/src/types/circuit';

export interface ImageUploaderProps {
  imageUrl: string;
  imageName: string;
  imageMeta?: CircuitImageMetadata;
  onChange: (url: string, name: string, meta?: CircuitImageMetadata) => void;
  onClear: () => void;
  error?: string;
  guidance?: string;
  sampleOptions?: Array<{ label: string; url: string; name: string }>;
  maxDimension?: number;
  quality?: number;
}

export function ImageUploader({
  imageUrl,
  imageName,
  imageMeta,
  onChange,
  onClear,
  error,
  guidance = 'Capture the entire breadboard clearly.',
  sampleOptions,
  maxDimension = DEFAULT_MAX_IMAGE_DIMENSION,
  quality = DEFAULT_JPEG_QUALITY,
}: ImageUploaderProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingError, setProcessingError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setIsProcessing(true);
      setProcessingError(null);
      try {
        const processed = await processCircuitImageFile(file, {
          maxDimension,
          quality,
          convertToJpeg: true,
        });
        onChange(processed.dataUrl, processed.metadata.originalFilename, processed.metadata);
      } catch (err) {
        const message =
          err instanceof ImageProcessingError
            ? err.message
            : 'Could not process the selected image. Please try a standard JPEG, PNG, or WebP photograph.';
        setProcessingError(message);
        toast.error(message);
      } finally {
        setIsProcessing(false);
      }
    },
    [maxDimension, quality, onChange],
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (file) {
        void handleFile(file);
      }
    },
    [handleFile],
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected: () => {
      const msg = 'Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.';
      setProcessingError(msg);
      toast.error(msg);
    },
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    multiple: false,
    noClick: Boolean(imageUrl) || isProcessing,
  });

  const activeError = processingError || error;

  return (
    <div className="space-y-3">
      {/* Hidden native mobile camera input */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        aria-label="Capture circuit photo with camera"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = '';
        }}
      />

      {!imageUrl ? (
        <div
          {...getRootProps()}
          className={cn(
            'flex flex-col items-center justify-center rounded-3xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors cursor-pointer',
            isDragActive
              ? 'border-[var(--dc-coral)] bg-[var(--dc-rose-soft)]/60'
              : activeError
                ? 'border-[var(--dc-fault)] bg-[var(--dc-fault-bg)]/40'
                : 'border-[var(--dc-border)] bg-[var(--dc-ivory-subtle)] hover:border-[var(--dc-coral)]/60',
          )}
        >
          <input {...getInputProps()} aria-label="Upload circuit photograph" />
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--dc-rose-soft)] text-[var(--dc-coral)]">
            {isProcessing ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <ImageIcon className="h-6 w-6" />
            )}
          </div>
          <p className="mt-4 font-display text-base font-bold text-[var(--dc-ink)]">
            {isProcessing
              ? 'Optimizing photograph…'
              : isDragActive
                ? 'Drop your circuit photo here'
                : 'Drag and drop a circuit photograph'}
          </p>
          <p className="mt-1 text-sm text-[var(--dc-plum)]">{guidance}</p>

          <div
            className="mt-5 flex flex-wrap items-center justify-center gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={isProcessing}
              onClick={() => cameraInputRef.current?.click()}
            >
              <Camera className="h-4 w-4" />
              <span>Take photo</span>
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={isProcessing} onClick={open}>
              <Upload className="h-4 w-4" />
              <span>Browse image</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-bench-bg)]">
          <div className="relative mx-auto aspect-[4/3] max-w-2xl w-full overflow-hidden">
            <img
              src={imageUrl}
              alt={imageName || 'Uploaded circuit preview'}
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain bg-[var(--dc-bench-bg)]"
            />
            <div className="absolute right-3 top-3 flex items-center gap-2">
              <Button
                type="button"
                size="icon-sm"
                variant="secondary"
                onClick={() => setPreviewOpen(true)}
                aria-label="Zoom circuit image preview"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--dc-surface)] px-4 py-3 border-t border-[var(--dc-border)]">
            <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono text-[var(--dc-plum)]">
              <span className="truncate max-w-[220px]">{imageName || 'circuit-capture.jpg'}</span>
              {imageMeta && (
                <span className="text-[11px] tabular-nums">
                  · {imageMeta.width}×{imageMeta.height} · {formatByteSize(imageMeta.processedSizeBytes)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" disabled={isProcessing} onClick={open}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Replace</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isProcessing}
                onClick={() => {
                  setProcessingError(null);
                  onClear();
                }}
                aria-label="Remove circuit image"
                className="text-[var(--dc-fault)] hover:text-[var(--dc-fault)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {sampleOptions && sampleOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-[var(--dc-plum)]">Or try sample bench photo:</span>
          {sampleOptions.map((sample) => (
            <button
              key={sample.name}
              type="button"
              onClick={() => {
                setProcessingError(null);
                onChange(sample.url, sample.name, undefined);
              }}
              className="rounded-full border border-[var(--dc-border)] bg-[var(--dc-surface)] px-3 py-1 text-xs font-semibold text-[var(--dc-ink)] transition-colors hover:border-[var(--dc-coral)] hover:text-[var(--dc-coral)]"
            >
              {sample.label}
            </button>
          ))}
        </div>
      )}

      {activeError && (
        <p role="alert" className="text-xs font-medium text-[var(--dc-fault)]">
          {activeError}
        </p>
      )}

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{imageName || 'Circuit preview'}</DialogTitle>
          </DialogHeader>
          <div className="overflow-hidden rounded-2xl bg-[var(--dc-bench-bg)]">
            <img
              src={imageUrl}
              alt={imageName || 'Zoomed circuit preview'}
              referrerPolicy="no-referrer"
              className="max-h-[70vh] w-full object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
