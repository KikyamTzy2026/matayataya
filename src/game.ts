import * as THREE from 'three'
import type { Room } from './net'
import { character } from './rig'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { edsa } from './edsa'
import { tone, burst, loop } from './audio'
export const input = { keys:new Set<string>(), sound:true, sens:1, q:matchMedia('(pointer:coarse)').matches?0:2, target:'', score:0 }
type Box = { x:number; z:number; w:number; d:number; h:number; y0:number }

function canvasTex(draw:(g:CanvasRenderingContext2D)=>void, w=256, h=256) {
  const c = document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
const grit = (base:string) => canvasTex(g => { g.fillStyle=base; g.fillRect(0,0,256,256); if (['#4f8a8b','#c96f4a','#d9b35c','#7d9a62','#a4586a','#9aa0a6'].includes(base)) { g.strokeStyle='rgba(0,0,0,.18)'; for (let y=0;y<256;y+=32) for (let x=(y/32%2)*32-64;x<256;x+=64) g.strokeRect(x,y,64,32); const d=g.createLinearGradient(0,150,0,256); d.addColorStop(0,'rgba(50,35,20,0)'); d.addColorStop(1,'rgba(50,35,20,.55)'); g.fillStyle=d; g.fillRect(0,150,256,106) }
  if (base==='#8a5a44') for (let x=0;x<256;x+=16) { g.fillStyle='rgba(255,255,255,.25)'; g.fillRect(x,0,5,256); g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(x+9,0,5,256) }
  for (let i=0;i<5000;i++){ g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.09)`; g.fillRect(Math.random()*256,Math.random()*256,3,3) } })
const label = (text:string, color='#fff') => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:canvasTex(g=>{ g.font='bold 34px sans-serif'; g.textAlign='center'; g.fillStyle=color; g.strokeStyle='#000'; g.lineWidth=5; g.strokeText(text,128,44); g.fillText(text,128,44) },256,64) }))
  s.scale.set(1.6,.4,1); return s
}

export function startGame(canvas:HTMLCanvasElement, room:Room) {
  const Q = Math.max(0, Math.min(2, input.q | 0))
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:Q===2, powerPreference:'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, [.75,1,1.35][Q]))
  renderer.shadowMap.enabled = Q > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene(); scene.background = canvasTex(g=>{ const k=g.createLinearGradient(0,0,0,256); k.addColorStop(0,'#2f6fc4'); k.addColorStop(.55,'#8fc4ee'); k.addColorStop(1,'#ffd9a8'); g.fillStyle=k; g.fillRect(0,0,256,256); g.fillStyle='rgba(255,255,255,.22)'; for (let i=0;i<90;i++){ g.beginPath(); g.ellipse((i*53)%256,40+(i*29)%80,8+i%14,4+i%5,0,0,7); g.fill() } }); scene.fog = new THREE.Fog('#b9c9b0',45,150)
  const cam = new THREE.PerspectiveCamera(75,1,.1,200); cam.rotation.order='YXZ'
  scene.add(new THREE.HemisphereLight('#cfe4ff','#6b4a2f',1.4))
  const sun = new THREE.DirectionalLight('#ffc98a',2.6); sun.position.set(20,28,12); sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,far:120}); scene.add(sun)
  scene.add(sun.target)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(),.04).texture; scene.environmentIntensity=.25
  pmrem.dispose()
  const mats = new Map<string,THREE.Material>()
  const mat = (c:string) => mats.get(c) ?? mats.set(c,new THREE.MeshStandardMaterial({ map:grit(c), roughness:.9 })).get(c)!
  const add = (geo:THREE.BufferGeometry, c:string, x:number, y:number, z:number, parent:THREE.Object3D=scene) => {
    const m = new THREE.Mesh(geo, mat(c)); m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; parent.add(m); return m }
  const boxes:Box[] = []
  const block = (x:number,z:number,w:number,h:number,d:number,c:string,y0=0) => { boxes.push({x,z,w,d,h,y0}); add(new THREE.BoxGeometry(w,h-y0,d),c,x,(h+y0)/2,z) }

  // Tondo block: house rows with alleys between, open court in the middle
  add(new THREE.BoxGeometry(112,.2,112),'#7d6a4c',0,-.1,0)
  const paint = ['#4f8a8b','#c96f4a','#d9b35c','#7d9a62','#a4586a','#9aa0a6']
  let n=0
  for (const x of [-33,-21,-12,12,21,33]) for (const z of [-31,-22,-13,-4,5,14,23]) {
    const c = paint[n++%6], f = x<0?1:-1
    block(x-f*2.9,z,.2,2.8,6.5,c)
    for (const q of [-1,1]) { block(x,z+q*3.15,6,2.8,.2,c); block(x+f*2.9,z+q*2.05,.2,2.8,2.4,c); add(new THREE.BoxGeometry(.06,.8,1),'#2b3a44',x+f*3.02,1.7,z+q*2) }
    block(x,z,6.4,3,6.8,'#8a5a44',2.8)
    block(x-f*1.9,z-1.5,.9,1.4,2,'#6b4a2f')
    block(x-1.5,z+4.1,1.3,1,1.2,'#8b5e34'); block(x+.1,z+4.1,1.3,2,1.2,'#8b5e34')
  }
  for (const [x,z] of [[-8,-4],[8,5],[-16.5,14],[16.5,-13]]) block(x,z,1.5,1,1.5,'#8b5e34')
  // stairs of crates up to a low deck
  block(-7,18,2,1,2,'#8b5e34'); block(-5,18,2,1.9,2,'#8b5e34'); block(-1.5,18,5,2.7,4,'#9a9a92')
  block(2,-20,7,3,4,'#d9b35c')
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5,1), new THREE.MeshBasicMaterial({ map:canvasTex(g=>{ g.fillStyle='#b3261e'; g.fillRect(0,0,320,64); g.fillStyle='#ffe9a8'; g.font='bold 30px sans-serif'; g.fillText('SARI-SARI STORE',24,43) },320,64) }))
  sign.position.set(2,2.4,-17.97); scene.add(sign)
  boxes.push({x:0,z:-12.5,w:3.6,d:3.6,h:10,y0:0})
  add(new THREE.CylinderGeometry(.8,2.4,10,12),'#5a4632',0,5,-12.5)
  for (let i=0;i<14;i++) add(new THREE.IcosahedronGeometry(1.7,0),'#3f7a2e',Math.cos(i*2.4)*(1+i%3),10+(i%4)*.6,-12.5+Math.sin(i*2.4)*(1+i%3))
  add(new THREE.BoxGeometry(2.4,1.5,.15),'#d8d4c8',0,3.8,-10.6); add(new THREE.TorusGeometry(.4,.05,8,16),'#d35400',0,3.3,-10.1).rotation.x=Math.PI/2
  // ilog at tulay
  const water = new THREE.Mesh(new THREE.PlaneGeometry(8,110), new THREE.MeshStandardMaterial({ color:'#2f7f86', roughness:.08, metalness:.5, transparent:true, opacity:.85 }))
  water.rotation.x=-Math.PI/2; water.position.set(44,.03,0); scene.add(water)
  for (const z of [-20,20]) add(new THREE.BoxGeometry(9,.08,3),'#8b5e34',44,.06,z)
  // damo at bundok
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(.07,.45,3), mat('#5f8f32'), 3500), o3 = new THREE.Object3D()
  for (let i=0;i<3500;i++) { const gx=Math.random()*108-54; o3.position.set(Math.abs(gx-44)<4.5?gx-10:gx<-35?gx+30:gx,.2,Math.random()*108-54); o3.updateMatrix(); grass.setMatrixAt(i,o3.matrix) }
  scene.add(grass)
  for (let i=0;i<36;i++) { const a=i/36*Math.PI*2; add(new THREE.DodecahedronGeometry(11+i%3*3,1),'#77736a',Math.cos(a)*74,2,Math.sin(a)*74) }
  for (const x of [-7.5,7.5]) { for (const z of [-24,-8,8,24]) block(x,z,.3,6,.3,'#5b4a3a'); for (const y of [5.6,5.9]) add(new THREE.BoxGeometry(.03,.03,48),'#222222',x,y,0) }
  for (const [x,z] of [[-28,-44],[28,-42],[-27,40],[28,42],[50,10],[51,-35],[38,32],[9,40],[-10,-44],[0,48],[17,48]]) {
    block(x,z,.5,6.5,.5,'#7a5c3e')
    for (let i=0;i<7;i++){ const a=i*.9, leaf=add(new THREE.ConeGeometry(.55,3.4,4),'#3f7a2e',x+Math.cos(a)*1.4,6.4,z+Math.sin(a)*1.4); leaf.scale.z=.15; leaf.rotation.set(0,-a,Math.PI/2+.3,'YXZ') }
  }
  // tricycle
  block(5,-8,1.6,1.3,2.2,'#2e6da4'); for (const [x,z] of [[4.1,-7.3],[5.9,-7.3],[5,-9.4]]) add(new THREE.TorusGeometry(.35,.12,8,16),'#181818',x,.4,z).rotation.y=Math.PI/2
  for (const [x,z,w,d] of [[0,-55,112,1],[0,55,112,1],[-55,0,1,112],[55,0,1,112]]) block(x,z,w,3.5,d,'#8d8d86')

  type Other = { g:THREE.Group; c:ReturnType<typeof character>; tag:THREE.Sprite; tg:number; swing:number }
  const others = new Map<string,Other>()
  const city = edsa(scene,add,block,label)
  const makeBody = (name:string, ch:number, color:string) => { const c=character(ch,color), g=c.g, tag=label(name); tag.position.y=2.2; g.add(tag); scene.add(g); return { g, c, tag, tg:-1, swing:0 } }
  const newTarget = () => input.target = city.npcs[Math.floor(Math.random()*city.npcs.length)].name
  let camD=3.8
  const ring = document.createElement('div'); ring.style.cssText='position:fixed;width:100px;height:100px;margin:-50px;border-radius:50%;border:3px solid #fff8;background:radial-gradient(#fff9 24%,#0003 26%);pointer-events:none;display:none'; document.body.appendChild(ring)
  let wasT=false, lastTag=0, steps=0
  const amb = loop(350), engine = loop(420,true)
  let lastSec=0, lastPhase='', outs=0, air=false
  const self = character(room.me.ch,room.me.color); scene.add(self.g)
  sun.shadow.mapSize.set([512,1024,1536][Q],[512,1024,1536][Q])
  city.npcs.slice([6,10,14][Q]).forEach(n=>n.g.visible=false); newTarget()
  const pos = new THREE.Vector3((Math.random()-.5)*8,0,(Math.random()-.5)*8), vel = new THREE.Vector3()
  scene.add(cam)
  let yaw=0, pitch=0, vy=0, eye=1.65, bob=0, prev='', raf=0, t0=performance.now()
  let stick:{id:number;x:number;y:number;dx:number;dy:number}|null=null, look:{id:number;x:number;y:number}|null=null
  const turn = (dx:number,dy:number,s:number) => { yaw-=dx*s*input.sens; pitch=Math.max(-1.4,Math.min(1.4,pitch-dy*s*input.sens)) }
  const down = (e:PointerEvent) => { if (e.pointerType==='mouse') { canvas.requestPointerLock(); return }
    try { canvas.setPointerCapture(e.pointerId) } catch {}
    if (e.clientX<innerWidth/2) Object.assign(ring.style,{display:'block',left:e.clientX+'px',top:e.clientY+'px'})
    if (e.clientX<innerWidth/2) stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}; else look={id:e.pointerId,x:e.clientX,y:e.clientY} }
  const move = (e:PointerEvent) => {
    if (e.pointerType==='mouse') { if (document.pointerLockElement===canvas) turn(e.movementX,e.movementY,.0024); return }
    if (stick?.id===e.pointerId) { stick.dx=Math.max(-1,Math.min(1,(e.clientX-stick.x)/50)); stick.dy=Math.max(-1,Math.min(1,(e.clientY-stick.y)/50)) }
    if (look?.id===e.pointerId) { turn(e.clientX-look.x,e.clientY-look.y,.006); look.x=e.clientX; look.y=e.clientY }
  }
  const up = (e:PointerEvent) => { if (stick?.id===e.pointerId) { stick=null; ring.style.display='none' }; if (look?.id===e.pointerId) look=null }
  const kd = (e:KeyboardEvent) => { input.keys.add(e.code); if (e.code==='Space') e.preventDefault() }
  const ku = (e:KeyboardEvent) => input.keys.delete(e.code)
  const blur = () => input.keys.clear()
  addEventListener('blur', blur)
  canvas.addEventListener('pointerdown',down); addEventListener('pointermove',move); addEventListener('pointerup',up); addEventListener('pointercancel',up)
  addEventListener('keydown',kd); addEventListener('keyup',ku)
  const floor = (x:number,z:number,y:number) => Math.max(0,...boxes.filter(b=>Math.abs(x-b.x)<b.w/2+.3 && Math.abs(z-b.z)<b.d/2+.3 && b.h<=y+.3).map(b=>b.h))
  const hit = (x:number,z:number,y:number) => boxes.some(b=>Math.abs(x-b.x)<b.w/2+.3 && Math.abs(z-b.z)<b.d/2+.3 && b.h>y+.3 && b.y0<y+1.4)

  const frame = (now:number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(.05,(now-t0)/1000); t0=now
    const s = room.state, k = input.keys, isTaya = s.taya===room.id
    if (s.phase==='count' && prev!=='count') { const i=Object.keys(s.players).sort().indexOf(room.id); if (isTaya) pos.set(0,0,0); else pos.set(Math.sin(i*.9)*7,0,Math.cos(i*.9)*7) }
    prev = s.phase
    const crouch = k.has('ControlLeft')||k.has('KeyC'), run = k.has('ShiftLeft')
    const knockedOut = !!s.players[room.id]?.out
    const speed = s.phase!=='play' || knockedOut ? 0 : (crouch?2.2:run?7:4.5)*(isTaya?1.06:1)*(Math.abs(pos.x-44)<4 && pos.y<.1 && Math.abs(Math.abs(pos.z)-20)>1.5?.6:1)
    let fx = +k.has('KeyD') - +k.has('KeyA') + (stick?.dx??0), fz = +k.has('KeyS') - +k.has('KeyW') + (stick?.dy??0)
    const len = Math.max(1,Math.hypot(fx,fz)); fx/=len; fz/=len
    const want = new THREE.Vector3(fx*Math.cos(yaw)+fz*Math.sin(yaw),0,fz*Math.cos(yaw)-fx*Math.sin(yaw)).multiplyScalar(speed)
    vel.lerp(want,Math.min(1,dt*10))
    if (!hit(pos.x+vel.x*dt,pos.z,pos.y)) pos.x+=vel.x*dt
    if (!hit(pos.x,pos.z+vel.z*dt,pos.y)) pos.z+=vel.z*dt
    const ground = floor(pos.x,pos.z,pos.y)
    if (k.has('Space') && pos.y<=ground+.01) vy=6.5
    vy-=18*dt; pos.y+=vy*dt; if (pos.y<=ground) { pos.y=ground; vy=0 }
    const roof = Math.min(99,...boxes.filter(b=>b.y0>pos.y+1 && Math.abs(pos.x-b.x)<b.w/2+.3 && Math.abs(pos.z-b.z)<b.d/2+.3).map(b=>b.y0))
    if (pos.y+1.8>roof) { pos.y=roof-1.8; vy=Math.min(vy,0) }
    eye += ((crouch?1:1.65)-eye)*Math.min(1,dt*12); bob += vel.length()*dt*1.8
    const head = new THREE.Vector3(pos.x,pos.y+eye,pos.z), back = new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch)+.08,Math.cos(yaw)*Math.cos(pitch))
    let dist=.3, k3=0; const p3=new THREE.Vector3()
    for (let d=.3;d<=3.8;d+=.2) { p3.copy(head).addScaledVector(back,d); if (p3.y<.2 || boxes.some(b=>Math.abs(p3.x-b.x)<b.w/2+.15 && Math.abs(p3.z-b.z)<b.d/2+.15 && p3.y<b.h+.15 && p3.y>b.y0-.15)) break; dist=d }
    camD = dist<camD ? dist : camD+(dist-camD)*Math.min(1,dt*6); cam.position.copy(head).addScaledVector(back,camD); cam.rotation.set(pitch,yaw,0); if (dist<.9) self.g.visible=false
    city.update(Date.now()/1000)
    const t = k.has('KeyT')
    if (t && !wasT && now-lastTag>800) { lastTag=now; room.me.tg++; if (input.sound) burst(2600,.18,.5,'bandpass')
      const n = city.npcs.find(n=>n.name===input.target)!
      if (n.g.position.distanceTo(pos)<2.5) { input.score++; newTarget(); if (input.sound) { tone(880,.15,.2); tone(1320,.3,.2,.12) } } }
    wasT=t
    const on = input.sound
    amb.set(on?.06:0)
    engine.set(on?.14*Math.max(0,1-Math.min(...city.cars.map(c=>c.position.distanceTo(pos)))/16):0)
    const grounded = pos.y<=floor(pos.x,pos.z,pos.y)+.02
    if (on && !grounded && !air && vy>0) tone(220,.14,.09,0,'sine',430)
    if (on && grounded && air) burst(400,.14,.6)
    air=!grounded
    if (on && vel.length()>1 && grounded && Math.floor(bob/Math.PI)!==steps) burst(run?1100:750,.08,run?.45:.3)
    steps=Math.floor(bob/Math.PI)
    const sec=Math.ceil(s.t), nowOut=Object.values(s.players).filter(p=>p.out).length
    if (on && s.phase==='count' && sec!==lastSec) tone(660,.13,.18)
    if (on && s.phase==='play' && lastPhase==='count') tone(990,.4,.22)
    if (on && s.phase==='play' && nowOut>outs) { burst(1800,.12,.7); tone(600,.3,.18,.05,'square',140) }
    if (on && s.phase==='end' && lastPhase==='play') { const win=(s.winner==='Taya')===isTaya; (win?[523,659,784,1047]:[440,370,311,220]).forEach((f,i)=>tone(f,.3,.2,i*.16)) }
    lastSec=sec; lastPhase=s.phase; outs=nowOut
    self.g.position.copy(pos); self.g.rotation.y=yaw; self.g.scale.y=crouch?.72:1; self.g.visible=!knockedOut && dist>=.9
    const state = !grounded?3 : vel.length()<.5?0 : run&&!crouch?2:1
    self.update(state, now-lastTag<450, dt); room.me.a=state
    sun.position.set(pos.x+14,24,pos.z+9); sun.target.position.copy(pos)
    Object.assign(room.me,{ x:pos.x, y:pos.y, z:pos.z, r:yaw })
    for (const [id,p] of Object.entries(s.players)) {
      if (id===room.id) continue
      let o = others.get(id)
      if (!o) { o={...makeBody(p.name,p.ch,p.color)}; o.g.position.set(p.x,p.y,p.z); others.set(id,o) }
      if (p.tg!==o.tg) { if (o.tg>=0) o.swing=now+450; o.tg=p.tg }
      const to = new THREE.Vector3(p.x,p.y,p.z), k2 = 1-Math.exp(-14*dt)
      if (o.g.position.distanceTo(to)>8) o.g.position.copy(to); else o.g.position.lerp(to,k2)
      o.g.rotation.y += Math.atan2(Math.sin(p.r-o.g.rotation.y),Math.cos(p.r-o.g.rotation.y))*k2
      o.c.update(p.a, now<o.swing, dt)
      o.g.visible=!p.out; o.tag.material.color.set(id===s.taya?'#ff4a32':'#ffffff')
    }
    others.forEach((o,id)=>{ if (!s.players[id]) { scene.remove(o.g); others.delete(id) } })
    const w=canvas.clientWidth, h=canvas.clientHeight
    if (w>0 && h>0 && (canvas.width!==Math.floor(w*renderer.getPixelRatio()) || canvas.height!==Math.floor(h*renderer.getPixelRatio()))) { renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix() }
    renderer.render(scene,cam)
  }
  raf = requestAnimationFrame(frame)
  return () => {
    cancelAnimationFrame(raf); input.keys.clear(); removeEventListener('blur', blur)
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    amb.stop(); engine.stop(); ring.remove(); self.dispose()
    others.forEach(o => o.c.dispose()); city.npcs.forEach(n => n.c.dispose())
    const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>()
    scene.traverse((object:any) => {
      if (object.geometry) geometries.add(object.geometry)
      if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach((m:THREE.Material) => materials.add(m))
    })
    materials.forEach(m => { Object.values(m).forEach((v:any) => { if (v?.isTexture) textures.add(v) }); m.dispose() })
    geometries.forEach(g => g.dispose()); textures.forEach(t => t.dispose())
    if (scene.background && (scene.background as any).isTexture) (scene.background as THREE.Texture).dispose()
    if (scene.environment) scene.environment.dispose()
    renderer.dispose()
    canvas.removeEventListener('pointerdown',down); removeEventListener('pointermove',move); removeEventListener('pointerup',up); removeEventListener('pointercancel',up); removeEventListener('keydown',kd); removeEventListener('keyup',ku)
  }
}
