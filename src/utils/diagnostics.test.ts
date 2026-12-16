import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canClaimElectricalSuccess,
  computeRepairProgress,
  confirmRepairStep,
  deriveVerificationStatus,
  filterSessions,
  inspectArduinoFirmware,
  validateCaptureInput,
} from './diagnostics';
import type { DiagnosticSession, RepairStep } from '../types/circuit';

test('validateCaptureInput blocks empty photo, short symptom, and empty hardware', () => {
  const res = validateCaptureInput({
    title: '',
    circuitImageUrl: '',
    circuitImageName: '',
    firmwareCode: '',
    firmwareFilename: '',
    symptomDescription: 'broken',
    hardwareIds: [],
  });
  assert.equal(res.valid, false);
  assert.ok(res.errors.circuitImage);
  assert.ok(res.errors.symptomDescription);
  assert.ok(res.errors.hardwareIds);
  assert.equal(res.warnings.length, 1);
});

test('validateCaptureInput passes with complete inputs and warns if setup/loop missing', () => {
  const res = validateCaptureInput({
    title: 'LDR test',
    circuitImageUrl: '/img/test.jpg',
    circuitImageName: 'test.jpg',
    firmwareCode: 'int val = analogRead(A0);',
    firmwareFilename: 'ldr.ino',
    symptomDescription: 'My LDR sensor is not responding to light changes.',
    hardwareIds: ['arduino-uno', 'ldr-sensor'],
  });
  assert.equal(res.valid, true);
  assert.equal(Object.keys(res.errors).length, 0);
  assert.equal(res.warnings.length, 1);
});

test('inspectArduinoFirmware resolves const, constexpr, byte, uint8_t, and #define pin aliases', () => {
  const code = `
#define SENSOR_PIN A2
constexpr int LED_PIN = 12;
const byte BUZZER_PIN = 8;
uint8_t servoSignal = 9;

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  armServo.attach(servoSignal);
}

void loop() {
  int reading = analogRead(SENSOR_PIN);
  digitalWrite(LED_PIN, HIGH);
  digitalWrite(BUZZER_PIN, LOW);
  Serial.println(reading);
}
`;
  const summary = inspectArduinoFirmware(code);
  assert.deepEqual(summary.analogPins, ['A2']);
  assert.deepEqual(summary.digitalPins, ['12', '8']);
  assert.deepEqual(summary.servoPins, ['9']);
  assert.equal(summary.usesSerial, true);
  assert.equal(summary.hasSerialBegin, true);
  assert.equal(
    summary.observations.some((o) => o.title.includes('Missing pinMode')),
    false,
  );
  assert.equal(
    summary.observations.some((o) => o.title.includes('without Serial.begin()')),
    false,
  );
  assert.ok(summary.observations.some((o) => o.title === 'Analog input A2 referenced in firmware'));
  assert.ok(summary.observations.some((o) => o.title === 'Servo attached to digital pin D9'));
});

test('inspectArduinoFirmware tracks direct and aliased analogRead calls with accurate line numbers', () => {
  const code = [
    'const int lightPin = A0;',
    'void setup() {',
    '  Serial.begin(9600);',
    '}',
    'void loop() {',
    '  int a = analogRead(lightPin);',
    '  int b = analogRead(A3);',
    '  Serial.println(a + b);',
    '}',
  ].join('\n');

  const summary = inspectArduinoFirmware(code);
  assert.deepEqual(summary.analogPins, ['A0', 'A3']);
  const a0Obs = summary.observations.find((o) => o.title.includes('Analog input A0'));
  const a3Obs = summary.observations.find((o) => o.title.includes('Analog input A3'));
  assert.equal(a0Obs?.line, 6);
  assert.equal(a3Obs?.line, 7);
});

test('inspectArduinoFirmware flags digitalWrite without pinMode OUTPUT and accepts helper before setup', () => {
  const code = `
const int statusLed = 13;
const int relayPin = 7;

void blinkStatus() {
  digitalWrite(statusLed, HIGH);
}

void setup() {
  pinMode(statusLed, OUTPUT);
  pinMode(relayPin, INPUT);
}

void loop() {
  blinkStatus();
  digitalWrite(relayPin, HIGH);
  digitalWrite(4, LOW);
}
`;
  const summary = inspectArduinoFirmware(code);
  assert.deepEqual(summary.digitalPins, ['13', '7', '4']);
  assert.equal(
    summary.observations.some((o) => o.title.includes('Missing pinMode(13, OUTPUT)')),
    false,
  );
  assert.ok(summary.observations.some((o) => o.title.includes('Missing pinMode(7, OUTPUT)')));
  assert.ok(summary.observations.some((o) => o.title.includes('Missing pinMode(4, OUTPUT)')));
});

test('inspectArduinoFirmware inspects Servo.attach on PWM, non-PWM, and 3-arg overload', () => {
  const code = `
#include <Servo.h>
const int pwmServoPin = 9;
const int nonPwmServoPin = 4;
Servo s1;
Servo s2;

void setup() {
  s1.attach(pwmServoPin, 500, 2400);
  s2.attach(nonPwmServoPin);
}
void loop() {}
`;
  const summary = inspectArduinoFirmware(code);
  assert.deepEqual(summary.servoPins, ['9', '4']);
  const pwmObs = summary.observations.find((o) => o.title === 'Servo attached to digital pin D9');
  const nonPwmObs = summary.observations.find((o) => o.title === 'Servo attached to digital pin D4');
  assert.ok(pwmObs?.detail.includes('PWM-capable pin D9'));
  assert.ok(nonPwmObs?.detail.includes('timer interrupts'));
});

test('inspectArduinoFirmware distinguishes present vs missing Serial.begin', () => {
  const missingBegin = `
void setup() {}
void loop() {
  Serial.print("Sensor: ");
  Serial.println(analogRead(A0));
}
`;
  const s1 = inspectArduinoFirmware(missingBegin);
  assert.equal(s1.usesSerial, true);
  assert.equal(s1.hasSerialBegin, false);
  assert.ok(s1.observations.some((o) => o.title.includes('without Serial.begin()')));

  const withBegin = `
void setup() {
  Serial.begin(9600);
}
void loop() {
  Serial.println(analogRead(A0));
}
`;
  const s2 = inspectArduinoFirmware(withBegin);
  assert.equal(s2.usesSerial, true);
  assert.equal(s2.hasSerialBegin, true);
  assert.equal(
    s2.observations.some((o) => o.title.includes('without Serial.begin()')),
    false,
  );
});

test('inspectArduinoFirmware ignores commented-out calls and handles empty or malformed sketches safely', () => {
  const empty = inspectArduinoFirmware('   \n\t  ');
  assert.deepEqual(empty.analogPins, []);
  assert.deepEqual(empty.digitalPins, []);
  assert.deepEqual(empty.servoPins, []);
  assert.deepEqual(empty.observations, []);

  const commentedAndMalformed = `
/*
  const int fakePin = A5;
  analogRead(fakePin);
  digitalWrite(10, HIGH);
  myServo.attach(9);
  Serial.println("ignored");
*/
// analogRead(A4);
void setup( {
  int broken = analogRead(A1);
  // missing closing brace and loop()
`;
  const summary = inspectArduinoFirmware(commentedAndMalformed);
  assert.deepEqual(summary.analogPins, ['A1']);
  assert.deepEqual(summary.digitalPins, []);
  assert.deepEqual(summary.servoPins, []);
  assert.equal(summary.usesSerial, false);
  // Line number preserved despite multi-line block comment above
  assert.equal(summary.observations[0]?.line, 11);
});

test('confirmRepairStep updates progress only after explicit confirmation', () => {
  const steps: RepairStep[] = [
    {
      id: 's1',
      stepNumber: 1,
      title: 'Unplug power',
      instruction: 'Disconnect USB cable.',
      checkQuestion: 'Is USB disconnected?',
      helpHint: 'Check the port.',
      completed: false,
    },
    {
      id: 's2',
      stepNumber: 2,
      title: 'Move wire to A0',
      instruction: 'Move yellow jumper to A0.',
      checkQuestion: 'Is wire seated in A0?',
      helpHint: 'Count from top.',
      completed: false,
    },
  ];

  assert.equal(computeRepairProgress(steps).percent, 0);

  const after1 = confirmRepairStep(steps, 0, '2026-12-15T10:00:00.000Z');
  assert.equal(after1.steps[0].completed, true);
  assert.equal(after1.steps[1].completed, false);
  assert.equal(after1.nextIndex, 1);
  assert.equal(after1.completedAll, false);
  assert.equal(computeRepairProgress(after1.steps).percent, 50);

  const after2 = confirmRepairStep(after1.steps, 1, '2026-12-15T10:01:00.000Z');
  assert.equal(after2.completedAll, true);
  assert.equal(computeRepairProgress(after2.steps).percent, 100);
});

test('deriveVerificationStatus never claims electrical confirmation from photo alone', () => {
  const photoOnly = deriveVerificationStatus({
    hasUpdatedPhoto: true,
    userConfirmedMeasurement: false,
    userReportsStillBroken: false,
  });
  assert.equal(photoOnly, 'visually_corrected');
  assert.equal(
    canClaimElectricalSuccess({
      updatedImageUrl: '/after.jpg',
      updatedImageName: 'after.jpg',
      capturedAt: '2026-12-15T10:00:00.000Z',
      status: photoOnly,
      changedFindings: [],
      remainingConcerns: [],
      summary: 'Visual check',
    }),
    false,
  );

  const measured = deriveVerificationStatus({
    hasUpdatedPhoto: true,
    userConfirmedMeasurement: true,
    userReportsStillBroken: false,
  });
  assert.equal(measured, 'measurement_confirmed');
});

test('filterSessions filters by search query and status', () => {
  const mockSessions = [
    {
      id: '1',
      title: 'LDR divider stuck at zero',
      symptomDescription: 'LDR reads 0',
      hardwareIds: ['arduino-uno', 'ldr-sensor'],
      status: 'needs_review',
    },
    {
      id: '2',
      title: 'SG90 Servo jitter on D9',
      symptomDescription: 'Servo hums and jitters',
      hardwareIds: ['arduino-uno', 'servo-motor'],
      status: 'measurement_confirmed',
    },
  ] as DiagnosticSession[];

  assert.equal(filterSessions(mockSessions, 'servo', 'all').length, 1);
  assert.equal(filterSessions(mockSessions, '', 'needs_review').length, 1);
  assert.equal(filterSessions(mockSessions, 'ldr', 'measurement_confirmed').length, 0);
});
