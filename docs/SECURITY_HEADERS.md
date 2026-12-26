# Security headers and deployment

The frontend is static files plus calls to the Spring Boot API. A `<meta>` Content-Security-Policy is injected into **production builds only** (see `vite.config.ts`):
`default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://huggingface.co https://*.huggingface.co https://*.hf.co [API origin]; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'` (the Hugging Face hosts and `wasm-unsafe-eval` exist only for optional on-device voice; remove them if that feature is removed).
No CSP violations were observed in a full browser pass over every screen against `vite preview`.

A meta CSP cannot forbid framing, and other headers cannot be set in the page at all. `vercel.json` (for Vercel) and `nginx.conf.template` (for the container) set them: `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (the microphone is allowed for voice input) and, on Vercel, `Strict-Transport-Security`. Change both files together.

- **Container:** nginx serves the app and passes `/api` on to the backend, so both have the same address.
- **Vercel:** the backend has its own address. Set `VITE_API_BASE_URL` there; the build adds it to the CSP. The backend must allow the frontend with `APP_CORS_ALLOWED_ORIGINS`. Both must be on the same domain, such as `neuronixai.site` and `api.neuronixai.site`, or the sign-in is lost after a reload.
- Never put secrets in `VITE_*` variables: they are embedded in the public bundle.
