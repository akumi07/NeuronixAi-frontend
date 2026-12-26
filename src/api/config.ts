/**
 * Single source of truth for runtime configuration. Only non-secret values belong here:
 * everything under VITE_* is embedded in the public bundle.
 *
 * VITE_API_BASE_URL  Origin of the Spring Boot API (e.g. https://api.example.com). Leave empty to use the same origin
 *                    (recommended: reverse-proxy /api and /actuator). Endpoint paths already include "/api/v1".
 */
export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export const IS_DEV: boolean = import.meta.env.DEV

/** Longer than cloudflare/api-worker.js in the backend waits for a sleeping server. */
export const REQUEST_TIMEOUT_MS = 100_000
