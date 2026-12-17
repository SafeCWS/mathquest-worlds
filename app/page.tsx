import { Home } from '@/components/screens/Home'
import { Shell } from '@/components/Shell'
import { requireSession } from '@/lib/auth/requireSession'

// Server-side session guard (defence in depth behind middleware.ts). The root has no segment layout, so it is here.
export default async function HomePage() {
  await requireSession()
  return <Shell player><Home /></Shell>
}
