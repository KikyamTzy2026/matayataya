import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { CHARS } from './chars'
import { character } from './rig'
import { isIt } from './rules'
import { Room, type Player } from './net'
import { LocalMatch } from './local'
import { startGame, type Match } from './game'
import { settings } from './settings'

const Logo = () => (
  <header className="brand">
    <img src="/brand/mataya-taya-logo.svg" alt="MATAYA TAYA" />
    <b>BY MAKOYX</b>
    <small>HABULAN. TUMAKBO. MANALO.</small>
  </header>
)

const Hold = ({ code, text }: { code: string; text: string }) => (
  <button
    type="button"
    onPointerDown={() => settings.keys.add(code)}
    onPointerUp={() => settings.keys.delete(code)}
    onPointerLeave={() => settings.keys.delete(code)}
    onPointerCancel={() => settings.keys.delete(code)}
  >{text}</button>
)

function GameView({ room, onExit }: { room: Match; onExit: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => startGame(ref.current!, room), [room])
  const s = room.state
  const me = s.players[room.id]
  const isTaya = isIt(s, room.id)
  const free = Object.keys(s.players).filter(id => !isIt(s, id)).length
  const won = (s.winner === 'Taya') === isTaya
  return (
    <div className="game-shell">
      <canvas ref={ref} className="game-canvas" />
      <div className="hud top">
        <b>{isTaya ? 'Ikaw ay TAYA' : 'HINDI ka Taya'} · {free} hindi pa huli</b>
        <span>{s.phase === 'count' ? `Handa sa ${Math.ceil(s.t)}` : `${Math.max(0, Math.ceil(s.t))}s`}</span>
        {s.phase === 'end' ? (
          <div className="end-card">
            <p>{won ? 'Panalo ka!' : 'Talo ka'} · {Object.keys(s.players).length - free} Taya, {free} hindi nahuli</p>
          <h2>{s.winner === 'Taya' ? 'PANALO ANG TAYA!' : s.winner === 'Runners' ? 'PANALO ANG HINDI TAYA!' : s.winner}</h2>
            {room.isHost ? <button type="button" onClick={() => room.lobby()}>{room.local ? 'Maglaro ulit' : 'Back to lobby'}</button> : <p>Waiting for the host</p>}
          </div>
        ) : (
          <p>{isTaya ? 'Hawakan ang mga hindi Taya' : 'Layuan ang Taya'}</p>
        )}
      </div>
      <div className="hud list">
        <b>Hanapin si {settings.target}</b>
        <span>{settings.score} · best {settings.best}</span>
        {Object.entries(s.players).map(([i, p]) => (
          <div key={i}>{p.name}{isIt(s, i) ? ' · TAYA' : ' · hindi Taya'}</div>
        ))}
      </div>
      <button type="button" className="hud exit" onClick={onExit}>Exit</button>
      <div className="crosshair" />
      <div className="hud touch">
        <Hold code="Space" text="Jump" />
        <Hold code="ShiftLeft" text="Sprint" />
        <Hold code="KeyC" text="Crouch" />
        <Hold code="KeyT" text="TAYA" />
      </div>
    </div>
  )
}

function Preview({ ch, tint }: { ch: number; tint: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5))
    r.setSize(canvas.clientWidth || 180, canvas.clientHeight || 240, false)
    r.outputColorSpace = THREE.SRGBColorSpace
    r.toneMapping = THREE.ACESFilmicToneMapping
    const scene = new THREE.Scene()
    const cam = new THREE.PerspectiveCamera(32, 0.75, 0.1, 20)
    const c = character(ch, tint)
    const sun = new THREE.DirectionalLight('#fff4e0', 2.2)
    sun.position.set(2, 4, 3)
    scene.add(c.g, sun, new THREE.HemisphereLight('#d7ecff', '#6b4a32', 0.9))
    cam.position.set(0, 1.15, 3.5)
    cam.lookAt(0, 0.95, 0)
    let last = performance.now()
    r.setAnimationLoop(t => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      const walk = Math.floor(t / 2200) % 3
      c.g.rotation.y = Math.PI + Math.sin(t / 1400) * 0.7
      c.update(walk === 0 ? 0 : walk === 1 ? 1 : 2, Math.floor(t / 2200) % 5 === 4, dt, false)
      r.render(scene, cam)
    })
    return () => { r.setAnimationLoop(null); c.dispose(); r.dispose() }
  }, [ch, tint])
  return <canvas ref={ref} className="preview-canvas" />
}

export function GameApp() {
  const [name, setName] = useState('')
  const [ch, setCh] = useState(0)
  const [view, setView] = useState('splash')
  const [tint, setTint] = useState('')
  const [code, setCode] = useState('')
  const [room, setRoom] = useState<Match | null>(null)
  const [msg, setMsg] = useState('')
  const [, redraw] = useState(0)
  const leave = (m = '') => {
    setRoom(r => { r?.close(); return null })
    setMsg(m)
    setView('menu')
  }
  const me = () => ({
    name: name.trim() || 'Ikaw',
    color: tint || CHARS[ch][2],
    ch, tg: 0, a: 0, ready: false, x: 0, y: 0, z: 0, r: 0,
  })
  const practice = () => {
    setMsg('')
    setRoom(new LocalMatch({ ...me(), ready: true }, () => redraw(n => n + 1), leave))
  }
  const enter = (host: boolean) => {
    const c = host ? Math.random().toString(36).slice(2, 7).toUpperCase() : code.trim().toUpperCase()
    if (!name.trim() || !c) return setMsg(host ? 'Ilagay muna ang pangalan mo.' : 'Kailangan ng pangalan at room code.')
    setMsg('Connecting…')
    setRoom(new Room(host, c, { ...me(), name: name.trim() }, () => redraw(n => n + 1), leave))
  }
  useEffect(() => {
    const t = setTimeout(() => setView('menu'), 700)
    for (let i = 1; i <= 12; i++) { fetch(`/models/char${i}.glb`).catch(() => undefined) }
    return () => clearTimeout(t)
  }, [])
  const back = <button type="button" onClick={() => setView('menu')}>Bumalik</button>

  if (room && room.state.phase !== 'lobby') return <GameView room={room} onExit={() => leave()} />

  if (view === 'splash') {
    return (
      <main className="game-menu splash">
        <Logo />
        <p>Binubuksan ang kalye…</p>
        <div className="loading-bar"><i /></div>
      </main>
    )
  }
  if (!room && view === 'chars') {
    return (
      <main className="game-menu">
        <Preview ch={ch} tint={tint} />
        <b>{CHARS[ch][0]}</b>
        <label>Kulay ng damit
          <input type="color" value={tint || CHARS[ch][2]} onChange={e => setTint(e.target.value)} />
        </label>
        <div className="char-grid">
          {CHARS.map((c, i) => (
            <button type="button" key={c[0]} className={i === ch ? 'on' : ''} onClick={() => setCh(i)}>{c[0]}</button>
          ))}
        </div>
        {back}
      </main>
    )
  }
  if (!room && view === 'help') {
    return (
      <main className="game-menu">
        <h2>Paano maglaro</h2>
        <p>Ang mahawakan ng Taya ay magiging Taya rin.</p>
        <label>Ilang minuto (host): <select defaultValue={settings.mins} onChange={e => { settings.mins = Number(e.target.value) }}>
          {[1, 3, 5].map(v => <option key={v} value={v}>{v}</option>)}
        </select></label>
        <p>Side quest: hanapin ang taong nakasulat sa kaliwa at pindutin ang TAYA sa tabi niya.</p>
        <p>PC: WASD, mouse look, Shift sprint, Space jump, C crouch, T tag. Phone: kaliwang joystick, kanang drag para lumingon.</p>
        {back}
      </main>
    )
  }
  if (!room && view === 'settings') {
    return (
      <main className="game-menu">
        <h2>Settings</h2>
        <button type="button" onClick={() => { settings.sound = !settings.sound; redraw(n => n + 1) }}>Tunog: {settings.sound ? 'on' : 'off'}</button>
        <label>Bilis ng camera
          <input type="range" min={0.4} max={2} step={0.1} defaultValue={settings.sens} onChange={e => { settings.sens = +e.target.value }} />
        </label>
        <div className="seg">
          {(['LOW', 'MEDIUM', 'HIGH'] as const).map((n, i) => (
            <button type="button" key={n} className={settings.q === i ? 'on' : ''} onClick={() => { settings.q = i; redraw(v => v + 1) }}>{n}</button>
          ))}
        </div>
        <p className="note">High ang default. Sa phone, pareho ang kalye pero mas mahinahon ang resolution at anino para hindi mag-init ang GPU. Mag-aapply sa susunod na laro.</p>
        {back}
      </main>
    )
  }
  if (!room) {
    return (
      <main className="game-menu home">
        <Logo />
        <p className="tagline">ANG LARO NG KABATAAN. ANG LABAN NG KALIGTASAN.</p>
        <input placeholder="Pangalan" maxLength={16} value={name} onChange={e => setName(e.target.value)} />
        <button type="button" onClick={() => setView('chars')}>Tauhan: {CHARS[ch][0]}</button>
        <div className="row">
          <button type="button" onClick={() => setView('help')}>Paano</button>
          <button type="button" onClick={() => setView('settings')}>Settings</button>
        </div>
        <button type="button" className="primary" onClick={practice}>Maglaro sa Tondo</button>
        <button type="button" onClick={() => enter(true)}>Gumawa ng room</button>
        <input placeholder="Room code" maxLength={5} value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
        <button type="button" onClick={() => enter(false)}>Sumali</button>
        {msg ? <small>{msg}</small> : <small>Practice lang, o room kasama ang mga kaibigan.</small>}
      </main>
    )
  }

  const s = room.state
  const ps = Object.entries(s.players) as [string, Player][]
  const canStart = ps.length > 1 && ps.every(([i, p]) => i === room.id || p.ready)
  return (
    <main className="game-menu">
      <Logo />
      {!ps.length ? <p>Connecting…</p> : (
        <>
          <h2>Room {room.code}</h2>
          <p>Tondo · sabihin ang code sa kabilang phone</p>
          {ps.map(([i, p]) => (
            <div key={i} className="roster">{p.name} · {CHARS[p.ch]?.[0] ?? 'Player'} {i === room.id ? '· ikaw' : p.ready ? '· ready' : '· naghihintay'}</div>
          ))}
          {room.isHost
            ? <button type="button" className="primary" disabled={!canStart} onClick={() => room.start()}>Simulan</button>
            : <button type="button" onClick={() => { room.me.ready = !room.me.ready }}>{s.players[room.id]?.ready ? 'Not ready' : 'Ready'}</button>}
        </>
      )}
      <button type="button" onClick={() => leave()}>Umalis</button>
    </main>
  )
}
