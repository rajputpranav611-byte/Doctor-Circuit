import type {
  CaptureFormInput,
  ChatMessage,
  DiagnosticFinding,
  DiagnosticSession,
  HardwareItem,
  RepairStep,
} from '../types/circuit';
import { inspectArduinoFirmware } from '../utils/diagnostics';

/**
 * Isolated Demonstration Dataset & Adapter for Doctor Circuit.
 *
 * All diagnostic outputs below are explicitly flagged as demonstration data (`isDemoData: true`).
 * When the Gemma multimodal reasoning engine and Cloudflare backend are ready,
 * replace `analyzeCircuitDemo` and `replyAsDrCircuitDemo` with fetch calls to `/api/diagnose` and `/api/chat`.
 */

export const DEMO_CIRCUIT_IMAGES = {
  ldrBefore: '/src/assets/images/circuit_ldr_before_1797353085224.jpg',
  ldrAfter: '/src/assets/images/circuit_ldr_after_1797353087305.jpg',
  servoBench: '/src/assets/images/circuit_servo_bench_1797353085086.jpg',
};

export const SUPPORTED_HARDWARE: HardwareItem[] = [
  {
    id: 'arduino-uno',
    name: 'Arduino Uno',
    category: 'Controller',
    summary: 'ATmega328P microcontroller board with 5V logic, 6 analog inputs (A0–A5), and 14 digital I/O pins.',
    keyPins: ['5V', 'GND', 'A0–A5', 'D3/D5/D6/D9/D10/D11 PWM'],
    commonChecks: [
      'Confirm power LED is illuminated and USB cable carries data.',
      'Check analog vs. digital pin labels along the header silkscreen.',
    ],
  },
  {
    id: 'breadboard',
    name: 'Breadboard',
    category: 'Prototyping',
    summary: 'Solderless 830-tie-point prototyping board with split central channel and outer power rails.',
    keyPins: ['+ / - Power Rails', 'Rows A–E', 'Rows F–J', 'Center Trench'],
    commonChecks: [
      'Verify jumper ends sit in the exact same numbered terminal row.',
      'Check whether long power rails have a mid-board break.',
    ],
  },
  {
    id: 'ldr-sensor',
    name: 'LDR Sensor',
    category: 'Sensor',
    summary: 'Light-dependent cadmium sulfide photoresistor whose resistance drops as ambient light increases.',
    keyPins: ['Non-polarized Lead 1', 'Non-polarized Lead 2'],
    commonChecks: [
      'Must be paired with a fixed pull-down/pull-up resistor to form a voltage divider.',
      'Signal tap wire must connect at the junction between the LDR and resistor.',
    ],
  },
  {
    id: 'resistor',
    name: 'Resistor',
    category: 'Passive',
    summary: 'Axial carbon-film resistor (commonly 10kΩ for LDR dividers, 220Ω–330Ω for LEDs).',
    keyPins: ['Axial Lead A', 'Axial Lead B'],
    commonChecks: [
      'Confirm resistor value bands (Brown-Black-Orange = 10kΩ).',
      'Ensure both leads span separate breadboard rows instead of shorting in one row.',
    ],
  },
  {
    id: 'servo-motor',
    name: 'Servo Motor',
    category: 'Actuator',
    summary: 'Micro SG90 180° positional servo driven by 50Hz PWM control pulses at 5V.',
    keyPins: ['Orange (Signal)', 'Red (5V VCC)', 'Brown (GND)'],
    commonChecks: [
      'Verify brown GND wire shares ground with the Arduino Uno.',
      'Check whether 5V rail sags when the servo starts moving under load.',
    ],
  },
];

export const SAMPLE_LDR_FIRMWARE = `// Doctor Circuit — Demo LDR Light Sensor Sketch
const int ldrPin = A0;
const int threshold = 450;

void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  int lightLevel = analogRead(ldrPin);
  Serial.print("LDR reading: ");
  Serial.println(lightLevel);

  if (lightLevel < threshold) {
    digitalWrite(LED_BUILTIN, HIGH);
  } else {
    digitalWrite(LED_BUILTIN, LOW);
  }
  delay(250);
}`;

export const SAMPLE_SERVO_FIRMWARE = `// Doctor Circuit — Demo SG90 Servo Sweep Sketch
#include <Servo.h>

Servo benchServo;
const int servoPin = 9;

void setup() {
  Serial.begin(9600);
  benchServo.attach(servoPin);
}

void loop() {
  benchServo.write(20);
  delay(800);
  benchServo.write(140);
  delay(800);
}`;

export const INITIAL_DEMO_SESSIONS: DiagnosticSession[] = [
  {
    id: 'demo-ldr-divider',
    title: 'LDR Voltage Divider Not Responding',
    createdAt: '2026-12-14T15:20:00.000Z',
    updatedAt: '2026-12-14T15:35:00.000Z',
    status: 'needs_review',
    isDemoData: true,
    hardwareIds: ['arduino-uno', 'breadboard', 'ldr-sensor', 'resistor'],
    circuitImageUrl: DEMO_CIRCUIT_IMAGES.ldrBefore,
    circuitImageName: 'arduino_ldr_breadboard_v1.jpg',
    firmwareFilename: 'ldr_light_trigger.ino',
    firmwareCode: SAMPLE_LDR_FIRMWARE,
    symptomDescription:
      'My LDR sensor is not responding. Serial Monitor prints random floating values even when I cover the sensor with my hand.',
    findings: [
      {
        id: 'f-ldr-1',
        number: 1,
        title: 'Possible signal-pin mismatch (A0 vs. digital/adjacent header)',
        severity: 'high',
        evidenceStatus: 'visually_suspected',
        explanation:
          'Firmware expects analog input A0 via analogRead(ldrPin). In the photograph, the white jumper leaving the LDR junction routes toward the right-hand digital header while the yellow wire loops around A0/A1. Please inspect where the sensor output wire actually terminates.',
        evidenceSource: 'Visual breadboard trace + deterministic firmware check (line 11)',
        suggestedNextAction:
          'Disconnect USB power and route a single dedicated jumper from the LDR–10kΩ junction directly into Arduino pin A0.',
        annotation: { x: 13, y: 63 },
        firmwareLine: 11,
      },
      {
        id: 'f-ldr-2',
        number: 2,
        title: 'Firmware deterministically reads analog pin A0',
        severity: 'info',
        evidenceStatus: 'confirmed_deterministic',
        explanation:
          'Static inspection of ldr_light_trigger.ino confirms ldrPin is bound to A0 (line 2) and polled via analogRead(ldrPin) (line 11) with Serial.begin(9600) properly initialized.',
        evidenceSource: 'Deterministic Arduino sketch parser',
        suggestedNextAction:
          'Keep firmware unchanged while correcting the physical signal wire so you isolate one variable at a time.',
        annotation: { x: 42, y: 58 },
        firmwareLine: 2,
      },
      {
        id: 'f-ldr-3',
        number: 3,
        title: 'Voltage divider junction continuity needs close-up check',
        severity: 'medium',
        evidenceStatus: 'needs_more_evidence',
        explanation:
          'The upper LDR lead and the 10kΩ resistor lead appear close near rows 12–16, but the top-down angle partially obscures whether both legs share the exact same breadboard terminal row with the signal jumper.',
        evidenceSource: 'Visual inspection (row alignment obstructed by component body)',
        suggestedNextAction:
          'Verify that one LDR leg, the top 10kΩ resistor leg, and the A0 signal jumper all plug into the same 5-hole row (e.g., row 12).',
        annotation: { x: 67, y: 39 },
      },
      {
        id: 'f-ldr-4',
        number: 4,
        title: 'Verify 5V & GND rail continuity across the divider',
        severity: 'medium',
        evidenceStatus: 'measurement_required',
        explanation:
          'The black and red jumpers enter the left power rail near rows 3 and 6, while a short black jumper bridges row 25. Visual inspection cannot prove electrical continuity or confirm the 10kΩ resistor resistance.',
        evidenceSource: 'Visual layout check — multimeter or Serial verification required',
        suggestedNextAction:
          'After rewiring, measure voltage between A0 and GND with a multimeter (expect ~1.5V–3.5V in room light, shifting clearly when shaded).',
        annotation: { x: 64, y: 51 },
      },
    ],
    firmwareObservations: inspectArduinoFirmware(SAMPLE_LDR_FIRMWARE).observations,
    repairSteps: [
      {
        id: 'r-ldr-1',
        stepNumber: 1,
        title: 'Disconnect USB power safely',
        instruction:
          'Unplug the USB cable from your Arduino Uno before moving any jumper wires on the breadboard.',
        safetyNote: 'Rewiring while powered risks accidentally shorting 5V directly to GND.',
        checkQuestion: 'Is the Arduino power LED completely off?',
        helpHint: 'Check both the USB port and the barrel jack to ensure no power source remains attached.',
        relatedFindingId: 'f-ldr-1',
        completed: false,
      },
      {
        id: 'r-ldr-2',
        stepNumber: 2,
        title: 'Seat the LDR and 10kΩ resistor in a shared junction row',
        instruction:
          'Place one leg of the LDR in row 10 (connected to the 5V red rail) and the second leg in row 12. Place one leg of the 10kΩ resistor in row 12 and its other leg in row 16 (connected to the GND blue rail).',
        checkQuestion: 'Do one LDR leg and one resistor leg share row 12?',
        helpHint: 'On a standard breadboard, holes A–E in the same numbered row are electrically connected underneath.',
        relatedFindingId: 'f-ldr-3',
        completed: false,
      },
      {
        id: 'r-ldr-3',
        stepNumber: 3,
        title: 'Connect the divider output directly to Analog Pin A0',
        instruction:
          'Remove any stray wires on the digital side and run a single jumper wire from row 12 (the LDR–resistor junction) directly into pin A0 on the Arduino Uno.',
        checkQuestion: 'Does the signal jumper run uninterrupted from row 12 to A0?',
        helpHint: 'Double-check the printed "A0" label next to the bottom-left header of the Arduino Uno.',
        relatedFindingId: 'f-ldr-1',
        completed: false,
      },
      {
        id: 'r-ldr-4',
        stepNumber: 4,
        title: 'Reconnect USB and verify readings on Serial Monitor',
        instruction:
          'Plug the USB cable back in, open Serial Monitor at 9600 baud, and shade the LDR with your palm. Readings should drop smoothly instead of floating randomly.',
        checkQuestion: 'Do the Serial Monitor values respond consistently when you cover the LDR?',
        helpHint: 'If readings stay at 0 or 1023, check that the red 5V and black GND jumpers reach the exact rails feeding rows 10 and 16.',
        relatedFindingId: 'f-ldr-4',
        completed: false,
      },
    ],
    currentRepairStepIndex: 0,
    chatMessages: [
      {
        id: 'msg-init-1',
        sender: 'dr-circuit',
        text: 'Hello! I have reviewed your breadboard photograph and ldr_light_trigger.ino (demonstration analysis). Before touching the code, let us inspect the signal path to A0 — your white jumper currently heads toward the digital header rather than analog input A0.',
        timestamp: '2026-12-14T15:21:00.000Z',
        pose: 'speaking',
        isDemoResponse: true,
        suggestedFollowUps: [
          'Why is my sensor not working?',
          'How do I check the 10kΩ voltage divider?',
          'Can I test this without a multimeter?',
        ],
      },
    ],
  },
  {
    id: 'demo-servo-jitter',
    title: 'SG90 Servo Motor Jitter on Pin D9',
    createdAt: '2026-12-12T11:05:00.000Z',
    updatedAt: '2026-12-12T11:42:00.000Z',
    status: 'visually_corrected',
    isDemoData: true,
    hardwareIds: ['arduino-uno', 'breadboard', 'servo-motor'],
    circuitImageUrl: DEMO_CIRCUIT_IMAGES.servoBench,
    circuitImageName: 'servo_sg90_bench_setup.jpg',
    firmwareFilename: 'servo_sweep.ino',
    firmwareCode: SAMPLE_SERVO_FIRMWARE,
    symptomDescription:
      'The SG90 servo hums and twitches near 20 degrees instead of sweeping smoothly to 140 degrees.',
    findings: [
      {
        id: 'f-srv-1',
        number: 1,
        title: 'Firmware attaches servo cleanly to PWM pin D9',
        severity: 'info',
        evidenceStatus: 'confirmed_deterministic',
        explanation:
          'Deterministic check confirms benchServo.attach(9) targets digital pin 9, which supports hardware PWM on Arduino Uno.',
        evidenceSource: 'Deterministic Arduino sketch parser (line 9)',
        suggestedNextAction: 'Confirm the orange control jumper lands in pin 9 rather than pin 8 or 10.',
        annotation: { x: 39, y: 38 },
        firmwareLine: 9,
        resolvedAfterRepair: true,
      },
      {
        id: 'f-srv-2',
        number: 2,
        title: 'Breadboard jumper bridge to servo connector may be loose',
        severity: 'high',
        evidenceStatus: 'visually_suspected',
        explanation:
          'The 3-pin servo jumper cluster near rows 4–6 sits adjacent to the right power rail. A slightly unseated signal or ground pin in a breadboard column often causes erratic servo twitching.',
        evidenceSource: 'Visual inspection of servo breadboard tie-points',
        suggestedNextAction: 'Reseat the brown (GND), red (5V), and orange (signal) header pins firmly into distinct breadboard rows.',
        annotation: { x: 64, y: 35 },
        resolvedAfterRepair: true,
      },
      {
        id: 'f-srv-3',
        number: 3,
        title: '5V USB rail brownout under servo stall current',
        severity: 'medium',
        evidenceStatus: 'measurement_required',
        explanation:
          'Driving an SG90 directly from the Arduino 5V rail can dip supply voltage during sudden sweeps. Measuring the 5V rail during motion is required to confirm electrical stability.',
        evidenceSource: 'Electrical load heuristic — multimeter measurement required',
        suggestedNextAction: 'Measure 5V to GND while sweeping or add a 100µF decoupling capacitor across the breadboard power rail.',
        annotation: { x: 50, y: 73 },
      },
    ],
    firmwareObservations: inspectArduinoFirmware(SAMPLE_SERVO_FIRMWARE).observations,
    repairSteps: [
      {
        id: 'r-srv-1',
        stepNumber: 1,
        title: 'Verify orange signal wire connects to D9',
        instruction: 'Trace the orange wire from the SG90 connector through the breadboard to Arduino Uno pin D9.',
        checkQuestion: 'Is the orange signal wire seated firmly in D9?',
        helpHint: 'Count inward from GND/13 down to pin 9 on the upper digital header.',
        completed: true,
        confirmedAt: '2026-12-12T11:25:00.000Z',
      },
      {
        id: 'r-srv-2',
        stepNumber: 2,
        title: 'Reseat shared GND and 5V breadboard headers',
        instruction: 'Firmly press the brown GND and red 5V jumpers into the breadboard power rails and confirm continuity back to Arduino 5V and GND.',
        checkQuestion: 'Are both power jumpers firmly seated with zero wobble?',
        helpHint: 'Tug gently on each jumper boot to verify the breadboard spring clip holds it tightly.',
        completed: true,
        confirmedAt: '2026-12-12T11:32:00.000Z',
      },
    ],
    currentRepairStepIndex: 1,
    chatMessages: [
      {
        id: 'msg-srv-1',
        sender: 'dr-circuit',
        text: 'Your servo sketch attaches cleanly to pin D9. Let us check the physical jumper seating on rows 4–6 and confirm your 5V rail is not dipping during movement.',
        timestamp: '2026-12-12T11:06:00.000Z',
        pose: 'speaking',
        isDemoResponse: true,
      },
    ],
    verification: {
      updatedImageUrl: DEMO_CIRCUIT_IMAGES.servoBench,
      updatedImageName: 'servo_sg90_rechecked.jpg',
      capturedAt: '2026-12-12T11:40:00.000Z',
      status: 'visually_corrected',
      changedFindings: [
        'Orange signal wire alignment with pin D9 visually confirmed.',
        'Breadboard servo connector pins reseated cleanly.',
      ],
      remainingConcerns: [
        '5V rail voltage under load still requires multimeter measurement to confirm electrical stability.',
      ],
      summary:
        'Wiring changes appear visually corrected in the updated bench photo. Electrical stability under servo load should still be confirmed via measurement.',
    },
  },
];

export function createDemoSessionFromCapture(input: CaptureFormInput): DiagnosticSession {
  const now = new Date().toISOString();
  const fwInspection = inspectArduinoFirmware(input.firmwareCode);
  const id = `session-${Date.now()}`;

  const primaryAnalog = fwInspection.analogPins[0] ?? 'A0';
  const primaryServo = fwInspection.servoPins[0];
  const hasServo = input.hardwareIds.includes('servo-motor') || Boolean(primaryServo);
  const hasLdr = input.hardwareIds.includes('ldr-sensor');

  const findings: DiagnosticFinding[] = [];
  let num = 1;

  if (hasServo && !hasLdr) {
    findings.push({
      id: `${id}-f1`,
      number: num++,
      title: `Verify servo signal wire lands on D${primaryServo ?? '9'}`,
      severity: 'high',
      evidenceStatus: 'visually_suspected',
      explanation: `Demonstration visual analysis flags the PWM signal path for inspection. Your firmware targets digital pin D${primaryServo ?? '9'}; confirm the orange/yellow servo control jumper terminates on that exact pin.`,
      evidenceSource: 'Demonstration visual heuristic + deterministic firmware check',
      suggestedNextAction: `Trace the servo signal wire back to D${primaryServo ?? '9'} and reseat both ends.`,
      annotation: { x: 38, y: 40 },
      firmwareLine: fwInspection.observations[0]?.line,
    });
  } else {
    findings.push({
      id: `${id}-f1`,
      number: num++,
      title: `Possible signal-pin mismatch around ${primaryAnalog}`,
      severity: 'high',
      evidenceStatus: 'visually_suspected',
      explanation: `Firmware expects analog input ${primaryAnalog}. The visible signal connection on the breadboard may be offset or routed elsewhere. Please inspect the sensor output wire closely.`,
      evidenceSource: 'Demonstration visual heuristic + deterministic firmware check',
      suggestedNextAction: `Trace the sensor output jumper and confirm it terminates directly at Arduino pin ${primaryAnalog}.`,
      annotation: { x: 24, y: 58 },
      firmwareLine: fwInspection.observations[0]?.line,
    });
  }

  if (fwInspection.observations.length > 0) {
    const topObs = fwInspection.observations[0];
    findings.push({
      id: `${id}-f2`,
      number: num++,
      title: topObs.title,
      severity: topObs.title.includes('Missing') || topObs.title.includes('without') ? 'high' : 'info',
      evidenceStatus: 'confirmed_deterministic',
      explanation: topObs.detail,
      evidenceSource: 'Deterministic Arduino sketch parser',
      suggestedNextAction: 'Confirm your physical breadboard wiring matches this exact firmware pin reference.',
      annotation: { x: 54, y: 44 },
      firmwareLine: topObs.line,
    });
  } else {
    findings.push({
      id: `${id}-f2`,
      number: num++,
      title: 'Firmware cross-check needs Arduino sketch',
      severity: 'medium',
      evidenceStatus: 'needs_more_evidence',
      explanation:
        'No pin-level firmware calls were parsed from the provided code. Adding your complete .ino file allows deterministic pin validation.',
      evidenceSource: 'Deterministic Arduino sketch parser',
      suggestedNextAction: 'Paste or upload your full .ino sketch in the Firmware panel below.',
      annotation: { x: 52, y: 46 },
    });
  }

  findings.push({
    id: `${id}-f3`,
    number: num++,
    title: 'Power rail & ground continuity requires measurement',
    severity: 'medium',
    evidenceStatus: 'measurement_required',
    explanation:
      'A photograph alone cannot verify electrical continuity along breadboard rails or prove 5V/GND reaches the active component leads.',
    evidenceSource: 'Safety & electrical verification policy',
    suggestedNextAction:
      'Confirm 5V and GND jumpers seat cleanly in matching rails, then verify readings with a multimeter or Serial Monitor.',
    annotation: { x: 68, y: 34 },
  });

  const repairSteps: RepairStep[] = [
    {
      id: `${id}-r1`,
      stepNumber: 1,
      title: 'Disconnect power before adjusting jumpers',
      instruction:
        'Unplug the USB cable or external battery from your Arduino Uno so you can safely reseat breadboard connections.',
      safetyNote: 'Avoid moving power or ground jumpers while the board is energized.',
      checkQuestion: 'Is the board completely powered down?',
      helpHint: 'Verify the green ON LED on the Arduino Uno has turned off.',
      relatedFindingId: findings[0]?.id,
      completed: false,
    },
    {
      id: `${id}-r2`,
      stepNumber: 2,
      title: hasServo && !hasLdr ? `Verify signal jumper to D${primaryServo ?? '9'}` : `Verify signal jumper to ${primaryAnalog}`,
      instruction:
        hasServo && !hasLdr
          ? `Trace the servo signal wire and seat it firmly in Arduino pin D${primaryServo ?? '9'}, ensuring the breadboard row matches.`
          : `Seat the sensor divider output jumper in the exact breadboard row shared by the sensor and resistor, then plug its other end directly into Arduino pin ${primaryAnalog}.`,
      checkQuestion: 'Are both ends of the signal wire seated firmly in the expected pin and breadboard row?',
      helpHint: 'Check the row number along the breadboard edge and the silkscreen label beside the Arduino header.',
      relatedFindingId: findings[0]?.id,
      completed: false,
    },
    {
      id: `${id}-r3`,
      stepNumber: 3,
      title: 'Confirm 5V and GND return paths',
      instruction:
        'Verify your red 5V and black GND jumpers connect the Arduino power headers to the exact rails feeding your components.',
      checkQuestion: 'Do both power and ground rails bridge cleanly to your component legs?',
      helpHint: 'Watch for a split gap halfway down some 830-point breadboard rails.',
      relatedFindingId: findings[2]?.id,
      completed: false,
    },
    {
      id: `${id}-r4`,
      stepNumber: 4,
      title: 'Power on and confirm live electrical response',
      instruction:
        'Reconnect USB power and observe Serial Monitor or a multimeter reading to confirm the symptom has resolved electrically.',
      checkQuestion: 'Did your circuit readings or actuator behavior respond as expected?',
      helpHint: 'If readings remain stuck, capture a closer top-down photo in Re-verification so we can inspect the rows together.',
      relatedFindingId: findings[2]?.id,
      completed: false,
    },
  ];

  const title =
    input.title.trim() ||
    (hasServo && !hasLdr
      ? 'Servo Motor Bench Diagnosis'
      : hasLdr
        ? 'LDR Sensor Circuit Diagnosis'
        : 'Breadboard Circuit Diagnosis');

  return {
    id,
    title,
    createdAt: now,
    updatedAt: now,
    status: 'needs_review',
    isDemoData: true,
    hardwareIds: input.hardwareIds,
    circuitImageUrl: input.circuitImageUrl,
    circuitImageName: input.circuitImageName || 'circuit-capture.jpg',
    circuitImageMeta: input.circuitImageMeta,
    firmwareFilename: input.firmwareFilename || 'sketch.ino',
    firmwareCode: input.firmwareCode,
    symptomDescription: input.symptomDescription,
    findings,
    firmwareObservations: fwInspection.observations,
    repairSteps,
    currentRepairStepIndex: 0,
    chatMessages: [
      {
        id: `${id}-m1`,
        sender: 'dr-circuit',
        text: `I have prepared a demonstration analysis for "${title}" using deterministic firmware checks and sample visual guidance. Let's inspect Finding #1 first — click any numbered marker on your photo or ask a question below.`,
        timestamp: now,
        pose: 'speaking',
        isDemoResponse: true,
        suggestedFollowUps: [
          'Why is my sensor not working?',
          'Which wire should I check first?',
          'What should I measure with a multimeter?',
        ],
      },
    ],
  };
}

export function replyAsDrCircuitDemo(
  userQuestion: string,
  session: DiagnosticSession,
): ChatMessage {
  const q = userQuestion.toLowerCase();
  const primaryFinding = session.findings[0];
  let reply = '';
  let pose: ChatMessage['pose'] = 'speaking';
  let followUps = [
    'Walk me through step 1 of the repair',
    'How do I verify this electrically?',
    'Could my breadboard rail be split?',
  ];

  if (q.includes('why') || q.includes('not working') || q.includes('responding')) {
    const fwAnalog = inspectArduinoFirmware(session.firmwareCode).analogPins[0] ?? 'A0';
    reply = `Let's inspect the signal connection first. Your firmware reads ${fwAnalog}, and I cannot confirm from this photograph alone that the sensor output wire terminates on ${fwAnalog}. Could you check that jumper or capture the left side of the breadboard closer?`;
    pose = 'asking_evidence';
    followUps = [
      'Start guided repair mode',
      'How do I trace the divider junction?',
      'What values should Serial Monitor print?',
    ];
  } else if (q.includes('multimeter') || q.includes('measure') || q.includes('verify')) {
    reply =
      'Set a multimeter to DC Voltage (20V range), place the black probe on Arduino GND, and touch the red probe to the sensor output row. In room light an LDR + 10kΩ divider typically reads around 1.5V–3.5V and shifts noticeably when shaded. Without a multimeter, open Serial Monitor at 9600 baud after rewiring.';
    pose = 'thinking';
  } else if (q.includes('divider') || q.includes('resistor') || q.includes('10k')) {
    reply =
      'An LDR needs a fixed resistor (typically 10kΩ, Brown-Black-Orange) in series to turn resistance changes into a voltage the Arduino can read. One LDR leg goes to 5V, the resistor goes to GND, and their shared breadboard row feeds your analog input pin.';
    pose = 'speaking';
  } else if (q.includes('rail') || q.includes('split') || q.includes('breadboard')) {
    reply =
      'Good catch to check! Many 830-point breadboards split the red (+) and blue (−) power buses at the midpoint. If the colored line printed along the rail has a gap in the middle, bridge across it with a short jumper or keep all power leads on the same half.';
    pose = 'thinking';
  } else if (q.includes('step') || q.includes('first') || q.includes('wire')) {
    reply = `Start by unplugging USB power, then focus on Finding #1: "${primaryFinding?.title ?? 'signal pin alignment'}". You can switch to Guided Repair Mode above for one-step-at-a-time confirmation.`;
    pose = 'speaking';
  } else {
    reply = `Based on this demonstration session for "${session.title}", I recommend checking "${primaryFinding?.title ?? 'the primary signal path'}" before modifying firmware. Remember: live multimodal reasoning will connect to Gemma in a future release, so confirm any physical change with a measurement or Serial output.`;
    pose = 'thinking';
  }

  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender: 'dr-circuit',
    text: reply,
    timestamp: new Date().toISOString(),
    pose,
    isDemoResponse: true,
    suggestedFollowUps: followUps,
  };
}
