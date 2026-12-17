import type { Shot } from './studio'

/* Finished pictures: in memory for this visit, in IndexedDB for the next one. three.js is only fetched when one has to be drawn.
   A picture is kept as plain data (a data: URL), never as a blob: address. A page that is being left goes on drawing for a moment, and WebKit
   then refuses every blob: address it makes ("Cannot load blob") and every read of a blob. Plain data needs neither, and is never released too early. */
/** Change this when a figure is redrawn: older pictures are thrown away. */
const ART = 'c6'
const DB = 'mathquest-pictures',STORE = 'pics', KEEP = 260
export type Pic = { url: string }
type Slot = { pic?: Pic; wait: Promise<Pic>; used: number; at: number }
const made = new Map<string, Slot>()
let db: Promise<IDBDatabase | null> | null = null, clock = 0
const open = () => (db ??= new Promise((ok) => {
  try {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onerror = () => ok(null)
    r.onsuccess = () => { const d = r.result; tidy(d); ok(d) }
  } catch { ok(null) } // no storage: pictures are drawn again next time
}))
function tidy(d: IDBDatabase) { // other versions go; so does everything when it has grown too big
  const s = d.transaction(STORE, 'readwrite').objectStore(STORE), all = s.getAllKeys()
  all.onsuccess = () => { const keys = all.result as string[], mine = keys.filter((k) => k.startsWith(ART)); for (const k of mine.length > 900 ? keys : keys.filter((k) => !k.startsWith(ART))) s.delete(k) }
}
const read = async (k: string) => { const d = await open(); return d && new Promise<string | null>((ok) => { try { const r = d.transaction(STORE).objectStore(STORE).get(k); r.onsuccess = () => ok(typeof r.result === 'string' ? r.result : null); r.onerror = () => ok(null) } catch { ok(null) } }) }
const write = async (k: string, url: string) => { try { const d = await open(); d?.transaction(STORE, 'readwrite').objectStore(STORE).put(url, k) } catch { /* full or private: fine */ } }

export const keyOf = (s: Shot) => ART + JSON.stringify(s)
let can = false
/** True only when this device cannot draw in 3D at all: the one case where the old drawings may appear. */
export function noWebGL() {
  if (!can) { const gl = document.createElement('canvas').getContext('webgl2'); can = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext() }
  return !can
}
/** How long to wait before try number `n`, after a lost connection or a canvas the device took back. */
export const again = (n: number) => Math.min(4000, 250 * 2 ** n)
export const ready = (k: string) => made.get(k)?.pic
async function make(k: string, shot: Shot): Promise<Pic> {
  if (noWebGL()) throw new Error('no WebGL')
  const saved = await read(k), url: string = saved ?? await import('./studio').then((m) => m.shoot(shot))
  if (!saved) void write(k, url)
  const img = new Image(); img.src = url; await img.decode().catch(() => {}) // ready to show without a flash
  return { url }
}
export function picture(k: string, shot: Shot) {
  let s = made.get(k)
  if (!s) {
    const slot: Slot = { wait: make(k, shot), used: 0, at: 0 }; s = slot; made.set(k, slot)
    slot.wait.then((p) => { slot.pic = p }, () => made.delete(k))
  }
  s.at = ++clock; return s.wait
}
/** A picture on screen is held; the oldest ones nobody shows are let go. */
export function hold(k: string) { const s = made.get(k); if (s) s.used++; return () => { if (s) s.used--; trim() } }
function trim() {
  if (made.size <= KEEP) return
  const idle = [...made].filter(([, s]) => !s.used && s.pic).sort((a, b) => a[1].at - b[1].at)
  for (const [k] of idle.slice(0, made.size - KEEP)) made.delete(k)
}
export const count = () => made.size
