# NexaFlow AI — development status
Updated 26 December 2026. Phase 6 in progress; configured Phase 5 model ranking verification pending.

## Completed
- [x] Codex AGENTS.md, original implementation blueprint and setup instructions.
- [x] Next.js App Router, TypeScript strict, Tailwind/PostCSS, reusable dashboard/navigation, six module pages.
- [x] Real deterministic Sales fixture: bounded input/schema, evidence-labeled score and editable drafts.
- [x] Run review transitions, idempotency, history and browser-local persistence.
- [x] Local Supabase Auth, all six migrations, owner-scoped storage and review.
- [x] Pinned n8n 3.7.6, two published workflows and private ignored local settings.
- [x] Lint, typecheck, unit tests and development browser E2E tests passed after using an alternate Chromium browser.

## Verification pending / blocked
- [ ] OpenAI live smoke test and approval for spend. Knowledge embeddings use local MiniLM.
- [ ] Voice business workflow remains planned.
- [ ] Hosting, GitHub publication and production hardening.

## Next checkpoint
Phase 6: implement the deterministic bilingual text receptionist, explicit confirmation, simulated booking persistence, conflict checks and owner isolation. No paid voice session or provider provisioning without approval. Keep FIXTURE for local demos. See workflows/README.md for setup and recovery.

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
- Commands and evidence in docs/test-results.md. No Git repository in the starter. Support history is in the inbox. Sales history remains on Runs. LIVE Sales requires DIRECT.

## Phase 3 checkpoint
Applied migration 202612250004 locally. Added pasted text and PDF extraction, validation, owner-scoped review and approved CSV export. Sales and Support retain N8N. Passed npm run lint, npm run typecheck, npm test (35), npm run build, npm run test:e2e (7 Chrome tests) and node workflows/verify-invoices.cjs. OpenAI tested with mocks only.

## Phase 4 checkpoint
- Applied 202612250005 locally, verified pgvector 0.8.2, MiniLM 384-dimensional vectors, deduplicated text/Markdown/PDF ingestion, quote citations, abstention, deletion and owner isolation. Keyword-only browser path labeled FIXTURE.
- Passed npm run lint, npm run typecheck, npm test (39), npm run build, npm run test:e2e (9) and node workflows/verify-knowledge.cjs. Production build running on 127.0.0.1:3000. No paid inference. See README and docs/test-results.md.

## Phase 5 checkpoint
- Synthetic simulator, severity filters, deterministic runbook, per-owner replay protection and review locks. Local migration 202612250006 applied. See docs/payment-runbook.md.
- npm run lint, npm run typecheck, 49 unit tests, isolated production build and 11 fixture Chrome tests passed. Signed-in Supabase controls passed on an isolated server with seeded critical review.
- Automatic approval review ran out of credits before the configured server restart. Port 3000 still serves Phase 4. Phase 5 fixture preview started on 3108. The sandbox cannot load the installed tokenizer. Rebuild under the normal Windows account and run node workflows/verify-payments.cjs to verify real model ranking. No payment service involved.
