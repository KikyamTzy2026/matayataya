import * as THREE from 'three'

// name, female, shirt, pants, shoes, extra (fallback only)
export const CHARS: [string, number, string, string, string, string][] = [
  ['Totoy', 0, '#1f3fa6', '#4a6080', '#1d3a6e', ''],
  ['Jun', 0, '#f4f1ea', '#202024', '#d7c4a4', ''],
  ['Marco', 0, '#1e8f4e', '#202024', '#c62828', 'shades'],
  ['Paolo', 0, '#d62828', '#202024', '#c62828', ''],
  ['Kobe', 0, '#5b2a86', '#1b2236', '#1746b5', ''],
  ['Isabel', 1, '#e85d9e', '#26262c', '#141418', ''],
  ['Mia', 1, '#2ec4b6', '#c9c9cf', '#eeeeee', ''],
  ['Aya', 1, '#ff7b00', '#26262c', '#141418', 'hood'],
  ['Liza', 1, '#c62828', '#26262c', '#eeeeee', ''],
  ['Andoy', 0, '#1565c0', '#202024', '#999999', 'shades'],
  ['Miguel', 0, '#e9eef5', '#1b2236', '#222222', 'pack'],
  ['Diego', 0, '#8ac926', '#202024', '#eeeeee', 'cap'],
]

const cache = new Map<string, THREE.Material>()
const mat = (c: string) => cache.get(c) ?? cache.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 })).get(c)!

/** Emergency mannequin if a GLB fails to load. Hidden unless that happens. */
export function body(i: number, tint = '') {
  const [, fem, base, bot, shoe, x] = CHARS[i] ?? CHARS[0]
  const g = new THREE.Group()
  const limbs: THREE.Object3D[] = []
  const top = tint || base
  const skin = '#b97c52'
  const hair = '#121014'
  const add = (geo: THREE.BufferGeometry, c: string, px: number, py: number, pz: number, p: THREE.Object3D = g) => {
    const m = new THREE.Mesh(geo, mat(c))
    m.position.set(px, py, pz)
    m.castShadow = true
    p.add(m)
    return m
  }
  const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 8)
  add(cap(fem ? 0.19 : 0.23, 0.42), top, 0, 1.08, 0)
  add(new THREE.SphereGeometry(0.23, 16, 12), skin, 0, 1.62, 0)
  add(new THREE.SphereGeometry(0.25, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), hair, 0, 1.68, 0.02)
  if (x.includes('shades')) add(new THREE.BoxGeometry(0.3, 0.07, 0.03), '#08080a', 0, 1.64, -0.23)
  for (const s of [-1, 1]) {
    const hip = new THREE.Group()
    hip.position.set(s * 0.12, 0.78, 0)
    g.add(hip)
    limbs.push(hip)
    add(cap(fem ? 0.085 : 0.11, 0.52), bot, 0, -0.34, 0, hip)
    add(new THREE.BoxGeometry(0.17, 0.12, 0.3), shoe, 0, -0.72, -0.05, hip)
    const arm = new THREE.Group()
    arm.position.set(s * 0.3, 1.32, 0)
    g.add(arm)
    limbs.push(arm)
    add(cap(0.07, 0.42), top, 0, -0.28, 0, arm)
  }
  return { g, limbs }
}
