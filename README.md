# NexaFlow AI

[Open the phone demo](https://organic-ghostwhite-otter-86.hostingersite.com) · Live synthetic Sales and Support when the host PC is online. Recorded tour available independently.

[AI and automation portfolio note · Six modules and four n8n workflows](docs/AI-and-automation.md)

A local AI workspace that turns customer messages, sales notes and invoices into drafts and records people can check before acting.

[![NexaFlow AI — open the narrated demo](docs/NexaFlow-AI-cover.png)](docs/NexaFlow-AI.mp4)

**[Watch the 77-second demo](docs/NexaFlow-AI.mp4)** · [Download MP4](https://github.com/NajayNoha/nexaflow-ai/raw/refs/heads/main/docs/NexaFlow-AI.mp4) · [English captions](docs/NexaFlow-AI.srt) · [Interactive walkthrough](docs/NexaFlow-demo.zip)

The video shows a local run with fictional data. For a self-paced tour, extract the walkthrough ZIP and open `portfolio-demo.html` alongside its `demo-frames` folder.

## What happens when checkout goes down?

A customer reports that nobody can place orders. **Ollama** runs Qwen3 locally to summarize the ticket and draft a reply. **Next.js** checks the evidence against the customer's words and enforces urgent priority for an outage. **n8n** routes the case to specialist review. An agent can edit the reply and record a decision without sending a message.

[![Support inbox with an urgent checkout outage, evidence and editable reply](docs/demo-frames/support-2.png)](docs/demo-frames/support-2.png)

## Six modules

| Module | Demo outcome | How it works |
| --- | --- | --- |
| [Support](docs/demo-frames/support-2.png) | Escalate a checkout outage | Qwen drafts a reply. Rules enforce priority and n8n routes the ticket. |
| [Sales](docs/demo-frames/sales-2.png) | Prioritize a lead scoring **70/100** | Code scores supplied observations. Qwen drafts outreach. Scores of 70 or higher trigger priority review. |
| [Documents](docs/demo-frames/documents-3.png) | Verify **1,440 MAD** and export a CSV | Ollama extracts fields. Arithmetic checks and approval gate the export. |
| [Knowledge](docs/demo-frames/knowledge-2.png) | Find the **30-day** return window | MiniLM embeds questions. pgvector retrieves matching passages with citations. |
| [Payments](docs/demo-frames/payments-2.png) | Investigate a **synthetic** timeout | Rules classify risk. MiniLM ranks troubleshooting steps. No money moves. |
| [Voice](docs/demo-frames/voice-2.png) | Confirm a fictional appointment | An English or French **text simulation** reserves a demo slot after confirmation. |

| Invoice review | Cited policy answer |
| --- | --- |
| [![Invoice fields and reconciliation](docs/demo-frames/documents-2.png)](docs/demo-frames/documents-2.png) | [![Knowledge search and source citation](docs/demo-frames/knowledge-2.png)](docs/demo-frames/knowledge-2.png) |

## Architecture

```mermaid
flowchart TD
    UI[Next.js dashboard] --> A[Server validation]
    A <-->|Auth and jobs| DB[(Supabase)]
    A -->|Sales or Support job ID| N[n8n webhook]
    N -->|Authenticated callback| P[Next.js job processor]
    P <-->|Structured output| O[Ollama · Qwen3]
    P -->|Score or escalation| D{n8n decision}
    D -->|Review| R[Priority queue]
    D -->|Normal| S[Standard queue]
    R --> H[Human review]
    S --> H
    H -->|Save decision| DB
    A -->|Invoice extraction| O
    A -->|Knowledge and payment checks| M[Local MiniLM]
    M -->|Knowledge vectors| V[(Supabase pgvector)]
```

[Sales](workflows/02-sales-qualification.json) and [Support](workflows/01-support-triage.json) use n8n. Their webhooks receive a job ID. The [review brief](workflows/03-review-brief.json) and [recovery guide](workflows/04-recovery.json) use aggregate counts when a signed-in user checks priorities. The server handles inference and validation. Both branches require human review. Failed requests never silently switch to fixture data.

- **Structured output.** Zod validates fields. Server checks reject invented quotes and unsupported invoice values.
- **Account isolation.** Supabase Auth and row-level security restrict records to their owners. Internal callbacks use separate credentials.
- **Duplicate protection.** Repeated submissions reuse existing records. Database reservations limit daily inference attempts.

[Architecture notes](docs/architecture.md) · [Workflow setup and recovery](workflows/README.md) · [Limitations](docs/limitations.md)

## Run the fixture demo

Use Node.js 22.12+ and npm. A fresh checkout runs without accounts, API keys or model downloads.

```sh
git clone https://github.com/NajayNoha/nexaflow-ai.git
cd nexaflow-ai/web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and select **Sales AI → Load fictional example → Qualify lead**. Review the evidence and edit the draft.

**FIXTURE** uses deterministic rules and browser storage. For the **LIVE local** setup shown in the video, follow the [installation guide](SETUP.md) for Docker, Supabase, n8n, Ollama and MiniLM. No paid API key is required. Use fictional data only.

## Verification

From `web/`, run the following checks.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The [verification log](docs/test-results.md) records **58 default tests**, **12 additional Ollama examples** and **13 browser tests**. With Qwen3 installed and Ollama running, set `TEST_OLLAMA=1` before running `npm test` to include the model examples.

[Setup guide](SETUP.md) · [Database migrations](supabase/migrations) · [Payment runbook](docs/payment-runbook.md) · [Demo runner](workflows/portfolio-demo.cjs)
