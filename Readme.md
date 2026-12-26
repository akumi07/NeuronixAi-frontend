# NeuronixAI Frontend

Vite + React + TypeScript + Tailwind CSS v4. Feature code is in `src/features/*`.

```
npm install
npm run dev      # dev server; proxies /api and /actuator to VITE_DEV_API_TARGET (default http://localhost:8080)
npm run lint
npm test
npm run build
```

Pages: landing, sign in, register, reset password, chat, knowledge, usage and settings.
You stay signed in for 14 days through an HttpOnly refresh cookie; the access token is kept in memory only.
The agents need `AI_ORCHESTRATOR_ENABLED=true` in the backend and a running ai-service.

Configuration (non-secret only) is described in `.env.example`.
Docs: `docs/API_CONTRACT.md`, `docs/AUTHENTICATION.md`, `docs/VOICE.md`, `docs/SECURITY_HEADERS.md`, and the older `docs/SECURITY_AUDIT.md`.

## Deployment

Vercel builds this repository and reads `vercel.json`. Set `VITE_API_BASE_URL` to the address of the backend. All steps, also for the other services, are in [DEPLOYMENT.md](https://github.com/akumi07/NeuronixAI/blob/main/DEPLOYMENT.md) of the backend.

To run everything on your computer in Docker, see "Run everything in Docker" in the Readme of the backend. The `Dockerfile` here is for that.

## End-to-end tests

`npm run e2e` tests the app in Chrome against the real backend and ai-service, with a new database. OpenAI and S3 are replaced by small stand-ins, so it costs nothing and needs no keys. It is not part of CI, because it needs all three repositories.

1. Start Docker, and have Chrome installed.
2. In the backend: `mvnw package -DskipTests`. In the ai-service: `uv sync`.
3. Set `BACKEND_DIR` and `AI_SERVICE_DIR` to the folders of the two repositories, unless they are at `../../backend` and `../../ai-service`.
4. `npm run e2e`

It uses its own ports (`e2e/ports.mjs`), so your own backend can keep running. Logs and screenshots are in `test-results`.
