import { ParentDoor } from '@/components/grownups/Area'
import { Locked } from '@/components/grownups/Pin'
import { Shell } from '@/components/Shell'
import { requireSession } from '@/lib/auth/requireSession'

// Server-side session guard (defence in depth behind middleware.ts), then the one grown-up PIN.
export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireSession()
  return <ParentDoor gate={<Shell><Locked /></Shell>}>{children}</ParentDoor>
}
