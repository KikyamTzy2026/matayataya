import Peer, { type DataConnection } from 'peerjs'

export type Me = {
  name: string; color: string; ready: boolean
  x: number; y: number; z: number; r: number
  ch: number; tg: number; a: number
}
export type Player = Me & { out: boolean }
export type State = {
  phase: 'lobby' | 'count' | 'play' | 'end'
  t: number; taya: string; winner: string; players: Record<string, Player>
}

const env = (import.meta as any).env ?? {}
const PRE = 'mataya-makoyx-'
const opts: any = {}
if (env.VITE_PEER_HOST) {
  Object.assign(opts, { host: env.VITE_PEER_HOST, port: +(env.VITE_PEER_PORT || 443), secure: true })
}
if (env.VITE_ICE_SERVERS) {
  try { opts.config = { iceServers: JSON.parse(env.VITE_ICE_SERVERS) } }
  catch { console.warn('VITE_ICE_SERVERS must contain valid JSON; using PeerJS defaults.') }
}

const finite = (v: unknown, fallback = 0, min = -1000, max = 1000) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback
}
const clean = (d: any): Me => ({
  name: String(d?.name ?? 'Player').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 16) || 'Player',
  color: typeof d?.color === 'string' && /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#c0392b',
  ready: !!d?.ready,
  x: finite(d?.x, 0, -60, 60), y: finite(d?.y, 0, 0, 30), z: finite(d?.z, 0, -60, 60),
  r: ((finite(d?.r) + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI,
  ch: Math.abs((finite(d?.ch) | 0)) % 12,
  tg: Math.max(0, finite(d?.tg) | 0),
  a: Math.max(0, Math.min(3, finite(d?.a) | 0))
})

function parseState(value: any): State | null {
  if (!value || !['lobby', 'count', 'play', 'end'].includes(value.phase)
    || !value.players || typeof value.players !== 'object' || Array.isArray(value.players)) return null
  const players: Record<string, Player> = {}
  for (const [id, raw] of Object.entries(value.players).slice(0, 8)) {
    if (!id || !raw || typeof raw !== 'object') continue
    players[id] = { ...clean(raw), out: !!(raw as any).out }
  }
  return {
    phase: value.phase, t: finite(value.t, 0, 0, 120),
    taya: String(value.taya ?? '').slice(0, 128),
    winner: String(value.winner ?? '').slice(0, 64), players
  }
}

export class Room {
  state: State = { phase: 'lobby', t: 0, taya: '', winner: '', players: {} }
  id = ''
  private peer: Peer
  private conns = new Map<string, DataConnection>()
  private up?: DataConnection
  private timer: ReturnType<typeof setInterval>
  private last = Date.now()
  private seen = 0
  private cd = 0
  private closed = false
  private lastInput = new Map<string, number>()

  constructor(
    public isHost: boolean,
    public code: string,
    public me: Me,
    onChange: () => void,
    onFail: (m: string) => void
  ) {
    this.peer = isHost ? new Peer(PRE + code, opts) : new Peer(opts)
    this.peer.on('error', e => {
      if (this.closed) return
      const message = e.type === 'peer-unavailable'
        ? 'No room has that code.'
        : e.type === 'unavailable-id'
          ? 'That room code is already in use. Create another room.'
          : `Connection failed (${e.type}). Check your connection and try again.`
      onFail(message)
    })

    this.peer.on('open', pid => {
      this.id = pid
      if (isHost) { onChange(); return }
      const c = this.up = this.peer.connect(PRE + code, { reliable: true })
      c.on('data', value => {
        const next = parseState(value)
        if (!next) return
        this.state = next
        onChange()
      })
      c.on('error', () => onFail('Could not communicate with the host. Try rejoining.'))
      c.on('close', () => { if (!this.closed) onFail('The host left, so the match ended.') })
    })

    this.peer.on('connection', c => {
      if (!isHost) { c.close(); return }
      c.on('data', value => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return
        const old = this.state.players[c.peer]
        if (!old && this.conns.size >= 7) { c.close(); return }
        const incoming = clean(value)
        const now = Date.now()
        const elapsed = Math.max(0.066, Math.min(0.5, (now - (this.lastInput.get(c.peer) ?? now - 66)) / 1000))
        this.lastInput.set(c.peer, now)

        // Keep match-critical state on the host. Clients may move their own avatar,
        // but cannot mark themselves out, change the selected Taya, or ready up mid-round.
        let x = incoming.x, z = incoming.z, y = incoming.y
        if (old) {
          const dx = x - old.x, dz = z - old.z
          const distance = Math.hypot(dx, dz)
          const maxDistance = Math.min(3, 0.75 + elapsed * 12)
          if (distance > maxDistance) {
            const scale = maxDistance / distance
            x = old.x + dx * scale
            z = old.z + dz * scale
          }
          y = Math.max(old.y - 2.5, Math.min(old.y + 2.5, y))
        }
        const canTag = this.state.phase === 'play' && c.peer === this.state.taya
        const nextTag = canTag && old && incoming.tg > old.tg ? old.tg + 1 : (old?.tg ?? 0)
        this.conns.set(c.peer, c)
        this.state.players[c.peer] = {
          ...incoming,
          x, y, z,
          ready: this.state.phase === 'lobby' ? incoming.ready : (old?.ready ?? false),
          tg: nextTag,
          out: old?.out ?? (this.state.phase !== 'lobby')
        }
        onChange()
      })
      c.on('error', () => { this.conns.delete(c.peer) })
      c.on('close', () => {
        this.conns.delete(c.peer)
        this.lastInput.delete(c.peer)
        delete this.state.players[c.peer]
        if (c.peer === this.state.taya && this.state.phase !== 'lobby' && this.state.phase !== 'end') {
          this.finish('Nobody: the Taya left')
        }
        onChange()
      })
    })

    this.timer = setInterval(() => {
      if (this.closed) return
      if (!isHost) {
        if (this.up?.open) this.up.send(this.me)
        return
      }
      if (!this.id) return
      this.tick()
      this.conns.forEach(c => { if (c.open) c.send(this.state) })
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
    const dt = Math.min(.1, Math.max(0, (now - this.last) / 1000))
    this.last = now
    s.players[this.id] = { ...clean(this.me), out: s.players[this.id]?.out ?? false }

    if (s.phase === 'count') {
      s.t -= dt
      if (s.t <= 0) {
        s.phase = 'play'
        s.t = 120
        this.seen = s.players[s.taya]?.tg ?? 0
      }
    } else if (s.phase === 'play') {
      s.t -= dt
      const taya = s.players[s.taya]
      if (!taya) { this.finish('Nobody: the Taya left'); return }
      const runners = Object.entries(s.players).filter(([id, p]) => id !== s.taya && !p.out)
      if (taya.tg !== this.seen) {
        this.seen = taya.tg
        if (now - this.cd > 800) {
          this.cd = now
          for (const [, p] of runners) {
            if (Math.hypot(p.x - taya.x, p.z - taya.z) < 2.2 && Math.abs(p.y - taya.y) < 1.4) p.out = true
          }
        }
      }
      if (runners.length > 0 && runners.every(([, p]) => p.out)) this.finish('Taya')
      else if (s.t <= 0) this.finish('Runners')
    }
  }

  start() {
    if (!this.isHost || this.state.phase !== 'lobby') return
    const ids = Object.keys(this.state.players)
    if (ids.length < 2 || ids.some(id => id !== this.id && !this.state.players[id].ready)) return
    ids.forEach(id => { this.state.players[id].out = false })
    this.cd = 0
    Object.assign(this.state, {
      phase: 'count', t: 5, winner: '',
      taya: ids[Math.floor(Math.random() * ids.length)]
    })
  }

  lobby() {
    if (!this.isHost || this.state.phase !== 'end') return
    this.state.phase = 'lobby'
    this.state.t = 0
    this.state.taya = ''
    this.state.winner = ''
    Object.values(this.state.players).forEach(p => { p.out = false; p.ready = false })
  }

  close() {
    if (this.closed) return
    this.closed = true
    clearInterval(this.timer)
    this.conns.forEach(c => c.close())
    this.conns.clear()
    this.peer.destroy()
  }
}
