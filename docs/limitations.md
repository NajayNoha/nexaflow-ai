# Known limitations
- Sales, Support, Documents, Knowledge and Payment implemented locally. Voice is a simulated text receptionist.
- Deterministic fixture scoring, not live AI or a website audit. Supplied observations are unverified.
- Browser mode uses localStorage; it is not authenticated, shared, encrypted, or suitable for private data.
- Local Supabase Auth, RLS and quota checks passed. Hosted behavior, production abuse controls and recovery from every possible interrupted write are unverified. Failed attempts are separate from completed inbox history.
- n8n runs locally on Docker Desktop. Both flows require the host app on port 3000. No hosted callback or production deployment.
- OpenAI Sales, Support and Documents are tested with mocked responses only. Local MiniLM retrieval is verified. No OCR, payment gateway, calendar, or voice integration is claimed.
- The demo runs locally. No hosted service is included.

- Document AI extracts header fields only. Complex layouts require manual checks. No OCR. The PDF subprocess has a timeout but no separate OS memory sandbox. Use trusted synthetic files. History shows the latest 100 invoices.

- Knowledge uses extractive quotations. The English-oriented model and small calibration corpus can miss paraphrases or surface related passages that do not fully answer a question. Simple instruction-pattern filtering is incomplete. Text is displayed inertly. Exact vector scans and per-request model startup suit small local libraries.

- Payment AI accepts only synthetic events. Local MiniLM ranking was tested with synthetic inputs. No gateway or external escalation exists.
