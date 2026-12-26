# API contract

The browser talks only to the Spring Boot backend, never to the ai-service. Every endpoint is registered once in `src/api/endpoints.ts`, and the shape of every answer is checked with the schemas in `src/api/contracts/`. All paths start with `/api/v1`.

| Area | Endpoints |
|---|---|
| Sign in | see `AUTHENTICATION.md` |
| User | `GET /users/me`, `DELETE /users/me/data` `{password}`, `GET /usage` |
| Chat | `POST /chat/stream` `{conversationId?, message, agent?, attachments?: {knowledgeBaseIds, documentIds}}`, answers with events |
| Chats | `GET /conversations?query=&page=&size=`, `PATCH` and `DELETE /conversations/{id}`, `GET /conversations/{id}/messages`, `GET /conversations/{id}/attachments`, `POST /conversations/{id}/stop` |
| Documents | `GET` and `POST /documents` (`?knowledgeBaseId=`), `DELETE /documents/{id}`, `POST /documents/{id}/process` |
| Knowledge bases | `GET` and `POST /knowledge-bases`, `PUT` and `DELETE /knowledge-bases/{id}`, `GET /knowledge-bases/{id}/documents`, `PUT` and `DELETE /knowledge-bases/{id}/documents/{documentId}` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/read?upToId=`, `GET` and `PUT /notifications/preferences`, `GET /notifications/stream` (events) |

Lists take `page` and `size`, and say with the header `X-Has-More` whether there is another page.

## Events of an answer

| Event | Data |
|---|---|
| `start` | `{conversationId, questionId, answerId}` |
| `route` | `{agent, routeReason}` |
| `stage` | `{agent, status}`, when several agents work on one task |
| `tool` | `{name, status}` |
| `token` | `{text}` |
| `done` | `{conversationId, response, message}`, where `message` is the saved answer with its citations and sources |
| `error` | `{status, error, message}` |

The browser may close the stream at any time; the answer is still finished and saved. `POST /conversations/{id}/stop` really stops it. Unknown events are ignored, so the backend can add new ones.

## Errors

Every error has the body `{timestamp, status, error, message, path, fieldErrors?}`. The app uses only the code in `error` and the status, and shows its own texts (`src/api/normalize.ts`). With 429, `Retry-After` says how long to wait. After a 401 the token is renewed and the request repeated once. Reading is repeated after a network error; writing never is.
