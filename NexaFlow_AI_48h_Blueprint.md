# NexaFlow AI
## AI Automation Portfolio — Claude Code implementation blueprint

**Owner:** Nohayla Najay | **Goal:** portfolio and interview-ready AI automation projects  
**Time box:** 48 calendar hours, roughly 20–24 focused development hours  
**Deliverable:** one working full-stack application with six independently demonstrable modules, real integrations where configured, tested fixtures, reusable workflows, and transparent limitations.

> This is an implementation brief, not a completed codebase. The estimates are ambitious. A convincing, tested four-module release is better than six fake demos. Build the core four first (Sales, Support, Documents, Knowledge); finish Payments and Voice if the required services cooperate.

---

## 1. Start here (10 minutes)

Save this file and the companion `CLAUDE.md` in a new blank directory named `nexaflow-ai`. Claude Code reads repository guidance from `CLAUDE.md`; the blueprint contains the detailed tasks. A coding agent should work inside the directory instead of installing everything globally or overwriting another project.

On Windows, use **one** environment consistently. WSL 2 with Git, Node and Docker Desktop integration is recommended for this project; native PowerShell plus Docker Desktop is also a reasonable choice if already configured.

Check the tools in your chosen terminal:

```sh
git --version
node --version
npm --version
docker --version
docker compose version
claude --version
python --version
```

Python is optional for the first three phases. On WSL, the executable might be `python3`. Use a current supported Node LTS release compatible with the Next.js version you select. The current App Router installation guide lists Node 20.9 as its minimum; use a supported LTS rather than intentionally installing an old minimum. If you do not have Claude Code installed, use the official Windows/WSL setup guide in §15.

Create the folder and copy both downloaded Markdown files into it before launching Claude:

```sh
mkdir nexaflow-ai
cd nexaflow-ai
git init
# Copy CLAUDE.md and NexaFlow_AI_48h_Blueprint.md here.
claude
```

### Paste this exact prompt into Claude Code first

```text
Read CLAUDE.md and NexaFlow_AI_48h_Blueprint.md in this repository completely.
You are my senior full-stack and AI automation pair programmer. We are building
NexaFlow AI as a portfolio-grade 48-hour MVP, not a fictional demo or a production
enterprise platform.

First inspect the actual local environment and repository. Check Node, npm,
Git, Docker Compose, and Claude's available permissions. Never expose keys.
Create STATUS.md with the phase plan, prerequisites, assumptions and exact
commands. If the directory is otherwise empty, initialize the Next.js TypeScript
application under web/ (do not overwrite the two briefs). Use the current
compatible stable package versions and lockfile, read their installed docs,
and select the minimal dependencies. Then implement Phase 0 only: shared app
shell, typed module contracts, auth/persistence setup, fixtures, run tracking,
env template, and a working dashboard.

Use fixture mode until credentials are configured; clearly label fixtures and
do not imply any live provider has been tested. Do not provision paid resources,
contact real prospects, send messages, process real payments, or deploy without
my approval. Tell me exactly which accounts and values I need to configure
locally without asking me to paste secrets into chat.

Run lint, typecheck, tests, and build. Fix any errors, write the setup steps,
update STATUS.md, and report the actual result and blockers. Stop at the Phase 0
checkpoint. I will then ask you to continue phase by phase.
```

Do not have multiple coding agents edit the same files simultaneously. If using Codex as a second reviewer, give it the committed repository and ask for review/test suggestions or assign an isolated branch.

---

## 2. What you need to prepare

| Item | Required when | What to do |
|---|---|---|
| Claude Code access | Now | Sign into your Claude account or configure your approved Anthropic API access locally. Check your usage allowance. |
| Git + GitHub | Now / before sharing | Install Git; create a private repository initially. Publish after reviewing secrets and synthetic data. |
| Node.js LTS + npm | Now | Install from nodejs.org and verify versions. npm is sufficient; don't mix package managers. |
| Docker Desktop / Docker Engine + Compose | Phase 2 | Needed to run n8n locally. On Windows make sure WSL integration is active if working in WSL. |
| Supabase account/project | Phase 0 | Create one development project, copy project URL and publishable key; add server secret only if internal callbacks require it. Configure Auth and pgvector migrations. |
| OpenAI API project + API key | Phase 1 live mode | Create a dedicated project key locally; enable API billing if needed and set available usage controls. Claude access and a ChatGPT subscription do not automatically mean an OpenAI API key is funded. |
| ElevenLabs account + private agent | Phase 6 live mode | Create a conversational agent and configure browser access; obtain its agent ID and restricted API key. Check plan/voice usage before testing. |
| Python 3 + virtual environment | Phase 3, optional | Used for a small PDF text-extraction service if choosing the Python path. |
| Hosting account/VPS | After local tests | Optional: public marketing/fixture preview or authenticated live deployment. Avoid purchasing a VPS until necessary. |

Installers/accounts: [Claude Code](https://code.claude.com/docs/en/setup), [Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org/), [Docker](https://www.docker.com/products/docker-desktop/), [GitHub](https://github.com/), [Supabase](https://supabase.com/), [OpenAI API](https://platform.openai.com/), [ElevenLabs](https://elevenlabs.io/).

### Low-cost rules
- Local n8n, one database, a single AI provider interface, short inputs and test cases. No requirement for n8n Cloud, Twilio, Gmail, paid scraping, real ERP, online payment credentials, or a purchased domain.
- Start in fixture mode without live provider calls. When ready, agree to a small test allowance (e.g. a few dollars as your own spending target, not a pricing guarantee). Run ten controlled real examples, review usage, then expand.
- Implement app-side limits: per-user daily run quota, max input/output, limited retry, bounded embeddings and no repeated charges for unchanged content. Provider dashboard alerts or budgets may not be reliable hard spending caps.
- Audit all current plan restrictions and pricing before enabling services. Time-box provider setup to 30 minutes; if blocked, finish the relevant fixture path and label the unverified integration.

---

## 3. Product, audience and technology

**Product:** NexaFlow AI — Intelligent Business Automation.  
**Audience:** recruiters (AI automation/full-stack/integration roles), hiring managers and prospective SME clients.  
**User experience:** workspace navigation, operational tables, functional forms, editable AI drafts, workflow outcomes, run logs, and an audit trail.

### Six modules
1. Sales AI — qualify B2B leads and create outreach drafts using sourced inputs.
2. Support AI — classify support requests and draft/escalate responses.
3. Document AI — extract and validate invoice information, review and export.
4. Knowledge AI — retrieve indexed documents and answer with citations.
5. Payment AI — monitor synthetic transaction incidents and produce safe diagnostics.
6. Voice AI — web receptionist, intake and demo booking with explicit confirmation.

### Shared stack
- **UI/API:** Next.js App Router + TypeScript, Tailwind, reusable components, Zod validation. One frontend and backend application.
- **Persistence:** Supabase Postgres, Auth, private Storage if original files are retained, pgvector extension for embeddings.
- **AI:** OpenAI SDK on server; structured outputs with schema validation; environment-configured small compatible chat model and embedding model. No dependence on a specific model name until the account confirms access.
- **Workflow engine:** n8n running in Docker, export JSON workflow definitions; actual verified workflows, not decorative flow diagrams.
- **Voice:** ElevenLabs browser SDK and private agent authentication (signed session/token according to current SDK documentation); no phone service.
- **Optional extraction:** Python/FastAPI + pypdf for digital PDFs; no OCR guarantee for scanned documents.
- **Quality:** ESLint, TypeScript, Vitest or equivalent unit tests; Playwright for critical UI paths; deterministic fixtures. Git history and README.

Only add Python, a chart library, a UI component library, or a queue dependency if it solves a concrete need. No microservices, Redis, multi-tenant RBAC, LangChain or Kubernetes in the initial release. RAG can be implemented directly with embeddings, SQL, and a concise prompt.

### Architecture

```mermaid
flowchart LR
    U[Authenticated browser] --> W[Next.js UI + route handlers]
    W --> DB[(Supabase Auth + Postgres)]
    DB --- V[(pgvector)]
    W --> O[OpenAI structured outputs + embeddings]
    W --> N[n8n: authenticated webhook]
    N --> P[Internal Next.js processing endpoints]
    P --> O
    P --> DB
    W -. optional .-> X[Python PDF text extraction]
    W --> S[Server-issued voice session]
    S --> E[Private ElevenLabs agent]
    E --> C[Browser client tool, confirmed demo booking]
    C --> W
```

**Data flow:** a user submits a validated input; app creates an owner-scoped run with a stable idempotency key; direct path or n8n dispatch executes the module; result is validated and saved; user sees state, evidence and next step. Review actions are explicit. All external provider calls are server-only except the short-lived voice session.

### Local versus hosted
Local first: app `localhost:3000`, n8n editor `localhost:5678`, optional PDF service bound to localhost. If n8n runs in Docker and Next runs on the host, configure the callback base URL to reach the host (e.g. Docker Desktop's `host.docker.internal`; on Linux configure the equivalent explicitly). If every service runs in Docker, use Compose service DNS names. Test connectivity before wiring workflows. Do not make databases or n8n editor public by default.

---

## 4. Suggested repository structure

```text
nexaflow-ai/
  CLAUDE.md
  NexaFlow_AI_48h_Blueprint.md
  README.md
  STATUS.md
  .gitignore
  .env.example                 # compose/service settings; no secrets
  compose.yaml                 # n8n; optional Python service profile
  web/
    package.json
    package-lock.json
    .env.example
    src/
      app/
        (public)/page.tsx       # landing + honest status
        (auth)/login/page.tsx
        (workspace)/layout.tsx
        (workspace)/dashboard/page.tsx
        (workspace)/sales/page.tsx
        (workspace)/support/page.tsx
        (workspace)/documents/page.tsx
        (workspace)/knowledge/page.tsx
        (workspace)/payments/page.tsx
        (workspace)/voice/page.tsx
        (workspace)/runs/page.tsx
        api/
          runs/route.ts
          runs/[id]/route.ts
          runs/[id]/review/route.ts
          internal/process/route.ts
          internal/complete/route.ts
          voice/session/route.ts
          voice/bookings/route.ts
          health/route.ts
      components/
        layout/                # responsive navigation, topbar
        ui/                    # cards, inputs, tables, status
        automation/            # RunForm, ResultPanel, Evidence, RunTimeline
      features/
        sales/                 # schema, prompt, processing, tests
        support/
        documents/
        knowledge/
        payments/
        voice/
      lib/
        auth/
        db/
        ai/                    # provider, live/fixture, parse, errors, usage
        workflow/              # dispatcher, contracts, callback auth
        security/              # input limits, redaction, validation
        logging/
    tests/
      fixtures/
      e2e/
  supabase/
    migrations/
    seed.sql
  workflows/
    01-support-triage.json
    02-sales-qualification.json
    README.md
    03-document-review.json    # optional stretch
    04-payment-incident.json   # optional stretch
  services/
    pdf/                       # only if Phase 3 selects this
      app.py
      requirements.txt
      tests/
      Dockerfile
  docs/
    architecture.md
    setup.md
    demo-script.md
    test-results.md
    limitations.md
  examples/
    leads.csv
    tickets.json
    invoices/
    knowledge/
    payment-events.json
```

This is a suggested layout; Claude should adapt the exact Next-generated structure without repeatedly rewriting it. Keep one package manager and one lockfile per dependency environment.

---

## 5. Environment variables and secrets

Create ignored `web/.env.local` from `web/.env.example`. Root `.env` is for Docker Compose; it is also ignored. Do not copy actual secrets to documentation, GitHub, screenshots, or prompts.

Proposed app settings (Claude may rename only with consistent docs):

```dotenv
# Public values; intentionally safe for a browser
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

# Server only: minimal privileged key for the callback processor if needed
SUPABASE_SECRET_KEY=

# AI provider
AI_MODE=fixture
OPENAI_API_KEY=
OPENAI_CHAT_MODEL=
OPENAI_EMBEDDING_MODEL=
EMBEDDING_DIMENSIONS=
MAX_AI_RUNS_PER_USER_PER_DAY=20

# Workflow mode and endpoints
WORKFLOW_MODE=direct
N8N_WEBHOOK_BASE_URL=http://localhost:5678/webhook
N8N_WEBHOOK_SECRET=
INTERNAL_WORKFLOW_SECRET=

# Voice server only
ELEVENLABS_API_KEY=
ELEVENLABS_AGENT_ID=

# optional Python PDF extraction
PDF_SERVICE_URL=
```

Compose environment should additionally have n8n's persistent encryption key, local account and persistent volume configuration; follow the installed n8n documentation. Use random independently generated secrets, not example strings or one reused secret. n8n credential entries hold its webhook/header credentials. Never add real values to exported workflow JSON.

Modes are independent: AI outputs may be `LIVE` or `FIXTURE`; orchestration is `N8N` or `DIRECT`; transaction/booking data is `SYNTHETIC` or `SIMULATED`. Expose these facts together, not a vague badge. Missing keys in live mode returns a configuration error; never silently swap to a fixture.

---

## 6. Database model and API contracts

Use UUID keys and UTC timestamps. Make migrations reproducible. Every user entity has `user_id` and ownership rules (or an equivalent constrained parent relationship); add owner indexes and foreign keys. Enable RLS on exposed tables, explicitly scope policies to authenticated owners, and review grants. Keep privileged writes accessible only to verified server actions. Use a second test account to confirm isolation. Private files require owner-scoped storage policies; preferably omit persisted originals initially.

| Table | Core columns and purpose |
|---|---|
| profiles | user_id PK references auth.users; display_name, created_at |
| automation_runs | id; user_id; module; status; input_json (sanitized, capped); result_json; ai_mode; workflow_mode; data_mode; idempotency_key; error_code; duration_ms; created_at; started_at; finished_at; unique(user_id,module,idempotency_key) |
| run_events | id; user_id; run_id; event_type; message (redacted); created_at; index(run_id,created_at) |
| run_reviews | id; user_id; run_id; decision; edited_result_json; reviewed_at; unique(run_id) for one final decision |
| leads | id; user_id; company; website_url; sector; city; source_text; score; status; last_run_id; created_at |
| tickets | id; user_id; subject; body (synthetic/redacted); category; priority; status; last_run_id |
| invoices | id; user_id; file_hash; supplier; invoice_number; invoice_date; currency; subtotal_minor; tax_minor; total_minor; extraction_json; validation_status; last_run_id; unique(user_id,file_hash) |
| knowledge_documents | id; user_id; title; doc_hash; source_ref; ingest_status; created_at; unique(user_id,doc_hash) |
| knowledge_chunks | id; user_id; document_id; chunk_index; text; page_number (nullable); embedding; embedding_model; unique(document_id,chunk_index) |
| payment_incidents | id; user_id; external_event_id; event_type; severity; incident_status; sanitized_event; last_run_id; unique(user_id,external_event_id) |
| demo_bookings | id; user_id; contact_alias; purpose; starts_at; status; source; unique(user_id,starts_at) to avoid overlapping demo slots |

Money is stored as integer minor units. For MVP support currencies with a known configured minor-unit exponent; reject unsupported currencies rather than guessing. Null is preferable to fabricated fields. Use a vector dimension consistent with the selected embedding model; verify dimensions before applying migration. Do not mix vectors from different model/dimension configurations; reindex if changed. A `match_knowledge_chunks` invoker-security RPC filters by the authenticated owner and returns only matching document/chunk refs plus similarities. For privately invoked internal processing, derive owner from verified run record, never from user-supplied owner IDs.

### Common run state machine
`queued → running → succeeded | needs_review | failed`  
`needs_review → approved | rejected` (a review decision stores locally; it does not send or buy anything).  
Prevent invalid transitions. Retry creates a new attempt linked to the original run or a documented safe retry with idempotency retained. Record durations/errors, and avoid rerunning if already finalized. Mark stale queued/running jobs failed or surface an explicit retry state; do not leave infinite spinners.

### API
- `POST /api/runs`: authenticated, accepts module-specific validated JSON input + idempotency key, creates run, dispatches selected mode; returns `{runId,status}` (202 if in progress).
- `GET /api/runs/[id]`: authenticated, owner-scoped status/result/timeline; 404 for inaccessible IDs. Client polling stops at final states or a deadline.
- `POST /api/runs/[id]/review`: owner-only; validate decision and any permitted edits. No external side effects.
- `POST /api/internal/process`: internal secret, accepts only runId. Load run owner + module from DB, atomically claim queued run, call the module processor, validate result, persist provisional outcome, return sanitized flags; never trust n8n to supply an owner or arbitrary prompt.
- `POST /api/internal/complete`: internal secret; accepts runId and outcome metadata; enforce status transition and recompute/verify policy from stored validated result. Permit a redacted failure code. Idempotent.
- `POST /api/voice/session`: authenticated; request short-lived private-agent session credentials server-side. Rate limit; no public API key.
- `POST /api/voice/bookings`: authenticated; client tool must confirm explicit requested slot before persistence. Validate availability and duplicate slot conflicts. Only simulated local booking.
- `GET /api/health`: non-sensitive application version and coarse configuration status; no keys, raw internal details, private data or provider responses.

All module input/result types use Zod, with size and enum constraints. Pass prompts and external text separately; model output is untrusted. A valid JSON schema is not sufficient proof of business correctness. Catch provider refusals, truncated outputs, timeouts and rate limits; avoid automatically repeating uncertain external actions.

---

## 7. Module build specifications and Claude prompts

### Phase 0 — Shared foundations (3 hours)
**Scope:** landing, login (Supabase Auth), dashboard and sidebar; six module routes; shared run form/result/timeline/status; fixtures and persistence. Use a clean, original B2B dashboard design: light canvas, slate navigation, restrained indigo accents, accessible contrast, responsive layout. Each page supports its own meaningful interaction, not a collection of fake cards.

**Build order:** scaffold `web/`, env validation and theme; auth and migrations; fixtures; AI provider interface `generateStructured()` and `embed()`; run dispatch and state machine; navigation/run list/empty states; automated tests. Use real auth and DB once Supabase configuration exists; otherwise block honest DB-backed operations rather than claiming persistence. Seed examples per user without fixed credentials. README and STATUS.md must record exact setup commands for chosen versions.

**Gate:** authenticated user can load workspace, submit a fixture run, view persisted result after refresh (real Supabase only), receive understandable validation errors; no cross-account run access. Build/lint/typecheck/tests pass or limitations documented. All remaining module routes can show "Not implemented yet"; never display them as completed.

### Phase 1 — Sales AI (2.5 hours)
**Business case:** your own Moroccan B2B website redesign prospecting: qualify an HVAC, construction, engineering or electrical business.

**MVP inputs:** company, sector, location, website URL, pasted public website excerpts/observations, service focus. Optional CSV import of known company rows with a maximum of 20; no broad scraping. Website URL is evidence metadata, not a promise the site was fetched. A live web fetcher is out of scope unless explicitly allowlisted and protected against SSRF, redirects and private network access.

**Processing:** AI extracts opportunities and references supplied evidence, separates verified observations from inference and unknowns, drafts one concise French email and one LinkedIn draft. Deterministic score: sector fit 0–25 + evidence-backed need 0–35 + decision-maker/contact completeness 0–20 + project fit 0–20. Missing evidence reduces score. Never invent a decision-maker, email address, website weakness or budget. Suggested output includes:
- lead_summary, observations[{claim,evidence_ref,certainty}], suggested_services, next_action
- score_breakdown (bounded integers), score total computed in code
- email_subject, email_draft, linkedin_draft, unknowns[]
- review required; drafts editable and locally approved, never automatically sent.

**UI:** lead table, qualification form, score explanation, evidence and editable draft panel; run log. Seed three fictional B2B companies with source excerpts explicitly labeled synthetic.

**Acceptance:** score respects bounds and deterministic sum; no invented contact for missing data; same idempotency key produces no duplicate run; reviewer edits draft and approves without sending; live API test (if keyed) generates schema-valid output; n8n export added after Phase 2.

```text
Implement Sales AI according to Phase 1 of the blueprint. Reuse the app shell,
run state machine, database ownership checks and provider interface. Make the
evidence references and deterministic score breakdown genuinely meaningful.
Start with pasted observations, not automatic web scraping. Implement reviewable
French drafts but no outbound integration. Include three synthetic B2B examples,
empty/error states and tests for missing evidence, score bounds, duplicate runs,
and review. Run checks, update STATUS.md, and stop at the checkpoint.
```

### Phase 2 — Support AI + n8n (3 hours)
**Business case:** support team receives technical tickets and must prioritize without delaying urgent incidents.

**Input:** subject and message; optional customer category; synthetic technical tickets e.g. broken checkout, delivery issue, password reset. Do not ingest real mailboxes.
**Output:** category (technical, billing, account, general), priority (low/normal/high/urgent), summary, reasoning with evidence snippets, draft reply, escalation_reason or null, next_action. Deterministic high-risk rules override model (e.g. account compromise, payment exposure, outage); never request passwords, OTPs, or card numbers.
**UI:** inbox with priority filters, detail and edit draft, escalation status, run history. Draft and review state only; no messages sent.
**Automation:** start n8n and export two runnable workflows (Support and Sales). Use authenticated production webhook routes, a normal path and a review/escalation branch; detailed contract in §8. Include execution screenshots or documented verification only after real runs.

**Acceptance:** urgent fixture escalates; normal request produces a draft; an invalid model output fails safely; n8n real execution records triggered run, persists output and branch, returns result to UI; duplicate trigger creates no duplicate ticket.

```text
Implement Phase 2: Support AI, including deterministic escalation tests
and a real n8n end-to-end integration for Support and Sales. Create compose.yaml,
persistent n8n volume, documented secret credential placeholders, and importable
workflow JSON. Verify network connectivity before callbacks. Do not expose n8n
or connect Gmail. Demonstrate one successful and one review/escalation run with
history and clearly distinguish DIRECT versus N8N execution. If Docker/n8n is
unavailable, implement the direct path, export the workflow only when valid,
and explicitly mark its end-to-end test as pending. Update STATUS.md and stop.
```

### Phase 3 — Document AI (3 hours)
**Business case:** reduce manual entry of supplier invoices before ERP review.

**Input:** extractable digital PDF (max 5 MB and 10 pages) or pasted text. Optionally allow a small synthetic invoice PDF. Implement actual text extraction (a maintained Node PDF parser or Python `pypdf` service). Validate file signature/type and reject non-PDFs; limit text length; no external URL fetching. A scanned image-only PDF returns "OCR not supported in this MVP" unless OCR is implemented and tested.
**Output:** supplier, invoice number/date, currency, subtotal, tax, total, optional line items and evidence snippets, missing_fields[], validation_errors[]. All uncertain values can be null. Store monetary amounts as validated minor units; verify subtotal + tax = total (with explicit rounding/tolerance rule), invoice date/currency, duplication via hash; do not invent values.
**UI:** upload or paste, extracted fields in editable form, reconciliation messages, duplicate detector and review. Export approved CSV with formula-injection protection. This is an ERP-ready export, not an Odoo sync.
**Optional Python:** FastAPI endpoint `POST /extract` with bounded multipart upload, pypdf extraction returning page-indexed text; no disk persistence by default; restrict to private network, validate inputs/timeouts and document dependency install. If selected, Python tests cover malformed/empty PDF. Keep paste path even when service unavailable.

**Acceptance:** known invoice extraction matches expected fields; inconsistent totals require review; duplicate invoice hash detected; malformed/empty file gets helpful failure; exported CSV accurate and formula-safe. Test at least five synthetic invoices including missing totals, invalid currency and duplicate.

```text
Implement Document AI. Favor actual extractable PDF support plus a pasted-text
fallback. Evaluate whether Python/FastAPI/pypdf is practical; choose and document
one extraction path. Use structured outputs, deterministic monetary validation,
duplicate hashes, human correction and CSV export after approval. Never claim OCR
or ERP synchronization until implemented. Add synthetic invoices, tests and
error paths; run all checks and update STATUS.md.
```

### Phase 4 — Knowledge AI (3 hours)
**Business case:** answer employee questions about internal procedures using cited source documents.

**Input:** upload text/Markdown or extractable PDF using the Phase 3 extraction helper; max 5 MB or explicit text cap. Synthetic policies (refunds, support escalation, installation procedure). Hash and deduplicate.
**Index:** split text into chunks with stable chunk IDs, e.g. 500–800 tokens or bounded characters with overlap; store original page metadata where available. Generate real embeddings for LIVE mode, persist vectors in pgvector; query with top-k similarity and threshold calibrated on fixture/eval corpus. FIXTURE retrieval must be clearly marked: deterministic keyword search or fixture embeddings, not advertised as semantic retrieval.
**Answer:** query embedding → owner-scoped retrieval → LLM using only retrieved excerpts → structured answer, citations referencing actual returned chunk IDs, insufficient_evidence flag. Validate references against retrieved chunks and show source title, page (when known), excerpt and chunk ID. Reject invented citations. If not enough evidence, abstain. Documents may contain prompt injection; treat as evidence not instructions.
**UI:** document library, indexing status, question box, answer and clickable/source-expandable citations. Delete/reindex control only if safe.
**Acceptance:** load three synthetic docs, answer known question with correct citation, abstain on unrelated question, ignore embedded malicious instruction, prevent cross-account retrieval, detect duplicate documents, verify live pgvector retrieval when credentials exist.

```text
Implement Knowledge AI with actual ingestion, embeddings, pgvector retrieval and
source-grounded answers. Verify embedding model/dimensions before migration and
scope retrieval to the authenticated owner. The model may use only retrieved
evidence; reject nonexistent citations and abstain without sufficient evidence.
Create synthetic policy docs, an index status UI, source panel and eval cases.
If credentials are absent, use clearly labeled deterministic fixture retrieval,
not simulated embeddings presented as live RAG. Test cross-account isolation.
Update STATUS.md and stop.
```

### Phase 5 — Payment AI (2 hours)
**Business case:** showcase the payment-integration troubleshooting experience relevant to fintech and CMI-like roles without using a real gateway.

**Input:** simulated transaction event (event_id, timestamp, masked reference not derived from a real card, merchant_alias, amount_minor, currency, event_type, error_category, optional redacted diagnostic text). Use synthetic categories: timeout, 3DS authentication failure, declined, duplicate callback, invalid test signature, success.
**Processing:** accept only allowlisted fields; reject raw PAN/CVV/OTP or other real payment credentials. Deduplicate by external event ID. Deterministic category-to-severity rules; AI summarizes and suggests troubleshooting from a small documented runbook. Suggestions are hypotheses, not official CMI procedures or definitive payment diagnoses. Reject claims of automatic recovery; no retries against gateways, refunds, charge attempts or live merchant actions.
**UI:** synthetic events table, severity filters, incident details, diagnostic checklist, review status. Charts derive from actual fixture/live runs, clearly labeled "Synthetic transaction data".
**Acceptance:** repeated callback event dedupes; payment timeout categorized, result includes safe diagnostic steps; unsafe/redacted input rejected; successful event not falsely escalated; no actual gateway call or credentials. Optionally export an n8n workflow after core functionality.

```text
Implement Payment AI with fictional payment events, deterministic incident
severity and AI-assisted troubleshooting drafts. Deduplicate callback events,
validate the allowlist, reject payment credentials and clearly label all
transaction data synthetic. Don't implement money movement, real CMI API calls,
or credential storage. Add a runbook, example events, persisted incidents and
test cases. If time allows export an n8n alert/review workflow with no external
notifications. Run checks and record results.
```

### Phase 6 — Voice AI (2.5 hours)
**Business case:** a remote receptionist for a fictional service company, speaking French or English and collecting appointment requests.

**MVP:** browser microphone with user-controlled start/stop, clearly identify AI receptionist, request microphone permission only on click. Private ElevenLabs agent, server-created short-lived session credential; no raw provider key in browser, no public unrestricted paid agent. Greeting, FAQ from fictional service info, ask purpose and preferred slot; explicitly confirm the chosen slot and alias. The assistant may call a defined client tool that invokes authenticated `/api/voice/bookings`, only after confirmation; app validates seeded demo availability and writes a local simulated booking. No actual Calendar/Facebook/phone integration, no personal data needed beyond fictional alias. Avoid recording/transcript retention by default.
**Fallback:** typed roleplay with deterministic state machine and explicit "simulated text flow, not live voice" marker; save simulated booking. If voice agent access unavailable, this is not a voice integration claim. Make setup instructions for private agent and client tool registration reproducible.
**Acceptance:** user can stop call; successful test in private authenticated browser session if provider configured; confirmed available demo slot persists; no confirmation means no booking; duplicate slot rejected; mic permission denied displays helpful message; voice API key never present in browser bundle.

```text
Implement Phase 6 as an authenticated browser voice receptionist using the
official ElevenLabs React/web SDK for the installed version and a server-issued
private-agent session. Use a fictional company's FAQ and only a simulated local
booking client tool. Require explicit confirmation and validate availability
server-side. No telephony, real calendar, public agent, or raw client-side key.
Add a typed simulation mode that is unmistakably labeled. If account/voice
credentials are unavailable, document the manual setup and leave live tests
pending, rather than claim success. Run checks and update STATUS.md.
```

---

## 8. n8n workflow contract and actual automation

Two core exported workflows are sufficient for the sprint; do them well. Support and Sales may share common processing code, but their workflow JSON should be separately importable and show actual distinct decisions.

```text
Authenticated Webhook (POST)
  → validate runId format / route module check
  → Respond accepted (or short synchronous response for dev)
  → HTTP Request: internal/process with service secret, runId
  → IF review/escalation flag
      → HTTP Request: internal/complete (review path)
      → HTTP Request: internal/complete (normal path)
  → Error branch: internal/complete with sanitized failure code, safe state
```

A new run should not be triggered by arbitrary browser input directly against n8n. Next makes a server-to-server request with an authenticated header; n8n credentials authenticate callbacks to the app. Persist run events so the UI reflects actual execution. If n8n acknowledges before execution, poll the run; if the app cannot reach n8n, fail visibly rather than pretending it executed. If completion is interrupted, stale run handling and safe retry are documented. Never accept an arbitrary callback URL from the user.

For local tests: import JSON; bind secrets/credential entries without exporting their values; during development use the displayed test webhook URL and test listening; after verifying, publish/activate workflow and configure the production webhook URL. Run a normal fixture plus one escalation fixture. Review actual n8n execution history and matching DB run IDs. Store a short redacted result in docs/test-results.md. n8n is an orchestrator and brancher; application still enforces authorization and business validation.

Stretch exports: Document review/valid export branch, Payment incident alert branch. No automatic email or webhook to third-party customers.

---

## 9. Design requirements

- Sidebar: Overview, Sales, Support, Documents, Knowledge, Payments, Voice, Runs. Clearly identify unfinished modules.
- Overview: counts computed from actual stored runs and their visible fixture/live/synthetic mode; recent activity; links to real tasks. No decorative fake revenue charts or made-up conversion percentages.
- Each module: concise heading, example input button, form, run action, loading/status feedback, result fields and review controls, clear errors and retries.
- Mobile: sidebar collapses with accessible navigation; tables scroll or collapse cleanly; keyboard focus and labels; no clipped dialogs.
- Use consistent typography, spacing, statuses (success, pending, needs review, failed) and restrained visual hierarchy; prioritize result/evidence.
- Render actual data and empty states. Do not use copied proprietary interface designs.

---

## 10. 48-hour execution schedule

| Focus block | Time | Checkpoint |
|---|---:|---|
| Day 1: Foundation | 3h | Running shell, login, shared DB/run/API, fixture |
| Day 1: Sales | 2.5h | Qualification and draft/review end-to-end |
| Day 1: Support + n8n | 3h | Real two workflows if available |
| Day 1: Documents | 3h | Invoice extraction + validation + export |
| Day 2: Knowledge | 3h | Retrieval + citations + abstention tests |
| Day 2: Payment | 2h | Synthetic monitoring + dedupe and diagnostics |
| Day 2: Voice | 2.5h | Browser agent or explicitly simulated booking |
| Day 2: Hardening and release | 3h | Tests, documentation, demo, GitHub |
| **Total** | **22h** | Plus breaks and setup buffer inside 48 hours |

This is an aggressive time box, not a delivery promise. If behind schedule, reduce features (not tests or truthfulness):
1. Pasted invoice text before optional PDF microservice; label exactly what is supported.
2. Skip CSV import and extra n8n workflows.
3. Release four core modules and run history first.
4. Record a local demo instead of live hosting; use text simulation for voice if blocked.
5. Do not count untested stubs as completed projects.

Start a new Claude session if context becomes unmanageable. On restart, explicitly ask it to re-read `CLAUDE.md`, the blueprint and `STATUS.md`, inspect git diff/status, and resume the next incomplete phase. Do not let it rebuild or refactor a working module without a reason.

---

## 11. Test and security checklist (release gate)

Proposed command contract: Claude must add actual npm scripts in `web/package.json` (lint, typecheck, test, test:e2e, build), document required environment, and run them rather than claiming results. CI can run non-provider fixture tests without secrets.

```sh
# after the application and its scripts exist
cd web
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

| Test | Pass criterion |
|---|---|
| App smoke | Routes render, responsive UX, meaningful input + output |
| Auth | Signed-out private routes blocked; second account cannot read/edit another owner's runs, docs or bookings |
| Secrets | Git and client bundle contain no private keys; callback auth rejects missing/wrong secret |
| Run state | Duplicate submissions deduped; failed/stale state and retry visible; invalid review transition rejected |
| Sales | Score valid; unknown facts not invented; draft not sent |
| Support | Urgent case escalated; invalid AI response handled; no real message |
| Documents | Correct amounts, mismatch flagged, duplicate and scanned/malformed inputs handled, safe CSV |
| Knowledge | Relevant retrieval and real citations, abstention, injection resistance, owner isolation |
| Payments | Synthetic-only labels; duplicate callback rejected; real credentials rejected |
| Voice | Explicit confirmation, available slot, conflict and permission-denied state; real voice test separately |
| n8n | At least two imported workflows produce matching persisted runs; callback auth & failure path |
| Cost/error | Oversized input and rate limit rejected; model timeout/refusal produces clear non-success state |

For provider-connected tests, run a small separate set with authorized credentials. Write real results: command, date, passed/failed/skipped, why and provider mode. Never count fixtures as live integration tests. Do a manual review of RLS, authorization, input handling, logs, upload caps, missing keys, dependency warnings, and credential redaction. Public fixture preview should not allow arbitrary paid AI runs.

### Final hardening prompt

```text
Read CLAUDE.md, the blueprint and STATUS.md. Review the current implementation
against every release-gate acceptance criterion. Fix concrete bugs and security
issues, rather than add speculative features. Run lint, typecheck, unit tests,
build and end-to-end fixture tests; run small live integration tests only if
configured and within my agreed allowance. Check RLS with two accounts, run
idempotency, secret handling, actual mode labeling, error UX, workflow callback
authentication, and that no external actions occur without explicit approval.
Generate docs/test-results.md from ACTUAL results (include skipped or failed),
docs/limitations.md and an updated README with setup, architecture and screen
captures/demo directions. Never fabricate metrics or say an integration works
without verification. List blockers and recommend a release scope. Stop before
publishing, charging, or deploying without my permission.
```

---

## 12. Deployment and GitHub

**Recommended for the 48-hour challenge:** local full demonstration with a recorded screen walkthrough; public GitHub repo after sanitizing; optionally deploy a public landing/fixture-only preview. Live private workspace is a separate phase with controlled accounts and quotas.

### Local run guide (after Claude implements configuration)
1. Create Supabase dev project; apply documented migrations and enable required vector extension. Use test account(s), not default shared passwords. Seed fictional data via app or documented SQL.
2. Copy env templates; configure secrets locally and make sure ignored.
3. Run `docker compose up -d n8n` only after compose file exists; import workflows and credential definitions, publish/activate verified routes.
4. From `web/`, run `npm ci` then `npm run dev`; open app and authenticate.
5. Enable LIVE AI only after the key/model/billing/caps are verified. Run the live smoke tests.
6. Configure ElevenLabs only after private agent/client tool setup. Run private voice smoke test.
7. Start optional PDF service using documented command if implemented.

### Hosting options
- **Option A — simplest:** local demo plus public static/project preview with clearly labeled fixture examples. No open paid APIs.
- **Option B — hosted:** Next app on Vercel or equivalent, hosted Supabase, and a separately reachable authenticated hosted n8n service; do not point Vercel at your computer's localhost. A VPS can run app and n8n under TLS with internal service networking and private editor. Optional Python must be separately reachable privately. Verify current hosting limits, timeouts and cost before selecting.
- Protect live endpoints, require authentication, constrain usage, configure allowed callback routes, TLS, environment secret stores, backups and cleanup. Do not deploy while authorization or duplicate-handling tests fail.

### GitHub / README deliverables
- Clean repository with lockfile, migrations, sanitized n8n JSON exports, sample data, environment template, no actual secrets.
- README: problem/solution, screenshots, module matrix with fixture/live/implemented status, architecture diagram, setup instructions, test results, known limitations and demo links if available.
- One short case study per implemented module, including the problem, core workflow, architecture decisions, deterministic rules, human review and observed evaluation; not multiple identical README claims.
- Commit logical phases. Use a release tag once tests pass. Review git changes before first public push.

---

## 13. Portfolio demonstration & CV

Video: record a 90–120 second overview and optional 30–60 second individual demos:
1. Show the workspace and mode labels.
2. Sales: qualify fictional company, inspect evidence, edit/approve a draft.
3. Support: send a synthetic urgent ticket and show real n8n execution (if verified).
4. Documents: upload supported invoice, inspect reconciliation and export approval.
5. Knowledge: ask covered question, inspect citation; ask uncovered question and show abstention.
6. Payments: submit synthetic duplicate/error event; inspect dedupe and diagnostics.
7. Voice: start browser agent and confirm simulated booking if live integration is available; otherwise show explicitly labeled text simulation.
8. End with architecture, test results and GitHub repository.

Collect measured evidence instead of invented gains: number of fixture/live test examples, extraction field accuracy against labeled samples, citation correctness, abstention outcomes, latency per run and model cost only if measured, with sample size and mode. Do not infer real-world commercial impact from a test dataset.

### French CV entry template (USE ONLY AFTER VERIFICATION)

**NexaFlow AI — Plateforme d'automatisation intelligente | Projet personnel**

- Conception et développement d'une plateforme Full Stack d'automatisation de processus métiers avec Next.js, TypeScript et Supabase/PostgreSQL.
- Intégration d'API d'IA et de workflows n8n pour la qualification de prospects, le support client et les processus de validation [limiter aux workflows réellement vérifiés].
- Implémentation de l'extraction de données documentaires et de la validation structurée [si réalisé].
- Développement d'un assistant documentaire RAG avec recherche vectorielle et réponses sourcées [si testé en mode réel].
- Mise en place de l'authentification, de la traçabilité des exécutions, des validations humaines et de tests automatisés [si réalisé].

Add voice/incident simulation as separate bullets only if implemented; describe synthetic payment data and simulated bookings accurately. Use the GitHub link and live demo/test link once published. Avoid claiming enterprise production, live finance experience, actual conversion improvements, or independent client outcomes.

### Interview explanations to practice
- Why one shared app? Reuse auth, database, UI, workflow contracts, validation, logs and tests.
- Why n8n plus application code? Visual orchestration for integrations; deterministic rules, authorization and typed contracts remain in code.
- What is RAG? Retrieve relevant document chunks, generate only from evidence, verify citations and abstain when missing.
- How do you handle hallucinations? Schema validation, source checks, deterministic rules, uncertainty/null, human review.
- How do you secure automation? Server-only secrets, RLS, authenticated webhooks, idempotency, rate limits, no public paid endpoints.
- What remains unfinished? Be precise about provider availability, OCR, real payments/calendars, deployment and test coverage.

---

## 14. Definition of done

A module is portfolio-ready only if it has:
- meaningful functional user input and a non-hardcoded processing path when configured;
- schema validation, stored result, visible status and safe explicit review flow where relevant;
- clearly identified fixture, synthetic or live data/integration modes;
- at least one automated acceptance test and an actual documented manual demo;
- honest limitations and no external real-world side effects.

The core release is ready when the four core modules meet those criteria, the overall app builds, security gates pass, and the README accurately states remaining scope. Aim for all six if time permits. A missing provider can still allow a useful fixture demo, but does not prove the live integration.

---

## 15. Official setup references

Consult current docs for installed versions instead of relying on an old code snippet. The service behavior and integration guidance were checked against official documentation where available when drafting this plan.

- Claude Code installation: https://code.claude.com/docs/en/setup
- Claude Code persistent repository guidance: https://code.claude.com/docs/en/memory
- Next.js App Router install: https://nextjs.org/docs/app/getting-started/installation
- n8n webhook and testing workflow: https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/workflow-development/
- n8n documentation (see deployment/hosting for current Docker instructions): https://docs.n8n.io/
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase pgvector: https://supabase.com/docs/guides/database/extensions/pgvector
- OpenAI Structured Outputs: https://developers.openai.com/api/docs/guides/structured-outputs
- OpenAI API documentation (models, embeddings, authentication): https://developers.openai.com/api/docs/
- ElevenLabs agent platform & SDK/authentication: https://elevenlabs.io/docs/eleven-agents/overview

**Assumptions to confirm:** Windows development environment, ability to sign into the chosen providers, and willingness to use Next.js instead of your familiar Laravel/React split for this sprint. The plan deliberately excludes live customer outreach, real payment traffic, medical/patient data, and direct ERP/Calendar synchronization to achieve an honest, low-risk time-boxed portfolio build.
