# NexaFlow AI | Portfolio briefing

**My 20-second introduction**

I built NexaFlow to show how a small team can turn everyday requests into work people can review. For example, when a customer reports that checkout is down, the system flags the incident, drafts a reply and puts it ahead of routine questions. A person decides what happens next.

## Six ways to use it

| Team | Example to try | What the system does | Human decision |
|---|---|---|---|
| Sales | A manufacturer has no mobile quote form | Rules score the opportunity using the supplied observations. A local model drafts French outreach. | Check the evidence, edit and approve or reject. A score of 60 is a priority signal, never a purchase probability. |
| Support | Compare a parcel question with a checkout outage | Classifies urgency, highlights evidence and drafts a reply. Safety rules escalate critical cases. | Decide how to handle the incident and review the reply. |
| Accounting | Paste an invoice or use a text PDF | Extracts fields and checks totals. Scanned images need separate OCR. | Correct the fields and approve before exporting CSV. |
| Internal teams | Ask about a policy in an indexed document | MiniLM converts passages into vectors. Supabase pgvector finds related passages and returns quoted evidence with citations. | Open the source and verify the answer. |
| Payment operations | Investigate a simulated transaction failure | Rules classify severity and a local model ranks troubleshooting checks by relevance. | Investigate the suggested checks. No funds move. |
| Reception | Request an appointment in English or French | A simulated conversation checks availability and asks for confirmation. | Confirm a simulated slot. This is a text demo without phone calls or external bookings. |

## Where the AI ends and automation begins

Ollama runs Qwen locally for drafting and invoice extraction. NexaFlow validates the results. Supabase handles sign-in, saved records and access by owner. n8n coordinates four workflows. The dashboard and history let a person return to saved work. **Fixture** means a prepared or rule-based demonstration. A live failure is shown as a failure.

### 1. [Support triage](../workflows/01-support-triage.json)

**Receive** accepts an authenticated job reference. **Process** asks NexaFlow to load the ticket, run analysis and validate the reply. **Escalation required** checks the resulting decision. **Review** flags escalated tickets. **Normal** queues routine drafts. **Failure** reports processing errors. Neither success path sends a message.

### 2. [Sales qualification](../workflows/02-sales-qualification.json)

**Receive** accepts a job reference. **Process** requests the score and draft from NexaFlow. **Score at least 70** separates stronger opportunities. **Review** marks them for priority attention. **Normal** keeps lower scores available for review. **Failure** records a processing problem. No outreach goes out automatically.

### 3. [Review brief](../workflows/03-review-brief.json)

On Overview, choose **Check priorities**. **Receive** gets counts for your current mode. The priority node recommends escalations first, then sales drafts, then routine support. An empty queue offers a practice example. The link opens the relevant section.

### 4. [Recovery guide](../workflows/04-recovery.json)

The same button checks failures. **Receive** gets two counts. The decision node distinguishes failures across both modules from a problem affecting only one. It suggests checking shared services, sales limits or ticket details. These are clues, not a confirmed diagnosis. It never retries work automatically.

## One-minute presentation

1. Run the checkout outage in Support. Point out the evidence and leave it pending.
2. Open Overview and check priorities. Explain why this case comes first.
3. Show a sales draft and explain why the score and the writing use different techniques.
4. Close with an invoice approval or a cited policy answer. Explain what a human verifies before acting.

[Watch the narrated demo](NexaFlow-AI.mp4) · [Set up the workflows](../workflows/README.md)
