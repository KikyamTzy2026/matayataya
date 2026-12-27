import * as THREE from 'three'
// name, female, top, bottom, shoes, extra
export const CHARS:[string,number,string,string,string,string][] = [
['Street Boy',0,'#17171b','#202024','#eeeeee','hood'],['Basic Boy',0,'#eeeeee','#202024','#eeeeee',''],['Cool Boy',0,'#222228','#202024','#c62828','phones shades'],['Jacket Boy',0,'#b71c1c','#202024','#c62828',''],
['Sports Boy',0,'#1746b5','#202024','#1746b5',''],['Girl Boss',1,'#141418','#26262c','#141418',''],['Cool Girl',1,'#f4f4f4','#c9c9cf','#eeeeee',''],['Gamer Girl',1,'#3b2457','#26262c','#141418',''],
['Trendy Girl',1,'#c62828','#26262c','#eeeeee',''],['Gym Boy',0,'#111114','#202024','#999999','shades'],['Student Boy',0,'#e9eef5','#1b2236','#eeeeee','pack shades'],['Drip Boy',0,'#d8d8de','#202024','#eeeeee','cap pack']]
const cache = new Map<string,THREE.Material>()
const mat = (c:string) => cache.get(c) ?? cache.set(c,new THREE.MeshStandardMaterial({ color:c, roughness:.75 })).get(c)!
export function body(i:number, tint='') {
  const [,fem,base,bot,shoe,x] = CHARS[i] ?? CHARS[0], g = new THREE.Group(), legs:THREE.Object3D[] = [], top=tint||base, skin='#b97c52', hair=i===6?'#4a2c1c':'#121014'
  const add = (geo:THREE.BufferGeometry,c:string,px:number,py:number,pz:number,p:THREE.Object3D=g) => { const m=new THREE.Mesh(geo,mat(c)); m.position.set(px,py,pz); m.castShadow=true; p.add(m); return m }
  const cap = (r:number,l:number) => new THREE.CapsuleGeometry(r,l,4,10), cube = (a:number,b:number,c:number) => new THREE.BoxGeometry(a,b,c)
  add(cap(fem?.19:.23,.42),top,0,1.08,0); add(new THREE.SphereGeometry(.23,20,16),skin,0,1.62,0)
  add(new THREE.SphereGeometry(.255,20,10,0,Math.PI*2,0,Math.PI*.48),x.includes('cap')?'#111111':hair,0,1.65,.03).rotation.x=.35
  if (fem) { add(cap(.17,.45),hair,0,1.38,.17); add(new THREE.CylinderGeometry(.2,.3,.3,14),bot,0,.76,0) }
  if (x.includes('hood')) add(new THREE.SphereGeometry(.2,12,10),top,0,1.38,.18)
  if (x.includes('pack')) add(cube(.34,.4,.16),'#15151a',0,1.12,.27)
  if (x.includes('shades')) add(cube(.3,.07,.03),'#08080a',0,1.64,-.23)
  if (x.includes('phones')) add(new THREE.TorusGeometry(.19,.045,8,20),'#111111',0,1.4,0).rotation.x=Math.PI/2
  for (const s of [-1,1]) {
    if (!x.includes('shades')) add(new THREE.SphereGeometry(.027,8,8),'#140d08',s*.08,1.63,-.22)
    const hip = new THREE.Group(); hip.position.set(s*.12,.78,0); g.add(hip); legs.push(hip)
    add(cap(fem?.085:.11,.52),bot,0,-.34,0,hip); add(cube(.17,.12,.3),shoe,0,-.72,-.05,hip)
    const arm = new THREE.Group(); arm.position.set(s*.3,1.32,0); arm.rotation.z=s*.14; g.add(arm); legs.push(arm)
    add(cap(.075,.18),top,0,-.12,0,arm); add(cap(.05,.24),skin,0,-.38,0,arm); add(cube(.09,.08,.045),skin,0,-.57,0,arm)
    for (let f=0;f<4;f++) add(cube(.018,.08,.022),skin,-.033+f*.022,-.645,0,arm)
    add(cube(.022,.065,.022),skin,-s*.058,-.58,0,arm).rotation.z=-s*.5
  }
  return { g, legs }
}
