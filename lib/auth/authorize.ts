/**
 * The body of the NextAuth Credentials `authorize`, kept free of next-auth so
 * it is unit-tested. auth.ts turns `{ ok:false, code }` into a thrown
 * CredentialsSignin whose `code` the login page reads.
 *
 * The client IP comes from the Request NextAuth passes as authorize's second
 * argument, so the per-IP verify limit applies to real sign-in attempts.
 */
import { clientIpFrom, getOtpStore, type OtpStore } from './otpStore'
import type { NewPinFields } from './freshSignIn'
import { signInErrorCode, type SignInErrorCode } from './signInErrors'

export type AuthorizeOutcome =
  | { ok: true; user: { id: string; email: string } & Partial<NewPinFields> }
  | { ok: false; code: SignInErrorCode }

/** What a right code was typed for (see freshSignIn.ts). Anything but a complete "new PIN" is an ordinary sign-in. */
function newPin(sent: Partial<Record<string, unknown>> | undefined): Partial<NewPinFields> {
  const turn = sent?.turn
  return sent?.purpose === 'new-pin' && typeof turn === 'string' && /^[0-9a-f]{32}$/.test(turn) ? { purpose: 'new-pin', turn } : {}
}

export function authorizeOtp(
  credentials: Partial<Record<string, unknown>> | undefined,
  request: Request | undefined,
  store: OtpStore = getOtpStore(),
): AuthorizeOutcome {
  const result = store.verifyCode(credentials?.email, credentials?.code, clientIpFrom(request?.headers))
  if (result.ok) return { ok: true, user: { id: result.email, email: result.email, ...newPin(credentials) } }
  return { ok: false, code: signInErrorCode(result) }
}
