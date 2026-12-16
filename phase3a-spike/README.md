# Doctor Circuit — Phase 3A Gemma Workers AI Live Capability Spike

Isolated test harness targeting **`@cf/google/gemma-4-26b-a4b-it`** on Cloudflare Workers AI.

## 1. Install isolated dependency (Zod only)
```bash
npm install --prefix phase3a-spike
```

## 2. Optional: Supply Real Camera Circuit Photographs
Drop real Arduino + breadboard photographs into `phase3a-spike/fixtures/`:
- `before.jpg` — known circuit configuration before repair
- `after.jpg` — updated circuit after physical change
- `occluded.jpg` — ambiguous / partially occluded breadboard shot
- `servo.jpg` — Arduino + SG90 servo wiring

If omitted, the runner falls back to `src/assets/images/` demo bench fixtures and explicitly tags `fixtureSource: "repo_demo_fallback_images"` in the report.

## 3. Run Live Capability Tests
Requires a Cloudflare account ID and an API token with **Workers AI: Read / Run** permission:
```bash
CLOUDFLARE_ACCOUNT_ID="your-account-id" \
CLOUDFLARE_API_TOKEN="your-workers-ai-token" \
npm run --prefix phase3a-spike run:spike
```

Outputs are written to `phase3a-spike/results/capability-report.json`.
