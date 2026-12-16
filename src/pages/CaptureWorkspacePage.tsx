import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/src/components/layout/AppShell';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Alert } from '@/src/components/ui/primitives';
import { MascotMessage } from '@/src/components/mascot/MascotMessage';
import { ImageUploader } from '@/src/components/workspace/ImageUploader';
import { FirmwareEditor } from '@/src/components/workspace/FirmwareEditor';
import { SymptomInput } from '@/src/components/workspace/SymptomInput';
import { HardwareCard } from '@/src/components/workspace/HardwareCard';
import { LoadingState } from '@/src/components/shared/FeedbackStates';
import { useApp } from '@/src/context/AppContext';
import {
  DEMO_CIRCUIT_IMAGES,
  SAMPLE_LDR_FIRMWARE,
  SAMPLE_SERVO_FIRMWARE,
  SUPPORTED_HARDWARE,
} from '@/src/data/mockDiagnosticService';
import { validateCaptureInput } from '@/src/utils/diagnostics';
import type {
  CaptureValidationResult,
  CircuitImageMetadata,
  HardwareId,
} from '@/src/types/circuit';

export function CaptureWorkspacePage() {
  const navigate = useNavigate();
  const { settings, createSession } = useApp();

  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [imageMeta, setImageMeta] = useState<CircuitImageMetadata | undefined>(undefined);
  const [firmwareCode, setFirmwareCode] = useState('');
  const [firmwareFilename, setFirmwareFilename] = useState('sketch.ino');
  const [symptom, setSymptom] = useState('');
  const [selectedHardware, setSelectedHardware] = useState<HardwareId[]>(settings.defaultHardware);
  const [validation, setValidation] = useState<CaptureValidationResult | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);

  const toggleHardware = (id: HardwareId) => {
    setSelectedHardware((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const loadCompleteExample = (kind: 'ldr' | 'servo') => {
    if (kind === 'ldr') {
      setTitle('LDR Light Sensor Bench Test');
      setImageUrl(DEMO_CIRCUIT_IMAGES.ldrBefore);
      setImageName('arduino_ldr_breadboard.jpg');
      setImageMeta(undefined);
      setFirmwareCode(SAMPLE_LDR_FIRMWARE);
      setFirmwareFilename('ldr_light_trigger.ino');
      setSymptom('My LDR sensor is not responding. Serial Monitor prints random floating values.');
      setSelectedHardware(['arduino-uno', 'breadboard', 'ldr-sensor', 'resistor']);
    } else {
      setTitle('SG90 Servo Sweep Troubleshooting');
      setImageUrl(DEMO_CIRCUIT_IMAGES.servoBench);
      setImageName('servo_sg90_bench.jpg');
      setImageMeta(undefined);
      setFirmwareCode(SAMPLE_SERVO_FIRMWARE);
      setFirmwareFilename('servo_sweep.ino');
      setSymptom('The SG90 servo hums and jitters instead of sweeping smoothly to 140 degrees.');
      setSelectedHardware(['arduino-uno', 'breadboard', 'servo-motor']);
    }
    setValidation(null);
    toast.success('Loaded demonstration bench inputs');
  };

  const handleAnalyse = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateCaptureInput({
      title,
      circuitImageUrl: imageUrl,
      circuitImageName: imageName,
      firmwareCode,
      firmwareFilename,
      symptomDescription: symptom,
      hardwareIds: selectedHardware,
    });

    setValidation(result);

    if (!result.valid) {
      toast.error('Please complete the highlighted fields before analysing.');
      return;
    }

    setIsAnalysing(true);
    setTimeout(() => {
      const created = createSession({
        title,
        circuitImageUrl: imageUrl,
        circuitImageName: imageName,
        circuitImageMeta: imageMeta,
        firmwareCode,
        firmwareFilename,
        symptomDescription: symptom,
        hardwareIds: selectedHardware,
      });
      setIsAnalysing(false);
      navigate(`/workspace/${created.id}`);
    }, 550);
  };

  return (
    <AppShell title="New diagnosis" backTo="/">
      {isAnalysing ? (
        <LoadingState />
      ) : (
        <form onSubmit={handleAnalyse} noValidate className="space-y-8">
          {/* Dr. Circuit Capture Prompt */}
          <MascotMessage
            pose="listening"
            title="Dr. Circuit"
            subtitle="Step 1 · Capture your circuit"
            message="Start with a clear top-down photo of your breadboard, attach or paste your Arduino sketch, and tell me what is happening. You can also load a sample bench setup below to test the workflow."
            actions={
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => loadCompleteExample('ldr')}
                >
                  Load LDR sample
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => loadCompleteExample('servo')}
                >
                  Load Servo sample
                </Button>
              </>
            }
          />

          {/* Optional Session Title */}
          <div className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5 sm:p-6 space-y-2.5">
            <label
              htmlFor="session-title"
              className="block font-display text-sm font-bold text-[var(--dc-ink)]"
            >
              Session title <span className="font-normal text-[var(--dc-plum)]">(optional)</span>
            </label>
            <Input
              id="session-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., LDR voltage divider test on Arduino Uno"
            />
          </div>

          {/* Part A: Circuit Image */}
          <section
            aria-labelledby="section-image"
            className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <p className="font-mono text-xs font-semibold text-[var(--dc-coral)]">A · Circuit image</p>
              <h2 id="section-image" className="font-display text-lg font-bold text-[var(--dc-ink)]">
                Photograph your breadboard and Arduino
              </h2>
              <p className="text-sm text-[var(--dc-plum)]">
                Capture the entire breadboard clearly so pin labels and jumper wire paths remain legible.
              </p>
            </div>

            <ImageUploader
              imageUrl={imageUrl}
              imageName={imageName}
              imageMeta={imageMeta}
              onChange={(url, name, meta) => {
                setImageUrl(url);
                setImageName(name);
                setImageMeta(meta);
                if (validation?.errors.circuitImage) {
                  setValidation((v) =>
                    v ? { ...v, errors: { ...v.errors, circuitImage: undefined } } : null,
                  );
                }
              }}
              onClear={() => {
                setImageUrl('');
                setImageName('');
                setImageMeta(undefined);
              }}
              error={validation?.errors.circuitImage}
              sampleOptions={[
                {
                  label: 'Arduino + LDR bench',
                  url: DEMO_CIRCUIT_IMAGES.ldrBefore,
                  name: 'arduino_ldr_breadboard.jpg',
                },
                {
                  label: 'Arduino + Servo bench',
                  url: DEMO_CIRCUIT_IMAGES.servoBench,
                  name: 'servo_sg90_bench.jpg',
                },
              ]}
            />
          </section>

          {/* Part B: Firmware */}
          <section
            aria-labelledby="section-firmware"
            className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <p className="font-mono text-xs font-semibold text-[var(--dc-coral)]">B · Arduino firmware</p>
              <h2 id="section-firmware" className="font-display text-lg font-bold text-[var(--dc-ink)]">
                Upload a .ino sketch or paste your code
              </h2>
              <p className="text-sm text-[var(--dc-plum)]">
                Doctor Circuit deterministically parses pin definitions, analog reads, and Serial setup to cross-check your wiring.
              </p>
            </div>

            <FirmwareEditor
              code={firmwareCode}
              filename={firmwareFilename}
              onChange={(val, fname) => {
                setFirmwareCode(val);
                if (fname) setFirmwareFilename(fname);
              }}
              sampleCode={SAMPLE_LDR_FIRMWARE}
              sampleFilename="ldr_light_trigger.ino"
            />
          </section>

          {/* Part C: Problem description */}
          <section
            aria-labelledby="section-symptom"
            className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <p className="font-mono text-xs font-semibold text-[var(--dc-coral)]">
                C · Problem description
              </p>
              <h2 id="section-symptom" className="font-display text-lg font-bold text-[var(--dc-ink)]">
                What is happening right now?
              </h2>
              <p className="text-sm text-[var(--dc-plum)]">
                Describe unexpected Serial Monitor readings, non-responsive sensors, or actuator jitter.
              </p>
            </div>

            <SymptomInput
              value={symptom}
              onChange={(val) => {
                setSymptom(val);
                if (validation?.errors.symptomDescription) {
                  setValidation((v) =>
                    v ? { ...v, errors: { ...v.errors, symptomDescription: undefined } } : null,
                  );
                }
              }}
              error={validation?.errors.symptomDescription}
            />
          </section>

          {/* Hardware Selector */}
          <section
            aria-labelledby="section-hardware"
            className="rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 id="section-hardware" className="font-display text-lg font-bold text-[var(--dc-ink)]">
                Hardware on your bench
              </h2>
              <p className="text-sm text-[var(--dc-plum)]">
                Select every component connected in this circuit.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SUPPORTED_HARDWARE.map((item) => (
                <HardwareCard
                  key={item.id}
                  item={item}
                  selectable
                  compact
                  selected={selectedHardware.includes(item.id)}
                  onToggle={toggleHardware}
                />
              ))}
            </div>

            {validation?.errors.hardwareIds && (
              <p role="alert" className="text-xs font-medium text-[var(--dc-fault)]">
                {validation.errors.hardwareIds}
              </p>
            )}
          </section>

          {/* Validation / Demo Disclosure */}
          {validation && !validation.valid && (
            <Alert variant="fault" className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-[var(--dc-fault)] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Some required inputs are missing</p>
                <p className="text-xs text-[var(--dc-plum)]">
                  Add a circuit photograph, select your hardware components, and describe the observed symptom so Dr. Circuit can run an inspection.
                </p>
              </div>
            </Alert>
          )}

          {/* Primary Submit Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-3xl border border-[var(--dc-border)] bg-[var(--dc-surface)] p-5">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[var(--dc-ink)]">
                Ready for inspection
              </p>
              <p className="text-xs text-[var(--dc-plum)]">
                Visual findings run in demonstration mode; Arduino firmware pin checks run deterministically in-browser.
              </p>
            </div>
            <Button type="submit" size="lg" className="sm:w-auto">
              <Sparkles className="h-4 w-4" />
              <span>Analyse my circuit</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
