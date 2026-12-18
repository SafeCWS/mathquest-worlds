import { LockedWorld, Trail } from '@/components/screens/Trail'
import { WorldDoor } from '@/components/screens/WorldDoor'
import { Shell } from '@/components/Shell'
import { WorldMap } from '@/components/worlds/WorldMap'
import { WORLDS } from '@/components/art/scenes'
import { screenWorldId } from '@/lib/games/worlds'

/** The Jungle has the new map. The other worlds keep today's map, behind the new "more stars" screen while they are locked. */
export default async function WorldPage({ params }: { params: Promise<{ worldId: string }> }) {
  const { worldId } = await params
  if (worldId === 'jungle') return <Shell player><Trail /></Shell>
  const world = WORLDS.find((w) => w.id === screenWorldId(worldId))
  if (!world) return <WorldMap /> // the secret world, and a wrong address, which goes on to the list of worlds
  return <WorldDoor opens={world.opens} locked={<Shell player><LockedWorld id={world.id} /></Shell>}><WorldMap /></WorldDoor>
}
