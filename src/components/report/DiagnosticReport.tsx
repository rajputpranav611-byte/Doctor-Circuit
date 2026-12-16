import React, { useEffect, useRef, useState } from 'react';
import { Download, Printer, CheckCircle2, Circle, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import { EvidenceBadge, VerificationBadge } from '@/src/components/workspace/EvidenceBadge';
import { MascotAvatar } from '@/src/components/mascot/MascotAvatar';
import { SUPPORTED_HARDWARE } from '@/src/data/mockDiagnosticService';
import { formatShortDate, SESSION_STATUS_LABELS } from '@/src/utils/diagnostics';
import { exportDiagnosticReportPdf } from '@/src/utils/exportReportPdf';
import {
  clampAnnotationPoint,
  computeContainedImageRect,
} from '@/src/utils/annotationGeometry';
import type { DiagnosticSession } from '@/src/types/circuit';

export interface DiagnosticReportProps {
  session: DiagnosticSession;
}

export function DiagnosticReport({ session }: DiagnosticReportProps) {
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const imageElRef = useRef<HTMLImageElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = imageContainerRef.current;
    if (!el) return;
    const sync = () => {
      const r = el.getBoundingClientRect();
      setContainerSize({ width: r.width, height: r.height });
    };
    sync();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(sync);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  const containedRect = computeContainedImageRect(
    containerSize.width,
    containerSize.height,
    naturalSize.width,
    naturalSize.height,
  );

  const hardwareNames = session.hardwareIds.map(
    (id) => SUPPORTED_HARDWARE.find((h) => h.id === id)?.name ?? id,
  );

  const completedSteps = session.repairSteps.filter((s) => s.completed).length;

  const handleExportPdf = () => {
    try {
      exportDiagnosticReportPdf(session);
      toast.success('Diagnostic report PDF downloaded');
    } catch {
      toast.error('Could not generate PDF report');
    }
  };

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-[var(--dc-plum)]">
          Printable light technical record · Session{' '}
          <span className="font-mono text-xs text-[var(--dc-ink)]">{session.id}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>Print</span>
          </Button>
          <Button type="button" size="sm" onClick={handleExportPdf}>
            <Download className="h-4 w-4" />
            <span>Export PDF</span>
          </Button>
        </div>
      </div>

      {/* Printable Light Report Sheet */}
      <article className="mx-auto max-w-4xl rounded-3xl border border-[#E9DDD7] bg-white p-6 sm:p-10 text-[#241D22] shadow-xs space-y-8">
        {/* Report Header */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E9DDD7] pb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <MascotAvatar pose="idle" size="xs" className="border-[#E9DDD7]" />
              <span className="font-display text-sm font-extrabold tracking-tight text-[#241D22]">
                Doctor Circuit
              </span>
              <span className="text-xs text-[#65565A]">· Diagnostic Report</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#241D22]">
              {session.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#65565A] tabular-nums">
              <span>{formatShortDate(session.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>Status: {SESSION_STATUS_LABELS[session.status]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{session.firmwareFilename}</span>
            </div>
          </div>

          <div className="shrink-0">
            {session.verification ? (
              <VerificationBadge status={session.verification.status} />
            ) : (
              <span className="inline-block rounded-lg border border-[#E9DDD7] bg-[#FFF5EB] px-3 py-1 text-xs font-semibold text-[#65565A]">
                Pending re-verification
              </span>
            )}
          </div>
        </header>

        {session.isDemoData && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#BDD8EE] bg-[#ECF4FA] p-4 text-xs text-[#241D22]">
            <Info className="h-4 w-4 text-[#2C5E8A] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Visual findings in this report are generated from demonstration analysis data pending
              live Gemma multimodal integration. Firmware observations come from deterministic
              Arduino code parsing.
            </p>
          </div>
        )}

        {/* Hardware & Symptom */}
        <section className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-1.5">
            <h2 className="font-display text-sm font-bold text-[#241D22]">Hardware used</h2>
            <p className="text-sm text-[#65565A] leading-relaxed">{hardwareNames.join(' · ')}</p>
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-sm font-bold text-[#241D22]">Reported symptom</h2>
            <p className="text-sm text-[#65565A] leading-relaxed">{session.symptomDescription}</p>
          </div>
        </section>

        {/* Original Circuit Image with Numbered Markers */}
        <section className="space-y-3">
          <h2 className="font-display text-base font-bold text-[#241D22]">
            Original circuit capture
          </h2>
          <div
            ref={imageContainerRef}
            className="relative mx-auto aspect-[4/3] max-w-[540px] w-full overflow-hidden rounded-2xl border border-[#E9DDD7] bg-[#1B1519]"
          >
            <img
              ref={imageElRef}
              src={session.circuitImageUrl}
              alt={`Original circuit capture for ${session.title}`}
              referrerPolicy="no-referrer"
              onLoad={() => {
                if (imageElRef.current) {
                  setNaturalSize({
                    width: imageElRef.current.naturalWidth,
                    height: imageElRef.current.naturalHeight,
                  });
                }
              }}
              className="h-full w-full object-contain"
            />
            <div
              style={
                containedRect.width > 0 && containedRect.height > 0
                  ? {
                      left: `${containedRect.left}px`,
                      top: `${containedRect.top}px`,
                      width: `${containedRect.width}px`,
                      height: `${containedRect.height}px`,
                    }
                  : undefined
              }
              className={
                containedRect.width > 0 && containedRect.height > 0
                  ? 'pointer-events-none absolute'
                  : 'pointer-events-none absolute inset-0'
              }
            >
              {session.findings.map((f) => {
                const pt = clampAnnotationPoint(f.annotation);
                return (
                  <span
                    key={f.id}
                    style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#E85D50] font-mono text-xs font-bold text-white shadow-sm"
                  >
                    {f.number}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* Annotated Findings */}
        <section className="space-y-3">
          <h2 className="font-display text-base font-bold text-[#241D22]">
            Annotated findings ({session.findings.length})
          </h2>
          <div className="divide-y divide-[#E9DDD7] rounded-2xl border border-[#E9DDD7]">
            {session.findings.map((finding) => (
              <div key={finding.id} className="p-4 sm:p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#241D22] font-mono text-xs font-bold text-[#FFF5EB]">
                      {finding.number}
                    </span>
                    <h3 className="font-display text-sm font-bold text-[#241D22]">
                      {finding.title}
                    </h3>
                  </div>
                  <EvidenceBadge status={finding.evidenceStatus} short />
                </div>
                <p className="text-sm leading-relaxed text-[#65565A]">{finding.explanation}</p>
                <p className="text-xs text-[#241D22]">
                  <strong>Evidence:</strong> {finding.evidenceSource} ·{' '}
                  <strong>Next step:</strong> {finding.suggestedNextAction}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Firmware Observations */}
        <section className="space-y-3">
          <h2 className="font-display text-base font-bold text-[#241D22]">
            Firmware observations ({session.firmwareFilename})
          </h2>
          {session.firmwareObservations.length === 0 ? (
            <p className="text-sm text-[#65565A]">
              No pin-level firmware observations were extracted from the attached sketch.
            </p>
          ) : (
            <ul className="space-y-2 rounded-2xl border border-[#E9DDD7] bg-[#FFF5EB]/55 p-4 text-sm">
              {session.firmwareObservations.map((obs) => (
                <li key={obs.id} className="space-y-0.5">
                  <p className="font-semibold text-[#241D22]">
                    {obs.line ? `Line ${obs.line} · ` : ''}
                    {obs.title}
                  </p>
                  <p className="text-xs text-[#65565A] leading-relaxed">{obs.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Repair Checklist */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#241D22]">
              Repair instructions completed
            </h2>
            <span className="font-mono text-xs font-semibold text-[#65565A] tabular-nums">
              {completedSteps} / {session.repairSteps.length} confirmed
            </span>
          </div>
          <ol className="space-y-2.5">
            {session.repairSteps.map((step) => (
              <li
                key={step.id}
                className="flex items-start gap-3 rounded-2xl border border-[#E9DDD7] p-4"
              >
                {step.completed ? (
                  <CheckCircle2 className="h-5 w-5 text-[#1D7A49] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="h-5 w-5 text-[#E9DDD7] shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#241D22]">
                    Step {step.stepNumber}: {step.title}
                  </p>
                  <p className="text-xs text-[#65565A] leading-relaxed">{step.instruction}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Before / After & Final Verification */}
        <section className="space-y-4 border-t border-[#E9DDD7] pt-6">
          <h2 className="font-display text-base font-bold text-[#241D22]">
            Before / After comparison &amp; final verification
          </h2>

          {session.verification ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <figure className="space-y-1.5">
                  <figcaption className="text-xs font-semibold text-[#65565A]">Before</figcaption>
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#E9DDD7] bg-[#1B1519]">
                    <img
                      src={session.circuitImageUrl}
                      alt="Original circuit"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </figure>
                <figure className="space-y-1.5">
                  <figcaption className="text-xs font-semibold text-[#E85D50]">After</figcaption>
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#E9DDD7] bg-[#1B1519]">
                    <img
                      src={session.verification.updatedImageUrl}
                      alt="Updated circuit after repair"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </figure>
              </div>

              <div className="rounded-2xl border border-[#E9DDD7] bg-[#FFF5EB]/60 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#65565A]">
                    Final verification status
                  </span>
                  <VerificationBadge status={session.verification.status} />
                </div>
                <p className="text-sm text-[#241D22] leading-relaxed">
                  {session.verification.summary}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#65565A]">
              No follow-up circuit photograph has been uploaded yet. Return to the workspace
              Re-verify tab after completing your wiring adjustments.
            </p>
          )}
        </section>
      </article>
    </div>
  );
}
