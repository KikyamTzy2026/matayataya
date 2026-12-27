/**
 * Builds 12 rigged, skinned GLB characters for MATAYA TAYA.
 * Each file has a humanoid skeleton and clips: idle, walk, run, jump, turn, tag.
 * Runtime-only deps: none. Regeneration needs @gltf-transform/core.
 */
import { Document, NodeIO } from '@gltf-transform/core'
import { deflateSync } from 'node:zlib'
import { mkdirSync, copyFileSync, statSync } from 'node:fs'

const BONES = [
  'Hips', 'Spine', 'Chest', 'Neck', 'Head',
  'LShoulder', 'LUpperArm', 'LLowerArm', 'LHand',
  'RShoulder', 'RUpperArm', 'RLowerArm', 'RHand',
  'LUpperLeg', 'LLowerLeg', 'LFoot',
  'RUpperLeg', 'RLowerLeg', 'RFoot',
]
const PARENT = {
  Hips: null, Spine: 'Hips', Chest: 'Spine', Neck: 'Chest', Head: 'Neck',
  LShoulder: 'Chest', LUpperArm: 'LShoulder', LLowerArm: 'LUpperArm', LHand: 'LLowerArm',
  RShoulder: 'Chest', RUpperArm: 'RShoulder', RLowerArm: 'RUpperArm', RHand: 'RLowerArm',
  LUpperLeg: 'Hips', LLowerLeg: 'LUpperLeg', LFoot: 'LLowerLeg',
  RUpperLeg: 'Hips', RLowerLeg: 'RUpperLeg', RFoot: 'RLowerLeg',
}
const BI = Object.fromEntries(BONES.map((n, i) => [n, i]))

const LOOKS = [
  { skin: [0.55, 0.36, 0.24], hair: [0.05, 0.04, 0.04], hairStyle: 'short', top: 'hoodie', sleeve: 'long', legs: 'long', foot: 'sneaker', extra: ['hood'] },
  { skin: [0.70, 0.48, 0.32], hair: [0.08, 0.05, 0.04], hairStyle: 'crop', top: 'sando', sleeve: 'none', legs: 'short', foot: 'slipper', extra: [] },
  { skin: [0.45, 0.29, 0.19], hair: [0.04, 0.03, 0.03], hairStyle: 'fade', top: 'tee', sleeve: 'short', legs: 'long', foot: 'sneaker', extra: ['shades'] },
  { skin: [0.62, 0.40, 0.27], hair: [0.10, 0.06, 0.04], hairStyle: 'short', top: 'jacket', sleeve: 'long', legs: 'long', foot: 'sneaker', extra: [] },
  { skin: [0.58, 0.38, 0.25], hair: [0.05, 0.04, 0.03], hairStyle: 'crop', top: 'jersey', sleeve: 'short', legs: 'short', foot: 'sneaker', extra: [] },
  { skin: [0.64, 0.44, 0.30], hair: [0.07, 0.05, 0.04], hairStyle: 'bun', top: 'blouse', sleeve: 'long', legs: 'long', foot: 'shoe', extra: [], fem: 1 },
  { skin: [0.76, 0.54, 0.38], hair: [0.18, 0.10, 0.06], hairStyle: 'long', top: 'blouse', sleeve: 'short', legs: 'long', foot: 'sneaker', extra: [], fem: 1 },
  { skin: [0.50, 0.32, 0.22], hair: [0.06, 0.04, 0.08], hairStyle: 'pony', top: 'hoodie', sleeve: 'long', legs: 'long', foot: 'sneaker', extra: ['hood'], fem: 1 },
  { skin: [0.68, 0.42, 0.30], hair: [0.05, 0.04, 0.04], hairStyle: 'long', top: 'tee', sleeve: 'short', legs: 'short', foot: 'sneaker', extra: [], fem: 1 },
  { skin: [0.48, 0.31, 0.20], hair: [0.04, 0.03, 0.03], hairStyle: 'crop', top: 'sando', sleeve: 'none', legs: 'short', foot: 'sneaker', extra: ['shades'] },
  { skin: [0.60, 0.40, 0.26], hair: [0.07, 0.05, 0.04], hairStyle: 'short', top: 'polo', sleeve: 'short', legs: 'long', foot: 'shoe', extra: ['pack'] },
  { skin: [0.57, 0.37, 0.24], hair: [0.05, 0.04, 0.04], hairStyle: 'fade', top: 'tee', sleeve: 'short', legs: 'long', foot: 'sneaker', extra: ['cap'] },
]

const UV = {
  face: [0, 0, 0.5, 0.5],
  body: [0.5, 0, 1, 0.5],
  hair: [0, 0.5, 0.35, 0.75],
  cloth: [0.35, 0.5, 0.7, 0.78],
  mark: [0.7, 0.5, 1, 0.75],
  pants: [0, 0.78, 0.5, 1],
  shoes: [0.5, 0.78, 1, 1],
}

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  }
  return ~c >>> 0
}
function chunk(type, data) {
  const t = Buffer.from(type)
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([t, data])
  const c = Buffer.alloc(4)
  c.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, c])
}
function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) {
    const row = y * (w * 4 + 1)
    raw[row] = 0
    rgba.copy(raw, row + 1, y * w * 4, (y + 1) * w * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function paintAtlas(look) {
  const S = 512
  const img = Buffer.alloc(S * S * 4)
  const set = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= S || y >= S) return
    const i = (y * S + x) * 4
    img[i] = r
    img[i + 1] = g
    img[i + 2] = b
    img[i + 3] = a
  }
  const fill = (u0, v0, u1, v1, fn) => {
    const x0 = Math.floor(u0 * S), y0 = Math.floor(v0 * S)
    const x1 = Math.floor(u1 * S), y1 = Math.floor(v1 * S)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const u = (x - x0) / (x1 - x0)
      const v = (y - y0) / (y1 - y0)
      const [r, g, b] = fn(u, v, x, y)
      set(x, y, r, g, b)
    }
  }
  const skin = look.skin.map(v => Math.round(v * 255))
  const hair = look.hair.map(v => Math.round(v * 255))
  const n = (u, v) => {
    const s = Math.sin(u * 90.1 + v * 40) * Math.sin(u * 17 + v * 63)
    return (s * 0.5 + 0.5) * 18 - 9
  }
  fill(...UV.face, (u, v) => {
    let r = skin[0], g = skin[1], b = skin[2]
    const d = n(u, v)
    r += d; g += d * 0.7; b += d * 0.5
    const cu = u - 0.5, cv = v - 0.46
    // brows
    if (Math.abs(cv + 0.08) < 0.025 && Math.abs(cu) > 0.06 && Math.abs(cu) < 0.22) {
      r = hair[0]; g = hair[1]; b = hair[2]
    }
    // lips
    const lip = (cu * cu) / 0.012 + ((cv - 0.12) ** 2) / 0.004
    if (lip < 1) {
      r = Math.min(255, skin[0] + 50)
      g = Math.max(0, skin[1] - 20)
      b = Math.max(0, skin[2] - 20)
    }
    // nose shadow
    if ((cu * cu) / 0.004 + ((cv - 0.02) ** 2) / 0.012 < 1) { r -= 12; g -= 10; b -= 8 }
    // cheeks
    if ((Math.abs(cu) - 0.16) ** 2 / 0.008 + (cv ** 2) / 0.01 < 1) { r += 16; g += 4 }
    // hairline
    if (v < 0.18) {
      const k = (0.18 - v) / 0.18
      r = r * (1 - k) + hair[0] * k
      g = g * (1 - k) + hair[1] * k
      b = b * (1 - k) + hair[2] * k
    }
    return [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)))
  })
  fill(...UV.body, (u, v) => {
    const d = n(u, v) * 0.6
    return [skin[0] + d, skin[1] + d * 0.65, skin[2] + d * 0.4].map(v => Math.max(0, Math.min(255, v | 0)))
  })
  fill(...UV.hair, (u, v) => {
    const strand = Math.sin(u * 80) > 0.4 ? 18 : 0
    return [hair[0] + strand, hair[1] + strand * 0.8, hair[2] + strand * 0.6]
  })
  fill(...UV.cloth, (u, v) => {
    let c = 214 + n(u, v)
    if (look.top === 'jersey' && (u < 0.12 || u > 0.88)) c -= 35
    if (look.top === 'sando' && Math.abs(v - 0.5) < 0.04) c -= 25
    if ((look.top === 'polo' || look.top === 'blouse') && v < 0.12) c -= 20
    if (Math.abs(u - 0.5) < 0.015) c -= 30
    if (v > 0.92) c -= 22
    return [c, c, c]
  })
  fill(...UV.mark, (u, v) => {
    let c = 230
    const draw = look.top === 'jersey' || look.top === 'polo'
    if (draw) {
      const col = u > 0.32 && u < 0.46 || u > 0.54 && u < 0.68
      const bar = v > 0.18 && v < 0.82 && (col || (v > 0.42 && v < 0.58 && u > 0.32 && u < 0.68))
      if (bar) c = 40
    }
    if (look.top === 'hoodie' && v > 0.55 && v < 0.85 && u > 0.25 && u < 0.75) c = 180
    return [c, c, c]
  })
  fill(...UV.pants, (u, v) => {
    let c = 206 + Math.sin(u * 60) * 8
    if (v > 0.9) c -= 30
    if (Math.abs(u - 0.5) < 0.02) c -= 24
    return [c, c, c + 2]
  })
  fill(...UV.shoes, (u, v) => {
    const sole = v > 0.72
    const c = sole ? 35 : 236 - (u > 0.7 ? 15 : 0)
    return [c, c, c]
  })
  return encodePNG(S, S, img)
}

class Prim {
  constructor() {
    this.pos = []
    this.uv = []
    this.j = []
    this.w = []
    this.idx = []
  }
  vert(x, y, z, u, v, j0, j1, w0) {
    const i = this.pos.length / 3
    this.pos.push(x, y, z)
    this.uv.push(u, v)
    const w = Math.max(0, Math.min(1, w0))
    this.j.push(j0, j1 || 0, 0, 0)
    this.w.push(w, 1 - w, 0, 0)
    return i
  }
  tri(a, b, c) { this.idx.push(a, b, c) }
  get count() { return this.pos.length / 3 }
  normals() {
    const n = new Float32Array(this.pos.length)
    for (let i = 0; i < this.idx.length; i += 3) {
      const ia = this.idx[i] * 3, ib = this.idx[i + 1] * 3, ic = this.idx[i + 2] * 3
      const ax = this.pos[ib] - this.pos[ia], ay = this.pos[ib + 1] - this.pos[ia + 1], az = this.pos[ib + 2] - this.pos[ia + 2]
      const bx = this.pos[ic] - this.pos[ia], by = this.pos[ic + 1] - this.pos[ia + 1], bz = this.pos[ic + 2] - this.pos[ia + 2]
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx
      n[ia] += nx; n[ia + 1] += ny; n[ia + 2] += nz
      n[ib] += nx; n[ib + 1] += ny; n[ib + 2] += nz
      n[ic] += nx; n[ic + 1] += ny; n[ic + 2] += nz
    }
    for (let i = 0; i < n.length; i += 3) {
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
      n[i] /= l; n[i + 1] /= l; n[i + 2] /= l
    }
    return n
  }
}

function addSphere(prim, cx, cy, cz, rx, ry, rz, segs, rings, j0, j1, w0, uv, sculpt, keep) {
  const start = prim.count
  const row = segs + 1
  for (let y = 0; y <= rings; y++) {
    const v = y / rings
    const theta = v * Math.PI
    for (let x = 0; x <= segs; x++) {
      const u = x / segs
      const phi = u * Math.PI * 2 - Math.PI
      let px = Math.sin(theta) * Math.sin(phi)
      let py = Math.cos(theta)
      let pz = Math.sin(theta) * Math.cos(phi)
      if (sculpt) [px, py, pz] = sculpt(px, py, pz)
      const uu = uv[0] + (uv[2] - uv[0]) * u
      const vv = uv[1] + (uv[3] - uv[1]) * v
      prim.vert(cx + px * rx, cy + py * ry, cz + pz * rz, uu, vv, j0, j1, w0)
    }
  }
  for (let y = 0; y < rings; y++) for (let x = 0; x < segs; x++) {
    const a = start + y * row + x
    const b = a + 1
    const c = a + row
    const d = c + 1
    if (keep && !keep(y / rings, x / segs)) continue
    prim.tri(a, c, b)
    prim.tri(b, d, c)
  }
}

function addTube(prim, from, to, r0, r1, sides, j0, j1, wAt, uv) {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2]
  const len = Math.hypot(dx, dy, dz) || 1
  const dir = [dx / len, dy / len, dz / len]
  let hx = 0, hy = 1, hz = 0
  if (Math.abs(dir[1]) > 0.85) { hx = 1; hy = 0; hz = 0 }
  let sx = hy * dir[2] - hz * dir[1]
  let sy = hz * dir[0] - hx * dir[2]
  let sz = hx * dir[1] - hy * dir[0]
  const sl = Math.hypot(sx, sy, sz) || 1
  sx /= sl; sy /= sl; sz /= sl
  const ux = dir[1] * sz - dir[2] * sy
  const uy = dir[2] * sx - dir[0] * sz
  const uz = dir[0] * sy - dir[1] * sx
  const rows = 2
  const start = prim.count
  for (let y = 0; y < rows; y++) {
    const t = y / (rows - 1)
    const r = r0 + (r1 - r0) * t
    const w0 = wAt(t)
    for (let x = 0; x <= sides; x++) {
      const a = (x / sides) * Math.PI * 2
      const ca = Math.cos(a), sa = Math.sin(a)
      const ox = (sx * ca + ux * sa) * r
      const oy = (sy * ca + uy * sa) * r
      const oz = (sz * ca + uz * sa) * r
      const uu = uv[0] + (uv[2] - uv[0]) * (x / sides)
      const vv = uv[1] + (uv[3] - uv[1]) * (0.12 + 0.76 * t)
      prim.vert(from[0] + dx * t + ox, from[1] + dy * t + oy, from[2] + dz * t + oz, uu, vv, j0, j1, w0)
    }
  }
  const row = sides + 1
  for (let x = 0; x < sides; x++) {
    const a = start + x, b = a + 1, c = a + row, d = c + 1
    prim.tri(a, c, b)
    prim.tri(b, d, c)
  }
}

function addBox(prim, cx, cy, cz, w, h, d, j0, j1, w0, uv) {
  const hw = w / 2, hh = h / 2, hd = d / 2
  const faces = [
    [[hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd], [hw, -hh, hd]],
    [[-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd], [-hw, -hh, -hd]],
    [[-hw, hh, -hd], [hw, hh, -hd], [hw, hh, hd], [-hw, hh, hd]],
    [[-hw, -hh, hd], [hw, -hh, hd], [hw, -hh, -hd], [-hw, -hh, -hd]],
    [[-hw, -hh, hd], [-hw, hh, hd], [hw, hh, hd], [hw, -hh, hd]],
    [[hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd], [-hw, -hh, -hd]],
  ]
  for (const f of faces) {
    const ids = f.map((p, k) => prim.vert(
      cx + p[0], cy + p[1], cz + p[2],
      k === 0 || k === 3 ? uv[0] : uv[2],
      k < 2 ? uv[3] : uv[1],
      j0, j1, w0,
    ))
    prim.tri(ids[0], ids[1], ids[2])
    prim.tri(ids[0], ids[2], ids[3])
  }
}

function skeleton(fem) {
  const sh = fem ? 0.145 : 0.175
  const hip = fem ? 0.105 : 0.092
  return {
    Hips: [0, 0.98, 0],
    Spine: [0, 1.12, 0.008],
    Chest: [0, 1.30, fem ? 0.02 : 0.012],
    Neck: [0, fem ? 1.46 : 1.48, 0.014],
    Head: [0, fem ? 1.54 : 1.56, 0.02],
    LShoulder: [-sh, 1.40, 0.012],
    LUpperArm: [-(sh + 0.045), 1.36, 0.014],
    LLowerArm: [-(sh + 0.055), 1.10, 0.02],
    LHand: [-(sh + 0.05), 0.86, 0.03],
    RShoulder: [sh, 1.40, 0.012],
    RUpperArm: [sh + 0.045, 1.36, 0.014],
    RLowerArm: [sh + 0.055, 1.10, 0.02],
    RHand: [sh + 0.05, 0.86, 0.03],
    LUpperLeg: [-hip, 0.90, 0],
    LLowerLeg: [-hip, 0.48, 0.012],
    LFoot: [-hip, 0.08, 0.03],
    RUpperLeg: [hip, 0.90, 0],
    RLowerLeg: [hip, 0.48, 0.012],
    RFoot: [hip, 0.08, 0.03],
  }
}

function sculptHead(px, py, pz) {
  let x = px, y = py, z = pz
  const nose = Math.exp(-(x * x) / 0.05 - ((y - 0.02) ** 2) / 0.035) * Math.max(0, z)
  z += nose * 0.28
  const chin = Math.exp(-(x * x) / 0.12 - ((y + 0.42) ** 2) / 0.05) * Math.max(0, z)
  z += chin * 0.1
  y -= chin * 0.06
  if (y < 0) x *= 1.06
  for (const sx of [-0.30, 0.30]) {
    const ex = x - sx, ey = y - 0.1, ez = z - 0.72
    const ed = ex * ex + ey * ey * 1.5 + ez * ez
    if (ed < 0.1 && z > 0) z -= (0.1 - ed) * 0.55
  }
  const cheek = Math.exp(-((Math.abs(x) - 0.28) ** 2) / 0.02 - ((y + 0.05) ** 2) / 0.04)
  x += Math.sign(x) * cheek * 0.04
  z += cheek * 0.03
  return [x, y, z]
}

function hand(prim, side, W, skinJ) {
  const wrist = W[side > 0 ? 'RHand' : 'LHand']
  const j = BI[side > 0 ? 'RHand' : 'LHand']
  const s = side
  addBox(prim, wrist[0] + s * 0.004, wrist[1] - 0.045, wrist[2] + 0.012, 0.07, 0.08, 0.028, j, j, 1, UV.body)
  for (let f = 0; f < 4; f++) {
    addBox(prim, wrist[0] + s * 0.004 + (f - 1.5) * 0.016, wrist[1] - 0.105, wrist[2] + 0.016, 0.014, 0.055, 0.016, j, j, 1, UV.body)
  }
  addBox(prim, wrist[0] + s * 0.04, wrist[1] - 0.07, wrist[2] + 0.01, 0.016, 0.045, 0.016, j, j, 1, UV.body)
}

function buildMesh(look) {
  const fem = look.fem ? 1 : 0
  const W = skeleton(fem)
  const parts = {
    skin: new Prim(), hair: new Prim(), shirt: new Prim(), pants: new Prim(), shoes: new Prim(),
    eye: new Prim(), iris: new Prim(), brow: new Prim(), shade: new Prim(), cap: new Prim(), pack: new Prim(), sole: new Prim(),
  }
  const hc = [W.Head[0], W.Head[1] + 0.095, W.Head[2] + 0.012]
  const headR = fem ? [0.100, 0.112, 0.108] : [0.108, 0.120, 0.114]
  addSphere(parts.skin, hc[0], hc[1], hc[2], headR[0], headR[1], headR[2], 22, 16, BI.Head, BI.Head, 1, UV.face, sculptHead)
  // ears
  for (const s of [-1, 1]) {
    addSphere(parts.skin, hc[0] + s * (headR[0] + 0.012), hc[1] - 0.01, hc[2] - 0.01, 0.022, 0.034, 0.014, 8, 6, BI.Head, BI.Head, 1, UV.body)
  }
  // neck
  addTube(parts.skin, W.Neck, [hc[0], hc[1] - headR[1] * 0.72, hc[2]], fem ? 0.05 : 0.055, 0.046, 10, BI.Neck, BI.Head, t => 1 - t * 0.35, UV.body)
  // eyes
  for (const s of [-1, 1]) {
    const ex = hc[0] + s * 0.036
    const ey = hc[1] + 0.018
    const ez = hc[2] + headR[2] * 0.78
    addSphere(parts.eye, ex, ey, ez, 0.016, 0.016, 0.016, 8, 6, BI.Head, BI.Head, 1, UV.body)
    addSphere(parts.iris, ex, ey, ez + 0.01, 0.008, 0.008, 0.006, 8, 6, BI.Head, BI.Head, 1, UV.body)
    addSphere(parts.brow, ex, ey + 0.028, ez + 0.012, 0.028, 0.008, 0.01, 6, 4, BI.Head, BI.Head, 1, UV.hair)
  }
  // nose + lips as skin so they match
  addSphere(parts.skin, hc[0], hc[1] - 0.005, hc[2] + headR[2] + 0.012, 0.018, 0.028, 0.02, 8, 6, BI.Head, BI.Head, 1, UV.face)
  addSphere(parts.skin, hc[0], hc[1] - 0.048, hc[2] + headR[2] * 0.92, 0.028, 0.012, 0.016, 8, 4, BI.Head, BI.Head, 1, UV.face)

  const hairJ = BI.Head
  if (look.hairStyle === 'long' || look.hairStyle === 'pony' || look.hairStyle === 'bun' || look.hairStyle === 'short' || look.hairStyle === 'crop' || look.hairStyle === 'fade') {
    const capS = look.hairStyle === 'fade' ? 0.92 : 1
    addSphere(parts.hair, hc[0], hc[1] + 0.01, hc[2] - 0.005, headR[0] * 1.06 * capS, headR[1] * 1.05, headR[2] * 1.06, 16, 10, hairJ, hairJ, 1, UV.hair, null,
      (v, u) => v < 0.62 && (look.hairStyle === 'fade' ? (u < 0.18 || u > 0.82 || v < 0.28) : v < 0.58))
  }
  if (look.hairStyle === 'long') {
    addTube(parts.hair, [hc[0], hc[1] - 0.02, hc[2] - headR[2]], [hc[0], hc[1] - 0.34, hc[2] - 0.06], 0.09, 0.05, 8, hairJ, BI.Chest, t => 1 - t * 0.25, UV.hair)
    for (const s of [-1, 1]) addTube(parts.hair, [hc[0] + s * 0.08, hc[1] - 0.02, hc[2]], [hc[0] + s * 0.1, hc[1] - 0.28, hc[2] + 0.02], 0.035, 0.02, 6, hairJ, hairJ, () => 1, UV.hair)
  }
  if (look.hairStyle === 'pony') {
    addSphere(parts.hair, hc[0], hc[1] - 0.02, hc[2] - headR[2] - 0.02, 0.045, 0.045, 0.045, 8, 6, hairJ, hairJ, 1, UV.hair)
    addTube(parts.hair, [hc[0], hc[1] - 0.04, hc[2] - headR[2]], [hc[0], hc[1] - 0.32, hc[2] - 0.08], 0.03, 0.015, 6, hairJ, hairJ, () => 1, UV.hair)
  }
  if (look.hairStyle === 'bun') {
    addSphere(parts.hair, hc[0], hc[1] + 0.06, hc[2] - headR[2] * 0.3, 0.055, 0.05, 0.05, 10, 8, hairJ, hairJ, 1, UV.hair)
  }

  // limbs
  const armR = fem ? 0.038 : 0.046
  const foreR = fem ? 0.032 : 0.038
  const thighR = fem ? 0.068 : 0.072
  const shinR = fem ? 0.046 : 0.05
  const showUpper = look.sleeve === 'none'
  const showFore = look.sleeve !== 'long'
  for (const side of ['L', 'R']) {
    const A = W[side + 'UpperArm'], E = W[side + 'LowerArm'], Hn = W[side + 'Hand']
    if (showUpper) addTube(parts.skin, A, E, armR, armR * 0.92, 10, BI[side + 'UpperArm'], BI[side + 'LowerArm'], t => 1 - (t > 0.75 ? (t - 0.75) * 2 : 0), UV.body)
    if (showFore) addTube(parts.skin, E, Hn, foreR, foreR * 0.85, 10, BI[side + 'LowerArm'], BI[side + 'Hand'], t => 1 - (t > 0.8 ? (t - 0.8) * 2.5 : 0), UV.body)
    if (showUpper || showFore) addSphere(parts.skin, E[0], E[1], E[2], foreR * 1.05, foreR, foreR, 8, 6, BI[side + 'LowerArm'], BI[side + 'UpperArm'], 0.55, UV.body)
    hand(parts.skin, side === 'R' ? 1 : -1, W)
    if (look.legs !== 'long') {
      const from = look.legs === 'short' ? W[side + 'LowerLeg'] : W[side + 'UpperLeg']
      const jFrom = look.legs === 'short' ? side + 'LowerLeg' : side + 'UpperLeg'
      addTube(parts.skin, from, W[side + 'Foot'], look.legs === 'short' ? shinR : thighR, shinR * 0.9, 10, BI[jFrom], BI[side + 'Foot'], t => 1 - t * 0.2, UV.body)
    }
  }

  // shirt
  const chestR = fem ? 0.145 : 0.175
  const waistR = fem ? 0.115 : 0.15
  const hipR = fem ? 0.155 : 0.15
  addTube(parts.shirt, [0, 0.96, 0], W.Chest, hipR, chestR, 14, BI.Hips, BI.Chest, t => 1 - t * 0.55, UV.cloth)
  addTube(parts.shirt, W.Chest, W.Neck, chestR * 0.92, 0.09, 12, BI.Chest, BI.Neck, t => 1 - t * 0.4, UV.cloth)
  if (fem) {
    addSphere(parts.shirt, -0.055, W.Chest[1] - 0.04, W.Chest[2] + 0.08, 0.055, 0.05, 0.05, 8, 6, BI.Chest, BI.Chest, 1, UV.cloth)
    addSphere(parts.shirt, 0.055, W.Chest[1] - 0.04, W.Chest[2] + 0.08, 0.055, 0.05, 0.05, 8, 6, BI.Chest, BI.Chest, 1, UV.cloth)
  }
  for (const side of ['L', 'R']) {
    const A = W[side + 'UpperArm'], E = W[side + 'LowerArm'], S = W[side + 'Shoulder']
    addSphere(parts.shirt, S[0], S[1], S[2], 0.055, 0.05, 0.05, 8, 6, BI[side + 'Shoulder'], BI.Chest, 0.7, UV.cloth)
    if (look.sleeve === 'long') {
      addTube(parts.shirt, A, E, armR + 0.012, foreR + 0.01, 10, BI[side + 'UpperArm'], BI[side + 'LowerArm'], t => 1 - (t > 0.7 ? (t - 0.7) : 0), UV.cloth)
      addTube(parts.shirt, E, [E[0], E[1] - 0.16, E[2]], foreR + 0.01, foreR + 0.004, 8, BI[side + 'LowerArm'], BI[side + 'LowerArm'], () => 1, UV.cloth)
    } else if (look.sleeve === 'short') {
      const mid = [(A[0] + E[0]) / 2, (A[1] + E[1]) / 2, (A[2] + E[2]) / 2]
      addTube(parts.shirt, A, mid, armR + 0.014, armR + 0.008, 10, BI[side + 'UpperArm'], BI[side + 'UpperArm'], () => 1, UV.cloth)
    }
  }
  if (look.extra.includes('hood')) {
    addSphere(parts.shirt, hc[0], hc[1] + 0.02, hc[2] - 0.02, headR[0] + 0.03, headR[1] + 0.03, headR[2] + 0.03, 16, 12, BI.Head, BI.Head, 1, UV.cloth, null,
      (v, u) => v < 0.72 && (u < 0.22 || u > 0.78 || v < 0.25))
  }
  // back decal
  addBox(parts.shirt, 0, W.Chest[1] - 0.02, W.Chest[2] - chestR - 0.01, 0.16, 0.16, 0.01, BI.Chest, BI.Chest, 1, UV.mark)

  // pants — thigh and shin are separate bones so knees bend
  const pantTopY = 0.99
  if (look.legs === 'long' || look.legs === 'short') {
    for (const side of ['L', 'R']) {
      const hip = W[side + 'UpperLeg']
      const knee = W[side + 'LowerLeg']
      const ankle = W[side + 'Foot']
      addTube(parts.pants, [hip[0], pantTopY, hip[2]], knee, thighR + 0.012, shinR + 0.01, 10, BI[side + 'UpperLeg'], BI[side + 'LowerLeg'], t => 1 - (t > 0.72 ? (t - 0.72) * 1.8 : 0), UV.pants)
      if (look.legs === 'long') {
        addTube(parts.pants, knee, [ankle[0], ankle[1] + 0.02, ankle[2]], shinR + 0.01, shinR * 0.85, 10, BI[side + 'LowerLeg'], BI[side + 'Foot'], t => 1 - t * 0.15, UV.pants)
      }
    }
    addSphere(parts.pants, 0, 0.98, 0, hipR + 0.01, 0.08, hipR * 0.85, 10, 8, BI.Hips, BI.Hips, 1, UV.pants)
  }

  // footwear
  for (const side of ['L', 'R']) {
    const f = W[side + 'Foot']
    const j = BI[side + 'Foot']
    if (look.foot === 'slipper') {
      addBox(parts.shoes, f[0], f[1] - 0.035, f[2] + 0.05, 0.09, 0.025, 0.2, j, j, 1, UV.shoes)
      addBox(parts.sole, f[0], f[1] - 0.05, f[2] + 0.05, 0.095, 0.015, 0.21, j, j, 1, UV.shoes)
      addTube(parts.shoes, [f[0], f[1] - 0.01, f[2] + 0.1], [f[0], f[1] + 0.03, f[2] + 0.08], 0.01, 0.01, 6, j, j, () => 1, UV.shoes)
      // toes
      addSphere(parts.skin, f[0], f[1] - 0.01, f[2] + 0.14, 0.04, 0.02, 0.03, 6, 4, j, j, 1, UV.body)
    } else {
      const hi = look.foot === 'shoe' ? 0.07 : 0.085
      addBox(parts.shoes, f[0], f[1] - 0.02 + hi / 2, f[2] + 0.06, 0.09, hi, 0.24, j, j, 1, UV.shoes)
      addBox(parts.sole, f[0], f[1] - 0.045, f[2] + 0.06, 0.098, 0.02, 0.26, j, j, 1, UV.shoes)
    }
  }

  if (look.extra.includes('shades')) {
    for (const s of [-1, 1]) addBox(parts.shade, hc[0] + s * 0.038, hc[1] + 0.02, hc[2] + headR[2] + 0.02, 0.05, 0.028, 0.012, BI.Head, BI.Head, 1, UV.shoes)
    addBox(parts.shade, hc[0], hc[1] + 0.024, hc[2] + headR[2] + 0.018, 0.03, 0.008, 0.008, BI.Head, BI.Head, 1, UV.shoes)
  }
  if (look.extra.includes('cap')) {
    addSphere(parts.cap, hc[0], hc[1] + 0.03, hc[2] - 0.01, headR[0] + 0.015, headR[1] * 0.7, headR[2] + 0.01, 12, 8, BI.Head, BI.Head, 1, UV.mark, null, (v) => v < 0.55)
    addBox(parts.cap, hc[0], hc[1] - 0.01, hc[2] + headR[2] + 0.04, 0.12, 0.015, 0.08, BI.Head, BI.Head, 1, UV.mark)
  }
  if (look.extra.includes('pack')) {
    addBox(parts.pack, 0, W.Chest[1] - 0.08, W.Chest[2] - chestR - 0.08, 0.22, 0.26, 0.1, BI.Chest, BI.Spine, 0.8, UV.pants)
  }

  return { parts, W }
}

function eulerQuat(x, y, z) {
  const c1 = Math.cos(x / 2), s1 = Math.sin(x / 2)
  const c2 = Math.cos(y / 2), s2 = Math.sin(y / 2)
  const c3 = Math.cos(z / 2), s3 = Math.sin(z / 2)
  return [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 + s1 * s2 * c3,
    c1 * c2 * c3 - s1 * s2 * s3,
  ]
}
const dot4 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]

function poseWalk(phase, amp, lean) {
  const p = phase * Math.PI * 2
  const s = Math.sin(p)
  const c = Math.cos(p)
  const lk = 0.15 + Math.max(0, c) * 1.05 * amp
  const rk = 0.15 + Math.max(0, -c) * 1.05 * amp
  const lt = -s * 0.7 * amp
  const rt = s * 0.7 * amp
  return {
    Hips: { rot: [lean * 0.4, s * 0.06, s * 0.04], posY: Math.abs(s) * 0.025 * amp },
    Spine: { rot: [lean * 0.35, -s * 0.1, -s * 0.04] },
    Chest: { rot: [lean, -s * 0.06, 0] },
    Neck: { rot: [-lean * 0.3, s * 0.05, 0] },
    Head: { rot: [-lean * 0.2, s * 0.04, 0] },
    LUpperLeg: { rot: [lt, 0, 0] },
    RUpperLeg: { rot: [rt, 0, 0] },
    LLowerLeg: { rot: [lk, 0, 0] },
    RLowerLeg: { rot: [rk, 0, 0] },
    LFoot: { rot: [-(lt + lk) + 0.05, 0, 0] },
    RFoot: { rot: [-(rt + rk) + 0.05, 0, 0] },
    LUpperArm: { rot: [s * 0.55 * amp, 0, -0.12] },
    RUpperArm: { rot: [-s * 0.55 * amp, 0, 0.12] },
    LLowerArm: { rot: [0.45 + Math.max(0, -s) * 0.25 * amp, 0, -0.05] },
    RLowerArm: { rot: [0.45 + Math.max(0, s) * 0.25 * amp, 0, 0.05] },
  }
}

function clips() {
  return [
    ['idle', 2.6, 16, true, (phase) => {
      const s = Math.sin(phase * Math.PI * 2)
      return {
        Spine: { rot: [s * 0.02, 0, 0] },
        Chest: { rot: [s * 0.025, 0, 0] },
        Head: { rot: [s * -0.015, s * 0.04, 0] },
        LUpperArm: { rot: [0.08, 0, -0.1] },
        RUpperArm: { rot: [0.08, 0, 0.1] },
        LLowerArm: { rot: [0.4, 0, -0.04] },
        RLowerArm: { rot: [0.4, 0, 0.04] },
        Hips: { rot: [0, 0, 0], posY: s * 0.008 },
      }
    }],
    ['walk', 1.05, 16, true, (phase) => poseWalk(phase, 1, 0.05)],
    ['run', 0.56, 14, true, (phase) => poseWalk(phase, 1.35, 0.16)],
    ['jump', 0.9, 12, false, (phase) => {
      const k = phase < 0.18 ? phase / 0.18
        : phase < 0.34 ? 1 - (phase - 0.18) / 0.16
        : phase < 0.7 ? 0.15
        : phase < 0.86 ? (phase - 0.7) / 0.16
        : 1 - (phase - 0.86) / 0.14
      const air = phase > 0.34 && phase < 0.72
      const tuck = air ? 0.85 : 0
      const crouch = Math.max(0, k)
      const lt = -0.75 * crouch - 0.25 * tuck
      const lk = 1.15 * crouch + 0.7 * tuck
      const armUp = air ? 1 : 0
      return {
        Hips: { rot: [0.2 * crouch, 0, 0], posY: -0.12 * crouch },
        Chest: { rot: [0.15 * crouch + (air ? 0.05 : 0), 0, 0] },
        LUpperLeg: { rot: [lt, 0, 0] },
        RUpperLeg: { rot: [lt, 0, 0] },
        LLowerLeg: { rot: [lk, 0, 0] },
        RLowerLeg: { rot: [lk, 0, 0] },
        LFoot: { rot: [-(lt + lk), 0, 0] },
        RFoot: { rot: [-(lt + lk), 0, 0] },
        LUpperArm: { rot: [0.5 * crouch * (1 - armUp) - 0.4 * armUp, 0, -0.15 - 1.7 * armUp] },
        RUpperArm: { rot: [0.5 * crouch * (1 - armUp) - 0.4 * armUp, 0, 0.15 + 1.7 * armUp] },
        LLowerArm: { rot: [0.35 + 0.3 * crouch, 0, 0] },
        RLowerArm: { rot: [0.35 + 0.3 * crouch, 0, 0] },
      }
    }],
    ['turn', 1.2, 16, true, (phase) => {
      const s = Math.sin(phase * Math.PI * 2)
      return {
        Hips: { rot: [0, -s * 0.18, 0] },
        Spine: { rot: [0, s * 0.28, 0] },
        Chest: { rot: [0, s * 0.22, 0] },
        Neck: { rot: [0, s * 0.2, 0] },
        Head: { rot: [0, s * 0.45, 0] },
        LUpperArm: { rot: [0.08, 0, -0.1 + s * 0.08] },
        RUpperArm: { rot: [0.08, 0, 0.1 + s * 0.08] },
        LFoot: { rot: [0.04, s * 0.1, 0] },
        RFoot: { rot: [0.04, -s * 0.1, 0] },
      }
    }],
    ['tag', 0.55, 10, false, (phase) => {
      const wind = phase < 0.22 ? phase / 0.22 : phase < 0.45 ? 1 - (phase - 0.22) / 0.23 : 0
      const hit = phase > 0.18 && phase < 0.55 ? Math.sin((phase - 0.18) / 0.37 * Math.PI) : 0
      return {
        Spine: { rot: [0.05 * hit, -0.25 * hit, 0] },
        Chest: { rot: [0.08 * hit, -0.35 * hit, 0] },
        RUpperArm: { rot: [0.55 * wind - 1.45 * hit, 0, 0.15] },
        RLowerArm: { rot: [0.9 * wind + 0.25 * hit, 0, 0] },
        LUpperArm: { rot: [0.35 * hit, 0, -0.2] },
        LLowerArm: { rot: [0.4, 0, 0] },
        Head: { rot: [0, -0.2 * hit, 0] },
      }
    }],
  ]
}

function addClip(doc, buffer, nodes, world, name, duration, frames, loop, poseFn) {
  const anim = doc.createAnimation(name)
  const samples = []
  for (let i = 0; i <= frames; i++) samples.push(poseFn(i / frames))
  const bones = new Set(samples.flatMap(s => Object.keys(s)))
  const acc = (arr, type) => doc.createAccessor().setArray(arr).setType(type).setBuffer(buffer)
  for (const bone of bones) {
    const rots = new Float32Array((frames + 1) * 4)
    let prev = [0, 0, 0, 1]
    let any = false
    for (let i = 0; i <= frames; i++) {
      const e = samples[i][bone]?.rot || [0, 0, 0]
      if (e[0] || e[1] || e[2]) any = true
      let q = eulerQuat(e[0] || 0, e[1] || 0, e[2] || 0)
      if (dot4(q, prev) < 0) q = q.map(v => -v)
      prev = q
      rots.set(q, i * 4)
    }
    const times = Float32Array.from({ length: frames + 1 }, (_, i) => duration * (i / frames))
    if (any) {
      const sampler = doc.createAnimationSampler().setInput(acc(times, 'SCALAR')).setOutput(acc(rots, 'VEC4')).setInterpolation('LINEAR')
      anim.addSampler(sampler)
      anim.addChannel(doc.createAnimationChannel().setTargetNode(nodes[bone]).setTargetPath('rotation').setSampler(sampler))
    }
    if (samples.some(s => s[bone]?.posY != null)) {
      const base = world[bone]
      const pos = new Float32Array((frames + 1) * 3)
      for (let i = 0; i <= frames; i++) {
        const y = samples[i][bone]?.posY || 0
        pos.set([base[0], base[1] + y, base[2]], i * 3)
      }
      const sampler = doc.createAnimationSampler().setInput(acc(times, 'SCALAR')).setOutput(acc(pos, 'VEC3')).setInterpolation('LINEAR')
      anim.addSampler(sampler)
      anim.addChannel(doc.createAnimationChannel().setTargetNode(nodes[bone]).setTargetPath('translation').setSampler(sampler))
    }
  }
}

function emitPrim(doc, buffer, mesh, prim, material) {
  if (prim.idx.length < 3) return
  const nrm = prim.normals()
  const p = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setArray(new Float32Array(prim.pos)).setType('VEC3').setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setArray(nrm).setType('VEC3').setBuffer(buffer))
    .setAttribute('TEXCOORD_0', doc.createAccessor().setArray(new Float32Array(prim.uv)).setType('VEC2').setBuffer(buffer))
    .setAttribute('JOINTS_0', doc.createAccessor().setArray(new Uint16Array(prim.j)).setType('VEC4').setBuffer(buffer))
    .setAttribute('WEIGHTS_0', doc.createAccessor().setArray(new Float32Array(prim.w)).setType('VEC4').setBuffer(buffer))
    .setIndices(doc.createAccessor().setArray(new Uint32Array(prim.idx)).setType('SCALAR').setBuffer(buffer))
    .setMaterial(material)
  mesh.addPrimitive(p)
}

async function buildOne(look, outPath) {
  const doc = new Document()
  const buffer = doc.createBuffer()
  const scene = doc.createScene('Scene')
  const { parts, W } = buildMesh(look)
  const world = W
  const locals = {}
  for (const name of BONES) {
    const p = PARENT[name]
    const wp = world[name]
    const pp = p ? world[p] : [0, 0, 0]
    locals[name] = [wp[0] - pp[0], wp[1] - pp[1], wp[2] - pp[2]]
  }
  const nodes = {}
  for (const name of BONES) nodes[name] = doc.createNode(name).setTranslation(locals[name])
  for (const name of BONES) {
    const p = PARENT[name]
    if (p) nodes[p].addChild(nodes[name])
    else scene.addChild(nodes[name])
  }
  const png = paintAtlas(look)
  const texture = doc.createTexture('atlas').setImage(png).setMimeType('image/png')
  const texMat = (name, rough, metal = 0, doubleSided = false) => doc.createMaterial(name)
    .setRoughnessFactor(rough).setMetallicFactor(metal).setDoubleSided(doubleSided).setBaseColorTexture(texture)
  const solid = (name, rgb, rough, metal = 0) => doc.createMaterial(name)
    .setRoughnessFactor(rough).setMetallicFactor(metal).setBaseColorFactor([...rgb, 1])
  const materials = {
    skin: texMat('skin', 0.55),
    hair: texMat('hair', 0.62, 0, true),
    shirt: texMat('shirt', 0.78),
    pants: texMat('pants', 0.82),
    shoes: texMat('shoes', 0.48, 0.05),
    eye: solid('eye', [0.95, 0.95, 0.93], 0.18),
    iris: solid('iris', [0.22, 0.12, 0.06], 0.25),
    brow: solid('brow', look.hair, 0.7),
    shade: solid('shade', [0.04, 0.04, 0.05], 0.15, 0.4),
    cap: solid('cap', [0.12, 0.1, 0.08], 0.7),
    pack: solid('pack', [0.1, 0.16, 0.28], 0.75),
    sole: solid('sole', [0.08, 0.08, 0.08], 0.9),
  }
  const mesh = doc.createMesh('Body')
  for (const key of Object.keys(parts)) emitPrim(doc, buffer, mesh, parts[key], materials[key])
  const ibm = new Float32Array(BONES.length * 16)
  BONES.forEach((name, i) => {
    const w = world[name]
    ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -w[0], -w[1], -w[2], 1], i * 16)
  })
  const skin = doc.createSkin('Armature')
  BONES.forEach(name => skin.addJoint(nodes[name]))
  skin.setInverseBindMatrices(doc.createAccessor().setArray(ibm).setType('MAT4').setBuffer(buffer))
  skin.setSkeleton(nodes.Hips)
  const meshNode = doc.createNode('Character').setMesh(mesh).setSkin(skin)
  scene.addChild(meshNode)
  for (const [name, duration, frames, loop, fn] of clips()) addClip(doc, buffer, nodes, world, name, duration, frames, loop, fn)
  const io = new NodeIO()
  await io.write(outPath, doc)
}

mkdirSync('public/models', { recursive: true })
for (let i = 0; i < LOOKS.length; i++) {
  const path = `public/models/char${i + 1}.glb`
  await buildOne(LOOKS[i], path)
  console.log(path, statSync(path).size)
}
copyFileSync('public/models/char1.glb', 'public/models/character.glb')
console.log('character.glb', statSync('public/models/character.glb').size)
