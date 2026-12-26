# NexaFlow AI

A portfolio-oriented business automation workspace, built by starting with one tested vertical slice. **Phase 5 Payment AI / development version 0.1.0.** This is not a production system.

## What works now
- Next.js dashboard and navigation for six modules.
- Sales qualification with a deterministic fixture processor (not an AI model).
- Evidence-labeled scoring, editable French drafts, explicit human review, local run history, duplicate detection.
- Browser-local fixture storage with no account, no API calls and no messages sent.
- Support ticket inbox with priority filters, deterministic escalation, evidence, editable replies and human review.
- Supabase Auth and owner-scoped Sales and Support storage. Browser fixtures remain available with credentials unset.
- Two n8n workflows for Sales and Support. [Local setup, tests and recovery](workflows/README.md).
- Document AI with bilingual extraction, reconciliation, approval and CSV export.
- Knowledge AI indexes synthetic source passages with local MiniLM embeddings, owner-scoped pgvector retrieval and extractive citations.
- Payment AI simulates six transaction outcomes, with deterministic risk classification and a review checklist. See the [runbook](docs/payment-runbook.md).
- Voice AI provides a bilingual deterministic text receptionist and confirmed simulated booking history; live speech is not implemented.

## Fastest start — no API keys

Open this project folder in Codex. It reads `AGENTS.md` and should resume from `STATUS.md` and the detailed blueprint.

In a terminal with a supported Node.js LTS release and npm:

```sh
cd web
npm ci
npm run dev
```

Open **http://localhost:3000**. Click **Sales AI → Load fictional example → Qualify lead**. Review the deterministic score, evidence and drafts. Approve or reject; open Run history and refresh. The fixture data is stored only in your browser and does not require an account.

## Local Supabase and n8n

For a configured workspace follow [the local workflow guide](workflows/README.md). The editor runs on port 5678. The app on port 3000 uses FIXTURE with N8N when configured locally. Sign in with your local demo account. For a clean browser-only demo use AI_MODE=fixture, WORKFLOW_MODE=direct and leave all Supabase variables blank.

## Optional hosted Supabase persistence

1. Create a development Supabase project at https://supabase.com/.
2. In the project's SQL editor, review and execute `supabase/migrations/202612250001_phase0.sql` once. It creates the owner-scoped run table and RLS policies for fixture inserts and final reviews.
3. In Auth, create an authorized development user. Do not share real credentials.
4. Copy `web/.env.example` to `web/.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Keep `AI_MODE=fixture` and `WORKFLOW_MODE=direct`. Restart the app.
5. Open Settings → Sign in. Run the example; verify the database row and verify another account cannot access it. Authentication and database access cannot be verified here without a configured project.
6. For Support apply the second and third migrations in order and configure SUPABASE_SECRET_KEY on the server. The Phase 0 migration is deliberately fixture-only. Never store real customer information in this workspace.

## Direct Sales with OpenAI (implemented, live verification pending)

1. Follow the Supabase steps above first. Verify fixture ownership with two test accounts. Apply the second migration, `supabase/migrations/202612250002_sales.sql`, once in the same development project.
2. Keep signups restricted to approved testers. Set SUPABASE_SECRET_KEY (server only), OPENAI_API_KEY and OPENAI_CHAT_MODEL in the ignored web/.env.local. Select an accessible [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) model for Responses. No default model is assumed.
3. Only after approving spend, set MAX_AI_RUNS_PER_USER_PER_DAY=1 and AI_MODE=live. Leave WORKFLOW_MODE=direct. Restart, sign in, select a synthetic example, load it and click Qualify with OpenAI. Check the verbatim quote, suggested opportunity, score and French drafts. Edit and approve, reload history, then repeat to verify deduplication. No outreach is sent.
4. Return to AI_MODE=fixture and restart for free local demos. History labels follow the stored run. LIVE sends company, sector, city, observations and proposed service to OpenAI. Never include sensitive data.

The server reserves one attempt per user and input per UTC day before inference (1–100 daily attempts per user, default 20). Timeouts, interruptions and invalid results consume a slot. Check history before retrying the next day. Successful results deduplicate across days. The provider timeout is 25 seconds with no automatic retry and a 1,400 token output cap. A quote match does not establish that an inference is true. Review all text manually.

## Document AI

Open [Documents](http://127.0.0.1:3000/documents). Choose **Totals mismatch**, extract, verify the discrepancy, correct the total to 120.00 and approve. Export CSV and reload. Try the [synthetic digital PDF](web/tests/invoices/digital.pdf) when signed in.

- Browser-only FIXTURE stores pasted examples locally. With Supabase configured, sign in. Apply all seven migrations in order. On an existing local stack run **npx supabase migration up --local** from the root. Set SUPABASE_SECRET_KEY server-side.
- For PDF support run **python -m pip install pypdf==6.21.4** in a dedicated Python environment and set PDF_PYTHON in web/.env.local to its interpreter path. Restart Next from web/.
- DOCUMENT_AI_MODE defaults to fixture. Documents use DIRECT independently of Sales and Support. Only after paid-use approval, setting DOCUMENT_AI_MODE=live sends extracted text to OpenAI with shared model settings and daily quota. Use synthetic data only.
- Fixed extraction expects one English or French label per line. Use YYYY-MM-DD or DD/MM/YYYY, MAD, EUR or USD, and nonnegative amounts with up to two decimals. Subtotal plus tax must equal total exactly.
- Limits are 24,000 characters, 5 MiB, 10 PDF pages and a 12-second PDF timeout. Image-only and encrypted PDFs are unsupported. Only structured fields, validation outcomes, review details and a text fingerprint persist. Identical normalized text deduplicates per owner and mode. Layout changes can produce a new record.
- Decisions are final. Approved invoices export as quoted UTF-8 CSV with formula protection. No ERP sync or payment occurs.
- Run **node workflows/verify-invoices.cjs** from the root with local services and CHROMIUM_PATH configured to verify signed-in behavior.

## Knowledge AI

[Sign in](http://127.0.0.1:3000/login) and open [Knowledge AI](http://127.0.0.1:3000/knowledge). Choose Returns and refunds, index it and use the suggested question. Expand the numbered citation to inspect the original text. Index the two other policies, then ask about the weather to try abstention. Delete a document to remove its chunks. Use only synthetic or authorized text.

### Reproduce the local setup

1. Start the [local stack](workflows/README.md) and apply pending migrations from the root with **npx supabase migration up --local**. The fifth migration enables pgvector in the extensions schema. The app requires the server secret for atomic writes. Queries and deletion use the authenticated session with RLS.
2. Using Python 3.12, run **python web/scripts/setup_knowledge.py** from the root. The helper installs local dependencies and verifies the pinned [MiniLM ONNX files](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9) in ignored web/.knowledge. Set KNOWLEDGE_PYTHON in web/.env.local to that interpreter or use the existing PDF_PYTHON. PDF extraction also requires the Document AI setup.
3. Restart Next. Signed-in LOCAL mode embeds on the host. After setup no external inference service is needed. No Supabase configuration selects a separate browser-only FIXTURE with keyword search. Service failures surface errors.
4. With CHROMIUM_PATH configured and the app on port 3000, run **node workflows/verify-knowledge.cjs** from the root. It creates and removes a temporary test owner and checks access against the existing local demo account.

### Retrieval and answers

Plain text, Markdown and digital PDFs are accepted. Limit 24,000 characters per source and 400 per question. PDF size and page limits match Document AI. Text and embeddings persist in Supabase. The original file is discarded. Identical normalized text deduplicates per owner. The list shows the latest 100 documents.

Passages use up to 680 characters with 80-character overlap. The title provides context for the [384-dimensional MiniLM encoder](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2). Mean pooling and normalization are local. Dense passages over 256 tokens including the title require shorter input. Keep the model revision fixed. Changing it requires a matching migration and re-embedding the library.

The SQL function returns four nearest owner-visible passages by exact cosine distance. A long shared term in both title and passage can add 0.08 for selection. The score floor is 0.48 and at most two close matches are quoted. The displayed score is raw cosine similarity. Answers are verbatim extracts with document and passage references. No generative model writes answers. Check the citation before relying on the excerpt.

## Voice AI — simulated text receptionist

Open [Voice AI](http://127.0.0.1:3000/voice). Start a text session in English or French. For English, enter **Demo A**, **website**, **1**, and finally **CONFIRM**. For French, enter **Demo B**, **automatisation**, **2**, then **CONFIRMER**. The alias and purpose are allowlisted; FAQ returns fixed fictional service information. Stop before confirmation to discard the draft. BACK/RETOUR changes a proposed slot.

- SIMULATED means no microphone, speech model, audio session, external appointment, or provider call. The three dates are fixed fictional scenario data, not real availability. Browser history is stored locally; with configured Supabase the app requires sign-in and migration `202612260007_voice.sql`. Each owner's slot is unique; an explicitly confirmed request is validated on the server and a duplicate returns 409. No transcripts are persisted.
- From the root, apply pending migrations to your existing local stack with `npx supabase migration up --local`. Restart the app, sign in, and run `node workflows/verify-voice.cjs` for invalid request, concurrent conflict, owner isolation and direct write denial checks. It creates and removes a temporary test owner. It never calls an external voice service.
- Live ElevenLabs remains deferred. When explicitly approved, create a **private** agent with authentication and domain restrictions; configure the fictional FAQ, English/French and minimal retention. Keep the restricted API key and the agent ID in ignored server configuration. See [agent authentication](https://elevenlabs.io/docs/eleven-agents/customization/authentication) and [React SDK](https://elevenlabs.io/docs/eleven-agents/libraries/react). A future authenticated, rate-limited server endpoint must issue the official temporary credential; only start the microphone on a user click, handle permission denial, and expose stop. Register a client tool that proposes a permitted demo slot for a separate explicit confirmation, then uses the authenticated booking API; never trust the model alone to approve. Verify provider privacy settings, session access and spending limits before running a real session. These are next implementation steps, not a working voice integration.
## Checks

```sh
cd web
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

When using an already installed Chromium executable, set the `CHROMIUM_PATH` environment variable to its verified path before running E2E checks. E2E fixtures explicitly disable Supabase and an available port 3107. Results from the initial build are in `docs/test-results.md`.

## Project structure
- `AGENTS.md`: Codex instructions.
- `CLAUDE.md`: optional compatible Claude instructions.
- `NexaFlow_AI_48h_Blueprint.md`: detailed plan, contracts, module prompts.
- `STATUS.md`: current implementation and next steps.
- `web/`: Next.js app and tests.
- `supabase/migrations/`: database schema and Sales quota.
- `compose.yaml`: pinned local n8n service.
- `docs/`: test results and current limitations.

## Safety and scope
Use fictional data only. The fixture workflow never fetches websites, uses a real AI model, sends a message or makes a payment. Browser storage does not provide access controls; it may be cleared. Database mode requires explicit setup and test users. The local daily storage cap and server precheck are not production-grade spending controls. Live Sales uses a separate database reservation. Workflow callbacks verify a separate secret, job ownership and branch.

