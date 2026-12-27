import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as THREE from 'three'
import { CHARS } from './chars'
import { character } from './rig'
import { Room, type Player } from './net'
import { startGame, input } from './game'

const Logo = () => <header><h1>MATAYA TAYA</h1><b>by MAKOYX</b></header>
const Hold = ({ code, text }:{ code:string; text:string }) =>
  <button onPointerDown={()=>input.keys.add(code)} onPointerUp={()=>input.keys.delete(code)} onPointerLeave={()=>input.keys.delete(code)} onPointerCancel={()=>input.keys.delete(code)}>{text}</button>

function Game({ room }:{ room:Room }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => startGame(ref.current!, room), [room])
  const s = room.state, me = s.players[room.id], taya = s.players[s.taya], isTaya = s.taya===room.id
  const won = (s.winner==='Taya')===isTaya
  return <><canvas ref={ref}/>
    <div className="hud top"><b>Taya: {taya?.name}</b><br/>{s.phase==='count'?`Starting in ${Math.ceil(s.t)}`:`${Math.max(0,Math.ceil(s.t))}s`}<br/>
      {s.phase==='end' ? <><h2>{s.winner.startsWith('Nobody')?s.winner:won?'You win!':'You lose'}</h2>{room.isHost?<button onClick={()=>room.lobby()}>Back to lobby</button>:'Waiting for the host'}</>
      : me?.out ? 'You are spectating' : isTaya ? 'Tag every runner' : 'Stay away from the Taya'}</div>
    <div className="hud list"><b>Hanapin si {input.target} ({input.score})</b>{Object.entries(s.players).map(([i,p])=><div key={i}>{p.name}{i===s.taya?' (Taya)':p.out?' (out)':''}</div>)}</div>
    <div className="hud touch"><Hold code="Space" text="Jump"/><Hold code="ShiftLeft" text="Sprint"/><Hold code="KeyC" text="Crouch"/><Hold code="KeyT" text="TAYA"/></div></>
}

function Preview({ ch, tint }:{ ch:number; tint:string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const r = new THREE.WebGLRenderer({ canvas:ref.current!, alpha:true, antialias:true }); r.setSize(180,240,false)
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35,.75), c = character(ch,tint), g = c.g, sun = new THREE.DirectionalLight('#ffffff',2); sun.position.set(1,3,-4)
    scene.add(g, sun, new THREE.HemisphereLight('#ffffff','#554433',2)); cam.position.set(0,1.1,3.6); cam.lookAt(0,.98,0)
    r.setAnimationLoop(t => { g.rotation.y=Math.PI+t/900; c.update(0,false,.016); g.position.y=Math.sin(t/500)*.015; r.render(scene,cam) })
    return () => { r.setAnimationLoop(null); r.dispose() }
  }, [ch,tint])
  return <canvas ref={ref} style={{ width:180, height:240, flex:'none' }}/>
}
function App() {
  const [name,setName] = useState(''), [ch,setCh] = useState(0), [view,setView] = useState('load'), [tint,setTint] = useState(''), [code,setCode] = useState('')
  const [room,setRoom] = useState<Room|null>(null), [msg,setMsg] = useState(''), [,redraw] = useState(0)
  const leave = (m='') => { setRoom(r => { r?.close(); return null }); setMsg(m) }
  const enter = (host:boolean) => {
    const c = host ? Math.random().toString(36).slice(2,7).toUpperCase() : code.trim().toUpperCase()
    if (!name.trim() || !c) return setMsg(host?'Enter your name first.':'Enter your name and a room code.')
    setMsg('Connecting…')
    setRoom(new Room(host, c, { name:name.trim(), color:tint||CHARS[ch][2], ch, tg:0, a:0, ready:false, x:0,y:0,z:0,r:0 }, ()=>redraw(n=>n+1), leave))
  }
  useEffect(() => { const t=setTimeout(()=>setView('menu'),1200); return () => clearTimeout(t) }, [])
  const back = <button onClick={()=>setView('menu')}>Confirm / back</button>
  if (view==='load') return <main className="menu"><Logo/><p>Loading…</p></main>
  if (!room && view==='chars') return <main className="menu"><Preview ch={ch} tint={tint}/><label>Shirt color <input type="color" value={tint||CHARS[ch][2]} onChange={e=>setTint(e.target.value)}/></label><b>{CHARS[ch][0]}</b>
    <div style={{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:6}}>{CHARS.map((c,i)=><button key={i} style={{opacity:i===ch?1:.55}} onClick={()=>setCh(i)}>{c[0]}</button>)}</div>{back}</main>
  if (!room && view==='help') return <main className="menu"><h2>How to play</h2><p>One random player is the Taya. Get close and press T (or TAYA) to tag. Runners survive 2 minutes.<br/>Side goal: find the named person and press T beside them.<br/>WASD move, mouse look, Shift run, Space jump, C crouch.</p>{back}</main>
  if (!room && view==='settings') return <main className="menu"><h2>Settings</h2><button onClick={()=>{ input.sound=!input.sound; redraw(n=>n+1) }}>Sound: {input.sound?'on':'off'}</button>
    <label>Camera speed <input type="range" min=".4" max="2" step=".1" defaultValue={input.sens} onChange={e=>input.sens=+e.target.value}/></label><div>Graphics: {['LOW','MEDIUM','HIGH'].map((n,i)=><button key={n} style={{opacity:input.q===i?1:.5}} onClick={()=>{ input.q=i; redraw(v=>v+1) }}>{n}</button>)}</div>{back}</main>
  if (!room) return <main className="menu"><Logo/><p>Ang laro ng kabataan. Ang laban ng kaligtasan.</p>
    <input placeholder="Your name" maxLength={16} value={name} onChange={e=>setName(e.target.value)}/>
    <button onClick={()=>setView('chars')}>Character select: {CHARS[ch][0]}</button>
    <div style={{display:'flex',gap:8}}><button onClick={()=>setView('help')}>How to play</button><button onClick={()=>setView('settings')}>Settings</button></div>
    <button onClick={()=>enter(true)}>Play: create room</button>
    <input placeholder="Room code" maxLength={5} value={code} onChange={e=>setCode(e.target.value)}/>
    <button onClick={()=>enter(false)}>Join room</button><small>{msg}</small></main>
  const s = room.state, ps = Object.entries(s.players) as [string, Player][]
  if (s.phase!=='lobby') return <Game room={room}/>
  const canStart = ps.length>1 && ps.every(([i,p])=>i===room.id||p.ready)
  return <main className="menu"><Logo/>
    {!ps.length ? <p>Connecting…</p> : <><h2>Room {room.code}</h2><p>Tondo, Taya survival</p>
    {ps.map(([i,p])=><div key={i}>{p.name} ({CHARS[p.ch][0]}) {i===room.id?'(you)':p.ready?'ready':'not ready'}</div>)}
    {room.isHost ? <button disabled={!canStart} onClick={()=>room.start()}>Start game</button>
      : <button onClick={()=>{ room.me.ready=!room.me.ready }}>{s.players[room.id]?.ready?'Not ready':'Ready'}</button>}</>}
    <button onClick={()=>leave()}>Leave room</button></main>
}
createRoot(document.getElementById('root')!).render(<App/>)
