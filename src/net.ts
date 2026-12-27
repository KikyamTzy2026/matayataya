import Peer, { type DataConnection } from 'peerjs'
export type Me = { name:string; color:string; ready:boolean; x:number; y:number; z:number; r:number; ch:number; tg:number }
export type Player = Me & { out:boolean }
export type State = { phase:'lobby'|'count'|'play'|'end'; t:number; taya:string; winner:string; players:Record<string,Player> }
const env = (import.meta as any).env, PRE = 'mataya-makoyx-'
const opts:any = {}
if (env.VITE_PEER_HOST) Object.assign(opts,{host:env.VITE_PEER_HOST,port:+(env.VITE_PEER_PORT||443),secure:true})
if (env.VITE_ICE_SERVERS) opts.config = { iceServers: JSON.parse(env.VITE_ICE_SERVERS) }
const clean = (d:any):Me => ({ name:String(d.name).slice(0,16), color:/^#[0-9a-f]{6}$/i.test(d.color)?d.color:'#c0392b', ready:!!d.ready, x:+d.x||0, y:+d.y||0, z:+d.z||0, r:+d.r||0, ch:Math.abs(d.ch|0)%12, tg:d.tg|0 })

export class Room {
  state:State = { phase:'lobby', t:0, taya:'', winner:'', players:{} }
  id = ''; private peer:Peer; private conns = new Map<string,DataConnection>(); private up?:DataConnection; private timer:any; private last = Date.now(); private seen = 0; private cd = 0
  constructor(public isHost:boolean, public code:string, public me:Me, onChange:()=>void, onFail:(m:string)=>void) {
    this.peer = isHost ? new Peer(PRE+code, opts) : new Peer(opts)
    this.peer.on('error', e => onFail(e.type==='peer-unavailable' ? 'No room has that code.' : `Connection failed (${e.type}). Try again.`))
    this.peer.on('open', pid => {
      if (isHost) { this.id = pid }
      else {
        this.id = pid
        const c = this.up = this.peer.connect(PRE+code)
        c.on('data', s => { this.state = s as State; onChange() })
        c.on('close', () => onFail('The host left, so the match ended.'))
      }
    })
    this.peer.on('connection', c => {
      if (!isHost) return c.close()
      c.on('data', d => {
        const old = this.state.players[c.peer]
        if (!old && this.conns.size >= 7) return c.close()
        this.conns.set(c.peer, c)
        this.state.players[c.peer] = { ...clean(d), out: old ? old.out : this.state.phase!=='lobby' }
      })
      c.on('close', () => { this.conns.delete(c.peer); delete this.state.players[c.peer]; if (c.peer===this.state.taya && this.state.phase!=='lobby') this.finish('Nobody: the Taya left') })
    })
    this.timer = setInterval(() => {
      if (!isHost) { if (this.up?.open) this.up.send(this.me); return }
      if (!this.id) return
      this.tick(); this.conns.forEach(c => c.open && c.send(this.state)); onChange()
    }, 66)
  }
  private finish(w:string) { this.state.phase='end'; this.state.winner=w }
  private tick() {
    const s = this.state, now = Date.now(), dt = (now-this.last)/1000; this.last = now
    s.players[this.id] = { ...this.me, out: s.players[this.id]?.out ?? false }
    if (s.phase==='count' && (s.t-=dt)<=0) { s.phase='play'; s.t=120; this.seen=s.players[s.taya].tg }
    else if (s.phase==='play') {
      s.t-=dt
      const T = s.players[s.taya], runners = Object.entries(s.players).filter(([i,p]) => i!==s.taya && !p.out)
      if (T.tg!==this.seen) { this.seen=T.tg
        if (now-this.cd>800) { this.cd=now; for (const [,p] of runners) if (Math.hypot(p.x-T.x,p.z-T.z)<2.2 && Math.abs(p.y-T.y)<1.4) p.out=true } }
      if (runners.every(([,p])=>p.out)) this.finish('Taya'); else if (s.t<=0) this.finish('Runners')
    }
  }
  start() {
    const ids = Object.keys(this.state.players)
    if (ids.length<2 || ids.some(i => i!==this.id && !this.state.players[i].ready)) return
    ids.forEach(i => this.state.players[i].out=false)
    Object.assign(this,{ cd:0 })
    Object.assign(this.state,{ phase:'count', t:5, winner:'', taya:ids[Math.floor(Math.random()*ids.length)] })
  }
  lobby() { this.state.phase='lobby'; Object.values(this.state.players).forEach(p=>p.out=false) }
  close() { clearInterval(this.timer); this.peer.destroy() }
}
