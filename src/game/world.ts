import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeMats, type MatLib } from './textures'
import { makeCar, makeJeepney, makeMotorcycle, makeTricycle } from './vehicles'
import { character } from './rig'

export type HitBox = { x: number; z: number; w: number; d: number; h: number; y0: number }
type Rig = ReturnType<typeof character>

const boxCache = new Map<string, THREE.BufferGeometry>()
function unitBox(w: number, h: number, d: number) {
  const k = `${w}|${h}|${d}`
  let g = boxCache.get(k)
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d)
    const uv = g.getAttribute('uv') as THREE.BufferAttribute
    const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i
      uv.setXY(idx, uv.getX(idx) * dims[f][0] * 0.5, uv.getY(idx) * dims[f][1] * 0.5)
    }
    boxCache.set(k, g)
  }
  return g
}

class Batch {
  private buckets = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; cast: boolean }>()
  add(geo: THREE.BufferGeometry, key: string, mat: THREE.Material, x: number, y: number, z: number, ry = 0, cast = false) {
    const g = geo.clone()
    if (ry) g.rotateY(ry)
    g.translate(x, y, z)
    let b = this.buckets.get(key)
    if (!b) { b = { mat, geos: [], cast }; this.buckets.set(key, b) }
    b.geos.push(g)
    if (cast) b.cast = true
  }
  box(w: number, h: number, d: number, key: string, mat: THREE.Material, x: number, y: number, z: number, ry = 0, cast = false) {
    this.add(unitBox(w, h, d), key, mat, x, y, z, ry, cast)
  }
  finish(scene: THREE.Scene) {
    for (const [key, b] of this.buckets) {
      if (!b.geos.length) continue
      const merged = mergeGeometries(b.geos, false)
      b.geos.forEach(g => g.dispose())
      if (!merged) continue
      const mesh = new THREE.Mesh(merged, b.mat)
      mesh.name = key
      mesh.castShadow = b.cast
      mesh.receiveShadow = true
      scene.add(mesh)
    }
  }
}

function label(text: string, color = '#fff6d8') {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')!
  g.font = '700 54px Barlow, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineWidth = 8
  g.strokeStyle = '#1a120c'
  g.strokeText(text, 256, 64)
  g.fillStyle = color
  g.fillText(text, 256, 64)
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }))
  s.scale.set(3.2, 0.8, 1)
  return s
}

export function buildWorld(scene: THREE.Scene, quality: number) {
  const q = Math.max(0, Math.min(2, quality | 0))
  const mats = makeMats(q)
  const batch = new Batch()
  const boxes: HitBox[] = []
  const block = (x: number, z: number, w: number, h: number, d: number, y0 = 0) => {
    boxes.push({ x, z, w, d, h, y0 })
  }

  batch.box(120, 0.2, 120, 'dirt', mats.dirt, 0, -0.12, 0)
  batch.box(22, 0.08, 36, 'court', mats.court, 0, 0.02, 0)
  // court lines
  batch.box(14, 0.02, 0.08, 'line', mats.white, 0, 0.07, 0)
  batch.box(0.08, 0.02, 22, 'line2', mats.white, 0, 0.07, 0)
  batch.box(16, 0.02, 0.08, 'line3', mats.white, 0, 0.07, -11)
  batch.box(16, 0.02, 0.08, 'line4', mats.white, 0, 0.07, 11)

  const paints = mats.paint
  const ragMats = ['#c62828', '#f4f1ea', '#1746b5'].map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }))
  let n = 0
  for (const x of [-33, -21, -12, 12, 21, 33]) for (const z of [-31, -22, -13, -4, 5, 14, 23]) {
    const pi = n++ % paints.length
    const f = x < 0 ? 1 : -1
    const wall = paints[pi]
    const key = 'wall' + pi
    block(x - f * 2.9, z, 0.2, 2.8, 6.5)
    batch.box(0.22, 2.8, 6.5, key, wall, x - f * 2.9, 1.4, z)
    for (const s of [-1, 1]) {
      block(x, z + s * 3.15, 6, 2.8, 0.2)
      batch.box(6, 2.8, 0.22, key, wall, x, 1.4, z + s * 3.15)
      block(x + f * 2.9, z + s * 2.05, 0.2, 2.8, 2.4)
      batch.box(0.22, 2.8, 2.4, key, wall, x + f * 2.9, 1.4, z + s * 2.05)
      if (q > 0) {
        batch.box(0.06, 0.85, 1.05, 'glass', mats.glass, x + f * 3.05, 1.7, z + s * 2)
        batch.box(0.04, 0.9, 0.04, 'grill', mats.metal, x + f * 3.08, 1.7, z + s * 2 - 0.4)
        batch.box(0.04, 0.9, 0.04, 'grill', mats.metal, x + f * 3.08, 1.7, z + s * 2 + 0.4)
        batch.box(0.9, 0.04, 0.04, 'grill', mats.metal, x + f * 3.08, 1.7, z + s * 2)
      }
    }
    block(x, z, 6.4, 3.05, 6.8, 2.8)
    batch.box(6.9, 0.16, 7.3, 'roof', mats.roof, x, 3.12, z, 0, q > 1)
    batch.box(7.3, 0.08, 0.35, 'eave', mats.roof, x, 2.95, z + 3.5)
    batch.box(7.3, 0.08, 0.35, 'eave', mats.roof, x, 2.95, z - 3.5)
    // open door swung aside, plus frame
    batch.box(0.08, 2.05, 0.7, 'door', mats.wood, x + f * 2.55, 1.02, z + 0.55, 0, false)
    batch.box(0.08, 2.15, 0.08, 'jamb', mats.wood, x + f * 2.95, 1.05, z - 0.55)
    batch.box(0.08, 2.15, 0.08, 'jamb', mats.wood, x + f * 2.95, 1.05, z + 0.55)
    if (q > 0) {
      batch.box(1.3, 0.06, 0.7, 'awning', mats.roof, x + f * 3.35, 2.35, z)
      batch.box(0.02, 0.45, 0.7, 'rag' + (n % 3), ragMats[n % 3], x - f * 3.2, 2.15, z + 1.2)
    }
    // stoop and crates (climbable, same as the original block)
    block(x - f * 1.9, z - 1.5, 0.9, 0.35, 1.2)
    batch.box(0.9, 0.35, 1.2, 'stoop', mats.court, x - f * 1.9, 0.18, z - 1.5)
    block(x - 1.5, z + 4.1, 1.3, 1, 1.2)
    batch.box(1.3, 1, 1.2, 'crate', mats.wood, x - 1.5, 0.5, z + 4.1, 0, true)
    block(x + 0.1, z + 4.1, 1.3, 2, 1.2)
    batch.box(1.3, 2, 1.2, 'crate2', mats.wood, x + 0.1, 1, z + 4.1, 0.2, true)
  }

  // stairs of crates and the sari-sari
  block(-7, 18, 2, 1, 2)
  batch.box(2, 1, 2, 'crate', mats.wood, -7, 0.5, 18, 0, true)
  block(-5, 18, 2, 1.9, 2)
  batch.box(2, 1.9, 2, 'crate2', mats.wood, -5, 0.95, 18, 0, true)
  block(-1.5, 18, 5, 2.7, 4)
  batch.box(5, 2.7, 4, 'deck', mats.court, -1.5, 1.35, 18)
  block(2, -20, 7, 3, 4)
  batch.box(7.2, 2.6, 0.25, 'storefront', mats.paint[1], 2, 1.3, -17.95)
  batch.box(7.2, 0.2, 4, 'counter', mats.wood, 2, 1.05, -19.2)
  batch.box(7.4, 0.12, 4.4, 'store-roof', mats.roof, 2, 3.05, -19.4)
  batch.box(0.12, 2.6, 4, 'store-side', mats.paint[1], -1.55, 1.3, -19.4)
  batch.box(0.12, 2.6, 4, 'store-side', mats.paint[1], 5.55, 1.3, -19.4)
  const storeSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.7), mats.sign('SARI-SARI NI ALING NENA', '#9d1c1c', '#ffe7a3', 640, 96))
  storeSign.position.set(2, 2.55, -17.8)
  scene.add(storeSign)
  const loadSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4), mats.sign('LOAD · TINGI', '#f4c43d', '#1a120c', 400, 100))
  loadSign.position.set(4.3, 1.7, -17.8)
  scene.add(loadSign)
  if (q > 0) {
    const bottle = new THREE.CylinderGeometry(0.06, 0.07, 0.28, 6)
    const count = q === 2 ? 28 : 14
    const drinks = new THREE.InstancedMesh(bottle, new THREE.MeshStandardMaterial({ color: '#b42318', roughness: 0.35, metalness: 0.15 }), count)
    const o = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      o.position.set(-0.6 + (i % 7) * 0.28, 1.28, -18.6 - Math.floor(i / 7) * 0.28)
      o.rotation.y = i
      o.updateMatrix()
      drinks.setMatrixAt(i, o.matrix)
    }
    drinks.castShadow = q > 1
    scene.add(drinks)
    for (const [cx, cz] of [[-1.2, -16.6], [5.2, -16.6], [2, -16.2]] as const) {
      batch.box(0.45, 0.08, 0.45, 'chair', mats.paint[3], cx, 0.48, cz)
      batch.box(0.06, 0.48, 0.06, 'chair', mats.paint[3], cx, 0.24, cz)
    }
  }

  // creek, bridges, hoop
  const water = new THREE.Mesh(new THREE.PlaneGeometry(8, 110), mats.water)
  water.rotation.x = -Math.PI / 2
  water.position.set(44, 0.03, 0)
  scene.add(water)
  for (const z of [-20, 20]) {
    block(44, z, 8, 0.28, 3.2)
    batch.box(8.2, 0.22, 3.2, 'bridge', mats.wood, 44, 0.16, z, 0, true)
    batch.box(0.12, 0.7, 3.2, 'rail', mats.wood, 40.2, 0.55, z)
    batch.box(0.12, 0.7, 3.2, 'rail', mats.wood, 47.8, 0.55, z)
  }
  batch.box(1.6, 0.12, 1.1, 'board', mats.white, 0, 3.55, -10.55)
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 16), mats.chrome)
  hoop.rotation.x = Math.PI / 2
  hoop.position.set(0, 3.15, -10.15)
  scene.add(hoop)
  batch.box(0.1, 3.2, 0.1, 'pole', mats.metal, 0, 1.6, -10.7)

  // EDSA
  batch.box(14, 0.06, 112, 'asphalt', mats.asphalt, -45, 0.03, 0)
  batch.box(2.4, 0.16, 112, 'walk', mats.sidewalk, -53.2, 0.1, 0)
  batch.box(2.2, 0.16, 112, 'walk', mats.sidewalk, -36.6, 0.1, 0)
  block(-53.2, 0, 2.4, 0.16, 112)
  block(-36.6, 0, 2.2, 0.16, 112)
  for (let z = -52; z < 54; z += 8) batch.box(0.18, 0.025, 2.2, 'dash', mats.white, -45, 0.07, z)
  for (const x of [-48.6, -41.4]) batch.box(0.16, 0.02, 100, 'edge', mats.white, x, 0.065, 0)
  // crosswalk
  for (let i = 0; i < 8; i++) batch.box(0.45, 0.02, 10, 'cross', mats.white, -51.2 + i * 1.5, 0.08, 8)

  // MRT guideway
  block(-45, 8, 2, 6.2, 2)
  batch.box(1.4, 6, 1.4, 'pier', mats.court, -45, 3, 8, 0, q > 1)
  for (let i = 1; i <= 8; i++) {
    batch.box(1.5, 0.22, 0.7, 'step', mats.sidewalk, -38.4, i * 0.22, 9.2 + (8 - i) * 0.55)
    block(-38.4, 9.2 + (8 - i) * 0.55, 1.5, i * 0.24, 0.7)
  }
  batch.box(4.2, 0.35, 108, 'guide', mats.court, -45, 7.15, 0)
  for (const x of [-46.3, -43.7]) batch.box(0.12, 0.7, 108, 'rail', mats.metal, x, 7.6, 0)
  const train = new THREE.Group()
  for (let i = 0; i < 3; i++) {
    const car = new THREE.Mesh(unitBox(2.5, 2.05, 6.6), mats.paint[5])
    car.position.set(0, 8.7, i * 7.1)
    car.castShadow = q > 0
    const win = new THREE.Mesh(unitBox(2.55, 0.7, 5.4), mats.glass)
    win.position.set(0, 9.05, i * 7.1)
    const band = new THREE.Mesh(unitBox(2.58, 0.22, 6.6), mats.paint[1])
    band.position.set(0, 8.15, i * 7.1)
    train.add(car, win, band)
  }
  scene.add(train)

  const edsa = label('EDSA', '#b6f5c6')
  edsa.position.set(-45, 6.4, 8)
  scene.add(edsa)
  const love = label('I  ♥  MANILA', '#ffb4a8')
  love.position.set(-53.5, 4.2, -18)
  love.scale.multiplyScalar(1.3)
  scene.add(love)
  const bbq = label('ISAW  ·  BBQ', '#ffd84a')
  bbq.position.set(-37.2, 2.6, -6)
  scene.add(bbq)
  const warn = label('BAWAL TUMAWID', '#ff8a78')
  warn.position.set(-37.4, 2.5, 22)
  scene.add(warn)
  batch.box(1.5, 0.9, 1.1, 'bbq', mats.paint[0], -37.2, 0.7, -6)
  batch.box(1.6, 0.35, 1.6, 'bbq-roof', mats.roof, -37.2, 2.15, -6)

  // lamps, wires, trees
  for (const x of [-39.2, -51]) for (let z = -40; z <= 40; z += 20) {
    batch.box(0.12, 5.2, 0.12, 'lamp', mats.metal, x, 2.6, z)
    const head = new THREE.Mesh(unitBox(0.55, 0.12, 0.28), new THREE.MeshStandardMaterial({
      color: '#fff1c2', emissive: '#ffd98a', emissiveIntensity: q > 0 ? 0.55 : 0.2, roughness: 0.4,
    }))
    head.position.set(x, 5.15, z)
    scene.add(head)
  }
  if (q > 0) {
    for (const y of [5.3, 5.55]) {
      batch.box(0.03, 0.03, 96, 'wire', mats.metal, -39.2, y, 0)
      batch.box(0.03, 0.03, 96, 'wire', mats.metal, -51, y, 0)
    }
  }

  const treeCount = [8, 16, 24][q]
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2
    const radius = 18 + (i % 3) * 6
    let x = Math.cos(a) * radius
    let z = Math.sin(a) * (radius + 4)
    if (Math.abs(x + 45) < 8) x = -62
    if (Math.abs(x) < 8 && Math.abs(z) < 16) z = z < 0 ? -20 : 20
    block(x, z, 0.4, 2.2, 0.4)
    batch.box(0.35, 2.4, 0.35, 'trunk', mats.trunk, x, 1.2, z, 0, true)
    batch.add(new THREE.ConeGeometry(1.5, 3.2, 7), 'leaf', mats.leaf, x, 3.5, z, 0, true)
    if (q > 1) batch.add(new THREE.ConeGeometry(1.1, 2.2, 6), 'leaf', mats.leaf, x + 0.4, 4.3, z, 0, false)
  }
  // mango by the hoop
  block(0, -12.5, 0.5, 3, 0.5)
  batch.box(0.4, 3.2, 0.4, 'trunk', mats.trunk, 0, 1.6, -12.5, 0, true)
  batch.add(new THREE.SphereGeometry(1.8, 10, 8), 'leaf', mats.leaf, 0, 4.2, -12.5)

  if (q > 0) {
    const grassN = q === 2 ? 1800 : 700
    const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.38, 3), mats.leaf, grassN)
    const o = new THREE.Object3D()
    for (let i = 0; i < grassN; i++) {
      let x = Math.random() * 100 - 50
      let z = Math.random() * 100 - 50
      if (Math.abs(x) < 12 && Math.abs(z) < 18) x += 20
      if (Math.abs(x + 45) < 7) x = -60
      o.position.set(x, 0.16, z)
      o.rotation.y = Math.random() * 3
      o.updateMatrix()
      grass.setMatrixAt(i, o.matrix)
    }
    scene.add(grass)
  }

  // skyline beyond EDSA
  for (let i = 0; i < 8; i++) {
    const z = -48 + i * 14
    const h = 8 + (i * 5) % 14
    const mat = paints[i % paints.length]
    batch.box(6.5, h, 6.5, 'tower' + (i % 6), mat, -64, h / 2, z)
    if (q > 0) {
      for (let y = 2; y < h - 1; y += 2) batch.box(0.08, 0.7, 5.2, 'twin', mats.glass, -60.7, y, z)
    }
    batch.box(1.2, 1.1, 1.2, 'tank', mats.metal, -64, h + 0.6, z)
  }
  // perimeter low wall so the block feels closed, with openings toward the road
  for (const [x, z, w, d] of [[0, 56, 100, 1], [0, -56, 100, 1], [56, 0, 1, 100], [-58, 0, 1, 70]] as const) {
    block(x, z, w, 1.4, d)
    batch.box(w, 1.4, d, 'fence', mats.court, x, 0.7, z)
  }

  // parked rides — kept off the center court
  const parked: THREE.Object3D[] = []
  const park = (obj: THREE.Object3D, x: number, z: number, ry: number, w: number, d: number, h = 1.6) => {
    obj.position.set(x, 0, z)
    obj.rotation.y = ry
    scene.add(obj)
    parked.push(obj)
    block(x, z, w, h, d)
  }
  park(makeTricycle(mats, '#e23b2c'), 0, 24, 0.4, 2.2, 2.4)
  park(makeTricycle(mats, '#1f6b4a'), -8, -26, -0.6, 2.2, 2.4)
  park(makeMotorcycle(mats, '#c45a3a'), 7, 20, 1.2, 0.7, 1.8, 1.2)
  park(makeMotorcycle(mats, '#22262c'), -6, 20, -0.4, 0.7, 1.8, 1.2)
  park(makeMotorcycle(mats, '#1746b5'), 16, -8, 0.2, 0.7, 1.8, 1.2)
  if (q > 0) park(makeJeepney(mats, '#d3261e', 'CUBAO — QUIAPO'), -30, -34, Math.PI / 2, 4.6, 2.2, 2.4)

  const routes = ['CUBAO — QUIAPO', 'DIVISORIA — PACO', 'MONUMENTO — BACLARAN']
  const colors = ['#d3261e', '#f2c14d', '#1f6b4a', '#1746b5', '#ece7dc', '#e07a2f']
  const trafficN = [3, 6, 8][q]
  const cars: THREE.Object3D[] = []
  for (let i = 0; i < trafficN; i++) {
    const kind = i % 4
    const obj = kind === 0 ? makeJeepney(mats, colors[i % colors.length], routes[i % routes.length])
      : kind === 1 ? makeMotorcycle(mats, colors[(i + 2) % colors.length])
      : makeCar(mats, colors[(i + 3) % colors.length])
    scene.add(obj)
    cars.push(obj)
  }

  const names = ['Aling Nena', 'Mang Kanor', 'Juan', 'Maria', 'Pedro', 'Ana', 'Jose', 'Carlo', 'Jessa', 'Mark', 'Rina', 'Bea']
  const npcs = names.map((name, i) => {
    const c = character(i % 12)
    const g = c.g
    const tag = label(name, '#ffe7a8')
    tag.position.y = 2.05
    g.add(tag)
    scene.add(g)
    const still = name.startsWith('Aling') || name.startsWith('Mang') || i > 9
    const x = i < 6 ? (i % 2 ? -37.4 : -52.4) : [-6, 6, -4, 4, 0, 8][i - 6]
    return { name, g, c: c as Rig, x, z: -42 + (i * 11) % 80, still }
  })

  batch.finish(scene)

  let last = 0
  const update = (t: number) => {
    const dt = Math.min(0.05, Math.max(0, t - last))
    last = t
    train.position.z = ((t * 11) % 160) - 90
    water.position.y = 0.03 + Math.sin(t * 1.4) * 0.01
    cars.forEach((g, i) => {
      const lane = i % 4
      const dir = lane < 2 ? 1 : -1
      const speed = g.children.length > 8 ? 6.5 : lane % 2 ? 11 : 8
      g.position.set(-50.2 + lane * 2.6, 0, dir * (((t * speed + i * 23) % 104) - 52))
      g.rotation.y = dir > 0 ? 0 : Math.PI
    })
    npcs.forEach((npc, i) => {
      if (!npc.g.visible) return
      const u = (t * 0.85 + i * 3.5) % 20
      const fwd = u < 10
      const along = npc.still ? 0 : fwd ? u * 0.8 : (20 - u) * 0.8
      npc.g.position.set(npc.x, 0, npc.z + along)
      npc.g.rotation.y = npc.still ? i * 0.4 : fwd ? Math.PI : 0
      npc.c.update(npc.still ? 0 : 1, false, dt, false)
    })
  }

  return { boxes, npcs, cars, parked, update, mats }
}
