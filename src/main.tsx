import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Room } from './net'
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
    <div className="hud list">{Object.entries(s.players).map(([i,p])=><div key={i}>{p.name}{i===s.taya?' (Taya)':p.out?' (out)':''}</div>)}</div>
    <div className="hud touch"><Hold code="Space" text="Jump"/><Hold code="ShiftLeft" text="Sprint"/><Hold code="KeyC" text="Crouch"/></div></>
}

function App() {
  const [name,setName] = useState(''), [color,setColor] = useState('#c0392b'), [code,setCode] = useState('')
  const [room,setRoom] = useState<Room|null>(null), [msg,setMsg] = useState(''), [,redraw] = useState(0)
  const leave = (m='') => { setRoom(r => { r?.close(); return null }); setMsg(m) }
  const enter = (host:boolean) => {
    const c = host ? Math.random().toString(36).slice(2,7).toUpperCase() : code.trim().toUpperCase()
    if (!name.trim() || !c) return setMsg(host?'Enter your name first.':'Enter your name and a room code.')
    setMsg('Connecting…')
    setRoom(new Room(host, c, { name:name.trim(), color, ready:false, x:0,y:0,z:0,r:0 }, ()=>redraw(n=>n+1), leave))
  }
  if (!room) return <main className="menu"><Logo/><p>Ang laro ng kabataan. Ang laban ng kaligtasan.</p>
    <input placeholder="Your name" maxLength={16} value={name} onChange={e=>setName(e.target.value)}/>
    <label>Shirt color <input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
    <button onClick={()=>enter(true)}>Create room</button>
    <input placeholder="Room code" maxLength={5} value={code} onChange={e=>setCode(e.target.value)}/>
    <button onClick={()=>enter(false)}>Join room</button><small>{msg}</small></main>
  const s = room.state, ps = Object.entries(s.players)
  if (s.phase!=='lobby') return <Game room={room}/>
  const canStart = ps.length>1 && ps.every(([i,p])=>i===room.id||p.ready)
  return <main className="menu"><Logo/>
    {!ps.length ? <p>Connecting…</p> : <><h2>Room {room.code}</h2><p>Tondo, Taya survival</p>
    {ps.map(([i,p])=><div key={i} style={{color:p.color}}>{p.name} {i===room.id?'(you)':p.ready?'ready':'not ready'}</div>)}
    {room.isHost ? <button disabled={!canStart} onClick={()=>room.start()}>Start game</button>
      : <button onClick={()=>{ room.me.ready=!room.me.ready }}>{s.players[room.id]?.ready?'Not ready':'Ready'}</button>}</>}
    <button onClick={()=>leave()}>Leave room</button></main>
}
createRoot(document.getElementById('root')!).render(<App/>)
