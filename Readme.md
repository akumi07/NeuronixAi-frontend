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
