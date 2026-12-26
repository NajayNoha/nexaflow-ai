# Payment AI simulator runbook

Use only the synthetic scenarios. No gateway, payment credential, live signature verification, retry, refund, funds transfer or notification is involved. This is a training exercise. The checks below are hypotheses, not official provider procedures.

| Example event | Severity | Investigation and review |
| --- | --- | --- |
| Payment timeout | High | Compare response latency with the test deadline and look for a missing callback. The outcome remains unknown. Flag for reconciliation without repeating the payment. |
| 3DS authentication failure | Medium | Check simulated challenge expiry and return-page navigation. Record where the flow stopped. Never request a code. |
| Declined | Low | Compare the demo response mapping and currency. Do not infer an issuer reason. |
| Duplicate callback | Medium | Compare delivery times and acknowledgement latency. Verify a single record per event ID. |
| Invalid test signature | Critical | Compare environment labels and fixture versions. Keep the event isolated. Escalation is the only permitted decision. |
| Success | None | Record the synthetic completion without an incident or review. |

## Walkthrough

Open Payment AI and analyze the default timeout. Select Replay same event to check deduplication. Mark it reviewed, reload and filter for high severity. Choose Invalid test signature and flag it for escalation. Choose Success and confirm there are no review actions.

Changing a selection generates a fresh event ID. New event ID repeats the same scenario as a separate example. Replay preserves the entire input, including the timestamp. Reusing an ID with modified fields is rejected. The duplicate callback scenario describes a delivery incident independently of replaying a saved event.

The simulator generates a masked reference from random letters. It accepts only predefined merchants, event types and signals, MAD/EUR/USD and positive integer minor units. Do not enter real data. Review and escalation are final local records. Checklist ticks are temporary working notes.

## Modes

- FIXTURE uses browser storage with a maximum of 100 events and fixed checklist ordering. Use a separate unconfigured browser demo for this mode.
- LOCAL uses the signed-in Supabase account, migration 202612250006 and the Knowledge MiniLM installation. MiniLM compares the predefined signal to the two scenario checks. It can change only their ordering. The deterministic rule supplies the summary, severity and permitted decisions. Success skips inference. An unavailable model blocks new incident analysis. The table shows the 100 most recent records.
- Both modes are DIRECT and use synthetic transaction data. There is no n8n payment workflow.

After rebuilding the configured app on port 3000, run **node workflows/verify-payments.cjs** from the project root for the full local test. The script creates a temporary local owner and removes it afterward. It needs the existing ignored demo account and an accessible Python model installation.
