# NexaFlow AI architecture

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

## Request lifecycle

1. The server checks the signed-in user and validates the payload. Supabase stores the queued job.
2. The server sends its ID to the Sales or Support webhook. **Receive** accepts the request. **Process** calls the authenticated server endpoint, which claims the matching job.
3. In local live mode, the server requests structured JSON from Ollama. It checks the evidence, computes the score or applies escalation rules, and returns the branch to n8n.
4. The decision node sends the result to **Review** or **Normal**. The completion endpoint checks the branch against the stored result. Processing errors follow the failure path.
5. A person edits and approves or rejects the draft. The application records the decision. No delivery node exists.

## Other paths

Documents call the model directly from the server and require approval before CSV export. Knowledge uses owner-scoped vector retrieval and quotes matching text. Payment diagnostics combine fixed risk rules with local ranking. Voice uses text confirmation and unique demo slots.

## Fixture mode

With Supabase unset and direct execution selected, the browser runs deterministic examples and stores history locally. No model or workflow service is required. See the [setup guide](../SETUP.md) and [workflow guide](../workflows/README.md).
