# Phone demonstration

The public site runs an Express app and a recorded six-module tour. Two buttons submit a fixed scenario name. A dedicated local worker polls over HTTPS and constructs the example on the PC. It sends back only the selected synthetic result fields. The PC never listens for inbound internet traffic. The private workspace, customer data, editor and account credentials stay local.

## Operating the demo

Start the local NexaFlow web app, Supabase, Ollama and n8n. From the project root run `node phone/worker.cjs` once. Stop the worker with Ctrl+C in the foreground. It requires a dedicated local synthetic account in the ignored .env.phone-user file (email and password) and a random 32-byte hex token in .env.phone. Never commit either file. The worker is pinned to this demo domain. The online indicator measures the connection to the worker. Model errors and usage limits can still prevent a run.

## Hosting

Use a single Node 22 process with HTTPS. Package server.js, package.json and a generated worker.json containing the SHA-256 hex digest of the trimmed token under the field digest. Place index.html, docs/portfolio-demo.html and docs/demo-frames under public/. Upload only this package. Keep all local environment files outside it. Change the pinned origin before using another host.

This is a small shared portfolio demo. Sales and Support queue separately in memory. Concurrent requests for the same case share one run. Successful results are labeled as saved on repeat visits for up to three hours. A clearly labeled fixture appears if no AI result is available. A server restart clears this cache and any pending requests. Results are temporary and accessible by random request ID. Anyone with the link can consume demo capacity. Keep real inputs out of this deployment. The recorded tour remains available while the host PC is off.

Run `node phone/verify-live.cjs` from the repository root with Chrome installed to check two simultaneous mobile layouts, repeated requests, a simulated outage and the recorded tour. The first requests may consume live demo capacity.
