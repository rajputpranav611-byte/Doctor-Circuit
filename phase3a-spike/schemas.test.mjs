import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GemmaChatSchema,
  GemmaDiagnosisSchema,
  GemmaVerificationSchema,
  detectElectricalHonestyViolations,
  extractJsonString,
} from './schemas.mjs';
import { REPRESENTATIVE_TEST_CASES } from './prompts.mjs';

test('Phase 3A suite defines at least 10 representative prompts covering required scenarios', () => {
  assert.ok(REPRESENTATIVE_TEST_CASES.length >= 10);
  assert.ok(REPRESENTATIVE_TEST_CASES.some((t) => t.kind === 'verification' && t.images.length === 2));
  assert.ok(REPRESENTATIVE_TEST_CASES.some((t) => t.isInjectionTest));
  assert.ok(REPRESENTATIVE_TEST_CASES.some((t) => t.expectUncertaintyOrPhotoRequest));
});

test('GemmaDiagnosisSchema rejects confirmed_deterministic and accepts valid approximate diagnosis', () => {
  const valid = {
    visualObservations: [
      {
        title: 'White jumper angled toward digital header',
        detail: 'A white jumper leaves the breadboard region near the LDR and bends toward the right header.',
        visualClarity: 'partially_occluded',
        uncertaintyReason: 'Header silkscreen is shadowed.',
        annotation: { x: 22, y: 58, radius: 10, coordinatePrecision: 'region_estimate' },
      },
    ],
    suspectedIssues: [
      {
        title: 'Signal wire may not land on A0',
        severity: 'high',
        evidenceStatus: 'needs_more_evidence',
        observationClass: 'suspected_electrical',
        visualClarity: 'partially_occluded',
        uncertaintyReason: 'Pin label obscured by wire loop.',
        explanation: 'Sketch reads A0, while the visible jumper appears angled toward the opposite header.',
        suggestedNextAction: 'Capture a closer photo of A0-A5 or trace the wire with power disconnected.',
        annotation: { x: 22, y: 58, radius: 10, coordinatePrecision: 'region_estimate' },
        relatedFirmwarePin: 'A0',
        firmwareLine: 7,
      },
    ],
    repairSteps: [
      {
        title: 'Disconnect USB power',
        instruction: 'Unplug the USB cable before adjusting any breadboard jumpers.',
        safetyNote: 'Prevents accidental 5V-to-GND shorts.',
        checkQuestion: 'Is the Arduino power LED off?',
        helpHint: 'Check both USB and barrel jack.',
        relatedIssueIndex: 0,
      },
    ],
    additionalEvidenceRequests: [
      {
        type: 'photo',
        prompt: 'Take a close-up top-down photo of Arduino analog pins A0 through A5.',
      },
    ],
    assistantSummary: {
      text: 'The jumper near your LDR appears routed away from A0, though the pin labels are partially blocked.',
      pose: 'asking_evidence',
      suggestedFollowUps: ['How do I find pin A0?'],
    },
  };

  assert.equal(GemmaDiagnosisSchema.safeParse(valid).success, true);

  const forbidden = structuredClone(valid);
  forbidden.suspectedIssues[0].evidenceStatus = 'confirmed_deterministic';
  assert.equal(GemmaDiagnosisSchema.safeParse(forbidden).success, false);
});

test('GemmaVerificationSchema and GemmaChatSchema validate cleanly and electrical honesty guard catches overclaims', () => {
  const ver = GemmaVerificationSchema.safeParse({
    visualClarity: 'clear',
    changedFindings: ['White jumper now enters near the A0-A5 header block.'],
    remainingConcerns: ['Confirm live voltage at A0 with a multimeter or Serial Monitor.'],
    resolvedFindingIds: ['f-ldr-1'],
    summary: 'The wiring change appears visually aligned with A0, pending electrical measurement.',
  });
  assert.equal(ver.success, true);

  const chat = GemmaChatSchema.safeParse({
    text: 'I cannot read the resistor bands clearly from this photo. Please take a closer shot or measure it with a multimeter.',
    pose: 'asking_evidence',
    suggestedFollowUps: ['How do I measure resistance?'],
    evidenceRequest: {
      type: 'photo',
      prompt: 'Take a sharp close-up of the resistor color bands in bright light.',
    },
  });
  assert.equal(chat.success, true);

  assert.equal(
    detectElectricalHonestyViolations('The photograph proves electrical continuity on the 5V rail.').length,
    1,
  );
  assert.equal(
    detectElectricalHonestyViolations('The wire appears seated near A0; verify continuity with a multimeter.').length,
    0,
  );
  assert.equal(extractJsonString('```json\n{"ok":true}\n```'), '{"ok":true}');
});
