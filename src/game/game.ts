import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Me, State } from './net'
import { character } from './rig'
import { buildWorld } from './world'
import { addDecor } from './decor'
import { addBarrio } from './barrio'
import { addTambayan } from './tambayan'
import { movers } from './movers'
import { isIt } from './rules'
import { settings } from './settings'
import { burst, loop, tone } from './audio'

export type Match = {
  id: string
  code: string
  isHost: boolean
  local?: boolean
  state: State
  me: Me
  lobby: () => void
  close: () => void
  start: () => void
}

type Probe = {
  getYaw: () => number
  getSpeed: () => number
  getPhase: () => string
  getPos: () => { x: number; y: number; z: number }
  setKeys: (codes: string[]) => void
}

declare global {
  interface Window { __controlsTest?: Probe }
}

function sky() {
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 256
  const g = c.getContext('2d')!
  const k = g.createLinearGradient(0, 0, 0, 256)
  k.addColorStop(0, '#2f6fc4')
  k.addColorStop(0.55, '#8fc4ee')
  k.addColorStop(1, '#ffd9a8')
  g.fillStyle = k
  g.fillRect(0, 0, 4, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function startGame(canvas: HTMLCanvasElement, room: Match) {
  const Q = Math.max(0, Math.min(2, settings.q | 0)) as 0 | 1 | 2
  const mobile = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent)
  const prCap = [1, mobile ? 1 : 1.25, mobile ? 1.1 : 1.5][Q]
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: Q === 2 && !mobile, powerPreference: 'high-performance', alpha: false,
  })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, prCap))
  renderer.shadowMap.enabled = Q > 0
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.background = sky()
  scene.fog = new THREE.Fog('#c5b89a', Q === 0 ? 26 : 42, Q === 0 ? 95 : 150)
  const cam = new THREE.PerspectiveCamera(72, 1, 0.1, 220)
  cam.rotation.order = 'YXZ'
  scene.add(new THREE.HemisphereLight('#cfe3ff', '#8a6a48', 0.95))
  const sun = new THREE.DirectionalLight('#ffd09a', 2.9)
  sun.position.set(18, 28, 10)
  sun.castShadow = Q > 0
  const shadowSize = [512, mobile ? 768 : 1024, mobile ? 1024 : 2048][Q]
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 })
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sun, sun.target)
  if (Q > 0) {
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.32
    pmrem.dispose()
  }

  const city = buildWorld(scene, Q)
  movers.length = 0
  const boxes = [...city.boxes, ...addDecor(scene, Q), ...addBarrio(scene, Q), ...addTambayan(scene, Q)]
  const keep = [4, 8, 12][Q]
  city.npcs.forEach((npc, i) => { if (i >= keep) npc.g.visible = false })
  const newTarget = () => {
    const list = city.npcs.filter(n => n.g.visible)
    const pick = (list.length ? list : city.npcs)
    settings.target = pick[Math.floor(Math.random() * pick.length)].name
  }
  newTarget()

  const others = new Map<string, { g: THREE.Group; c: ReturnType<typeof character>; tag: THREE.Sprite; tg: number; swing: number; prevR: number }>()
  const nameTag = (text: string) => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 64
    const g = c.getContext('2d')!
    g.font = '700 34px Barlow, sans-serif'
    g.textAlign = 'center'
    g.strokeStyle = '#1a120c'
    g.lineWidth = 5
    g.strokeText(text, 128, 42)
    g.fillStyle = '#fff6d8'
    g.fillText(text, 128, 42)
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }))
    s.scale.set(1.6, 0.4, 1)
    return s
  }
  const makeBody = (name: string, ch: number, color: string) => {
    const c = character(ch, color)
    const tag = nameTag(name)
    tag.position.y = 2.15
    c.g.add(tag)
    scene.add(c.g)
    return { g: c.g, c, tag, tg: -1, swing: 0, prevR: 0 }
  }

  const self = character(room.me.ch, room.me.color)
  scene.add(self.g)
  const pos = new THREE.Vector3((Math.random() - 0.5) * 6, 0, (Math.random() - 0.5) * 6)
  const vel = new THREE.Vector3()
  let yaw = 0, pitch = 0, vy = 0, eye = 1.62, bob = 0, prev = '', raf = 0, t0 = performance.now(), prevYaw = 0
  let camD = 3.6
  let wasT = false, lastTag = 0, steps = 0, air = false, lastSec = 0, lastPhase = '', outs = 0
  const amb = loop(350)
  const engine = loop(420, true)
  const ring = document.createElement('div')
  ring.className = 'stick-ring'
  document.body.appendChild(ring)
  const hint = document.createElement('div')
  hint.className = 'look-hint'
  hint.textContent = mobile ? 'Drag the right side to look' : 'Click the street to look around'
  document.body.appendChild(hint)
  const radar = document.createElement('div')
  radar.style.cssText = 'position:fixed;top:96px;left:50%;transform:translateX(-50%);z-index:5;pointer-events:none;color:#fff;font:700 15px sans-serif;text-shadow:0 1px 3px #000;text-align:center'
  document.body.appendChild(radar)
  let stamina = 1, tired = false
  let stick: { id: number; x: number; y: number; dx: number; dy: number } | null = null
  let look: { id: number; x: number; y: number } | null = null

  const turn = (dx: number, dy: number, s: number) => {
    yaw -= dx * s * settings.sens
    pitch = Math.max(-1.2, Math.min(1.15, pitch - dy * s * settings.sens))
  }
  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement | null)?.closest?.('button')) return
    if (e.pointerType === 'mouse') { canvas.requestPointerLock(); return }
    try { canvas.setPointerCapture(e.pointerId) } catch { /* already captured */ }
    if (e.clientX < innerWidth / 2) {
      ring.style.display = 'block'
      ring.style.left = e.clientX + 'px'
      ring.style.top = e.clientY + 'px'
      stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
    } else look = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      if (document.pointerLockElement === canvas) turn(e.movementX, e.movementY, 0.0022)
      return
    }
    if (stick?.id === e.pointerId) {
      stick.dx = Math.max(-1, Math.min(1, (e.clientX - stick.x) / 54))
      stick.dy = Math.max(-1, Math.min(1, (e.clientY - stick.y) / 54))
    }
    if (look?.id === e.pointerId) {
      turn(e.clientX - look.x, e.clientY - look.y, 0.0055)
      look.x = e.clientX
      look.y = e.clientY
    }
  }
  const up = (e: PointerEvent) => {
    if (stick?.id === e.pointerId) { stick = null; ring.style.display = 'none' }
    if (look?.id === e.pointerId) look = null
  }
  const kd = (e: KeyboardEvent) => {
    settings.keys.add(e.code)
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  }
  const ku = (e: KeyboardEvent) => settings.keys.delete(e.code)
  const blur = () => settings.keys.clear()
  const lockChange = () => { hint.style.display = document.pointerLockElement === canvas || mobile ? 'none' : 'block' }
  addEventListener('blur', blur)
  addEventListener('pointerlockchange', lockChange)
  canvas.addEventListener('pointerdown', down)
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', up)
  addEventListener('keydown', kd)
  addEventListener('keyup', ku)

  const floor = (x: number, z: number, y: number) => Math.max(0, ...boxes.filter(b =>
    Math.abs(x - b.x) < b.w / 2 + 0.28 && Math.abs(z - b.z) < b.d / 2 + 0.28 && b.h <= y + 0.35).map(b => b.h))
  const hit = (x: number, z: number, y: number) => boxes.some(b =>
    Math.abs(x - b.x) < b.w / 2 + 0.28 && Math.abs(z - b.z) < b.d / 2 + 0.28 && b.h > y + 0.35 && b.y0 < y + 1.45)

  const moveBots = (dt: number, now: number, s: State) => {
    if (!room.local || s.phase !== 'play') return
    for (const [id, p] of Object.entries(s.players)) {
      if (id === room.id) continue
      const it = isIt(s, id)
      let tx = 0, tz = 1
      if (it) {
        let best = 1e9
        for (const [oid, o] of Object.entries(s.players)) {
          if (oid === id || isIt(s, oid)) continue
          const d = Math.hypot(o.x - p.x, o.z - p.z)
          if (d < best) { best = d; tx = o.x - p.x; tz = o.z - p.z }
        }
      } else {
        let near = 1e9
        for (const [oid, o] of Object.entries(s.players)) {
          const d = Math.hypot(p.x - o.x, p.z - o.z)
          if (isIt(s, oid) && d < near) { near = d; tx = p.x - o.x; tz = p.z - o.z }
        }
        tx += Math.sin(now / 450 + p.ch * 2) * 2.2
        tz += Math.cos(now / 530 + p.ch) * 2.2
      }
      for (const [oid, o] of Object.entries(s.players)) {
        if (oid === id) continue
        const dx = p.x - o.x, dz = p.z - o.z
        const d2 = dx * dx + dz * dz
        if (d2 > 0.04 && d2 < 2.4) { tx += dx / d2; tz += dz / d2 }
      }
      const len = Math.hypot(tx, tz) || 1
      tx /= len; tz /= len
      const speed = it ? 6.4 : 5.25
      const nx = p.x + tx * speed * dt
      const nz = p.z + tz * speed * dt
      if (!hit(nx, p.z, 0) && Math.abs(nx) < 54) p.x = nx
      else if (!hit(p.x - tz * speed * dt, p.z, 0)) p.x -= tz * speed * dt
      if (!hit(p.x, nz, 0) && Math.abs(nz) < 54) p.z = nz
      if (Math.abs(p.x - 44) < 3 && Math.abs(Math.abs(p.z) - 20) > 2.2) p.x += (p.x > 44 ? 1 : -1) * 4 * dt
      p.y = 0
      p.r = Math.atan2(-tx, -tz)
      p.a = 2
    }
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, Math.max(0, (now - t0) / 1000))
    t0 = now
    const s = room.state
    const k = settings.keys
    const isTaya = isIt(s, room.id)
    if (s.phase === 'count' && prev !== 'count') {
      vel.set(0, 0, 0)
      vy = 0
      const ids = Object.keys(s.players).sort()
      if (room.local) {
        ids.forEach((id, i) => {
          const spot = s.taya === id ? [0, 0, 0] : [Math.sin(i * 0.9) * 7, 0, Math.cos(i * 0.9) * 7]
          if (id === room.id) pos.set(spot[0], spot[1], spot[2])
          else {
            const p = s.players[id]
            p.x = spot[0]; p.y = 0; p.z = spot[2]; p.out = false
          }
        })
      } else {
        const i = ids.indexOf(room.id)
        if (isTaya) pos.set(0, 0, 0)
        else pos.set(Math.sin(i * 0.9) * 7, 0, Math.cos(i * 0.9) * 7)
      }
    }
    prev = s.phase
    const crouch = k.has('ControlLeft') || k.has('KeyC')
    // sprint: 5 s of running, 8 s to refill, locked at empty until 30%
    const run = k.has('ShiftLeft') && !tired && vel.length() > 0.5 && !k.has('KeyC')
    stamina = Math.max(0, Math.min(1, stamina + (run ? -dt / 5 : dt / 8)))
    if (stamina === 0) tired = true
    else if (stamina > 0.3) tired = false
    const knockedOut = false
    const waterSlow = Math.abs(pos.x - 44) < 4 && pos.y < 0.2 && Math.abs(Math.abs(pos.z) - 20) > 1.6 ? 0.62 : 1
    const speed = s.phase !== 'play' || knockedOut ? 0 : (crouch ? 2.2 : run ? 7 : 4.5) * (isTaya ? 1.15 : 1) * waterSlow
    let fx = +k.has('KeyD') - +k.has('KeyA') + (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0) + (stick?.dx ?? 0)
    let fz = +k.has('KeyS') - +k.has('KeyW') + (k.has('ArrowDown') ? 1 : 0) - (k.has('ArrowUp') ? 1 : 0) + (stick?.dy ?? 0)
    const len = Math.max(1, Math.hypot(fx, fz))
    fx /= len; fz /= len
    // yaw 0 looks down -Z. A strafe is world -X (left on screen). W is world -Z.
    const wish = new THREE.Vector3(
      fx * Math.cos(yaw) + fz * Math.sin(yaw),
      0,
      fz * Math.cos(yaw) - fx * Math.sin(yaw),
    ).multiplyScalar(speed)
    vel.lerp(wish, Math.min(1, dt * 10))
    if (!hit(pos.x + vel.x * dt, pos.z, pos.y)) pos.x += vel.x * dt
    if (!hit(pos.x, pos.z + vel.z * dt, pos.y)) pos.z += vel.z * dt
    const ground = floor(pos.x, pos.z, pos.y)
    if (k.has('Space') && pos.y <= ground + 0.04) vy = 6.4
    vy -= 18 * dt
    pos.y += vy * dt
    if (pos.y <= ground) { pos.y = ground; vy = 0 }
    const roof = Math.min(99, ...boxes.filter(b => b.y0 > pos.y + 1 && Math.abs(pos.x - b.x) < b.w / 2 + 0.28 && Math.abs(pos.z - b.z) < b.d / 2 + 0.28).map(b => b.y0))
    if (pos.y + 1.7 > roof) { pos.y = roof - 1.7; vy = Math.min(vy, 0) }
    eye += ((crouch ? 1.05 : 1.62) - eye) * Math.min(1, dt * 12)
    bob += vel.length() * dt * 1.8
    const head = new THREE.Vector3(pos.x, pos.y + eye, pos.z)
    const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch) + 0.08, Math.cos(yaw) * Math.cos(pitch))
    let dist = 0.35
    const probe = new THREE.Vector3()
    for (let d = 0.35; d <= 3.7; d += 0.2) {
      probe.copy(head).addScaledVector(back, d)
      if (probe.y < 0.15 || boxes.some(b => Math.abs(probe.x - b.x) < b.w / 2 + 0.12 && Math.abs(probe.z - b.z) < b.d / 2 + 0.12 && probe.y < b.h + 0.12 && probe.y > b.y0 - 0.12)) break
      dist = d
    }
    camD = dist < camD ? dist : camD + (dist - camD) * Math.min(1, dt * 6)
    cam.position.copy(head).addScaledVector(back, camD)
    cam.rotation.set(pitch, yaw, 0)
    city.update(now / 1000)
    movers.forEach(m => m(now / 1000))
    moveBots(dt, now, s)

    const t = k.has('KeyT')
    if (t && !wasT && now - lastTag > 800 && s.phase === 'play' && !knockedOut) {
      lastTag = now
      room.me.tg += 1
      if (settings.sound) burst(2600, 0.18, 0.5, 'bandpass')
      try { navigator.vibrate?.(18) } catch { /* no haptics */ }
      const n = city.npcs.find(npc => npc.name === settings.target)
      if (n && n.g.position.distanceTo(pos) < 2.5) {
        settings.score += 1
        if (settings.score > settings.best) {
          settings.best = settings.score
          try { localStorage.setItem('mataya-best', String(settings.best)) } catch { /* private mode */ }
        }
        newTarget()
        if (settings.sound) { tone(880, 0.15, 0.2); tone(1320, 0.3, 0.2, 0.12) }
      }
    }
    wasT = t
    const on = settings.sound
    amb.set(on ? 0.05 : 0)
    const nearCar = Math.min(...city.cars.map(c => c.position.distanceTo(pos)), 40)
    engine.set(on ? 0.12 * Math.max(0, 1 - nearCar / 16) : 0)
    const grounded = pos.y <= floor(pos.x, pos.z, pos.y) + 0.05
    if (on && !grounded && !air && vy > 0) tone(220, 0.14, 0.09, 0, 'sine', 430)
    if (on && grounded && air) burst(400, 0.14, 0.6)
    air = !grounded
    if (on && vel.length() > 1 && grounded && Math.floor(bob / Math.PI) !== steps) burst(run ? 1100 : 750, 0.08, run ? 0.45 : 0.3)
    steps = Math.floor(bob / Math.PI)
    const sec = Math.ceil(s.t)
    const nowOut = Object.values(s.players).filter(p => p.out).length
    if (on && s.phase === 'count' && sec !== lastSec) tone(660, 0.13, 0.18)
    if (on && s.phase === 'play' && lastPhase === 'count') tone(990, 0.4, 0.22)
    if (s.phase === 'play' && nowOut > outs) canvas.animate([{ filter: 'brightness(1.8) sepia(1)' }, { filter: 'none' }], 450)
    if (on && s.phase === 'play' && nowOut > outs) { burst(1800, 0.12, 0.7); tone(600, 0.3, 0.18, 0.05, 'square', 140) }
    if (on && s.phase === 'end' && lastPhase === 'play') {
      const win = (s.winner === 'Taya') === isTaya
      ;(win ? [523, 659, 784, 1047] : [440, 370, 311, 220]).forEach((f, i) => tone(f, 0.3, 0.2, i * 0.16))
    }
    lastSec = sec
    lastPhase = s.phase
    outs = nowOut

    const yawRate = dt > 0 ? Math.atan2(Math.sin(yaw - prevYaw), Math.cos(yaw - prevYaw)) / dt : 0
    prevYaw = yaw
    const turning = Math.abs(yawRate) > 1.15 && vel.length() < 2.5 && grounded
    self.g.position.copy(pos)
    self.g.rotation.y = yaw
    self.g.scale.y = crouch ? 0.78 : 1
    self.g.visible = !knockedOut && dist >= 0.85
    const state = !grounded ? 3 : vel.length() < 0.45 ? 0 : run && !crouch ? 2 : 1
    self.update(state, now - lastTag < 420, dt, turning)
    room.me.a = state
    Object.assign(room.me, { x: pos.x, y: pos.y, z: pos.z, r: yaw })
    sun.position.set(pos.x + 14, 24, pos.z + 8)
    sun.target.position.copy(pos)

    for (const [id, p] of Object.entries(s.players)) {
      if (id === room.id) continue
      let o = others.get(id)
      if (!o) { o = makeBody(p.name, p.ch, p.color); o.g.position.set(p.x, p.y, p.z); others.set(id, o) }
      if (p.tg !== o.tg) { if (o.tg >= 0) o.swing = now + 420; o.tg = p.tg }
      const to = new THREE.Vector3(p.x, p.y, p.z)
      const k2 = 1 - Math.exp(-14 * dt)
      if (o.g.position.distanceTo(to) > 8) o.g.position.copy(to)
      else o.g.position.lerp(to, k2)
      const dr = Math.atan2(Math.sin(p.r - o.prevR), Math.cos(p.r - o.prevR))
      o.g.rotation.y += Math.atan2(Math.sin(p.r - o.g.rotation.y), Math.cos(p.r - o.g.rotation.y)) * k2
      const remoteTurn = Math.abs(dr) / Math.max(dt, 0.016) > 1.3 && p.a <= 1
      o.c.update(p.a, now < o.swing, dt, remoteTurn)
      o.prevR = p.r
      o.g.visible = true
      const mat = o.tag.material as THREE.SpriteMaterial
      mat.color.set(isIt(s, id) !== isTaya ? '#ff3b30' : '#4dff5a')
    }
    others.forEach((o, id) => { if (!s.players[id]) { scene.remove(o.g); o.c.dispose(); others.delete(id) } })

    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const pr = renderer.getPixelRatio()
    if (w > 0 && h > 0 && (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr))) {
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
    }
    // hint: direction and distance to the nearest player on the other team
    let near = 1e9, ang = 0
    for (const [id, p] of Object.entries(s.players)) {
      if (id === room.id || isIt(s, id) === isTaya) continue
      const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz)
      if (d < near) { near = d; ang = Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw)) }
    }
    const bar = `<div style="width:140px;height:8px;margin:4px auto;background:#0008;border-radius:4px"><div style="width:${Math.round(stamina * 100)}%;height:8px;border-radius:4px;background:${tired ? '#ff4a32' : '#8ac926'}"></div></div>`
    radar.innerHTML = s.phase !== 'play' ? '' : bar + (near < 1e9
      ? `<div style="font-size:30px;transform:rotate(${ang}rad)">↑</div>${isTaya ? 'Kalaban' : 'Taya'}: ${Math.round(near)} m`
      : '')
    renderer.render(scene, cam)
  }
  raf = requestAnimationFrame(frame)

  window.__controlsTest = {
    getYaw: () => yaw,
    getSpeed: () => vel.length(),
    getPhase: () => room.state.phase,
    getPos: () => ({ x: pos.x, y: pos.y, z: pos.z }),
    setKeys: (codes: string[]) => {
      settings.keys.clear()
      codes.forEach(c => settings.keys.add(c))
    },
  }

  return () => {
    cancelAnimationFrame(raf)
    settings.keys.clear()
    delete window.__controlsTest
    removeEventListener('blur', blur)
    removeEventListener('pointerlockchange', lockChange)
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    amb.stop(); engine.stop(); ring.remove(); hint.remove(); radar.remove()
    self.dispose()
    others.forEach(o => o.c.dispose())
    city.npcs.forEach(n => n.c.dispose())
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()
    const textures = new Set<THREE.Texture>()
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (mesh.geometry) geometries.add(mesh.geometry)
      if (mesh.material) {
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        list.forEach(m => materials.add(m))
      }
    })
    materials.forEach(m => {
      Object.values(m).forEach(v => { if (v && (v as THREE.Texture).isTexture) textures.add(v as THREE.Texture) })
      m.dispose()
    })
    geometries.forEach(g => g.dispose())
    textures.forEach(t => t.dispose())
    const bg = scene.background
    if (bg && (bg as THREE.Texture).isTexture) (bg as THREE.Texture).dispose()
    scene.environment?.dispose()
    renderer.dispose()
    canvas.removeEventListener('pointerdown', down)
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', up)
    removeEventListener('keydown', kd)
    removeEventListener('keyup', ku)
  }
}
