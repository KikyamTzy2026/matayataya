import * as THREE from 'three'
import type { MatLib } from './textures'

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
const cyl = (r: number, h: number, n = 12) => new THREE.CylinderGeometry(r, r, h, n)

function wheel(mats: MatLib, x: number, y: number, z: number, parent: THREE.Object3D, r = 0.34) {
  const tire = new THREE.Mesh(cyl(r, 0.18, 14), mats.rubber)
  tire.rotation.z = Math.PI / 2
  tire.position.set(x, y, z)
  tire.castShadow = true
  const hub = new THREE.Mesh(cyl(r * 0.45, 0.2, 10), mats.chrome)
  hub.rotation.z = Math.PI / 2
  hub.position.set(x, y, z)
  parent.add(tire, hub)
}

function shade(mesh: THREE.Mesh) {
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function makeJeepney(mats: MatLib, color: string, route: string) {
  const g = new THREE.Group()
  const bodyMat = mats.jeep.clone()
  bodyMat.color.set(color)
  const body = shade(new THREE.Mesh(box(1.78, 1.15, 4.15), bodyMat))
  body.position.set(0, 1.05, 0)
  body.name = 'body'
  const cabin = shade(new THREE.Mesh(box(1.62, 0.72, 2.7), mats.glass))
  cabin.position.set(0, 1.72, -0.15)
  const roof = shade(new THREE.Mesh(box(1.9, 0.1, 4.3), mats.roof))
  roof.position.set(0, 2.15, 0)
  const hood = shade(new THREE.Mesh(box(1.7, 0.42, 0.7), bodyMat))
  hood.position.set(0, 0.85, 2.15)
  const bumper = shade(new THREE.Mesh(box(1.9, 0.16, 0.12), mats.chrome))
  bumper.position.set(0, 0.48, 2.5)
  const grill = shade(new THREE.Mesh(box(1.2, 0.36, 0.06), mats.chrome))
  grill.position.set(0, 0.78, 2.48)
  for (const x of [-0.55, 0.55]) {
    const lamp = shade(new THREE.Mesh(box(0.22, 0.16, 0.08), new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffd27a', emissiveIntensity: 0.4, roughness: 0.3 })))
    lamp.position.set(x, 0.72, 2.5)
    g.add(lamp)
  }
  const sign = shade(new THREE.Mesh(box(1.5, 0.28, 0.06), mats.sign(route, '#f2c14d', '#1a120c', 512, 96)))
  sign.position.set(0, 2.4, 1.55)
  const spare = new THREE.Mesh(cyl(0.32, 0.12, 12), mats.rubber)
  spare.position.set(0, 1.05, -2.15)
  spare.castShadow = true
  for (const x of [-0.85, 0.85]) for (const z of [-1.35, 1.25]) wheel(mats, x, 0.36, z, g, 0.36)
  const stripe = shade(new THREE.Mesh(box(1.82, 0.12, 4.16), mats.chrome))
  stripe.position.set(0, 1.35, 0)
  g.add(body, cabin, roof, hood, bumper, grill, sign, spare, stripe)
  return g
}

export function makeMotorcycle(mats: MatLib, color: string) {
  const g = new THREE.Group()
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.4 })
  wheel(mats, 0, 0.3, 0.62, g, 0.3)
  wheel(mats, 0, 0.3, -0.62, g, 0.3)
  const frame = shade(new THREE.Mesh(box(0.12, 0.12, 1.15), mats.metal))
  frame.position.set(0, 0.48, 0)
  const engine = shade(new THREE.Mesh(box(0.28, 0.22, 0.32), mats.metal))
  engine.position.set(0, 0.36, 0.05)
  const seat = shade(new THREE.Mesh(box(0.28, 0.08, 0.55), new THREE.MeshStandardMaterial({ color: '#2a211c', roughness: 0.8 })))
  seat.position.set(0, 0.72, -0.12)
  const tank = shade(new THREE.Mesh(box(0.26, 0.16, 0.38), paint))
  tank.position.set(0, 0.7, 0.32)
  const bar = shade(new THREE.Mesh(box(0.46, 0.04, 0.04), mats.chrome))
  bar.position.set(0, 0.92, 0.48)
  g.add(frame, engine, seat, tank, bar)
  return g
}

export function makeTricycle(mats: MatLib, color: string) {
  const g = new THREE.Group()
  const bike = makeMotorcycle(mats, color)
  bike.position.set(0.55, 0, 0)
  g.add(bike)
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.2, roughness: 0.5 })
  const side = shade(new THREE.Mesh(box(0.85, 0.7, 1.5), paint))
  side.position.set(-0.45, 0.7, 0.05)
  const roof = shade(new THREE.Mesh(box(0.95, 0.06, 1.6), mats.roof))
  roof.position.set(-0.45, 1.25, 0.05)
  const wind = shade(new THREE.Mesh(box(0.8, 0.4, 0.04), mats.glass))
  wind.position.set(-0.45, 0.95, 0.78)
  wheel(mats, -0.85, 0.28, 0.15, g, 0.28)
  const plate = shade(new THREE.Mesh(box(0.46, 0.16, 0.02), mats.sign('TODA', '#f4c43d', '#1a120c', 256, 96)))
  plate.position.set(-0.45, 1.05, 0.82)
  g.add(side, roof, wind, plate)
  return g
}

export function makeCar(mats: MatLib, color: string) {
  const g = new THREE.Group()
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.35 })
  const body = shade(new THREE.Mesh(box(1.7, 0.55, 3.4), paint))
  body.position.set(0, 0.62, 0)
  const top = shade(new THREE.Mesh(box(1.55, 0.5, 1.7), mats.glass))
  top.position.set(0, 1.05, -0.15)
  for (const x of [-0.75, 0.75]) for (const z of [-1.1, 1.05]) wheel(mats, x, 0.3, z, g, 0.3)
  g.add(body, top)
  return g
}
