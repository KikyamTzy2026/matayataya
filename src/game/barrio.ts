import * as THREE from 'three'
import { movers } from './movers'

/** Open house with CR and dining table, plus yard animals. Returns collision boxes. */
export function addBarrio(scene: THREE.Scene, quality: number) {
  const boxes: { x: number; z: number; w: number; d: number; h: number; y0: number }[] = []
  const cube = new THREE.BoxGeometry(1, 1, 1)
  const ball = new THREE.SphereGeometry(0.5, 14, 10)
  const cache = new Map<string, THREE.Material>()
  const mat = (c: string) => cache.get(c) ?? cache.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })).get(c)!
  const put = (geo: THREE.BufferGeometry, c: string, w: number, h: number, d: number, x: number, y: number, z: number, p: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(geo, mat(c))
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = quality > 0
    p.add(m)
    return m
  }
  const wall = (x: number, z: number, w: number, d: number, c = '#e9d8a6') => {
    put(cube, c, w, 2.8, d, x, 1.4, z)
    boxes.push({ x, z, w, d, h: 2.8, y0: 0 })
  }
  // house: x -4.5..4.5, z 23..31, door facing the court
  wall(-2.9, 23, 3.2, 0.2); wall(2.9, 23, 3.2, 0.2); wall(0, 31, 9, 0.2); wall(-4.5, 27, 0.2, 8); wall(4.5, 27, 0.2, 8)
  put(cube, '#8d6e4f', 9, 0.04, 8, 0, 0.05, 27)
  const roof = put(new THREE.ConeGeometry(0.72, 1, 4), '#8a3b2a', 1, 1.8, 1, 0, 3.7, 27)
  roof.geometry.rotateY(Math.PI / 4)
  roof.scale.set(10, 1.8, 9)
  // CR
  wall(2.2, 29.9, 0.12, 2.2, '#bfe3e0'); wall(4.1, 28.8, 0.8, 0.12, '#bfe3e0')
  put(cube, '#f4f4f4', 0.45, 0.4, 0.55, 3.6, 0.2, 30.4)
  put(cube, '#f4f4f4', 0.5, 0.45, 0.18, 3.6, 0.65, 30.75)
  put(cube, '#1565c0', 0.5, 0.6, 0.5, 2.7, 0.3, 30.5) // timba / water drum
  // dining table with food and three people eating
  put(cube, '#6f4518', 1.8, 0.08, 1.1, -2, 0.8, 27.5)
  boxes.push({ x: -2, z: 27.5, w: 1.8, d: 1.1, h: 0.84, y0: 0 })
  for (const x of [-2.8, -1.2]) for (const z of [27.05, 27.95]) put(cube, '#6f4518', 0.08, 0.8, 0.08, x, 0.4, z)
  put(ball, '#ffffff', 0.4, 0.2, 0.4, -2, 0.9, 27.5) // rice
  ;[[-2.5, 26.6, '#d62828'], [-1.5, 26.6, '#2a9d8f'], [-2, 28.4, '#ffca3a']].forEach(([x, z, c]) => {
    const px = x as number, pz = z as number
    put(cube, '#6f4518', 0.4, 0.45, 0.4, px, 0.22, pz)
    put(cube, c as string, 0.38, 0.55, 0.24, px, 0.75, pz)
    const head = put(ball, '#a86b43', 0.3, 0.32, 0.3, px, 1.2, pz)
    movers.push(t => { head.position.y = 1.2 - Math.max(0, Math.sin(t * 2.5 + px * 3)) * 0.07 })
    put(ball, '#15100d', 0.32, 0.18, 0.32, px, 1.34, pz)
    put(ball, '#f1f1f1', 0.3, 0.04, 0.3, px, 0.86, pz + (pz < 27.5 ? 0.45 : -0.45))
  })
  // animals
  const animal = (x: number, z: number, turn: number, size: number, body: string, kind: 'aso' | 'pusa' | 'manok') => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = turn
    g.scale.setScalar(size)
    scene.add(g)
    const bird = kind === 'manok'
    const legs: THREE.Mesh[] = []
    const r = kind === 'aso' ? 1 : 0.55
    movers.push(t => {
      const a = t * (bird ? 0.9 : 0.7) + turn * 3
      g.position.set(x + Math.cos(a) * r, Math.abs(Math.sin(t * 7)) * 0.03, z - Math.sin(a) * r)
      g.rotation.y = a + Math.PI
      legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 8 + i * Math.PI) * 0.45 })
    })
    put(ball, body, 0.35, 0.38, 0.65, 0, 0.45, 0, g)
    put(ball, body, 0.27, 0.27, 0.27, 0, bird ? 0.82 : 0.68, 0.32, g)
    for (const sx of [-0.1, 0.1]) {
      for (const sz of bird ? [0] : [-0.2, 0.2]) legs.push(put(cube, bird ? '#e0a100' : body, 0.06, 0.32, 0.06, sx, 0.16, sz, g))
      if (!bird) put(cube, body, 0.07, kind === 'pusa' ? 0.14 : 0.1, 0.05, sx * 0.8, 0.84, 0.3, g)
    }
    if (bird) {
      put(cube, '#c1121f', 0.04, 0.12, 0.16, 0, 0.99, 0.32, g)
      put(cube, '#e0a100', 0.06, 0.05, 0.12, 0, 0.81, 0.49, g)
      put(ball, '#0b3d2e', 0.12, 0.55, 0.3, 0, 0.72, -0.36, g).rotation.x = -0.6
    } else put(cube, body, 0.06, 0.06, 0.45, 0, 0.62, -0.45, g).rotation.x = 0.6
  }
  animal(-6, 21, 1, 1, '#a9743f', 'aso'); animal(7, -8, -2, 1.1, '#e8e2d6', 'aso')
  animal(1, 25, 2.5, 0.6, '#e8842c', 'pusa'); animal(-7, 7, 0.5, 0.6, '#3a3a3a', 'pusa')
  animal(7, 9, -1, 0.85, '#8c2f1b', 'manok'); animal(7.6, 10.2, 2.2, 0.85, '#c9651b', 'manok')
  return boxes
}
