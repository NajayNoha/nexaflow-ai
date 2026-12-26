# Initial build verification
Date: 25 December 2026. Environment: Node 24.24.0, npm 11.21.3, Git 2.56.1, Linux remote build. No Docker or configured Supabase/OpenAI/ElevenLabs credentials. Desktop and mobile screenshots were rendered and visually inspected; mobile run rows were changed to responsive cards and the width regression test passed.

| Check | Observed result |
|---|---|
| npm install | Passed. Created package-lock.json. |
| npm run lint | Passed, zero errors and warnings after correcting config export. |
| npm run typecheck | Passed. |
| npm test | 6/6 passed. |
| npm run build | Passed; Next.js compiled dynamic workspace routes and API handlers. |
| npm run test:e2e | 3/3 passed with alternate Chromium executable. |
| Browser fixture | Qualify fictional lead (70/100), approve draft, refresh persisted run, deduplicate identical input: passed. |
| Mobile navigation | Open mobile menu, planned Knowledge route, fixture run and return to overview: passed; document width does not exceed viewport at 390 px. |
| Anonymous API | GET /api/runs returns 401: passed. |
| Supabase actual sign-in / RLS | Not executed; project credentials unavailable. |
| Docker Compose and n8n | YAML parsed and local port binding verified; execution pending because Docker is unavailable remotely. |
| Live AI provider | Not implemented or tested. |

The first browser run failed to launch because /usr/bin/chromium was a wrapper without a corresponding binary, and Playwright CDN downloads were blocked. An alternate Chromium executable installed in a temporary test directory worked; no extra browser package was added to the project. Users should install Playwright's normal browser locally.

These results do not constitute production security, provider or performance certification.

## Phase 1 Sales
Final Windows checks in web/ passed on 25 December 2026. npm ci, npm run lint, npm run typecheck, npm test (18/18 including mocked provider and storage), npm run build, npm run test:e2e (3/3 with CHROMIUM_PATH set to installed Chrome). Next start on 127.0.0.1:3000 returned HTTP 200 for /sales. Health reported fixture, direct-only, database unconfigured. Live integrations unverified.

## Phase 2 · 25 December 2026

- Passed npm run lint, npm run typecheck, npm test (25), npm run build and npm run test:e2e (5 Chrome tests on 3107, isolated DIRECT fixtures).
- Applied 202612250001 through 202612250003 locally. Confirmed tables after restart. Verified loopback listeners for Postgres and gateway after explicit Docker rebinding.
- node workflows/test-routing.cjs passed six real n8n 3.7.6 routing checks with mock callbacks. A webhook without its credential returned 403. Anonymous internal requests returned 401.
- node workflows/verify-local.cjs passed with actual app callbacks, authenticated Supabase sessions, FIXTURE scoring and real N8N dispatch. Redacted persisted run IDs below.

| Module | Normal | Review |
| --- | --- | --- |
| Support | 2753f332… | 1ca71b6c… |
| Sales | 07cb3ea6… | a7cfad8a… |

- Verified duplicate reuse, second-account read isolation on both tables, denied foreign Support review, one-time decision, successful Sales approval, concurrency cap and restricted quota RPC.
- node workflows/browser-check.cjs passed signed-in Chrome mobile triage, escalation, approval, read-only edited reply after reload and viewport width.
- No paid inference, cloud database, outbound delivery or deployment tested.

## Phase 3 Document AI
Passed npm run lint, npm run typecheck, npm test (35), npm run build, npm run test:e2e (7 Chrome tests) and node workflows/verify-invoices.cjs. OpenAI tested with mocks only.
Local signed-in PDF test extracted MAD 1440.00 as 144000 minor units. Verified row security, foreign read/review/export denial, invalid approval, duplicate detection under concurrency, saved edits, locked decisions, formula-safe CSV and rejection of pending/rejected exports. Scan, corrupt PDF, incorrect signature, 11 pages and over 5 MiB rejected. Temporary owner removed. Verified Python helper traced in build and .env.local excluded.

## Phase 4 Knowledge AI

Windows checks passed in web/ with npm run lint, npm run typecheck, npm test (39), npm run build and npm run test:e2e (9 Chrome cases). The fixture suite exercises browser keyword search, citations, abstention, persistence, deletion and anonymous endpoint rejection.

The signed-in node workflows/verify-knowledge.cjs check used actual local MiniLM inference, Supabase Auth and pgvector 0.8.2. Verified stored vector length 384 and quote provenance. Raw cosine similarities for the three suggested questions were 0.683 (returns), 0.589 (escalation), 0.458 (installation, selected with title bonus). No answers for weather, planets or flight refunds. This is the small calibration corpus, not an independent accuracy benchmark.

Verified second-account vector and chunk isolation, blocked foreign deletion, duplicate reuse, embedded instruction example, multi-chunk text, Markdown, real digital PDF, scan rejection and cascade deletion. Temporary user removed.

## Phase 5 Payment AI
- Lint, typechecking and 49 unit tests passed. Production build succeeded in a separate workspace copy with a nested lockfile warning. All 11 Playwright cases passed against the isolated production fixture on 3108, including mobile payment simulation and anonymous endpoint rejection.
- Supabase migration 202612250006 applied with RLS enabled. node workflows/verify-payments.cjs --isolated passed against a temporary server on 3106. Verified rejected unexpected fields, concurrent replay, changed payload conflict, successful no-action events, foreign reads and reviews denied, seeded critical escalation and final decision locking. Missing model returned 503. The temporary account was removed.
- Real signed-in MiniLM payment ranking remains unverified. No real transactions or outbound alerts.

## Phase 6 · 26 December 2026
- npm run lint and npm run typecheck passed. npm test: 54/54 across 9 files. npm run build passed with NEXT_TELEMETRY_DISABLED=1 and APPDATA redirected to a writable temporary directory.
- All 13 individual Playwright Chrome fixture tests reported OK (including confirmation, cancellation, duplicate slot refusal, persistence, mobile width and anonymous booking denial); the runner hung during web-server teardown and was interrupted. Reran against the independently started browser-only preview at 127.0.0.1:3108 with PLAYWRIGHT_USE_PREVIEW=1: 13 passed in 19.8 seconds, exit 0. Verified the preview health and Voice route return HTTP 200.
- Migration and authenticated booking/RLS verification pending: Docker daemon access denied in this session, even though the local gateway responded. Added the local-only workflows/verify-voice.cjs verifier; syntax check passed, not executed. Live ElevenLabs not implemented or tested. No external actions or paid calls.

## Ollama local checkpoint

- Qwen3 1.7B Q4_K_M on GTX 1650. Ollama reported all 1,702,593,821 model bytes in VRAM with 4,096 context. Cold startup exceeded the workflow timeout on first use. Run `node web/scripts/warm-ollama.mjs` before presenting.
- Sales and Support use LIVE local generation via n8n. Quotes are constrained to source text. Suspected account compromise uses fixed security response options. Documents run directly with source-constrained amounts and human review. Knowledge uses local MiniLM and extractive answers. Payments are synthetic. Voice is simulated text.
- From web, lint, typecheck and production build passed. PowerShell `$env:TEST_OLLAMA='1'` followed by `npm test` passed 70 tests including 12 real examples. Without the flag, 58 run and 12 are skipped. Fixture Playwright passed all 13 in Chrome using one worker.
- All six signed-in scripts passed locally. The --ollama checks covered both n8n branches for Sales and Support, review and isolation, mobile support persistence, invoice PDF extraction, CSV export and duplicate handling. Knowledge citations, local payment ranking and simulated booking conflicts also passed.
- No paid inference. Test inputs were synthetic. Results do not establish accuracy on unseen documents. Keep inputs short, review drafts and validate totals.
