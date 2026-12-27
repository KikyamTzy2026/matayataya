import * as THREE from 'three'
import { body } from './chars'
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
  // sasakyan: batay sa oras, kaya walang dagdag na network traffic
  const cars = ['#d32f2f','#f9a825','#eceff1','#1565c0','#2e7d32','#f57c00','#90a4ae'].map((c,i)=>{
    const g = new THREE.Group(), long = i%3===1?7:i%3===2?4.8:3.6, tall = long>4?1.9:1
    add(cube(2,tall,long),c,0,.45+tall/2,0,g); add(cube(2.04,.45,long*.7),'#1d2b38',0,.45+tall*.75,0,g)
    for (const x of [-1,1]) for (const z of [-1,1]) add(new THREE.CylinderGeometry(.42,.42,.25,12),'#111111',x,.42,z*long*.32,g).rotation.z=Math.PI/2
    scene.add(g); return g })
  const names = ['Juan','Maria','Pedro','Ana','Jose','Liza','Mang Kanor','Aling Nena','Carlo','Jessa','Mark','Rina','Totoy','Bea']
  const npcs = names.map((name,i)=>{
    const { g, legs } = body(i%12), l = label(name,'#ffe58a'); l.position.y=2.2; g.add(l); scene.add(g)
    const x = i<7 ? (i%2?-52.7:-37.8) : [-8,8,-5,6,-16.5,16.5,0][i-7], still = name.startsWith('Mang')||name.startsWith('Aling')||i>11
    return { name, g, legs, x, z:-40+(i*13)%76, still }
  })
  const update = (t:number) => {
    cars.forEach((g,i)=>{ const lane=i%4, dir=lane<2?1:-1; g.position.set(-49.5+lane*3,0,dir*(((t*(lane%2?9:7)+i*31)%110)-55)); g.rotation.y=dir>0?Math.PI:0 })
    npcs.forEach((n,i)=>{ const u=(t*1.1+i*5)%24, fwd=u<12
      n.g.position.set(n.x,0,n.z+(n.still?0:fwd?u:24-u)); n.g.rotation.y=n.still?i:fwd?Math.PI:0
      n.legs.forEach((l,j)=>l.rotation.x=n.still ? (j===3?.5+Math.sin(t*3+i)*.3:0) : Math.sin(t*5+i+[0,1,1,0][j]*Math.PI)*.5) })
  }
  return { npcs, update }
}
