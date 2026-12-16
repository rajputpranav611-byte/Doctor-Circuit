import React from 'react';
import { clampAnnotationPoint, type ContainedImageRect } from '@/src/utils/annotationGeometry';
import type { DiagnosticFinding } from '@/src/types/circuit';

export interface ImageAnnotationProps {
  findings: DiagnosticFinding[];
  selectedFindingId: string | null;
  onSelectFinding: (id: string) => void;
  visible?: boolean;
  /** Exact rendered bounds of the `object-contain` image inside its container. */
  imageRect?: ContainedImageRect;
}

export function ImageAnnotation({
  findings,
  selectedFindingId,
  onSelectFinding,
  visible = true,
  imageRect,
}: ImageAnnotationProps) {
  if (!visible) return null;

  const hasMeasuredRect = Boolean(imageRect && imageRect.width > 0 && imageRect.height > 0);
  const overlayStyle: React.CSSProperties | undefined = hasMeasuredRect
    ? {
        left: `${imageRect!.left}px`,
        top: `${imageRect!.top}px`,
        width: `${imageRect!.width}px`,
        height: `${imageRect!.height}px`,
      }
    : undefined;

  const svgWidth = hasMeasuredRect ? imageRect!.width : 100;
  const svgHeight = hasMeasuredRect ? imageRect!.height : 100;
  const minSide = Math.min(svgWidth, svgHeight);

  return (
    <div
      data-testid="image-annotation-layer"
      style={overlayStyle}
      className={
        hasMeasuredRect
          ? 'pointer-events-none absolute'
          : 'pointer-events-none absolute inset-0'
      }
      aria-label="Circuit finding markers"
    >
      {/* True-circle SVG highlight rings aligned to natural image pixel aspect */}
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {findings.map((finding) => {
          const isSelected = finding.id === selectedFindingId;
          const pt = clampAnnotationPoint(finding.annotation);
          const cx = (pt.x / 100) * svgWidth;
          const cy = (pt.y / 100) * svgHeight;
          const radius = Math.max(14, minSide * (isSelected ? 0.062 : 0.044));
          const strokeWidth = Math.max(1.5, minSide * (isSelected ? 0.0065 : 0.004));

          return (
            <circle
              key={`ring-${finding.id}`}
              cx={cx}
              cy={cy}
              r={radius}
              fill={isSelected ? 'rgba(232, 93, 80, 0.24)' : 'rgba(255, 255, 255, 0.14)'}
              stroke={isSelected ? '#E85D50' : '#FFFFFF'}
              strokeWidth={strokeWidth}
              strokeDasharray={
                finding.evidenceStatus === 'needs_more_evidence' ? '4 3' : undefined
              }
            />
          );
        })}
      </svg>

      {/* Accessible interactive numbered marker buttons */}
      {findings.map((finding) => {
        const isSelected = finding.id === selectedFindingId;
        const pt = clampAnnotationPoint(finding.annotation);
        return (
          <button
            key={finding.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectFinding(finding.id);
            }}
            aria-label={`Inspect finding ${finding.number}: ${finding.title}`}
            aria-pressed={isSelected}
            style={{
              left: `${pt.x}%`,
              top: `${pt.y}%`,
            }}
            className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs font-bold shadow-md transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              isSelected
                ? 'scale-115 bg-[var(--dc-coral)] text-white ring-3 ring-white'
                : 'bg-[#241D22]/92 text-white border-2 border-white hover:scale-110 hover:bg-[var(--dc-coral)]'
            }`}
          >
            {finding.number}
          </button>
        );
      })}
    </div>
  );
}
