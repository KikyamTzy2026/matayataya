import * as THREE from 'three'
import { movers } from './movers'

/** Adult tambay scenes and parked vehicles you can climb (jump to hood, then roof). */
export function addTambayan(scene: THREE.Scene, quality: number) {
  const boxes: { x: number; z: number; w: number; d: number; h: number; y0: number }[] = []
  const cube = new THREE.BoxGeometry(1, 1, 1)
  const ball = new THREE.SphereGeometry(0.5, 14, 10)
  const tube = new THREE.CylinderGeometry(0.5, 0.5, 1, 14)
  const cache = new Map<string, THREE.Material>()
  const mat = (c: string) => cache.get(c) ?? cache.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })).get(c)!
  const put = (geo: THREE.BufferGeometry, c: string, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat(c))
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = quality > 0
    scene.add(m)
    return m
  }
  const solid = (c: string, x: number, z: number, w: number, d: number, h: number, y0 = 0) => {
    put(cube, c, w, h - y0, d, x, (h + y0) / 2, z)
    boxes.push({ x, z, w, d, h, y0 })
  }
  const person = (x: number, z: number, shirt: string, sit: boolean) => {
    const y = sit ? 0.5 : 0.85
    if (sit) put(cube, '#1565c0', 0.4, 0.45, 0.4, x, 0.22, z)
    else for (const s of [-0.12, 0.12]) put(tube, '#2b2b33', 0.17, 0.85, 0.17, x + s, 0.43, z)
    put(cube, shirt, 0.48, 0.65, 0.28, x, y + 0.33, z)
    const arms = [-0.3, 0.3].map(s => put(tube, '#a86b43', 0.11, 0.6, 0.11, x + s, y + 0.32, z))
    const head = put(ball, '#a86b43', 0.32, 0.36, 0.32, x, y + 0.86, z)
    const hair = put(ball, '#15100d', 0.34, 0.2, 0.34, x, y + 1.02, z)
    movers.push(t => {
      arms.forEach((a, i) => {
        const lift = Math.max(0, Math.sin(t * 2 + x * 2 + i * 2.5))
        a.rotation.x = -lift * 0.9
        a.position.z = z + lift * 0.22
        a.position.y = y + 0.32 + lift * 0.08
      })
      head.position.x = hair.position.x = x + Math.sin(t * 1.7 + z) * 0.05
    })
  }
  const table = (x: number, z: number) => {
    solid('#8d5a2b', x, z, 1.3, 1, 0.75)
    person(x - 0.95, z, '#d62828', true); person(x + 0.95, z, '#f4f1ea', true); person(x, z - 0.8, '#2a9d8f', true)
  }
  // bingo
  table(-4, -24)
  for (const [dx, dz] of [[-0.35, -0.2], [0.35, -0.2], [0, 0.25]]) put(cube, '#fff6d8', 0.32, 0.02, 0.32, -4 + dx, 0.77, -24 + dz)
  for (let i = 0; i < 16; i++) put(tube, '#c1121f', 0.05, 0.03, 0.05, -4.4 + (i % 8) * 0.11, 0.79, -23.8 + (i > 7 ? 0.11 : 0))
  // inuman
  table(4, -24)
  for (let i = 0; i < 5; i++) put(tube, '#7a4a12', 0.1, 0.34, 0.1, 3.6 + i * 0.2, 0.92, -24 + (i % 2) * 0.2)
  // karaoke
  solid('#222228', 0, -30, 0.9, 0.6, 1.1)
  put(cube, '#4cc9f0', 0.75, 0.45, 0.05, 0, 1.4, -29.75)
  person(1.1, -29.4, '#ff7b00', false)
  put(ball, '#111111', 0.09, 0.09, 0.09, 0.85, 1.55, -29.2)
  // yosi
  person(7, -21, '#5b2a86', false)
  put(cube, '#ffffff', 0.02, 0.02, 0.14, 7.05, 1.66, -20.79)
  for (let i = 0; i < 3; i++) put(ball, '#cfcfcf', 0.08 + i * 0.05, 0.08 + i * 0.05, 0.08, 7.1 + i * 0.07, 1.8 + i * 0.18, -20.7)
  // parked jeepneys: hood 0.9 m, roof 1.9 m
  for (const [x, z, c] of [[-6.5, -4, '#c1121f'], [6.5, 3, '#1d4ed8']] as const) {
    solid(c, x, z, 1.9, 3, 1.9, 0)
    solid(c, x, z + 2.05, 1.7, 1.1, 0.9, 0)
    solid('#d9d9d9', x, z + 2.75, 1.6, 0.3, 0.45)
    for (const side of [-0.96, 0.96]) {
      put(cube, '#9ad1e8', 0.03, 0.55, 2.4, x + side, 1.4, z)
      put(cube, '#ffd60a', 0.04, 0.14, 2.9, x + side, 0.85, z)
      for (const dz of [-1, 2]) put(tube, '#111111', 0.7, 0.25, 0.7, x + side, 0.35, z + dz).rotation.z = Math.PI / 2
    }
  }
  return boxes
}
