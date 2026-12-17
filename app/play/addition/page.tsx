import { Addition } from '@/components/screens/Addition'

export default async function AdditionPage({ searchParams }: { searchParams: Promise<{ level?: string | string[]; world?: string | string[] }> }) {
  const { level, world } = await searchParams
  return <Addition askedLevel={String(level ?? '')} askedWorld={String(world ?? '')} />
}
