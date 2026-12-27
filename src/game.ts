import * as THREE from 'three'
import type { Room } from './net'
import { body } from './chars'
import { edsa } from './edsa'
export const input = { keys:new Set<string>(), sound:true, sens:1, target:'', score:0 }
type Box = { x:number; z:number; w:number; d:number; h:number; y0:number }

function canvasTex(draw:(g:CanvasRenderingContext2D)=>void, w=256, h=256) {
  const c = document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
const grit = (base:string) => canvasTex(g => { g.fillStyle=base; g.fillRect(0,0,256,256); for (let i=0;i<5000;i++){ g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.09)`; g.fillRect(Math.random()*256,Math.random()*256,3,3) } })
const label = (text:string, color='#fff') => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:canvasTex(g=>{ g.font='bold 34px sans-serif'; g.textAlign='center'; g.fillStyle=color; g.strokeStyle='#000'; g.lineWidth=5; g.strokeText(text,128,44); g.fillText(text,128,44) },256,64) }))
  s.scale.set(1.6,.4,1); return s
}

export function startGame(canvas:HTMLCanvasElement, room:Room) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true }); renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#6fa8dc'); scene.fog = new THREE.Fog('#b9c9b0',45,150)
  const cam = new THREE.PerspectiveCamera(75,1,.1,200); cam.rotation.order='YXZ'
  scene.add(new THREE.HemisphereLight('#cfe4ff','#6b4a2f',1.4))
  const sun = new THREE.DirectionalLight('#ffc98a',2.6); sun.position.set(20,28,12); sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,far:120}); scene.add(sun)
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

  const others = new Map<string,{ g:THREE.Group; legs:THREE.Object3D[]; step:number; tag:THREE.Sprite }>()
  const city = edsa(scene,add,block,label)
  const makeBody = (name:string, ch:number) => { const { g, legs }=body(ch), tag=label(name); tag.position.y=2.2; g.add(tag); scene.add(g); return { g, legs, step:0, tag, tg:-1, swing:0 } }
  const newTarget = () => input.target = city.npcs[Math.floor(Math.random()*city.npcs.length)].name
  newTarget()
  let wasT=false, lastTag=0, steps=0
  const audio = new AudioContext()
  const beep = (f:number,d:number,v:number,type:OscillatorType='triangle') => { if (!input.sound) return; const o=audio.createOscillator(), a=audio.createGain(); o.type=type; o.frequency.value=f; a.gain.setValueAtTime(v,audio.currentTime); a.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d); o.connect(a).connect(audio.destination); o.start(); o.stop(audio.currentTime+d) }
  const hum = audio.createOscillator(), humGain = audio.createGain(); hum.type='sawtooth'; hum.frequency.value=48; hum.connect(humGain).connect(audio.destination); hum.start()
  const pos = new THREE.Vector3((Math.random()-.5)*8,0,(Math.random()-.5)*8), vel = new THREE.Vector3()
  scene.add(cam)
  const hands = [-1,1].map(s=>{ const h=new THREE.Group(); h.position.set(s*.3,-.32,-.55); cam.add(h); add(new THREE.CapsuleGeometry(.05,.34,4,10),'#b97c52',0,0,.1,h).rotation.x=-1.35; add(new THREE.BoxGeometry(.09,.04,.09),'#b97c52',0,.04,-.15,h); for (let f=0;f<4;f++) add(new THREE.BoxGeometry(.018,.022,.08),'#b97c52',-.033+f*.022,.045,-.23,h); add(new THREE.BoxGeometry(.022,.022,.065),'#b97c52',-s*.062,.03,-.16,h).rotation.y=s*.5; return h })
  let yaw=0, pitch=0, vy=0, eye=1.65, bob=0, prev='', raf=0, t0=performance.now()
  let stick:{id:number;x:number;y:number;dx:number;dy:number}|null=null, look:{id:number;x:number;y:number}|null=null
  const turn = (dx:number,dy:number,s:number) => { yaw-=dx*s*input.sens; pitch=Math.max(-1.4,Math.min(1.4,pitch-dy*s*input.sens)) }
  const down = (e:PointerEvent) => { if (e.pointerType==='mouse') { canvas.requestPointerLock(); return }
    if (e.clientX<innerWidth/2) stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}; else look={id:e.pointerId,x:e.clientX,y:e.clientY} }
  const move = (e:PointerEvent) => {
    if (e.pointerType==='mouse') { if (document.pointerLockElement===canvas) turn(e.movementX,e.movementY,.0024); return }
    if (stick?.id===e.pointerId) { stick.dx=Math.max(-1,Math.min(1,(e.clientX-stick.x)/50)); stick.dy=Math.max(-1,Math.min(1,(e.clientY-stick.y)/50)) }
    if (look?.id===e.pointerId) { turn(e.clientX-look.x,e.clientY-look.y,.006); look.x=e.clientX; look.y=e.clientY }
  }
  const up = (e:PointerEvent) => { if (stick?.id===e.pointerId) stick=null; if (look?.id===e.pointerId) look=null }
  const kd = (e:KeyboardEvent) => { input.keys.add(e.code); if (e.code==='Space') e.preventDefault() }
  const ku = (e:KeyboardEvent) => input.keys.delete(e.code)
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
    const speed = s.phase==='count'&&isTaya ? 0 : (crouch?2.2:run?7:4.5)*(isTaya?1.06:1)*(Math.abs(pos.x-44)<4 && pos.y<.1 && Math.abs(Math.abs(pos.z)-20)>1.5?.6:1)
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
    cam.position.set(pos.x,pos.y+eye+Math.sin(bob)*.04,pos.z); cam.rotation.set(pitch,yaw,0)
    city.update(Date.now()/1000)
    const t = k.has('KeyT')
    if (t && !wasT && now-lastTag>800) { lastTag=now; room.me.tg++; beep(520,.12,.2,'square')
      const n = city.npcs.find(n=>n.name===input.target)!
      if (n.g.position.distanceTo(pos)<2.5) { input.score++; newTarget(); beep(880,.3,.2) } }
    wasT=t
    hands[1].position.z = -.55-(now-lastTag<250?.3:0)
    humGain.gain.value = input.sound?.012:0
    if (vel.length()>1 && pos.y<=ground+.01 && Math.floor(bob/Math.PI)!==steps) { steps=Math.floor(bob/Math.PI); beep(90,.07,.12) }
    Object.assign(room.me,{ x:pos.x, y:pos.y, z:pos.z, r:yaw })
    for (const [id,p] of Object.entries(s.players)) {
      if (id===room.id) continue
      let o = others.get(id)
      if (!o) { o={...makeBody(p.name,p.ch)}; o.g.position.set(p.x,p.y,p.z); others.set(id,o) }
      const before = o.g.position.clone(); o.g.position.lerp(new THREE.Vector3(p.x,p.y,p.z),Math.min(1,dt*12))
      o.step += o.g.position.distanceTo(before)*4; o.legs.forEach((l,i)=>l.rotation.x=Math.sin(o!.step+[0,1,1,0][i]*Math.PI)*.6)
      if (p.tg!==o.tg) { if (o.tg>=0) o.swing=now+300; o.tg=p.tg }
      if (now<o.swing) o.legs[3].rotation.x=1.6
      o.g.rotation.y=p.r; o.g.visible=!p.out; o.tag.material.color.set(id===s.taya?'#ff4a32':'#ffffff')
    }
    others.forEach((o,id)=>{ if (!s.players[id]) { scene.remove(o.g); others.delete(id) } })
    const w=canvas.clientWidth, h=canvas.clientHeight
    if (canvas.width!==Math.floor(w*renderer.getPixelRatio()) || canvas.height!==Math.floor(h*renderer.getPixelRatio())) { renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix() }
    renderer.render(scene,cam)
  }
  raf = requestAnimationFrame(frame)
  return () => { cancelAnimationFrame(raf); input.keys.clear(); document.exitPointerLock(); renderer.dispose(); audio.close()
    canvas.removeEventListener('pointerdown',down); removeEventListener('pointermove',move); removeEventListener('pointerup',up); removeEventListener('pointercancel',up); removeEventListener('keydown',kd); removeEventListener('keyup',ku) }
}
