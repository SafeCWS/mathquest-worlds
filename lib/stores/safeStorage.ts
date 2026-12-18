// Storage that can never take the game down (red-team round 1, #2 / #3 / #5).
//
// - getItem: a read error (Safari "Block All Cookies" throws on ANY localStorage access) or a
//   corrupt JSON value returns null — zustand then hydrates from defaults instead of hanging.
// - setItem / removeItem: quota-full and blocked-storage errors are swallowed.
// - When localStorage is unreadable, values live in an in-memory map for the life of the tab,
//   so gems and progress still count during the session.
// - Server (no window): returns undefined, exactly like zustand's default — no hydration on
//   the server, and the in-memory map is never shared between requests.
import type { PersistStorage, StorageValue } from 'zustand/middleware'

const memory = new Map<string, string>()
/** Names whose last write did not reach localStorage: what is there is older than memory. */
const unsaved = new Set<string>()

function local(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : (window.localStorage ?? null)
  } catch {
    return null
  }
}

/** Raw string read: localStorage when readable, otherwise the in-memory copy. Never throws. */
export function safeGetItem(name: string): string | null {
  try {
    const ls = unsaved.has(name) ? null : local()
    const v = ls ? ls.getItem(name) : null
    if (v !== null) return v
  } catch {
    // blocked / denied — fall through to memory
  }
  return memory.get(name) ?? null
}

/**
 * Raw string write. Always kept in memory; a failed localStorage write is swallowed.
 * true = it will still be there after a reload.
 */
export function safeSetItem(name: string, value: string): boolean {
  memory.set(name, value)
  try {
    const ls = local()
    if (ls) {
      ls.setItem(name, value)
      unsaved.delete(name)
      return true
    }
  } catch {
    // quota full / blocked — the in-memory copy carries the session
  }
  unsaved.add(name)
  return false
}

/** Tries again to save what did not fit. Returns the names that still exist only in this page. */
export function saveAgain(): string[] {
  for (const name of [...unsaved]) safeSetItem(name, memory.get(name) ?? '')
  return [...unsaved]
}

/** Every name in localStorage. Empty when it cannot be read. */
export function storedNames(): string[] {
  try {
    const ls = local()
    return ls ? Array.from({ length: ls.length }, (_, i) => ls.key(i)).filter((k): k is string => k !== null) : []
  } catch {
    return []
  }
}

export function safeRemoveItem(name: string): void {
  memory.delete(name)
  unsaved.delete(name)
  try {
    local()?.removeItem(name)
  } catch {
    // ignore
  }
}

/** Parsed persist envelope, or null for missing / corrupt / non-object values. Never throws. */
export function readPersisted<S>(name: string): StorageValue<S> | null {
  const raw = safeGetItem(name)
  if (raw === null) return null
  try {
    const v: unknown = JSON.parse(raw)
    return v !== null && typeof v === 'object' ? (v as StorageValue<S>) : null
  } catch {
    return null
  }
}

/** What this page last read or wrote under each name. Anything else in storage came from another tab. */
const seen = new Map<string, string | null>()

/** `persist` is missing on the server: zustand leaves it out when there is no storage. */
type SavedStore = { persist?: { getOptions: () => { name?: string }; rehydrate: () => unknown } }
const savedName = (store: SavedStore) => (typeof window === 'undefined' ? undefined : store.persist?.getOptions().name)

/**
 * Takes in what another tab saved since this page last looked; does nothing when it is the same.
 * Every action that writes calls it FIRST: a store saves all its fields, so an older tab would
 * otherwise put its old stars back. It only reads, so two tabs can never keep answering each other.
 */
export function pullSaved(store: SavedStore): void {
  const name = savedName(store)
  const raw = name ? safeGetItem(name) : null
  if (name && raw !== null && raw !== seen.get(name)) void store.persist?.rehydrate()
}
/** pullSaved() as soon as the browser says another tab wrote, so the screen follows too. */
export function followOtherTabs(store: SavedStore): void {
  const name = savedName(store)
  if (name) onOtherTabWrite(name, () => pullSaved(store))
}

/** zustand `persist` storage built on the helpers above. */
export function safeJSONStorage<S>(): PersistStorage<S> | undefined {
  if (typeof window === 'undefined') return undefined
  return {
    getItem: (name) => {
      seen.set(name, safeGetItem(name))
      return readPersisted<S>(name)
    },
    setItem: (name, value) => {
      let json: string
      try {
        json = JSON.stringify(value)
      } catch {
        return
      }
      safeSetItem(name, json)
      seen.set(name, json)
    },
    removeItem: (name) => safeRemoveItem(name),
  }
}

/** Calls `onChange` when ANOTHER tab writes `name` (or clears storage). Client only. */
export function onOtherTabWrite(name: string, onChange: () => void): void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  window.addEventListener('storage', (e: Event) => {
    const key = (e as StorageEvent).key
    if (key === name || key === null) onChange()
  })
}
