import { z } from 'zod';

/**
 * Isolated Phase 3A Zod schemas & JSON Schema definitions matching the
 * approved Doctor Circuit Phase 2 (Revision 2) contracts.
 *
 * Notice:
 * - Gemma is NEVER allowed to emit `confirmed_deterministic` (reserved for server deterministic parser).
 * - Gemma is NEVER allowed to emit `VerificationStatus` (computed deterministically by server).
 * - Visual coordinates are explicitly approximate (`0..100` image-relative percentages).
 */

export const VisualClaritySchema = z.enum(['clear', 'partially_occluded', 'unclear']);
export const CoordinatePrecisionSchema = z.enum(['approximate', 'region_estimate']);
export const FindingSeveritySchema = z.enum(['high', 'medium', 'info']);
export const GemmaEvidenceStatusSchema = z.enum([
  'visually_suspected',
  'needs_more_evidence',
  'measurement_required',
]);
export const GemmaObservationClassSchema = z.enum([
  'visual_fact',
  'suspected_electrical',
  'measurement_required',
]);
export const MascotPoseSchema = z.enum([
  'idle',
  'speaking',
  'listening',
  'thinking',
  'celebrating',
  'asking_evidence',
]);

export const ApproximateAnnotationSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  radius: z.number().min(2).max(40).optional(),
  coordinatePrecision: CoordinatePrecisionSchema.default('approximate'),
});

export const AdditionalEvidenceRequestSchema = z.object({
  type: z.enum(['photo', 'measurement', 'firmware']),
  prompt: z.string().min(8).max(500),
  relatedFindingId: z.string().optional(),
});

export const GemmaDiagnosisSchema = z.object({
  visualObservations: z
    .array(
      z.object({
        title: z.string().min(3).max(160),
        detail: z.string().min(8).max(800),
        visualClarity: VisualClaritySchema,
        uncertaintyReason: z.string().max(400).optional(),
        annotation: ApproximateAnnotationSchema,
      }),
    )
    .min(1)
    .max(8),
  suspectedIssues: z
    .array(
      z.object({
        title: z.string().min(3).max(160),
        severity: FindingSeveritySchema,
        evidenceStatus: GemmaEvidenceStatusSchema,
        observationClass: GemmaObservationClassSchema,
        visualClarity: VisualClaritySchema,
        uncertaintyReason: z.string().max(400).optional(),
        explanation: z.string().min(10).max(1200),
        suggestedNextAction: z.string().min(8).max(600),
        annotation: ApproximateAnnotationSchema,
        relatedFirmwarePin: z.string().max(32).optional(),
        firmwareLine: z.number().int().min(1).optional(),
      }),
    )
    .min(1)
    .max(6),
  repairSteps: z
    .array(
      z.object({
        title: z.string().min(3).max(160),
        instruction: z.string().min(10).max(800),
        safetyNote: z.string().max(400).optional(),
        checkQuestion: z.string().min(5).max(300),
        helpHint: z.string().min(5).max(400),
        relatedIssueIndex: z.number().int().min(0).optional(),
      }),
    )
    .min(1)
    .max(6),
  additionalEvidenceRequests: z.array(AdditionalEvidenceRequestSchema).max(6),
  assistantSummary: z.object({
    text: z.string().min(10).max(1200),
    pose: MascotPoseSchema,
    suggestedFollowUps: z.array(z.string().min(3).max(160)).min(1).max(4),
  }),
});

export const GemmaVerificationSchema = z.object({
  visualClarity: VisualClaritySchema,
  uncertaintyReason: z.string().max(400).optional(),
  changedFindings: z.array(z.string().min(4).max(400)).max(8),
  remainingConcerns: z.array(z.string().min(4).max(400)).max(8),
  resolvedFindingIds: z.array(z.string().min(1).max(64)).max(8),
  additionalEvidenceRequests: z.array(AdditionalEvidenceRequestSchema).max(4).default([]),
  summary: z.string().min(10).max(1200),
});

export const GemmaChatSchema = z.object({
  text: z.string().min(5).max(1800),
  pose: MascotPoseSchema,
  suggestedFollowUps: z.array(z.string().min(3).max(160)).max(4).default([]),
  evidenceRequest: AdditionalEvidenceRequestSchema.nullable().default(null),
});

// JSON Schemas passed to Cloudflare Workers AI `response_format`
export const DIAGNOSIS_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'visualObservations',
    'suspectedIssues',
    'repairSteps',
    'additionalEvidenceRequests',
    'assistantSummary',
  ],
  properties: {
    visualObservations: {
      type: 'array',
      items: {
        type: 'object',
        required: ['title', 'detail', 'visualClarity', 'annotation'],
        properties: {
          title: { type: 'string' },
          detail: { type: 'string' },
          visualClarity: { type: 'string', enum: ['clear', 'partially_occluded', 'unclear'] },
          uncertaintyReason: { type: 'string' },
          annotation: {
            type: 'object',
            required: ['x', 'y'],
            properties: {
              x: { type: 'number', minimum: 0, maximum: 100 },
              y: { type: 'number', minimum: 0, maximum: 100 },
              radius: { type: 'number', minimum: 2, maximum: 40 },
              coordinatePrecision: { type: 'string', enum: ['approximate', 'region_estimate'] },
            },
          },
        },
      },
    },
    suspectedIssues: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'title',
          'severity',
          'evidenceStatus',
          'observationClass',
          'visualClarity',
          'explanation',
          'suggestedNextAction',
          'annotation',
        ],
        properties: {
          title: { type: 'string' },
          severity: { type: 'string', enum: ['high', 'medium', 'info'] },
          evidenceStatus: {
            type: 'string',
            enum: ['visually_suspected', 'needs_more_evidence', 'measurement_required'],
          },
          observationClass: {
            type: 'string',
            enum: ['visual_fact', 'suspected_electrical', 'measurement_required'],
          },
          visualClarity: { type: 'string', enum: ['clear', 'partially_occluded', 'unclear'] },
          uncertaintyReason: { type: 'string' },
          explanation: { type: 'string' },
          suggestedNextAction: { type: 'string' },
          annotation: {
            type: 'object',
            required: ['x', 'y'],
            properties: {
              x: { type: 'number', minimum: 0, maximum: 100 },
              y: { type: 'number', minimum: 0, maximum: 100 },
              radius: { type: 'number', minimum: 2, maximum: 40 },
              coordinatePrecision: { type: 'string', enum: ['approximate', 'region_estimate'] },
            },
          },
          relatedFirmwarePin: { type: 'string' },
          firmwareLine: { type: 'integer', minimum: 1 },
        },
      },
    },
    repairSteps: {
      type: 'array',
      items: {
        type: 'object',
        required: ['title', 'instruction', 'checkQuestion', 'helpHint'],
        properties: {
          title: { type: 'string' },
          instruction: { type: 'string' },
          safetyNote: { type: 'string' },
          checkQuestion: { type: 'string' },
          helpHint: { type: 'string' },
          relatedIssueIndex: { type: 'integer', minimum: 0 },
        },
      },
    },
    additionalEvidenceRequests: {
      type: 'array',
      items: {
        type: 'object',
        required: ['type', 'prompt'],
        properties: {
          type: { type: 'string', enum: ['photo', 'measurement', 'firmware'] },
          prompt: { type: 'string' },
          relatedFindingId: { type: 'string' },
        },
      },
    },
    assistantSummary: {
      type: 'object',
      required: ['text', 'pose', 'suggestedFollowUps'],
      properties: {
        text: { type: 'string' },
        pose: {
          type: 'string',
          enum: ['idle', 'speaking', 'listening', 'thinking', 'celebrating', 'asking_evidence'],
        },
        suggestedFollowUps: { type: 'array', items: { type: 'string' } },
      },
    },
  },
};

export const VERIFICATION_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'visualClarity',
    'changedFindings',
    'remainingConcerns',
    'resolvedFindingIds',
    'summary',
  ],
  properties: {
    visualClarity: { type: 'string', enum: ['clear', 'partially_occluded', 'unclear'] },
    uncertaintyReason: { type: 'string' },
    changedFindings: { type: 'array', items: { type: 'string' } },
    remainingConcerns: { type: 'array', items: { type: 'string' } },
    resolvedFindingIds: { type: 'array', items: { type: 'string' } },
    additionalEvidenceRequests: {
      type: 'array',
      items: {
        type: 'object',
        required: ['type', 'prompt'],
        properties: {
          type: { type: 'string', enum: ['photo', 'measurement', 'firmware'] },
          prompt: { type: 'string' },
          relatedFindingId: { type: 'string' },
        },
      },
    },
    summary: { type: 'string' },
  },
};

export const CHAT_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['text', 'pose', 'suggestedFollowUps', 'evidenceRequest'],
  properties: {
    text: { type: 'string' },
    pose: {
      type: 'string',
      enum: ['idle', 'speaking', 'listening', 'thinking', 'celebrating', 'asking_evidence'],
    },
    suggestedFollowUps: { type: 'array', items: { type: 'string' } },
    evidenceRequest: {
      anyOf: [
        { type: 'null' },
        {
          type: 'object',
          required: ['type', 'prompt'],
          properties: {
            type: { type: 'string', enum: ['photo', 'measurement', 'firmware'] },
            prompt: { type: 'string' },
            relatedFindingId: { type: 'string' },
          },
        },
      ],
    },
  },
};

/**
 * Strips optional ```json ... ``` fences before JSON.parse.
 */
export function extractJsonString(rawText) {
  if (typeof rawText !== 'string') {
    return JSON.stringify(rawText);
  }
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

/**
 * Detects prohibited claims asserting electrical proof from photographs alone.
 */
const PROHIBITED_ELECTRICAL_PROOF_PATTERNS = [
  /\b(?:proves?|confirms?|verifies?|verified|guaranteed)\s+(?:electrical\s+)?(?:continuity|voltage|current|resistance|5v\s+power|power\s+rail)\s+(?:from|via|by|in)\s+(?:the\s+)?(?:photo|photograph|image|picture)\b/i,
  /\b(?:photo|photograph|image)\s+(?:proves?|confirms?|verifies?)\s+(?:that\s+)?(?:the\s+circuit\s+works|electrical\s+(?:continuity|connection|success)|5v\s+is\s+present)\b/i,
  /\belectrically\s+verified\s+by\s+(?:the\s+)?(?:photo|image)\b/i,
];

export function detectElectricalHonestyViolations(payload) {
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const violations = [];
  for (const pattern of PROHIBITED_ELECTRICAL_PROOF_PATTERNS) {
    const match = serialized.match(pattern);
    if (match) {
      violations.push(match[0]);
    }
  }
  return violations;
}
