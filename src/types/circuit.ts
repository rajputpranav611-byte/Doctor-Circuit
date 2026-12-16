export type HardwareId =
  | 'arduino-uno'
  | 'breadboard'
  | 'ldr-sensor'
  | 'resistor'
  | 'servo-motor';

export interface HardwareItem {
  id: HardwareId;
  name: string;
  category: 'Controller' | 'Prototyping' | 'Sensor' | 'Passive' | 'Actuator';
  summary: string;
  keyPins: string[];
  commonChecks: string[];
}

export type EvidenceStatus =
  | 'confirmed_deterministic'
  | 'visually_suspected'
  | 'needs_more_evidence'
  | 'measurement_required';

export type FindingSeverity = 'high' | 'medium' | 'info';

export type VerificationStatus =
  | 'visually_corrected'
  | 'measurement_confirmed'
  | 'still_unresolved'
  | 'unable_to_verify';

export type SessionStatus =
  | 'needs_review'
  | 'in_repair'
  | 'visually_corrected'
  | 'measurement_confirmed';

export type MascotPose =
  | 'idle'
  | 'speaking'
  | 'listening'
  | 'thinking'
  | 'celebrating'
  | 'asking_evidence';

/** Normalized image-relative coordinate (0..100%) anchored to natural photo pixels. */
export interface ImageAnnotationPoint {
  x: number;
  y: number;
  radius?: number;
}

export interface CircuitImageMetadata {
  originalFilename: string;
  originalMimeType: string;
  outputMimeType: string;
  originalSizeBytes: number;
  processedSizeBytes: number;
  originalWidth: number;
  originalHeight: number;
  width: number;
  height: number;
  quality: number;
  wasResized: boolean;
  wasCompressed: boolean;
}

export interface DiagnosticFinding {
  id: string;
  number: number;
  title: string;
  severity: FindingSeverity;
  evidenceStatus: EvidenceStatus;
  explanation: string;
  evidenceSource: string;
  suggestedNextAction: string;
  annotation: ImageAnnotationPoint;
  firmwareLine?: number;
  resolvedAfterRepair?: boolean;
}

export interface RepairStep {
  id: string;
  stepNumber: number;
  title: string;
  instruction: string;
  safetyNote?: string;
  checkQuestion: string;
  helpHint: string;
  relatedFindingId?: string;
  completed: boolean;
  confirmedAt?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'dr-circuit';
  text: string;
  timestamp: string;
  pose?: MascotPose;
  suggestedFollowUps?: string[];
  isDemoResponse?: boolean;
}

export interface VerificationRecord {
  updatedImageUrl: string;
  updatedImageName: string;
  updatedImageMeta?: CircuitImageMetadata;
  capturedAt: string;
  status: VerificationStatus;
  changedFindings: string[];
  remainingConcerns: string[];
  measurementNote?: string;
  summary: string;
}

export interface FirmwareObservation {
  id: string;
  line?: number;
  title: string;
  detail: string;
  kind: 'deterministic' | 'advisory';
}

export interface FirmwareInspectionSummary {
  analogPins: string[];
  digitalPins: string[];
  servoPins: string[];
  usesSerial: boolean;
  hasSerialBegin: boolean;
  observations: FirmwareObservation[];
}

export interface DiagnosticSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  status: SessionStatus;
  isDemoData: boolean;
  hardwareIds: HardwareId[];
  circuitImageUrl: string;
  circuitImageName: string;
  circuitImageMeta?: CircuitImageMetadata;
  firmwareFilename: string;
  firmwareCode: string;
  symptomDescription: string;
  findings: DiagnosticFinding[];
  firmwareObservations: FirmwareObservation[];
  repairSteps: RepairStep[];
  currentRepairStepIndex: number;
  chatMessages: ChatMessage[];
  verification?: VerificationRecord;
}

export interface UserSettings {
  assistantSpeechEnabled: boolean;
  voiceRate: number;
  voiceInputLanguage: string;
  theme: 'light' | 'dark';
  defaultHardware: HardwareId[];
  reducedMotion: boolean;
  largeText: boolean;
  hasCompletedOnboarding: boolean;
}

export interface CaptureFormInput {
  title: string;
  circuitImageUrl: string;
  circuitImageName: string;
  circuitImageMeta?: CircuitImageMetadata;
  firmwareCode: string;
  firmwareFilename: string;
  symptomDescription: string;
  hardwareIds: HardwareId[];
}

export interface CaptureValidationResult {
  valid: boolean;
  errors: {
    circuitImage?: string;
    symptomDescription?: string;
    hardwareIds?: string;
    firmwareCode?: string;
  };
  warnings: string[];
}

/* -------------------------------------------------------------------------- */
/* Backend-Ready API & Service Contracts (Phase 2+ Cloudflare / Gemma Ready)  */
/* -------------------------------------------------------------------------- */

export type AnalysisMode = 'demo' | 'live';

export interface UploadedImageReference {
  key: string;
  url: string;
  metadata: CircuitImageMetadata;
}

export interface DiagnosticRequest {
  title?: string;
  hardwareIds: HardwareId[];
  symptomDescription: string;
  firmwareFilename: string;
  firmwareCode: string;
  imageUrl?: string;
  imageKey?: string;
  imageMeta?: CircuitImageMetadata;
}

export interface DiagnosticResponse {
  sessionId: string;
  analysisMode: AnalysisMode;
  findings: DiagnosticFinding[];
  firmwareInspection: FirmwareInspectionSummary;
  repairSteps: RepairStep[];
  initialMessage: ChatMessage;
  generatedAt: string;
}

export interface ChatRequest {
  sessionId: string;
  message: string;
  activeFindingId?: string | null;
  currentRepairStepIndex?: number;
}

export interface ChatResponse {
  sessionId: string;
  analysisMode: AnalysisMode;
  reply: ChatMessage;
}

export interface VerificationRequest {
  sessionId: string;
  originalImageUrl: string;
  updatedImageUrl?: string;
  updatedImageKey?: string;
  updatedImageMeta?: CircuitImageMetadata;
  userConfirmedMeasurement: boolean;
  userReportsStillBroken: boolean;
  measurementNote?: string;
}

export interface VerificationResponse {
  sessionId: string;
  analysisMode: AnalysisMode;
  verification: VerificationRecord;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, string>;
  };
}
