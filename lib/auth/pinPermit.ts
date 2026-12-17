'use server'

// Server action: the browser calls pinPermit(), and the answer is worked out here from the signed cookie.
import { auth } from '@/auth'
import { permitFor, type PinPermit } from './freshSignIn'

export async function pinPermit(): Promise<PinPermit> {
  return permitFor(await auth())
}
