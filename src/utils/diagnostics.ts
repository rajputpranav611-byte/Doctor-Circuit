import type {
  CaptureFormInput,
  CaptureValidationResult,
  DiagnosticSession,
  EvidenceStatus,
  FirmwareInspectionSummary,
  FirmwareObservation,
  RepairStep,
  SessionStatus,
  VerificationRecord,
  VerificationStatus,
} from '../types/circuit';

export const EVIDENCE_STATUS_META: Record<
  EvidenceStatus,
  { label: string; shortLabel: string; variant: 'verified' | 'warning' | 'info' | 'fault' }
> = {
  confirmed_deterministic: {
    label: 'Confirmed by deterministic check',
    shortLabel: 'Deterministic check',
    variant: 'verified',
  },
  visually_suspected: {
    label: 'Visually suspected',
    shortLabel: 'Visually suspected',
    variant: 'warning',
  },
  needs_more_evidence: {
    label: 'Needs more evidence',
    shortLabel: 'Needs more evidence',
    variant: 'info',
  },
  measurement_required: {
    label: 'Measurement required',
    shortLabel: 'Measurement required',
    variant: 'fault',
  },
};

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; variant: 'verified' | 'warning' | 'fault' | 'info'; electricalClaimAllowed: boolean }
> = {
  visually_corrected: {
    label: 'Visually corrected',
    variant: 'info',
    electricalClaimAllowed: false,
  },
  measurement_confirmed: {
    label: 'Measurement confirmed',
    variant: 'verified',
    electricalClaimAllowed: true,
  },
  still_unresolved: {
    label: 'Still unresolved',
    variant: 'fault',
    electricalClaimAllowed: false,
  },
  unable_to_verify: {
    label: 'Unable to verify',
    variant: 'warning',
    electricalClaimAllowed: false,
  },
};

export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  needs_review: 'Needs review',
  in_repair: 'In guided repair',
  visually_corrected: 'Visually corrected',
  measurement_confirmed: 'Measurement confirmed',
};

export function validateCaptureInput(input: CaptureFormInput): CaptureValidationResult {
  const errors: CaptureValidationResult['errors'] = {};
  const warnings: string[] = [];

  if (!input.circuitImageUrl.trim()) {
    errors.circuitImage = 'Upload or capture a clear photo of your breadboard circuit to begin.';
  }

  if (input.symptomDescription.trim().length < 8) {
    errors.symptomDescription =
      'Describe what you observe (at least 8 characters), e.g., "My LDR sensor is not responding."';
  }

  if (!input.hardwareIds || input.hardwareIds.length === 0) {
    errors.hardwareIds = 'Select at least one hardware component present in your circuit.';
  }

  if (!input.firmwareCode.trim()) {
    warnings.push(
      'No Arduino firmware provided. Deterministic pin checks will be skipped until you paste or upload a .ino sketch.',
    );
  } else {
    const hasSetup = /\bvoid\s+setup\s*\(/.test(input.firmwareCode);
    const hasLoop = /\bvoid\s+loop\s*\(/.test(input.firmwareCode);
    if (!hasSetup || !hasLoop) {
      warnings.push(
        'Firmware snippet is missing a standard setup() or loop() function. Analysis will inspect visible pin calls only.',
      );
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings,
  };
}

export type { FirmwareInspectionSummary } from '../types/circuit';

function stripBlockCommentsPreservingLines(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\r\n]/g, ' '));
}

export function inspectArduinoFirmware(code: string): FirmwareInspectionSummary {
  const analogPins = new Set<string>();
  const digitalPins = new Set<string>();
  const servoPins = new Set<string>();
  const pinModes = new Set<string>();
  const observations: FirmwareObservation[] = [];

  if (!code.trim()) {
    return {
      analogPins: [],
      digitalPins: [],
      servoPins: [],
      usesSerial: false,
      hasSerialBegin: false,
      observations: [],
    };
  }

  const lines = stripBlockCommentsPreservingLines(code).split(/\r?\n/);

  // Resolve simple const/constexpr int/byte or #define pin aliases first
  const aliases = new Map<string, string>();
  lines.forEach((rawLine) => {
    const line = rawLine.replace(/\/\/.*$/, '');
    const constMatch = line.match(
      /(?:const(?:expr)?\s+)?(?:int|byte|uint8_t)\s+(\w+)\s*=\s*(A\d+|\d+)\s*;/,
    );
    if (constMatch) {
      aliases.set(constMatch[1], constMatch[2]);
    }
    const defineMatch = line.match(/#define\s+(\w+)\s+(A\d+|\d+)\b/);
    if (defineMatch) {
      aliases.set(defineMatch[1], defineMatch[2]);
    }
  });

  const resolvePin = (raw: string): string => {
    const trimmed = raw.trim();
    return aliases.get(trimmed) ?? trimmed;
  };

  const outputPinModes = new Set<string>();
  lines.forEach((rawLine) => {
    const stripped = rawLine.replace(/\/\/.*$/, '');
    const pinModeMatches = stripped.matchAll(/pinMode\s*\(\s*([^,]+),\s*([^)]+)\)/g);
    for (const m of pinModeMatches) {
      const pin = resolvePin(m[1]);
      const mode = m[2].trim();
      pinModes.add(pin);
      if (mode === 'OUTPUT') {
        outputPinModes.add(pin);
      }
    }
  });

  let serialPrintLine: number | undefined;
  let hasSerialBegin = false;

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const stripped = line.replace(/\/\/.*$/, '');

    const analogMatches = stripped.matchAll(/analogRead\s*\(\s*([^)]+)\)/g);
    for (const m of analogMatches) {
      const pin = resolvePin(m[1]);
      analogPins.add(pin);
      observations.push({
        id: `obs-analog-${lineNum}-${pin}`,
        line: lineNum,
        title: `Analog input ${pin} referenced in firmware`,
        detail: `Line ${lineNum} calls analogRead(${m[1].trim()}), which resolves to pin ${pin}. Verify your sensor divider output wire lands on ${pin}.`,
        kind: 'deterministic',
      });
    }

    const digitalWriteMatches = stripped.matchAll(/digitalWrite\s*\(\s*([^,]+),/g);
    for (const m of digitalWriteMatches) {
      const pin = resolvePin(m[1]);
      digitalPins.add(pin);
      if (!outputPinModes.has(pin)) {
        observations.push({
          id: `obs-pinmode-${lineNum}-${pin}`,
          line: lineNum,
          title: `Missing pinMode(${pin}, OUTPUT) before digitalWrite`,
          detail: `Line ${lineNum} writes to digital pin ${pin}, but no pinMode(${pin}, OUTPUT) call was detected in setup().`,
          kind: 'deterministic',
        });
      }
    }

    const servoMatches = stripped.matchAll(/\.attach\s*\(\s*([^,)]+)/g);
    for (const m of servoMatches) {
      const pin = resolvePin(m[1]);
      servoPins.add(pin);
      const numericPin = Number(pin);
      const unoPwmPins = new Set([3, 5, 6, 9, 10, 11]);
      const displayPin = /^A\d+$/i.test(pin) ? pin : `D${pin}`;
      observations.push({
        id: `obs-servo-${lineNum}-${pin}`,
        line: lineNum,
        title: `Servo attached to digital pin ${displayPin}`,
        detail: unoPwmPins.has(numericPin)
          ? `Line ${lineNum} attaches a servo on PWM-capable pin ${displayPin}. Confirm the orange/yellow signal wire connects to ${displayPin} and shares a common GND with the Arduino.`
          : `Line ${lineNum} attaches a servo on pin ${displayPin}. While Servo.h uses timer interrupts, verify ${displayPin} matches your physical signal wire.`,
        kind: 'deterministic',
      });
    }

    if (/Serial\.begin\s*\(/.test(stripped)) {
      hasSerialBegin = true;
    }
    if (/Serial\.print/.test(stripped) && serialPrintLine === undefined) {
      serialPrintLine = lineNum;
    }
  });

  if (serialPrintLine !== undefined && !hasSerialBegin) {
    observations.push({
      id: `obs-serial-${serialPrintLine}`,
      line: serialPrintLine,
      title: 'Serial output used without Serial.begin()',
      detail: `Line ${serialPrintLine} prints to Serial, but Serial.begin(9600) is missing in setup(). Add Serial.begin(9600) so you can confirm live readings.`,
      kind: 'deterministic',
    });
  }

  return {
    analogPins: Array.from(analogPins),
    digitalPins: Array.from(digitalPins),
    servoPins: Array.from(servoPins),
    usesSerial: serialPrintLine !== undefined,
    hasSerialBegin,
    observations,
  };
}

export interface RepairProgressSummary {
  completedCount: number;
  totalCount: number;
  percent: number;
  allCompleted: boolean;
}

export function computeRepairProgress(steps: RepairStep[]): RepairProgressSummary {
  const totalCount = steps.length;
  const completedCount = steps.filter((s) => s.completed).length;
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  return {
    completedCount,
    totalCount,
    percent,
    allCompleted: totalCount > 0 && completedCount === totalCount,
  };
}

export function confirmRepairStep(
  steps: RepairStep[],
  stepIndex: number,
  timestampIso: string = new Date().toISOString(),
): { steps: RepairStep[]; nextIndex: number; completedAll: boolean } {
  if (stepIndex < 0 || stepIndex >= steps.length) {
    return {
      steps,
      nextIndex: Math.max(0, Math.min(stepIndex, steps.length - 1)),
      completedAll: computeRepairProgress(steps).allCompleted,
    };
  }

  const updatedSteps = steps.map((step, idx) =>
    idx === stepIndex ? { ...step, completed: true, confirmedAt: timestampIso } : step,
  );
  const completedAll = updatedSteps.every((s) => s.completed);
  const nextIndex = Math.min(stepIndex + 1, updatedSteps.length - 1);

  return {
    steps: updatedSteps,
    nextIndex,
    completedAll,
  };
}

export function filterSessions(
  sessions: DiagnosticSession[],
  query: string,
  statusFilter: SessionStatus | 'all',
): DiagnosticSession[] {
  const normalizedQuery = query.trim().toLowerCase();
  return sessions.filter((session) => {
    const matchesStatus = statusFilter === 'all' || session.status === statusFilter;
    if (!matchesStatus) return false;
    if (!normalizedQuery) return true;
    return (
      session.title.toLowerCase().includes(normalizedQuery) ||
      session.symptomDescription.toLowerCase().includes(normalizedQuery) ||
      session.hardwareIds.some((h) => h.toLowerCase().includes(normalizedQuery))
    );
  });
}

export function deriveVerificationStatus(params: {
  hasUpdatedPhoto: boolean;
  userConfirmedMeasurement: boolean;
  userReportsStillBroken: boolean;
}): VerificationStatus {
  if (!params.hasUpdatedPhoto) return 'unable_to_verify';
  if (params.userReportsStillBroken) return 'still_unresolved';
  if (params.userConfirmedMeasurement) return 'measurement_confirmed';
  return 'visually_corrected';
}

export function canClaimElectricalSuccess(verification?: VerificationRecord): boolean {
  return verification?.status === 'measurement_confirmed';
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}
