# NexaFlow AI — development status
Overview now offers signed-in n8n users a review brief and failure guidance. Both use mode-specific counts and make no changes to jobs.

Local Ollama checkpoint verified. Sales and Support use n8n. Documents use direct local inference.

## Completed
- [x] Codex AGENTS.md, original implementation blueprint and setup instructions.
- [x] Next.js App Router, TypeScript strict, Tailwind/PostCSS, reusable dashboard/navigation, six module pages.
- [x] Real deterministic Sales fixture: bounded input/schema, evidence-labeled score and editable drafts.
- [x] Run review transitions, idempotency, history and browser-local persistence.
- [x] Local Supabase Auth, six previously applied migrations, owner-scoped storage and review.
- [x] Phase 6 bilingual text simulation, local booking history, explicit confirmation, and a versioned owner-scoped booking migration.
- [x] Pinned n8n 3.7.6, two published workflows and private ignored local settings.
- [x] Lint, typecheck, unit tests and development browser E2E tests passed after using an alternate Chromium browser.

## Verification pending / blocked
- [ ] OpenAI live smoke test and approval for spend. Knowledge embeddings use local MiniLM.
- [x] Signed-in text booking, persistence, conflict and owner isolation checks passed locally. Private ElevenLabs voice remains deferred.
- [ ] Hosting and production hardening.

## Next checkpoint
Run the portfolio demo with synthetic data after warming Ollama. Keep optional hosted services disabled unless authorized. See README.md for configuration.

## Notes
Fixture mode is not an AI model. Do not describe the app as six completed AI automations yet. The blueprint includes later phases; adapt them incrementally without rewriting the working foundation. Actual secrets belong only in ignored .env files.

## Phase 1 local checkpoint
- Preserved the local FIXTURE demo and existing browser storage key. Added three selectable synthetic leads, mode-specific history and reviewed draft persistence coverage.
- DIRECT LIVE requires sign-in, server credentials and explicit client mode. OpenAI Responses uses structured output. The app checks evidence and computes scores. Daily quota and duplicate reservations use a separate server-only migration. Failures count toward quota and stay out of successful history.
- At the Phase 1 checkpoint no Supabase or OpenAI configuration was present. No database migrations applied externally, provider charges, outbound messages, deployments or n8n changes. Docker Compose CLI available. This starter has no Git metadata.
- Windows Node 22.17.1, npm 10.9.2. Baseline passed all checks (6 unit, 3 browser). npm dropped Rolldown optional bindings during SDK installation. Restored lock entries and verified npm ci. npm warns that pinned ESLint 9 is unsupported.
- Final Windows checks in web/ passed on 25 December 2026. npm ci, npm run lint, npm run typecheck, npm test (18/18 including mocked provider and storage), npm run build, npm run test:e2e (3/3 with CHROMIUM_PATH set to installed Chrome). Next start on 127.0.0.1:3000 returned HTTP 200 for /sales. Health reported fixture, direct-only, database unconfigured. Live integrations unverified.

## Phase 2 checkpoint
- Implemented Support inbox, priority filter, evidence, deterministic escalation, editable replies and owner-scoped final decisions. Added server-side OpenAI structured analysis tested with mocks.
- Confirmed local Supabase CLI 3.8.0 and Docker Desktop 28.3.2. Database, gateway, editor and app verified on loopback. The Docker bridge setting alone did not restrict bindings. Follow workflows/README.md after CLI restarts.
- Local demo account in ignored .env.demo. No hosted project or paid inference. No outbound messages. n8n editor owner setup is separate from published workflow execution.
- Commands and evidence in docs/test-results.md. No Git repository in the starter. Support history is in the inbox. Sales history remains on Runs. At this checkpoint LIVE Sales required DIRECT. The Ollama update below adds n8n support.

## Phase 3 checkpoint
Applied migration 202612250004 locally. Added pasted text and PDF extraction, validation, owner-scoped review and approved CSV export. Sales and Support retain N8N. Passed npm run lint, npm run typecheck, npm test (35), npm run build, npm run test:e2e (7 Chrome tests) and node workflows/verify-invoices.cjs. OpenAI tested with mocks only.

## Phase 4 checkpoint
- Applied 202612250005 locally, verified pgvector 0.8.2, MiniLM 384-dimensional vectors, deduplicated text/Markdown/PDF ingestion, quote citations, abstention, deletion and owner isolation. Keyword-only browser path labeled FIXTURE.
- Passed npm run lint, npm run typecheck, npm test (39), npm run build, npm run test:e2e (9) and node workflows/verify-knowledge.cjs. Production build running on 127.0.0.1:3000. No paid inference. See README and docs/test-results.md.

## Phase 5 checkpoint
- Synthetic simulator, severity filters, deterministic runbook, per-owner replay protection and review locks. Local migration 202612250006 applied. See docs/payment-runbook.md.
- npm run lint, npm run typecheck, 49 unit tests, isolated production build and 11 fixture Chrome tests passed. Signed-in Supabase controls passed on an isolated server with seeded critical review.
- Automatic approval review ran out of credits before the configured server restart. Port 3000 still serves Phase 4. Phase 5 fixture preview started on 3108. The sandbox cannot load the installed tokenizer. Rebuild under the normal Windows account and run node workflows/verify-payments.cjs to verify real model ranking. No payment service involved.

## Phase 6 text simulation checkpoint
- Added English/French deterministic receptionist and FAQ, allowlisted aliases/purposes, three fixed fictional UTC slots, explicit confirmation, conflict validation, stop/discard and simulated history. No transcript storage, microphone access or provider calls.
- Added owner-scoped API and migration 202612260007_voice.sql, with atomic unique owner/slot constraint, authenticated read-only RLS, and service-only inserts. The migration is not applied or verified in this session: local gateway responds but Docker daemon access is denied and no usable local database client is available. Run node workflows/verify-voice.cjs after migration from the normal Windows account.
- Lint, TypeScript, 54 unit tests, and production build passed. Build initially failed because Next telemetry attempted writing outside the workspace; reran with telemetry disabled and temporary APPDATA. The initial Playwright run reported all 13 cases OK but hung during managed server cleanup. Reran against an independently started fixture preview with PLAYWRIGHT_USE_PREVIEW=1: all 13 cases passed (exit 0, 19.8 s). Verified /voice and /api/health on 127.0.0.1:3108 return HTTP 200; database_configured=false and voice=simulated-text.
- No Git metadata available; no commit made. No paid inference, account provisioning, real bookings or notifications. Live voice SDK/session issuance/microphone handling are not implemented and are explicitly deferred pending approval. See README.

## Ollama local checkpoint

- Qwen3 1.7B Q4_K_M on GTX 1650. Ollama reported all 1,702,593,821 model bytes in VRAM with 4,096 context. Cold startup exceeded the workflow timeout on first use. Run `node web/scripts/warm-ollama.mjs` before presenting.
- Sales and Support use LIVE local generation via n8n. Quotes are constrained to source text. Suspected account compromise uses fixed security response options. Documents run directly with source-constrained amounts and human review. Knowledge uses local MiniLM and extractive answers. Payments are synthetic. Voice is simulated text.
- From web, lint, typecheck and production build passed. PowerShell `$env:TEST_OLLAMA='1'` followed by `npm test` passed 70 tests including 12 real examples. Without the flag, 58 run and 12 are skipped. Fixture Playwright passed all 13 in Chrome using one worker.
- All six signed-in scripts passed locally. The --ollama checks covered both n8n branches for Sales and Support, review and isolation, mobile support persistence, invoice PDF extraction, CSV export and duplicate handling. Knowledge citations, local payment ranking and simulated booking conflicts also passed.
- No paid inference. Test inputs were synthetic. Results do not establish accuracy on unseen documents. Keep inputs short, review drafts and validate totals.
