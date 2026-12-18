import { GrownArea } from '@/components/grownups/Area'
import { Shell } from '@/components/Shell'
import { requireSession } from '@/lib/auth/requireSession'

// Server-side session guard (defence in depth behind middleware.ts). The PIN inside is a barrier for a child, not security.
export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireSession()
  return <Shell><GrownArea>{children}</GrownArea></Shell>
}
