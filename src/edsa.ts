import * as THREE from 'three'
import { body } from './chars'
import { character } from './rig'
type Add = (geo:THREE.BufferGeometry,c:string,x:number,y:number,z:number,p?:THREE.Object3D)=>THREE.Mesh
export function edsa(scene:THREE.Scene, add:Add, block:any, label:(t:string,c?:string)=>THREE.Sprite) {
  const cube = (a:number,b:number,c:number) => new THREE.BoxGeometry(a,b,c)
  add(cube(12,.04,109),'#3b3d42',-45,.02,0)
  for (let z=-52;z<54;z+=5) for (const x of [-48,-45,-42]) add(cube(.18,.02,2.4),'#e9e4c8',x,.05,z)
  for (const x of [-52.7,-37.5]) add(cube(2.8,.04,109),'#a7a59c',x,.03,0)
  block(-45,8,17,3.2,2.4,'#7d8894',2.9)
  for (const z of [6.9,9.1]) add(cube(14,.12,.1),'#31506e',-45.5,4.1,z)
  for (let i=1;i<=11;i++) block(-37.5,9.2+(11-i)*.6+.3,1.6,i*.29,.6,'#8b929b')
  const sign = (t:string,x:number,y:number,z:number,c:string,s=3) => { const l=label(t,c); l.scale.multiplyScalar(s); l.position.set(x,y,z); scene.add(l) }
  sign('↑ EDSA ↑',-45,5,8,'#7dff9a'); sign('I ♥ MANILA',-53,6,-18,'#ff5a5a',4); sign('ISAW BBQ ₱10',-37.5,2.7,-6,'#ffd84a',1.6)
  add(cube(1.4,1,1),'#8b3a2a',-37,.5,-6); add(new THREE.ConeGeometry(1.4,.6,10),'#e6b422',-37,2.3,-6); add(cube(.08,1.6,.08),'#555555',-37,1.4,-6)
  for (let i=0;i<12;i++) { const z=-52+i*9.5, h=10+(i*7)%13; add(cube(7,h,7),['#8fa3b8','#b9a58c','#6e7f95'][i%3],-62,h/2,z); for (let y=2;y<h;y+=2) add(cube(.1,.8,5.6),'#24384d',-58.45,y,z) }
  for (const z of [-26,30]) { add(cube(.2,4,.2),'#333333',-38.8,2,z); for (const [k,c] of ['#e53935','#fdd835','#43a047'].entries()) add(new THREE.SphereGeometry(.18,8,8),c,-38.8,4.4-k*.4,z) }
  for (let z=-48;z<=48;z+=16) block(-45,z,.8,7,.8,'#a9a9a2')
  add(cube(5,.6,110),'#b8b6ae',-45,7.3,0); for (const x of [-46,-44]) add(cube(.12,.12,110),'#55555a',x,7.7,0)
  const train = new THREE.Group(); for (let i=0;i<3;i++) { add(cube(2.6,2,7),'#e8e8ea',0,8.8,i*7.4,train); add(cube(2.64,.7,6),'#20304a',0,9.1,i*7.4,train); add(cube(2.66,.25,7),'#f2b705',0,8.2,i*7.4,train) } scene.add(train)
  sign('MRT EDSA STATION',-42,8.2,-10,'#ffffff'); sign('BAWAL TUMAWID, NAKAMAMATAY',-37.6,2.4,20,'#ff6b5a',1.8); sign("SARI-SARI NI ALING NENA",-37.5,3,30,'#ffe9a8',1.8)
  for (const x of [-53.8,-36.6]) { for (let z=-48;z<=48;z+=16) add(cube(.2,6.5,.2),'#4a3a2a',x,3.25,z); for (const y of [5.6,6,6.35]) add(cube(.03,.03,98),'#151515',x,y,0) }
  // sasakyan: batay sa oras, kaya walang dagdag na network traffic
  const cars = ['#d32f2f','#f9a825','#eceff1','#1565c0','#2e7d32','#f57c00','#90a4ae'].map((c,i)=>{
    const g = new THREE.Group(), long = i%3===1?7:i%3===2?4.8:3.6, tall = long>4?1.9:1
    add(cube(2,tall,long),c,0,.45+tall/2,0,g); add(cube(2.04,.45,long*.7),'#1d2b38',0,.45+tall*.75,0,g)
    for (const x of [-1,1]) for (const z of [-1,1]) add(new THREE.CylinderGeometry(.42,.42,.25,12),'#111111',x,.42,z*long*.32,g).rotation.z=Math.PI/2
    if (i%3===2) { add(cube(1.8,.8,1.2),'#cfd4da',0,1,-long/2-.5,g); add(cube(2.1,.12,long+.2),'#d32f2f',0,2.45,0,g); for (const x of [-1.02,1.02]) for (const [y,k] of ['#fdd835','#1565c0'].entries()) add(cube(.04,.12,long),k,x,.75+y*.22,0,g) }
    scene.add(g); return g })
  for (let i=0;i<7;i++) { const g=new THREE.Group(), r=body(i+1); r.g.position.y=.05; r.g.scale.setScalar(.85); r.legs[0].rotation.x=r.legs[2].rotation.x=1.3; r.legs[1].rotation.x=r.legs[3].rotation.x=.9; g.add(r.g)
    add(cube(.35,.35,1.3),['#c62828','#1565c0','#111111','#f57c00'][i%4],0,.65,0,g); for (const z of [-.7,.7]) add(new THREE.TorusGeometry(.3,.09,8,16),'#111111',0,.39,z,g).rotation.y=Math.PI/2
    if (i>3) { add(cube(.9,.8,1.5),'#1e88e5',.85,.75,.1,g); add(cube(1.7,.1,1.7),'#eceff1',.45,1.95,0,g); add(cube(.07,1.2,.07),'#555555',1.25,1.35,-.6,g); add(new THREE.TorusGeometry(.3,.09,8,16),'#111111',1.35,.39,.2,g).rotation.y=Math.PI/2 }
    scene.add(g); cars.push(g) }
  const lamp = new THREE.MeshBasicMaterial({ color:'#fff1b0' })
  for (const x of [-39.3,-50.9]) for (let z=-40;z<=40;z+=20) { add(cube(.14,5,.14),'#3c4248',x,2.5,z); const m=new THREE.Mesh(cube(.6,.18,.35),lamp); m.position.set(x,5.05,z); scene.add(m) }

  const names = ['Juan','Maria','Pedro','Ana','Jose','Liza','Mang Kanor','Aling Nena','Carlo','Jessa','Mark','Rina','Totoy','Bea']
  const npcs = names.map((name,i)=>{
    const c = character(i%12), g = c.g, l = label(name,'#ffe58a'); l.position.y=2.2; g.add(l); scene.add(g)
    const x = i<7 ? (i%2?-52.7:-37.8) : [-8,8,-5,6,-16.5,16.5,0][i-7], still = name.startsWith('Mang')||name.startsWith('Aling')||i>11
    return { name, g, c, x, z:-40+(i*13)%76, still }
  })
  let last=0
  const update = (t:number) => {
    const dt=Math.min(.05,t-last); last=t
    train.position.z=((t*12)%180)-100
    cars.forEach((g,i)=>{ const lane=i%4, dir=lane<2?1:-1; g.position.set(-49.5+lane*3,0,dir*(((t*(lane%2?9:7)+i*31)%110)-55)); g.rotation.y=dir>0?Math.PI:0 })
    npcs.forEach((n,i)=>{ const u=(t*1.1+i*5)%24, fwd=u<12
      n.g.position.set(n.x,0,n.z+(n.still?0:fwd?u:24-u)); n.g.rotation.y=n.still?i:fwd?Math.PI:0
      n.c.update(n.still?0:1,false,dt) })
  }
  return { npcs, cars, update }
}
