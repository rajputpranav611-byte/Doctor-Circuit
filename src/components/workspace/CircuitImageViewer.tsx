import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff, Maximize2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { ImageAnnotation } from './ImageAnnotation';
import {
  computeContainedImageRect,
  type ContainedImageRect,
} from '@/src/utils/annotationGeometry';
import type { DiagnosticFinding } from '@/src/types/circuit';

export interface CircuitImageViewerProps {
  imageUrl: string;
  imageName: string;
  findings: DiagnosticFinding[];
  selectedFindingId: string | null;
  onSelectFinding: (id: string) => void;
}

function useContainedImageRect(imageUrl: string) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    setNaturalSize({ width: 0, height: 0 });
  }, [imageUrl]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateContainer = () => {
      const rect = el.getBoundingClientRect();
      setContainerSize((prev) =>
        prev.width === rect.width && prev.height === rect.height
          ? prev
          : { width: rect.width, height: rect.height },
      );
    };

    updateContainer();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateContainer);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateContainer);
    return () => window.removeEventListener('resize', updateContainer);
  }, []);

  const syncNaturalSize = () => {
    const img = imgRef.current;
    if (!img) return;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      setNaturalSize((prev) =>
        prev.width === img.naturalWidth && prev.height === img.naturalHeight
          ? prev
          : { width: img.naturalWidth, height: img.naturalHeight },
      );
    }
  };

  useEffect(() => {
    if (imgRef.current?.complete) {
      syncNaturalSize();
    }
  }, [imageUrl]);

  const containedRect: ContainedImageRect = computeContainedImageRect(
    containerSize.width,
    containerSize.height,
    naturalSize.width,
    naturalSize.height,
  );

  return { containerRef, imgRef, containedRect, syncNaturalSize };
}

export function CircuitImageViewer({
  imageUrl,
  imageName,
  findings,
  selectedFindingId,
  onSelectFinding,
}: CircuitImageViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showMarkers, setShowMarkers] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const mainViewport = useContainedImageRect(imageUrl);
  const modalViewport = useContainedImageRect(imageUrl);

  const handleZoomIn = () => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.25).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setPan({
      x: Math.max(-240, Math.min(240, e.clientX - dragStart.x)),
      y: Math.max(-180, Math.min(180, e.clientY - dragStart.y)),
    });
  };

  const handlePointerUp = () => setDragging(false);

  const selectedFinding = findings.find((f) => f.id === selectedFindingId);

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-[var(--dc-bench-border)] bg-[var(--dc-bench-surface)] text-[var(--dc-bench-ink)]">
      {/* Workbench controls header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--dc-bench-border)] px-4 py-3">
        <div className="min-w-0">
          <p className="font-mono text-xs font-medium text-[var(--dc-bench-ink)] truncate">
            {imageName}
          </p>
          <p className="text-[11px] text-[var(--dc-bench-muted)] tabular-nums">
            {Math.round(zoom * 100)}% zoom · {findings.length} markers
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            aria-label="Zoom out circuit photo"
            className="text-[var(--dc-bench-ink)] hover:bg-white/10 hover:text-white"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleZoomIn}
            disabled={zoom >= 2.5}
            aria-label="Zoom in circuit photo"
            className="text-[var(--dc-bench-ink)] hover:bg-white/10 hover:text-white"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleReset}
            aria-label="Reset zoom and pan"
            className="text-[var(--dc-bench-ink)] hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setShowMarkers((m) => !m)}
            aria-label={showMarkers ? 'Hide finding markers' : 'Show finding markers'}
            className="text-[var(--dc-bench-ink)] hover:bg-white/10 hover:text-white"
          >
            {showMarkers ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setFullscreen(true)}
            aria-label="Expand circuit viewer"
            className="text-[var(--dc-bench-ink)] hover:bg-white/10 hover:text-white"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Interactive image viewport */}
      <div
        ref={mainViewport.containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative aspect-[4/3] w-full overflow-hidden bg-[var(--dc-bench-bg)] select-none ${
          zoom > 1 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
        }`}
      >
        <div
          className="relative h-full w-full transition-transform duration-150 ease-out"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          <img
            ref={mainViewport.imgRef}
            src={imageUrl}
            alt="Annotated circuit breadboard photograph"
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={mainViewport.syncNaturalSize}
            className="h-full w-full object-contain"
          />
          <ImageAnnotation
            findings={findings}
            selectedFindingId={selectedFindingId}
            onSelectFinding={onSelectFinding}
            visible={showMarkers}
            imageRect={mainViewport.containedRect}
          />
        </div>
      </div>

      {/* Active finding caption bar */}
      <div className="flex min-w-0 items-center justify-between gap-3 border-t border-[var(--dc-bench-border)] bg-[var(--dc-bench-bg)] px-4 py-2.5 text-xs">
        {selectedFinding ? (
          <p className="min-w-0 flex-1 text-[var(--dc-bench-ink)] truncate">
            <span className="font-mono font-bold text-[var(--dc-coral)] mr-2">
              #{selectedFinding.number}
            </span>
            {selectedFinding.title}
          </p>
        ) : (
          <p className="text-[var(--dc-bench-muted)]">
            Click any numbered marker to inspect its evidence and recommended action.
          </p>
        )}
        {zoom > 1 && (
          <span className="text-[11px] text-[var(--dc-bench-muted)] whitespace-nowrap shrink-0">
            Drag to pan
          </span>
        )}
      </div>

      {/* Fullscreen lightbox */}
      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent className="max-w-4xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{imageName}</DialogTitle>
          </DialogHeader>
          <div
            ref={modalViewport.containerRef}
            className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[var(--dc-bench-bg)]"
          >
            <img
              ref={modalViewport.imgRef}
              src={imageUrl}
              alt="Full size annotated circuit photograph"
              referrerPolicy="no-referrer"
              onLoad={modalViewport.syncNaturalSize}
              className="h-full w-full object-contain"
            />
            <ImageAnnotation
              findings={findings}
              selectedFindingId={selectedFindingId}
              onSelectFinding={onSelectFinding}
              visible={showMarkers}
              imageRect={modalViewport.containedRect}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
