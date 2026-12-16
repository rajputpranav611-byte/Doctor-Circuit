import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, SplitSquareHorizontal, SlidersHorizontal, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import { Alert, Switch } from '@/src/components/ui/primitives';
import { Textarea } from '@/src/components/ui/input';
import { ImageUploader } from '@/src/components/workspace/ImageUploader';
import { VerificationBadge } from '@/src/components/workspace/EvidenceBadge';
import { MascotMessage } from '@/src/components/mascot/MascotMessage';
import { DEMO_CIRCUIT_IMAGES } from '@/src/data/mockDiagnosticService';
import { deriveVerificationStatus } from '@/src/utils/diagnostics';
import type {
  CircuitImageMetadata,
  DiagnosticSession,
  VerificationRecord,
} from '@/src/types/circuit';

export interface BeforeAfterComparisonProps {
  session: DiagnosticSession;
  onSaveVerification: (record: VerificationRecord) => void;
}

export function BeforeAfterComparison({
  session,
  onSaveVerification,
}: BeforeAfterComparisonProps) {
  const [updatedUrl, setUpdatedUrl] = useState(session.verification?.updatedImageUrl ?? '');
  const [updatedName, setUpdatedName] = useState(session.verification?.updatedImageName ?? '');
  const [updatedMeta, setUpdatedMeta] = useState<CircuitImageMetadata | undefined>(
    session.verification?.updatedImageMeta,
  );
  const [viewMode, setViewMode] = useState<'side-by-side' | 'slider'>('side-by-side');
  const [sliderPos, setSliderPos] = useState(50);
  const [measurementConfirmed, setMeasurementConfirmed] = useState(
    session.verification?.status === 'measurement_confirmed',
  );
  const [stillBroken, setStillBroken] = useState(
    session.verification?.status === 'still_unresolved',
  );
  const [measurementNote, setMeasurementNote] = useState(
    session.verification?.measurementNote ?? '',
  );

  const computedStatus = deriveVerificationStatus({
    hasUpdatedPhoto: Boolean(updatedUrl),
    userConfirmedMeasurement: measurementConfirmed,
    userReportsStillBroken: stillBroken,
  });

  const handleSave = () => {
    if (!updatedUrl) {
      toast.error('Upload or capture an updated circuit photograph first.');
      return;
    }

    const changedFindings = stillBroken
      ? ['Physical wiring changed in photograph, but reported symptom persists.']
      : [
          `Primary finding addressed visually: "${session.findings[0]?.title ?? 'Signal wiring'}"`,
          `${session.repairSteps.filter((s) => s.completed).length} of ${session.repairSteps.length} guided repair steps confirmed.`,
        ];

    const remainingConcerns = stillBroken
      ? [
          'Reported symptom has not yet resolved. Capture a close-up of the breadboard rows or check component health with a multimeter.',
        ]
      : measurementConfirmed
        ? []
        : [
            'Photographic inspection alone cannot prove electrical continuity. Confirm live readings in Serial Monitor or with a multimeter.',
          ];

    const summary =
      computedStatus === 'measurement_confirmed'
        ? `Wiring changes appear visually corrected and you confirmed live electrical behavior.${measurementNote ? ` Note: ${measurementNote}` : ''}`
        : computedStatus === 'still_unresolved'
          ? 'Updated circuit photograph recorded, but the symptom remains unresolved. Further close-up evidence or measurement is needed.'
          : 'Updated circuit photograph shows expected wiring changes (Visually corrected). Electrical operation is not assumed until confirmed by live measurement or Serial readings.';

    const record: VerificationRecord = {
      updatedImageUrl: updatedUrl,
      updatedImageName: updatedName || 'circuit-updated.jpg',
      updatedImageMeta: updatedMeta,
      capturedAt: new Date().toISOString(),
      status: computedStatus,
      changedFindings,
      remainingConcerns,
      measurementNote: measurementNote.trim() || undefined,
      summary,
    };

    onSaveVerification(record);
    toast.success('Re-verification saved to session');
  };

  return (
    <div className="space-y-6">
      <MascotMessage
        pose={
          session.verification?.status === 'measurement_confirmed'
            ? 'celebrating'
            : updatedUrl
              ? 'speaking'
              : 'asking_evidence'
        }
        title="Dr. Circuit"
        subtitle="Re-verification"
        message={
          updatedUrl
            ? 'Compare your original and updated circuit below. Remember: a cleaner photograph tells us the wiring looks corrected visually, while a multimeter or Serial Monitor check confirms electrical operation.'
            : 'Capture or upload a fresh photograph of your updated breadboard so we can compare before and after side by side.'
        }
      />

      {/* Capture updated image */}
      <div className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[var(--dc-ink)]">
              Updated circuit photograph
            </h3>
            <p className="text-xs text-[var(--dc-plum)]">
              Match the same overhead framing as your original capture when possible.
            </p>
          </div>
          {session.verification && <VerificationBadge status={session.verification.status} />}
        </div>

        <ImageUploader
          imageUrl={updatedUrl}
          imageName={updatedName}
          imageMeta={updatedMeta}
          onChange={(url, name, meta) => {
            setUpdatedUrl(url);
            setUpdatedName(name);
            setUpdatedMeta(meta);
          }}
          onClear={() => {
            setUpdatedUrl('');
            setUpdatedName('');
            setUpdatedMeta(undefined);
          }}
          guidance="Capture your updated breadboard after completing the repair steps."
          sampleOptions={[
            {
              label: 'Load rewired LDR demo photo',
              url: DEMO_CIRCUIT_IMAGES.ldrAfter,
              name: 'arduino_ldr_breadboard_fixed.jpg',
            },
          ]}
        />
      </div>

      {/* Before / After visual comparison */}
      {updatedUrl && (
        <div className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-[var(--dc-ink)]">
              Before &amp; After comparison
            </h3>
            <div className="inline-flex items-center gap-1 rounded-full bg-[var(--muted)] p-1">
              <button
                type="button"
                onClick={() => setViewMode('side-by-side')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'side-by-side'
                    ? 'bg-[var(--dc-surface)] text-[var(--dc-ink)] shadow-xs'
                    : 'text-[var(--dc-plum)]'
                }`}
              >
                <SplitSquareHorizontal className="h-3.5 w-3.5" />
                <span>Side by side</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('slider')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'slider'
                    ? 'bg-[var(--dc-surface)] text-[var(--dc-ink)] shadow-xs'
                    : 'text-[var(--dc-plum)]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Swipe compare</span>
              </button>
            </div>
          </div>

          {viewMode === 'side-by-side' ? (
            <div className="grid gap-4 md:grid-cols-2">
              <figure className="space-y-2">
                <figcaption className="text-xs font-semibold text-[var(--dc-plum)]">
                  Original circuit · {session.circuitImageName}
                </figcaption>
                <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-bench-bg)]">
                  <img
                    src={session.circuitImageUrl}
                    alt="Original circuit before repair"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
              </figure>
              <figure className="space-y-2">
                <figcaption className="text-xs font-semibold text-[var(--dc-coral)]">
                  Updated circuit · {updatedName || 'circuit-updated.jpg'}
                </figcaption>
                <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--dc-coral)]/50 bg-[var(--dc-bench-bg)]">
                  <img
                    src={updatedUrl}
                    alt="Updated circuit after repair"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
              </figure>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative aspect-[4/3] max-h-[440px] w-full overflow-hidden rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-bench-bg)] select-none">
                <img
                  src={updatedUrl}
                  alt="Updated circuit after repair"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-contain"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                >
                  <img
                    src={session.circuitImageUrl}
                    alt="Original circuit before repair"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-[var(--dc-coral)]"
                  style={{ left: `${sliderPos}%` }}
                />
                <span className="absolute left-3 top-3 rounded-lg bg-[#241D22]/85 px-2.5 py-1 text-[11px] font-semibold text-white">
                  Original
                </span>
                <span className="absolute right-3 top-3 rounded-lg bg-[var(--dc-coral)] px-2.5 py-1 text-[11px] font-semibold text-white">
                  Updated
                </span>
              </div>
              <div className="flex items-center gap-3">
                <label htmlFor="compare-slider" className="text-xs font-medium text-[var(--dc-plum)] whitespace-nowrap">
                  Compare position
                </label>
                <input
                  id="compare-slider"
                  type="range"
                  min={5}
                  max={95}
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  className="w-full accent-[var(--dc-coral)]"
                />
              </div>
            </div>
          )}

          {/* Electrical Verification Evidence Check */}
          <div className="rounded-2xl border border-[var(--dc-border)] bg-[var(--dc-ivory-subtle)] p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-2.5">
              <Info className="h-4 w-4 text-[var(--dc-info)] shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed text-[var(--dc-plum)]">
                A visual change in the photograph never proves electrical continuity by itself. Mark{' '}
                <strong className="text-[var(--dc-ink)]">Measurement confirmed</strong> only after
                observing real Serial Monitor or multimeter readings.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[var(--dc-ink)]">
                  I confirmed electrical response (Serial Monitor / multimeter)
                </p>
                <p className="text-xs text-[var(--dc-plum)]">
                  Upgrades status from &ldquo;Visually corrected&rdquo; to &ldquo;Measurement confirmed&rdquo;.
                </p>
              </div>
              <Switch
                checked={measurementConfirmed}
                onCheckedChange={(checked) => {
                  setMeasurementConfirmed(checked);
                  if (checked) setStillBroken(false);
                }}
                aria-label="Confirm electrical measurement"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[var(--dc-ink)]">
                  Symptom is still unresolved
                </p>
                <p className="text-xs text-[var(--dc-plum)]">
                  Keep this session flagged for closer inspection or further measurement.
                </p>
              </div>
              <Switch
                checked={stillBroken}
                onCheckedChange={(checked) => {
                  setStillBroken(checked);
                  if (checked) setMeasurementConfirmed(false);
                }}
                aria-label="Mark circuit as still unresolved"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="measurement-note" className="text-xs font-semibold text-[var(--dc-ink)]">
                Optional measurement / Serial reading note
              </label>
              <Textarea
                id="measurement-note"
                value={measurementNote}
                onChange={(e) => setMeasurementNote(e.target.value)}
                placeholder="e.g., Serial Monitor now reads 640 in room light and drops to 180 when shaded."
                className="min-h-[76px]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-[var(--dc-plum)]">
                <span>Resulting status:</span>
                <VerificationBadge status={computedStatus} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" onClick={handleSave}>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Save verification</span>
                </Button>
                <Button type="button" variant="outline" asChild>
                  <Link to={`/report/${session.id}`}>
                    <FileText className="h-4 w-4" />
                    <span>Open diagnostic report</span>
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Saved comparison summary */}
          {session.verification && (
            <div className="grid gap-4 md:grid-cols-2">
              <Alert variant="verified" className="space-y-1.5">
                <p className="font-display text-sm font-bold">Findings that changed</p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--dc-ink)]/90">
                  {session.verification.changedFindings.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Alert>
              <Alert
                variant={session.verification.remainingConcerns.length > 0 ? 'warning' : 'info'}
                className="space-y-1.5"
              >
                <p className="font-display text-sm font-bold">Remaining concerns</p>
                {session.verification.remainingConcerns.length > 0 ? (
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--dc-ink)]/90">
                    {session.verification.remainingConcerns.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--dc-ink)]/90">
                    No remaining concerns recorded. You confirmed electrical behavior after rewiring.
                  </p>
                )}
              </Alert>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
