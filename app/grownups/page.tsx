import { Menu } from '@/components/grownups/Menu'
import { Locked } from '@/components/grownups/Pin'
import { requireSession } from '@/lib/auth/requireSession'

export default async function GrownUps() {
  const session = await requireSession()
  return <Locked><Menu email={session.user?.email ?? ''} /></Locked>
}
