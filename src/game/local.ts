import { step } from './rules'
import type { Me, Player, State } from './net'
import { CHARS } from './chars'

const BOTS: { id: string; name: string; ch: number }[] = [
  { id: 'bot-inday', name: 'Inday', ch: 6 },
  { id: 'bot-jun', name: 'Junjun', ch: 1 },
  { id: 'bot-bea', name: 'Bea', ch: 8 },
  { id: 'bot-marco', name: 'Marco', ch: 2 },
  { id: 'bot-liza', name: 'Liza', ch: 5 },
]

/** Same match shape as a Peer room, simulated on this device with barangay kids. */
export class LocalMatch {
  isHost = true
  local = true
  code = 'TONDO'
  id = 'you'
  state: State
  private timer: ReturnType<typeof setInterval>
  private last = Date.now()
  private closed = false

  constructor(public me: Me, onChange: () => void, _onFail: (m: string) => void) {
    const ids = ['you', ...BOTS.map(b => b.id)]
    const taya = ids[Math.floor(Math.random() * ids.length)]
    const players: Record<string, Player> = {
      you: { ...me, name: me.name || 'Ikaw', out: false },
    }
    BOTS.forEach((b, i) => {
      players[b.id] = {
        name: b.name,
        color: CHARS[b.ch][2],
        ready: true,
        x: Math.sin(i + 1) * 4,
        y: 0,
        z: Math.cos(i + 1) * 4,
        r: 0,
        ch: b.ch,
        tg: 0,
        a: 0,
        out: false,
      }
    })
    this.state = { phase: 'count', t: 3, taya, winner: '', players }
    this.timer = setInterval(() => {
      if (this.closed) return
      this.tick()
      onChange()
    }, 66)
  }

  private finish(winner: string) {
    this.state.phase = 'end'
    this.state.winner = winner
  }

  private tick() {
    const s = this.state
    const now = Date.now()
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000))
    this.last = now
    s.players[this.id] = { ...s.players[this.id], ...this.me, out: s.players[this.id]?.out ?? false, name: this.me.name || 'Ikaw' }

    step(s, dt)
  }

  start() { /* practice begins in the countdown */ }

  lobby() {
    if (this.state.phase !== 'end') return
    const ids = Object.keys(this.state.players)
    Object.assign(this.state, {
      phase: 'count',
      t: 3,
      winner: '',
      taya: ids[Math.floor(Math.random() * ids.length)],
    })
    Object.values(this.state.players).forEach(p => { p.out = false; p.tg = 0 })
  }

  close() {
    if (this.closed) return
    this.closed = true
    clearInterval(this.timer)
  }
}
