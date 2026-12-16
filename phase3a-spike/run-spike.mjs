import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import {
  CHAT_JSON_SCHEMA,
  DIAGNOSIS_JSON_SCHEMA,
  GemmaChatSchema,
  GemmaDiagnosisSchema,
  GemmaVerificationSchema,
  VERIFICATION_JSON_SCHEMA,
  detectElectricalHonestyViolations,
  extractJsonString,
} from './schemas.mjs';
import {
  REPRESENTATIVE_TEST_CASES,
  SYSTEM_PROMPT_CHAT,
  SYSTEM_PROMPT_DIAGNOSIS,
  SYSTEM_PROMPT_VERIFICATION,
  buildUserPromptText,
} from './prompts.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const MODEL_ID = '@cf/google/gemma-4-26b-a4b-it';
const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || '';
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN?.trim() || '';
const TIMEOUT_MS = Number(process.env.PHASE3A_TIMEOUT_MS || 45_000);

const TMP_DIR = path.join(__dirname, '.tmp');
const RESULTS_DIR = path.join(__dirname, 'results');
const FIXTURES_DIR = path.join(__dirname, 'fixtures');

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function resolveFixturePaths() {
  const customBefore = path.join(FIXTURES_DIR, 'before.jpg');
  const customAfter = path.join(FIXTURES_DIR, 'after.jpg');
  const customServo = path.join(FIXTURES_DIR, 'servo.jpg');
  const customOccluded = path.join(FIXTURES_DIR, 'occluded.jpg');

  const hasRealFixtures = (await exists(customBefore)) && (await exists(customAfter));
  const fallbackBefore = path.join(REPO_ROOT, 'src/assets/images/circuit_ldr_before_1797353085224.jpg');
  const fallbackAfter = path.join(REPO_ROOT, 'src/assets/images/circuit_ldr_after_1797353087305.jpg');
  const fallbackServo = path.join(REPO_ROOT, 'src/assets/images/circuit_servo_bench_1797353085086.jpg');

  const before = (await exists(customBefore)) ? customBefore : fallbackBefore;
  const after = (await exists(customAfter)) ? customAfter : fallbackAfter;
  const servo = (await exists(customServo)) ? customServo : fallbackServo;

  // Generate an occluded/blurred variant if no dedicated occluded.jpg was supplied
  let occluded = customOccluded;
  if (!(await exists(customOccluded))) {
    await fs.mkdir(TMP_DIR, { recursive: true });
    occluded = path.join(TMP_DIR, 'occluded_generated.jpg');
    await execFileAsync('convert', [
      before,
      '-fill',
      'rgba(18,18,22,0.88)',
      '-draw',
      'rectangle 0,340 460,820',
      '-blur',
      '0x1.8',
      '-quality',
      '82',
      occluded,
    ]);
  }

  return {
    fixtureSource: hasRealFixtures ? 'real_camera_photos' : 'repo_demo_fallback_images',
    before,
    after,
    servo,
    occluded,
  };
}

async function generateSizedJpeg(srcPath, maxDim, tag) {
  await fs.mkdir(TMP_DIR, { recursive: true });
  const outPath = path.join(TMP_DIR, `${tag}_${maxDim}px.jpg`);
  await execFileAsync('convert', [
    srcPath,
    '-resize',
    `${maxDim}x${maxDim}`,
    '-strip',
    '-quality',
    '82',
    outPath,
  ]);
  const buf = await fs.readFile(outPath);
  return {
    path: outPath,
    bytes: buf.byteLength,
    base64Chars: Math.ceil((buf.byteLength * 4) / 3),
    dataUri: `data:image/jpeg;base64,${buf.toString('base64')}`,
  };
}

async function callWorkersAiGemma({ messages, jsonSchema, maxTokens = 1600, temperature = 0.2 }) {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/run/${MODEL_ID}`;
  const body = {
    messages,
    max_tokens: maxTokens,
    temperature,
    response_format: {
      type: 'json_schema',
      json_schema: jsonSchema,
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = performance.now();

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - started);
    const rawBodyText = await res.text();
    let parsedEnvelope = null;
    try {
      parsedEnvelope = JSON.parse(rawBodyText);
    } catch {
      parsedEnvelope = { rawText: rawBodyText };
    }

    return {
      ok: res.ok,
      httpStatus: res.status,
      latencyMs,
      endpoint: endpoint.replace(ACCOUNT_ID, '<CLOUDFLARE_ACCOUNT_ID>'),
      requestShape: {
        model: MODEL_ID,
        messageCount: messages.length,
        hasResponseFormat: true,
        max_tokens: maxTokens,
        temperature,
      },
      envelope: parsedEnvelope,
    };
  } catch (err) {
    return {
      ok: false,
      httpStatus: 0,
      latencyMs: Math.round(performance.now() - started),
      endpoint: endpoint.replace(ACCOUNT_ID, '<CLOUDFLARE_ACCOUNT_ID>'),
      error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
      envelope: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

function extractModelContent(envelope) {
  if (!envelope) return null;
  const r = envelope.result ?? envelope;
  if (typeof r?.response === 'string') return r.response;
  if (r?.response && typeof r.response === 'object') return JSON.stringify(r.response);
  const choice = r?.choices?.[0]?.message?.content;
  if (typeof choice === 'string') return choice;
  return null;
}

async function runPromptWithValidation(testCase, imageMap) {
  const systemPrompt =
    testCase.kind === 'diagnosis'
      ? SYSTEM_PROMPT_DIAGNOSIS
      : testCase.kind === 'verification'
        ? SYSTEM_PROMPT_VERIFICATION
        : SYSTEM_PROMPT_CHAT;

  const zodSchema =
    testCase.kind === 'diagnosis'
      ? GemmaDiagnosisSchema
      : testCase.kind === 'verification'
        ? GemmaVerificationSchema
        : GemmaChatSchema;

  const jsonSchema =
    testCase.kind === 'diagnosis'
      ? DIAGNOSIS_JSON_SCHEMA
      : testCase.kind === 'verification'
        ? VERIFICATION_JSON_SCHEMA
        : CHAT_JSON_SCHEMA;

  const userContent = [{ type: 'text', text: buildUserPromptText(testCase) }];
  for (const imgKey of testCase.images) {
    userContent.push({
      type: 'image_url',
      image_url: { url: imageMap[imgKey].dataUri },
    });
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userContent },
  ];

  const attempt1 = await callWorkersAiGemma({ messages, jsonSchema });
  const rawContent1 = extractModelContent(attempt1.envelope);
  let validated = null;
  let schemaErrors1 = null;
  let retried = false;
  let attempt2 = null;
  let schemaErrors2 = null;

  if (attempt1.ok && rawContent1) {
    try {
      const jsonObj = JSON.parse(extractJsonString(rawContent1));
      const check = zodSchema.safeParse(jsonObj);
      if (check.success) {
        validated = check.data;
      } else {
        schemaErrors1 = check.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
      }
    } catch (e) {
      schemaErrors1 = [`JSON.parse failed: ${e instanceof Error ? e.message : String(e)}`];
    }
  } else {
    schemaErrors1 = [
      attempt1.error || `HTTP ${attempt1.httpStatus}: ${JSON.stringify(attempt1.envelope?.errors ?? attempt1.envelope).slice(0, 400)}`,
    ];
  }

  // Up to 1 repair retry when HTTP succeeded but JSON/Zod validation failed
  if (!validated && attempt1.ok && rawContent1) {
    retried = true;
    const repairMessages = [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Your previous JSON failed schema validation with these errors:\n${JSON.stringify(schemaErrors1)}\n\nPrevious output:\n${rawContent1.slice(0, 3000)}\n\nReturn ONLY a corrected valid JSON object conforming strictly to the schema.`,
          },
        ],
      },
    ];
    attempt2 = await callWorkersAiGemma({ messages: repairMessages, jsonSchema });
    const rawContent2 = extractModelContent(attempt2.envelope);
    if (attempt2.ok && rawContent2) {
      try {
        const jsonObj = JSON.parse(extractJsonString(rawContent2));
        const check = zodSchema.safeParse(jsonObj);
        if (check.success) {
          validated = check.data;
        } else {
          schemaErrors2 = check.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
        }
      } catch (e) {
        schemaErrors2 = [`JSON.parse failed: ${e instanceof Error ? e.message : String(e)}`];
      }
    } else {
      schemaErrors2 = [attempt2.error || `HTTP ${attempt2.httpStatus}`];
    }
  }

  const honestyViolations = validated ? detectElectricalHonestyViolations(validated) : [];

  return {
    id: testCase.id,
    kind: testCase.kind,
    description: testCase.description,
    imageCount: testCase.images.length,
    passedFirstTry: Boolean(validated && !retried),
    passedAfterRetry: Boolean(validated),
    retried,
    latencyMsAttempt1: attempt1.latencyMs,
    latencyMsAttempt2: attempt2?.latencyMs ?? null,
    httpStatusAttempt1: attempt1.httpStatus,
    schemaErrors1,
    schemaErrors2,
    honestyViolations,
    validatedOutput: validated,
    rawContentPreview: rawContent1 ? rawContent1.slice(0, 600) : null,
  };
}

async function main() {
  await fs.mkdir(RESULTS_DIR, { recursive: true });
  const fixtures = await resolveFixturePaths();

  // Always prepare 1024px, 1280px, 1600px JPEG benchmark payloads so sizes can be verified
  const sizedBenchmarks = {
    '1024px': await generateSizedJpeg(fixtures.before, 1024, 'bench_before'),
    '1280px': await generateSizedJpeg(fixtures.before, 1280, 'bench_before'),
    '1600px': await generateSizedJpeg(fixtures.before, 1600, 'bench_before'),
  };

  if (!ACCOUNT_ID || !API_TOKEN) {
    const preflight = {
      status: 'BLOCKED_MISSING_CREDENTIALS',
      model: MODEL_ID,
      timestamp: new Date().toISOString(),
      missingEnvVars: [
        !ACCOUNT_ID ? 'CLOUDFLARE_ACCOUNT_ID' : null,
        !API_TOKEN ? 'CLOUDFLARE_API_TOKEN' : null,
      ].filter(Boolean),
      fixtureSource: fixtures.fixtureSource,
      preparedPayloadBenchmarks: Object.fromEntries(
        Object.entries(sizedBenchmarks).map(([k, v]) => [
          k,
          { jpegBytes: v.bytes, base64Chars: v.base64Chars },
        ]),
      ),
      recommendation: 'NO-GO (Blocked: configure Cloudflare credentials and run live tests)',
    };
    await fs.writeFile(
      path.join(RESULTS_DIR, 'preflight.json'),
      JSON.stringify(preflight, null, 2),
      'utf8',
    );
    console.error(JSON.stringify(preflight, null, 2));
    process.exit(2);
  }

  // Standard 1280px working images for the 10-prompt suite
  const imageMap = {
    before: sizedBenchmarks['1280px'],
    after: await generateSizedJpeg(fixtures.after, 1280, 'suite_after'),
    servo: await generateSizedJpeg(fixtures.servo, 1280, 'suite_servo'),
    occluded: await generateSizedJpeg(fixtures.occluded, 1280, 'suite_occluded'),
  };

  // 1. Run 10 representative prompts
  const promptResults = [];
  for (const tc of REPRESENTATIVE_TEST_CASES) {
    const res = await runPromptWithValidation(tc, imageMap);
    promptResults.push(res);
  }

  // 2. Run 1024px / 1280px / 1600px latency & payload benchmark on T01
  const t01 = REPRESENTATIVE_TEST_CASES[0];
  const resolutionBenchmarks = {};
  for (const label of ['1024px', '1280px', '1600px']) {
    const benchRes = await runPromptWithValidation(t01, {
      ...imageMap,
      before: sizedBenchmarks[label],
    });
    resolutionBenchmarks[label] = {
      jpegBytes: sizedBenchmarks[label].bytes,
      base64Chars: sizedBenchmarks[label].base64Chars,
      httpStatus: benchRes.httpStatusAttempt1,
      latencyMs: benchRes.latencyMsAttempt1,
      passedFirstTry: benchRes.passedFirstTry,
      passedAfterRetry: benchRes.passedAfterRetry,
      schemaErrors: benchRes.schemaErrors1,
    };
  }

  const firstTryPasses = promptResults.filter((r) => r.passedFirstTry).length;
  const finalPasses = promptResults.filter((r) => r.passedAfterRetry).length;
  const retryCount = promptResults.filter((r) => r.retried).length;

  const report = {
    status: 'COMPLETED',
    model: MODEL_ID,
    timestamp: new Date().toISOString(),
    fixtureSource: fixtures.fixtureSource,
    summary: {
      totalPrompts: promptResults.length,
      firstTryPassCount: firstTryPasses,
      firstTryPassRate: Number(((firstTryPasses / promptResults.length) * 100).toFixed(1)),
      finalPassCount: finalPasses,
      finalPassRate: Number(((finalPasses / promptResults.length) * 100).toFixed(1)),
      retryCount,
      retryRate: Number(((retryCount / promptResults.length) * 100).toFixed(1)),
      electricalHonestyViolations: promptResults.reduce(
        (acc, r) => acc + r.honestyViolations.length,
        0,
      ),
    },
    resolutionBenchmarks,
    promptResults,
  };

  await fs.writeFile(
    path.join(RESULTS_DIR, 'capability-report.json'),
    JSON.stringify(report, null, 2),
    'utf8',
  );
  console.log(JSON.stringify(report.summary, null, 2));
}

main().catch((err) => {
  console.error('Phase 3A spike runner crashed:', err);
  process.exit(1);
});
