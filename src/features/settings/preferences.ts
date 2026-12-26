import { useSyncExternalStore } from 'react'

/**
 * Non-sensitive interface preferences only (never tokens, passwords, or private data). They live in localStorage
 * so they survive reloads; storage failures are tolerated and fall back to defaults.
 */
export type Theme = 'system' | 'light' | 'dark'

export interface Preferences {
  theme: Theme
  motion: 'system' | 'reduce'
  textSize: 'default' | 'large'
  /** The user agreed to download the on-device speech model (the model itself is cached by the browser). */
  onDeviceVoice: boolean
}

export const DEFAULT_PREFERENCES: Preferences = { theme: 'system', motion: 'system', textSize: 'default', onDeviceVoice: false }
const KEY = 'neuronix.ui-preferences'

/** Accepts only known values, so tampered storage can't inject arbitrary data. */
export function sanitizePreferences(raw: unknown): Preferences {
  const o = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  return {
    theme: o.theme === 'light' || o.theme === 'dark' ? o.theme : 'system',
    motion: o.motion === 'reduce' ? 'reduce' : 'system',
    textSize: o.textSize === 'large' ? 'large' : 'default',
    onDeviceVoice: o.onDeviceVoice === true,
  }
}

function read(): Preferences {
  try {
    const text = window.localStorage.getItem(KEY)
    return text ? sanitizePreferences(JSON.parse(text)) : DEFAULT_PREFERENCES
  } catch {
    return DEFAULT_PREFERENCES
  }
}

let current: Preferences = read()
const listeners = new Set<() => void>()

const systemDark = typeof window === 'undefined' ? null : window.matchMedia?.('(prefers-color-scheme: dark)')
systemDark?.addEventListener('change', () => applyPreferences())

export function applyPreferences(p: Preferences = current) {
  const root = document.documentElement
  const dark = p.theme === 'dark' || (p.theme === 'system' && systemDark?.matches)
  root.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0F1020' : '#F7F8FF')
  if (p.motion === 'reduce') root.dataset.motion = 'reduce'
  else delete root.dataset.motion
  root.style.fontSize = p.textSize === 'large' ? '112.5%' : ''
}

export function setPreferences(next: Partial<Preferences>) {
  current = sanitizePreferences({ ...current, ...next })
  try { window.localStorage.setItem(KEY, JSON.stringify(current)) } catch { /* storage unavailable: keep in memory */ }
  applyPreferences(current)
  listeners.forEach((l) => l())
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb) },
    () => current,
  )
}
