import * as THREE from 'three'

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function colorTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  t.anisotropy = 16
  return t
}

function normalTex(w: number, h: number, heightAt: (x: number, y: number) => number, strength: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const img = g.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const hl = heightAt((x + w - 1) % w, y)
    const hr = heightAt((x + 1) % w, y)
    const hd = heightAt(x, (y + 1) % h)
    const hu = heightAt(x, (y + h - 1) % h)
    const dx = (hl - hr) * strength
    const dy = (hd - hu) * strength
    const l = Math.hypot(dx, dy, 1)
    const i = (y * w + x) * 4
    img.data[i] = ((-dx / l) * 0.5 + 0.5) * 255
    img.data[i + 1] = ((-dy / l) * 0.5 + 0.5) * 255
    img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export type MatLib = {
  dirt: THREE.MeshStandardMaterial
  court: THREE.MeshStandardMaterial
  asphalt: THREE.MeshStandardMaterial
  sidewalk: THREE.MeshStandardMaterial
  roof: THREE.MeshStandardMaterial
  wood: THREE.MeshStandardMaterial
  metal: THREE.MeshStandardMaterial
  glass: THREE.MeshStandardMaterial
  leaf: THREE.MeshStandardMaterial
  trunk: THREE.MeshStandardMaterial
  paint: THREE.MeshStandardMaterial[]
  white: THREE.MeshStandardMaterial
  water: THREE.MeshStandardMaterial
  jeep: THREE.MeshStandardMaterial
  chrome: THREE.MeshStandardMaterial
  rubber: THREE.MeshStandardMaterial
  sign: (text: string, bg: string, fg: string, w?: number, h?: number) => THREE.MeshStandardMaterial
}

export function makeMats(quality: number): MatLib {
  const useNormal = quality > 0
  const chbN = useNormal ? normalTex(128, 128, (x, y) => {
    const mortar = (y % 28) < 3 || ((x + (Math.floor(y / 28) % 2) * 16) % 52) < 3
    return mortar ? 0.15 : 0.85 + hash(x, y) * 0.1
  }, 2.2) : null
  const asphaltN = useNormal ? normalTex(128, 128, (x, y) => {
    const crack = Math.abs(Math.sin(x * 0.07 + y * 0.02)) < 0.04 && y % 17 < 2 ? 0.1 : 0
    return 0.55 + hash(x * 0.3, y * 0.3) * 0.4 - crack
  }, 1.6) : null
  const roofN = useNormal ? normalTex(128, 32, (x, y) => Math.sin((y / 32) * Math.PI * 8) * 0.5 + 0.5 + hash(x, y) * 0.05, 3) : null
  const woodN = useNormal ? normalTex(128, 128, (x, y) => (x % 22 < 2 ? 0.2 : 0.7) + hash(x, y) * 0.08, 1.4) : null

  const std = (map: THREE.Texture, o: Partial<THREE.MeshStandardMaterialParameters> = {}, normal: THREE.Texture | null = null) =>
    new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0, normalMap: normal ?? undefined, ...o })

  const wall = (hex: string) => colorTex(256, 256, (g, w, h) => {
    g.fillStyle = hex
    g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(40,30,20,.35)'
    for (let y = 0; y < h; y += 28) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke()
      const shift = (Math.floor(y / 28) % 2) * 26
      for (let x = -52 + shift; x < w; x += 52) {
        g.strokeStyle = 'rgba(255,255,255,.12)'
        g.strokeRect(x + 2, y + 3, 48, 22)
      }
    }
    const dirt = g.createLinearGradient(0, h * 0.62, 0, h)
    dirt.addColorStop(0, 'rgba(60,40,20,0)')
    dirt.addColorStop(1, 'rgba(50,32,16,.45)')
    g.fillStyle = dirt
    g.fillRect(0, h * 0.62, w, h * 0.38)
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2)
    }
  })

  const paints = ['#c45a3a', '#d7a441', '#4e8c86', '#7e9a55', '#a85a6c', '#8d9394'].map(hex =>
    std(wall(hex), { roughness: 0.9 }, chbN))

  const dirt = std(colorTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6a5136'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) {
      g.fillStyle = Math.random() > 0.5 ? '#5a412b' : '#7b6244'
      g.fillRect(Math.random() * w, Math.random() * h, 3, 2)
    }
  }), { roughness: 1 }, null)

  const court = std(colorTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c5bfb0'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(90,80,60,${Math.random() * 0.15})`
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2)
    }
  }), { roughness: 0.92 }, null)

  const asphalt = std(colorTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3c3f44'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1200; i++) {
      const c = Math.random() > 0.7 ? '#6a6e73' : '#2a2d31'
      g.fillStyle = c
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2)
    }
    g.strokeStyle = 'rgba(0,0,0,.35)'
    g.beginPath()
    g.moveTo(0, 40); g.bezierCurveTo(80, 70, 140, 20, 256, 60); g.stroke()
  }), { roughness: 0.94 }, asphaltN)

  const sidewalk = std(colorTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b7b1a4'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(80,70,55,.45)'
    for (let x = 0; x < w; x += 32) g.strokeRect(x, 0, 32, h)
  }), { roughness: 0.88 }, null)

  const roof = new THREE.MeshStandardMaterial({
    map: colorTex(128, 64, (g, w, h) => {
      g.fillStyle = '#8e99a3'
      g.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 8) {
        g.fillStyle = y % 16 === 0 ? '#6e7882' : '#a8b1ba'
        g.fillRect(0, y, w, 4)
      }
      g.fillStyle = 'rgba(120,64,32,.35)'
      g.fillRect(0, h - 10, w, 10)
    }),
    normalMap: roofN ?? undefined,
    metalness: 0.72,
    roughness: 0.38,
  })

  const wood = std(colorTex(128, 128, (g, w, h) => {
    g.fillStyle = '#7a5232'
    g.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 22) {
      g.fillStyle = x % 44 === 0 ? '#5c3b22' : '#8b6240'
      g.fillRect(x, 0, 20, h)
      g.strokeStyle = 'rgba(40,20,8,.4)'
      g.beginPath(); g.moveTo(x + 6, 0); g.lineTo(x + 8, h); g.stroke()
    }
  }), { roughness: 0.8 }, woodN)

  const metal = new THREE.MeshStandardMaterial({ color: '#c5ccd1', metalness: 0.85, roughness: 0.32 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#e8eef2', metalness: 0.92, roughness: 0.18 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#1a1a1a', metalness: 0.05, roughness: 0.9 })
  const glass = new THREE.MeshStandardMaterial({
    color: '#1d3e56', metalness: 0.15, roughness: 0.08, transparent: true, opacity: 0.55,
  })
  const leaf = new THREE.MeshStandardMaterial({ color: '#2f6b32', roughness: 0.85 })
  const trunk = new THREE.MeshStandardMaterial({ color: '#5c4030', roughness: 0.9 })
  const white = new THREE.MeshStandardMaterial({ color: '#f2efe4', roughness: 0.6 })
  const water = new THREE.MeshStandardMaterial({
    color: '#2a7f86', metalness: 0.55, roughness: 0.12, transparent: true, opacity: 0.86,
  })
  const jeep = new THREE.MeshStandardMaterial({
    map: colorTex(128, 64, (g, w, h) => {
      g.fillStyle = '#f2f2f2'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#d0d0d0'
      g.fillRect(0, h * 0.42, w, h * 0.16)
      g.fillStyle = '#bfbfbf'
      for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h)
    }),
    metalness: 0.25,
    roughness: 0.45,
  })

  const signCache = new Map<string, THREE.MeshStandardMaterial>()
  const sign = (text: string, bg: string, fg: string, w = 512, h = 128) => {
    const key = text + bg + fg + w
    const hit = signCache.get(key)
    if (hit) return hit
    const map = colorTex(w, h, (g) => {
      g.fillStyle = bg
      g.fillRect(0, 0, w, h)
      g.strokeStyle = '#f2d48a'
      g.lineWidth = 8
      g.strokeRect(6, 6, w - 12, h - 12)
      g.fillStyle = fg
      g.font = `700 ${Math.floor(h * 0.42)}px Barlow, sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(text, w / 2, h / 2 + 2)
    }, false)
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0.02 })
    signCache.set(key, m)
    return m
  }

  return { dirt, court, asphalt, sidewalk, roof, wood, metal, glass, leaf, trunk, paint: paints, white, water, jeep, chrome, rubber, sign }
}
