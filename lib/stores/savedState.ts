// Reading a save back without losing anything: a bad field falls back on its own, every other
// field is kept, and a field this build does not know stays in the save for the build that does.
//
// Used as `merge` together with a pass-through `migrate`. Without `migrate`, zustand drops a save
// whose `version` differs and the next write replaces it. Builds up to 7926834 behave that way,
// so do NOT raise a store's `version` while a rollback to one of them is possible.

/** Returns the clean value, or undefined to keep the live one. `key` is the record key, if any. */
export type Clean<T> = (value: unknown, key: string) => T | undefined

function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** Whole number ≥ 0. */
export const count: Clean<number> = (v) =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined

export const text: Clean<string> = (v) => (typeof v === 'string' ? v : undefined)

export function orNull<T>(clean: Clean<T>): Clean<T | null> {
  return (v, key) => (v === null ? null : clean(v, key))
}

/** Array with its bad entries left out. */
export function listOf<T>(clean: Clean<T>): Clean<T[]> {
  return (v, key) =>
    Array.isArray(v) ? v.map((x) => clean(x, key)).filter((x): x is T => x !== undefined) : undefined
}

/** Record with its bad entries left out. */
export function recordOf<T>(clean: Clean<T>): Clean<Record<string, T>> {
  return (v) => {
    if (!isObject(v)) return undefined
    const out: Record<string, T> = {}
    for (const [key, raw] of Object.entries(v)) {
      const x = clean(raw, key)
      if (x !== undefined) out[key] = x
    }
    return out
  }
}

/** Object whose known fields are repaired by `fix`; unknown fields are kept. */
export function shape<T extends object>(fix: (v: Record<string, unknown>, key: string) => T): Clean<T> {
  return (v, key) => (isObject(v) ? { ...v, ...fix(v, key) } : undefined)
}

export function mergeSaved<S extends object>(
  saved: unknown,
  live: S,
  clean: { [K in keyof S]?: Clean<S[K]> },
): S {
  if (!isObject(saved)) return live
  const out = { ...live } as Record<string, unknown>
  for (const [key, raw] of Object.entries(saved)) {
    if (typeof out[key] === 'function') continue // a save can never replace an action
    const cleanField = clean[key as keyof S]
    const value = cleanField ? cleanField(raw, key) : raw
    if (value !== undefined) out[key] = value
  }
  return out as S
}
