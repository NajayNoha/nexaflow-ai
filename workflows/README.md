# Local workflow lab

Use synthetic examples only. [Read the four workflow walkthroughs](../docs/AI-and-automation.md). On an existing NexaFlow installation, run `node workflows/install.cjs --add-guides` once to add the two count-based guides and restart n8n. Verify with `node workflows/verify-guides.cjs` using the local demo account. Fresh installs include all four.

Sales and Support receive only an opaque run ID. They send it to a fixed callback on the Docker Desktop host and branch on server-validated output. Sales routes scores of 70 or more to review. Support routes escalations to review. Normal results also require human approval before use. No email or external messaging node exists.

## Reproduce on Windows PowerShell

Use Node 22.17+, npm and Docker Desktop in Linux container mode. Run from the project root. The local Supabase CLI configuration uses version 3.8.0. No hosted account is required.

1. Install web dependencies with `npm.cmd ci --prefix web`.
2. For a new workspace only, generate three independent keys in the ignored root file. Never replace keys on an existing volume.

```powershell
node -e "const fs=require('fs'),key=()=>require('crypto').randomBytes(32).toString('hex'); fs.writeFileSync('.env',['N8N_ENCRYPTION_KEY','N8N_WEBHOOK_SECRET','INTERNAL_WORKFLOW_SECRET'].map(k=>k+'='+key()).join('\\n')+'\\n',{flag:'wx'})"
```

3. Start the editor with `docker compose up -d n8n`. Wait for http://127.0.0.1:5678/healthz. Use the editor's own local owner setup for interactive editing. Do not expose this instance to the network.
4. On a fresh dedicated volume, run `node workflows/install.cjs`. The CLI imports fixed workflow and credential IDs and restarts n8n. Reimporting replaces those definitions, so back up any edits first. The script never exports resolved credentials. Alternatively import JSON through the editor, bind Header Auth credentials named NexaFlow inbound (X-NexaFlow-Webhook) and NexaFlow callback (X-NexaFlow-Internal) to their respective local secrets and publish both.
5. Start the local database stack. Create the dedicated [loopback network](https://supabase.com/docs/guides/local-development) only once. The CLI can show credentials in normal output. Keep them private.

```powershell
docker network create -o 'com.docker.network.bridge.host_binding_ipv4=127.0.0.1' nexaflow-local
npx.cmd --yes supabase@3.8.0 start --network-id nexaflow-local -x realtime,storage-api,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
```

Check `docker ps --filter name=supabase` after each CLI start. Docker Desktop 28.3.2 ignored the bridge default on this machine. If the database or gateway publishes on all interfaces, run the following before using the app. The helper targets only the named NexaFlow containers on Docker Desktop for Windows and preserves the database volume. It is specific to the tested CLI and Docker versions.

```powershell
node workflows/bind-local.cjs
docker restart supabase_auth_nexaflow-ai supabase_rest_nexaflow-ai
Get-NetTCPConnection -State Listen -LocalPort 54321,54322 | Select-Object LocalAddress,LocalPort
```

Both addresses must be 127.0.0.1. For a short pause, use Docker stop/start on the four project containers instead of rebuilding the stack.

6. For first-time setup, pipe local configuration directly into the helper. It refuses to overwrite web/.env.local. Use the existing files on subsequent starts.

```powershell
npx.cmd --yes supabase@3.8.0 status -o env | node workflows/local-setup.cjs
```

7. Start the app with `npm.cmd --prefix web run dev -- --hostname 127.0.0.1 --port 3000`. Sign in at http://127.0.0.1:3000/login with the generated local .env.demo account. Keep that file private. Choose Support AI, load Checkout outage, triage and review. Compare Delivery timing. Open the n8n executions to see the two branches. For Sales use the Atlas and Souss examples. Approval stores draft edits only.
8. Stop with Ctrl+C for the development server, `docker compose stop n8n` and `npx.cmd --yes supabase@3.8.0 stop`. Keep the volumes.

## Checks

- With port 3000 free, `node workflows/test-routing.cjs` tests the two real n8n workflows against mock callbacks, including failures.
- With the app running in FIXTURE and N8N, `node workflows/verify-local.cjs` exercises signed-in API calls, real n8n processing, duplicate detection, persisted reviews, cross-account access and quota concurrency. It creates four synthetic records in the local demo account and removes only its temporary isolation account.
- Choose WORKFLOW_MODE=direct to bypass n8n explicitly. Restart after environment changes. Browser-only fixtures require blank Supabase settings. LIVE Sales supports n8n with local Ollama. OpenAI Sales requires direct mode. LIVE Support uses the same server model settings and reservation budget as Sales. Do not enable paid inference without approval.

- Set CHROMIUM_PATH to a local Chrome executable and run `node workflows/browser-check.cjs` for signed-in mobile Support approval and persistence.

## Recovery

Never change workflow mode as an automatic fallback. A failed delivery can be retried by resubmitting the same ticket. After two minutes an interrupted job is marked failed on resubmission. Submit again to retry. A model attempt still consumes its UTC day reservation. Successful job history is held in workflow_jobs and Sales reviews in automation_runs. Failed jobs are visible in the database, not the inbox. No background retry worker runs.
