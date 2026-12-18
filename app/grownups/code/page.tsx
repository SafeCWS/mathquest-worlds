import { NewPinCode } from '@/components/grownups/pages'
import { requireSession } from '@/lib/auth/requireSession'

export default async function CodePage() {
  const session = await requireSession()
  return <NewPinCode email={session.user?.email ?? ''} />
}
