# Phase 0 architecture
```mermaid
flowchart LR
  B[Next.js workspace] --> V[Zod validation]
  V --> F[Deterministic Sales fixture]
  F --> R[Validated typed result]
  R --> H[Human approval or rejection]
  H --> L[Local browser storage]
  B -->|Signed-in only| API[Next.js run API]
  API --> F
  API --> DB[(Supabase owner-scoped runs)]
  API --> H
```

No external model or business actions are implemented yet. The optional authenticated branch is coded but must be exercised with two Supabase development accounts. The n8n Compose service is an independent local editor; callback wiring comes next.
