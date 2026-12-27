import type { State } from './net'
import { settings } from './settings'

const REACH = 1.1

export const isIt = (s: State, id: string) => s.taya === id || !!s.players[id]?.out

/** Host only. `out` means caught: that player is now also Taya. */
export function step(s: State, dt: number) {
  if (s.phase === 'count') {
    s.t -= dt
    if (s.t <= 0) { s.phase = 'play'; s.t = settings.mins * 60 }
    return
  }
  if (s.phase !== 'play') return
  s.t = Math.max(0, s.t - dt)
  const all = Object.entries(s.players)
  // snapshot first, so a player caught now cannot chain-catch in the same tick
  const tayas = all.filter(([id]) => isIt(s, id)).map(([, p]) => p)
  const free = all.filter(([id]) => !isIt(s, id)).map(([, p]) => p)
  if (!tayas.length) { s.phase = 'end'; s.winner = 'Nobody: the Taya left'; return }
  for (const p of free) {
    if (tayas.some(t => Math.hypot(p.x - t.x, p.z - t.z) < REACH && Math.abs(p.y - t.y) < 1.2)) p.out = true
  }
  if (free.every(p => p.out)) { s.phase = 'end'; s.winner = 'Taya' }
  else if (s.t <= 0) { s.phase = 'end'; s.winner = 'Runners' }
}
