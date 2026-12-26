# NeuronixAI frontend

**Chat with specialist AI agents that know your documents.** This repository is the web app: React, TypeScript and Tailwind CSS.

[![CI](https://github.com/akumi07/NeuronixAi-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/akumi07/NeuronixAi-frontend/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-087EA4)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Vite](https://img.shields.io/badge/Vite-8-646CFF)

**Live demo: [neuronixai.site](https://neuronixai.site)**. It runs on free hosting and sleeps when nobody is there, so the first visit takes about a minute.

![A chat answer with a source from an uploaded PDF](docs/images/chat.png)

| From a requirements PDF to code | Knowledge bases |
| --- | --- |
| ![Requirements, plan and code in one answer](docs/images/build.png) | ![Documents with their status](docs/images/knowledge.png) |

<sub>The pictures were made with a local copy of the app and prepared example answers.</sub>

- [What it is](#what-it-is)
- [Architecture](#architecture)
- [This repository](#this-repository)
- [Getting started](#getting-started)
- [Tests](#tests)
- [API](#api)
- [Security](#security)
- [Deployment](#deployment)
- [Limitations and roadmap](#limitations-and-roadmap)
- [Contributing](#contributing)

## What it is

A normal chatbot does not know your documents, sometimes invents facts, and uses one prompt for everything. NeuronixAI is different:

- **Five agents:** general, knowledge, planning, coding and research. The app picks one and says why, or you choose.
- **Answers from your PDFs.** Click `[1]` to see document, page and passage.
- **Upload once, use everywhere.** Group PDFs in knowledge bases and attach them to any chat.
- **From PDF to code** in three visible steps. Copy each file with one click.
- **Stop and continue**, and answers go on when you open another page or close the tab.
- **Notifications** in every tab when a document or a long task is ready.
- **Voice:** speak your message. See [docs/VOICE.md](docs/VOICE.md).
- Light and dark mode, phone and desktop, usable with a keyboard and a screen reader.

## Architecture

```mermaid
flowchart LR
  B([Browser]) --> F[<b>Frontend</b><br/>React<br/><i>this repository</i>]
  B -->|HTTPS, live events| J[Backend<br/>Spring Boot]
  J -->|chat turn| P[ai-service<br/>FastAPI, LangGraph]
  P -->|find passages| J
  J --> D[(PostgreSQL<br/>+ pgvector)]
  J --> S[(File storage)]
  P --> O[OpenAI, web search]
  style F fill:#1f6656,color:#fff
```

| Repository | Job |
| --- | --- |
| [NeuronixAI](https://github.com/akumi07/NeuronixAI) | The backend. The browser talks only to it |
| [NeuronixAi-pythonservice](https://github.com/akumi07/NeuronixAi-pythonservice) | Chooses and runs the agents |
| **NeuronixAi-frontend** (here) | Everything the user sees |

## This repository

### Technology

| Choice | Why |
| --- | --- |
| React 19, TypeScript | Types catch mistakes before the browser does |
| Vite | Fast start and small files. Pages are loaded when they are opened |
| Tailwind CSS 4 | One set of colours for light and dark mode |
| Zod | Checks every answer of the backend. A wrong one becomes a clear error, not a broken page |
| React Hook Form | Forms with checks |
| React Markdown | Shows answers without ever using HTML from them |
| Vitest, Playwright, axe | Unit tests, tests of the whole app in Chrome, accessibility checks |

There is no state library: React context for the session, running answers and notifications is enough.

### Folders

```text
src/
  api/                  every endpoint, checked data shapes, errors as sentences
  features/
    auth/               pages, session, token renewal, HTTP client
    chat/               conversations, live answers, sources, attachments
    knowledge/          uploads, documents, knowledge bases
    notifications/      bell and live connection
    settings/, usage/   account, preferences, limits
    landing/            public first page
  components/, lib/     shared parts
e2e/                    browser tests with the real backend and ai-service
docs/                   API contract, sign-in, voice, security headers
```

### Signing in

```mermaid
sequenceDiagram
  participant P as Page
  participant S as SessionTokens
  participant J as Backend
  P->>J: Sign in
  J-->>P: Access token (15 min) + HttpOnly cookie (14 days)
  P->>S: Keep the token in memory
  Note over P,S: Later
  P->>S: Request
  alt Token expires within 30 s, or the backend says 401
    S->>J: POST /auth/refresh (all requests share one call)
    J-->>S: New token, new cookie
  end
  S->>J: Request with a valid token
  J-->>P: Answer
```

After a reload, the cookie brings the session back. JavaScript can't read the cookie.

### A live answer

```mermaid
sequenceDiagram
  participant C as Composer
  participant T as ChatTurnsProvider
  participant J as Backend
  C->>T: Question, agent, documents
  T->>J: POST /chat/stream
  J-->>T: start: the question is saved
  J-->>T: route: agent and reason
  loop Text
    J-->>T: token
    T->>T: Draw at most every 60 ms
  end
  J-->>T: done: saved answer with sources
```

`ChatTurnsProvider` sits above the pages, so an answer goes on while you look at another page. We use `fetch` and not `EventSource`, because `EventSource` can't send the `Authorization` header.

## Getting started

You need Git, [Node.js](https://nodejs.org) 22 or newer, and a running [backend](https://github.com/akumi07/NeuronixAI#getting-started). For the agents, the backend needs the [ai-service](https://github.com/akumi07/NeuronixAi-pythonservice#getting-started) and `AI_ORCHESTRATOR_ENABLED=true`.

```bash
git clone https://github.com/akumi07/NeuronixAi-frontend.git
cd NeuronixAi-frontend
npm install
npm run dev
```

Open http://localhost:5173. The development server passes `/api` on to the backend at `http://localhost:8080`, so no settings are needed.

To run everything in Docker instead, see [Run everything in Docker](https://github.com/akumi07/NeuronixAI#run-everything-in-docker) in the backend.

### Settings

Copy `.env.example` to `.env` if you want to change something. **Everything that starts with `VITE_` is public**, so never put a key there.

| Name | Purpose | Example or default | Required |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Address of the backend, without `/api/v1` | `https://api.neuronixai.site`, empty: same address as the page | Production, if the API has its own address |
| `VITE_DEV_API_TARGET` | Where `npm run dev` sends `/api` | `http://localhost:8080` | |

### Common problems

| Problem | Solution |
| --- | --- |
| "Can’t reach NeuronixAI" | Is the backend running? Open http://localhost:8080/actuator/health |
| Signed out after every reload | The backend needs `SPRING_PROFILES_ACTIVE=dev` locally. Live, page and API must share one domain |
| CORS error in the console | Add the address of the page to `APP_CORS_ALLOWED_ORIGINS` in the backend |
| Only one agent, and no documents in chats | `AI_ORCHESTRATOR_ENABLED=true` is missing in the backend |
| The live site needs a minute | The free server is waking up. A notice says so |

## Tests

```bash
npm run lint
npm test
npm run build
npm run e2e
```

`npm run e2e` tests the whole app in Chrome with the real backend, the real ai-service and a new database. OpenAI and the storage are replaced by stand-ins, so it costs nothing. It is not part of CI, because it needs all three repositories.

1. Start Docker, and have Chrome installed.
2. In the backend: `mvnw package -DskipTests`. In the ai-service: `uv sync`.
3. Set `BACKEND_DIR` and `AI_SERVICE_DIR`, unless the two repositories are at `../../backend` and `../../ai-service`.
4. `npm run e2e`. It takes about 4 minutes. With little memory, add `-- --workers=1`.

It uses its own ports (`e2e/ports.mjs`), so your own backend can keep running. Logs and pictures of failures are in `test-results`.

## API

The app calls only the backend. All addresses are in one file, [`src/api/endpoints.ts`](src/api/endpoints.ts), and all data shapes in `src/api/contracts/`.

| Area | Used for |
| --- | --- |
| `/api/v1/auth/*`, `/users/me` | Sign-in, password, account, deleting data |
| `/api/v1/chat/stream`, `/conversations/*` | Live answers, stop, history, attachments |
| `/api/v1/documents/*`, `/knowledge-bases/*` | Uploads, status, groups |
| `/api/v1/notifications/*` | List, settings, live connection |
| `/api/v1/usage` | Limits |

Examples and error codes: [docs/API_CONTRACT.md](docs/API_CONTRACT.md) and the [backend's Readme](https://github.com/akumi07/NeuronixAI#api). A local backend with `API_DOCS_ENABLED=true` shows Swagger UI at http://localhost:8080/swagger-ui.html.

## Security

- The access token is only in memory; the refresh token is in a cookie that JavaScript can't read. Details: [docs/AUTHENTICATION.md](docs/AUTHENTICATION.md).
- Answers are shown as Markdown without HTML. Pictures in answers are never loaded, because their address could send parts of a chat to another website.
- Files are checked before the upload. That only helps the user; the backend checks everything again.
- Security headers come from the host: `vercel.json`, [docs/SECURITY_HEADERS.md](docs/SECURITY_HEADERS.md).
- No secrets in this repository or in the built files.

## Deployment

Vercel builds every merge into `main` and reads `vercel.json`. Set `VITE_API_BASE_URL` there. All steps, also for the other services, are in [DEPLOYMENT.md](https://github.com/akumi07/NeuronixAI/blob/main/DEPLOYMENT.md) of the backend. The `Dockerfile` is for running everything in Docker.

**CI** runs the linter, the unit tests and the build on every pull request.

## Limitations and roadmap

- English only.
- Scanned PDFs without text can't be read.
- The live site sends no emails yet, so "forgot password" can't deliver a code there.
- Next: more languages, sharing knowledge bases, browser tests in CI.

## Contributing

1. Create a branch from `main`: `feature/<name>` or `fix/<name>`.
2. Run `npm run lint`, `npm test` and `npm run build`.
3. Open a pull request: what, why, how you tested it, pictures of changed pages. Akash reviews and merges. Nobody pushes to `main`.

**A new endpoint:** add it to `src/api/endpoints.ts` and its data shape to `src/api/contracts/`, then call it with `useApi()`.
**A new agent:** add it to `src/lib/agents.ts`. The other steps are in the [ai-service](https://github.com/akumi07/NeuronixAi-pythonservice#contributing).

## Author

**Akash Mishra** · [GitHub](https://github.com/akumi07) · LinkedIn: _add your address here_

**License:** none has been chosen yet, so all rights are reserved.
