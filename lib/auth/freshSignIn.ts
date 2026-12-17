// "Did somebody type an emailed code just now?" A session lives 30 days and is signed again on every
// visit, so its own dates say nothing. The jwt callback (lib/auth/config.ts) writes `codeAt` once, at
// the sign-in itself, into the signed cookie. Sessions from before that change have no `codeAt`.
export const FRESH_MS = 10 * 60_000

export type PinPermit = { fresh: true; /** when the code was typed, ms */ codeAt: number } | { fresh: false }

export function permitFor(session: unknown, now: number = Date.now()): PinPermit {
  const codeAt = (session as { codeAt?: unknown } | null | undefined)?.codeAt
  if (typeof codeAt !== 'number' || !Number.isFinite(codeAt)) return { fresh: false }
  const age = now - codeAt
  return age >= 0 && age < FRESH_MS ? { fresh: true, codeAt } : { fresh: false }
}
