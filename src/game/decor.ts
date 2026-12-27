import * as THREE from 'three'

/** Fiesta banderitas, poles and hanging wires over the court. No collision. */
export function addDecor(scene: THREE.Scene, quality: number) {
  const colors = ['#e63946', '#ffca3a', '#1982c4', '#38b000', '#ff7b00', '#f4f1ea']
  const rows = quality > 0 ? [-16, -9, -2, 5, 12] : [-9, 5]
  const per = 34
  const tri = new THREE.BufferGeometry()
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.22, 0, 0, 0.22, 0, 0, 0, -0.5, 0], 3))
  tri.computeVertexNormals()
  const flags = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), rows.length * per)
  const wire = new THREE.MeshStandardMaterial({ color: '#222222', roughness: 0.6 })
  const wood = new THREE.MeshStandardMaterial({ color: '#6b5442', roughness: 0.95 })
  const poleGeo = new THREE.CylinderGeometry(0.09, 0.13, 6, 10)
  const sag = (x: number) => 5.4 - 0.8 * (1 - (x / 11.5) ** 2)
  const o = new THREE.Object3D()
  const c = new THREE.Color()
  let n = 0
  rows.forEach((z, r) => {
    for (let i = 0; i < per; i++) {
      const x = -11.2 + (i * 22.4) / (per - 1)
      o.position.set(x, sag(x), z)
      o.rotation.set(Math.sin(i * 2.3 + r) * 0.25, 0, 0)
      o.updateMatrix()
      flags.setMatrixAt(n, o.matrix)
      flags.setColorAt(n++, c.set(colors[(i + r) % colors.length]))
    }
    const curve = new THREE.CatmullRomCurve3([-11.5, -6, 0, 6, 11.5].map(x => new THREE.Vector3(x, sag(x), z)))
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 4), wire))
    for (const x of [-11.5, 11.5]) {
      const pole = new THREE.Mesh(poleGeo, wood)
      pole.position.set(x, 3, z)
      pole.castShadow = quality > 0
      scene.add(pole)
    }
  })
  scene.add(flags)

  const boxGeo = new THREE.BoxGeometry(1, 1, 1)
  const std = (color: string, map?: THREE.Texture) => new THREE.MeshStandardMaterial({ color, map, roughness: 0.85 })
  const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    draw(cv.getContext('2d')!)
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }
  const add = (p: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(boxGeo, m)
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = quality > 0
    p.add(mesh)
    return mesh
  }

  // cracks and stains on the court
  const grime = paint(512, 1024, g => {
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(40,30,20,${0.02 + Math.random() * 0.06})`
      g.beginPath()
      g.arc(Math.random() * 512, Math.random() * 1024, 3 + Math.random() * 30, 0, 7)
      g.fill()
    }
    g.strokeStyle = 'rgba(30,24,18,0.45)'
    for (let i = 0; i < 22; i++) {
      let x = Math.random() * 512, y = Math.random() * 1024
      g.beginPath()
      g.moveTo(x, y)
      for (let j = 0; j < 9; j++) g.lineTo(x += Math.random() * 30 - 15, y += Math.random() * 24 - 8)
      g.stroke()
    }
  })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 34),
    new THREE.MeshStandardMaterial({ map: grime, transparent: true, depthWrite: false, roughness: 1 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.09
  floor.receiveShadow = quality > 0
  scene.add(floor)

  // sari-sari stores facing the court, and a clothesline beside each
  const blockers: { x: number; z: number; w: number; d: number; h: number; y0: number }[] = []
  const stores = [{ x: -6, z: -16, name: 'ALING NENA', wall: '#2a9d8f' }, { x: 6, z: 16, name: 'MANG BOY', wall: '#e76f51' }]
  for (const s of stores) {
    const store = new THREE.Group()
    store.position.set(s.x, 0, s.z)
    store.rotation.y = s.z < 0 ? 0 : Math.PI
    add(store, std(s.wall), 3, 2.6, 1.4, 0, 1.3, 0)
    add(store, std('#2b1d14'), 2.4, 1.1, 0.05, 0, 1.45, 0.71)
    add(store, wood, 2.6, 0.1, 0.35, 0, 0.9, 0.85)
    for (let i = 0; i < 24; i++) {
      add(store, std(colors[i % colors.length]), 0.12, 0.26, 0.06, -1.05 + (i % 8) * 0.3, 1.1 + Math.floor(i / 8) * 0.34, 0.75)
    }
    for (let i = 0; i < 9; i++) add(store, wire, 0.025, 1.1, 0.025, -1.2 + i * 0.3, 1.45, 0.82)
    add(store, std('#9aa0a3'), 3.4, 0.07, 1.3, 0, 2.55, 1.05).rotation.x = 0.22
    const sign = paint(512, 128, g => {
      g.fillStyle = '#c1121f'
      g.fillRect(0, 0, 512, 128)
      g.fillStyle = '#fff6d8'
      g.textAlign = 'center'
      g.font = '900 46px Impact, sans-serif'
      g.fillText('SARI-SARI STORE', 256, 55)
      g.fillText(s.name, 256, 108)
    })
    add(store, std('#ffffff', sign), 2.8, 0.7, 0.08, 0, 3, 0.66)
    scene.add(store)
    blockers.push({ x: s.x, z: s.z, w: 3, d: 1.4, h: 2.6, y0: 0 })

    const lineX = -s.x
    for (const dx of [-1.6, 1.6]) add(scene, wood, 0.08, 2, 0.08, lineX + dx, 1, s.z)
    add(scene, wire, 3.2, 0.02, 0.02, lineX, 1.95, s.z)
    for (let i = 0; i < 4; i++) add(scene, std(colors[(i + 1) % colors.length]), 0.55, 0.7, 0.03, lineX - 1.1 + i * 0.73, 1.58, s.z)
  }
  return blockers
}
