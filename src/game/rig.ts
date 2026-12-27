import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { CHARS, body } from './chars'

const cache = new Map<string, Promise<RigFile | null>>()
const loader = new GLTFLoader()

type RigFile = { scene: THREE.Group; animations: THREE.AnimationClip[] }

const load = (url: string) => {
  if (!cache.has(url)) {
    cache.set(url, loader.loadAsync(url).then(file => ({ scene: file.scene, animations: file.animations })).catch(error => {
      console.warn(`Could not load character model: ${url}`, error)
      return null
    }))
  }
  return cache.get(url)!
}

const SKIN = ['#b57a50', '#9c6440', '#c68c62', '#8a5636']

/** Jersey lettering for Totoy, pinned to the chest bone so it follows the animation. */
function jersey(group: THREE.Group, model: THREE.Object3D) {
  const chest = model.getObjectByName('Chest')
  if (!chest) return
  for (const front of [true, false]) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const g = canvas.getContext('2d')!
    g.textAlign = 'center'
    g.lineJoin = 'round'
    g.strokeStyle = '#c62828'
    g.fillStyle = '#ffffff'
    g.lineWidth = 10
    const write = (text: string, size: number, y: number) => {
      g.font = `900 ${size}px Impact, sans-serif`
      g.strokeText(text, 128, y, 240)
      g.fillText(text, 128, y, 240)
    }
    if (front) write('BARANGAY', 58, 80)
    write('23', 140, 220)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3),
      new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.9 }))
    decal.position.set(0, 1.27, front ? -0.2 : 0.2)
    if (front) decal.rotation.y = Math.PI
    group.add(decal)
    group.updateMatrixWorld(true)
    chest.attach(decal)
  }
}

const CLIPS = [
  /idle|stand|breath/i,
  /walk/i,
  /run|sprint|jog/i,
  /jump|fall|air/i,
  /tag|punch|attack|interact|hit/i,
  /turn|twist/i,
]

export function character(i: number, tint = '') {
  const safeIndex = Math.abs(i | 0) % CHARS.length
  const fallback = body(safeIndex, tint)
  fallback.g.visible = false
  const group = new THREE.Group()
  group.add(fallback.g)
  let mixer: THREE.AnimationMixer | undefined
  let actions: (THREE.AnimationAction | null)[] = []
  let current = -1
  let alive = true
  let elapsed = safeIndex

  const base = import.meta.env.BASE_URL || '/'
  const specificUrl = `${base}models/char${safeIndex + 1}.glb`
  const sharedUrl = `${base}models/character.glb`

  const wear = (file: RigFile, url: string) => {
    if (!alive) return
    const model = clone(file.scene)
    const bounds = new THREE.Box3().setFromObject(model)
    const size = bounds.getSize(new THREE.Vector3())
    if (!Number.isFinite(size.y) || size.y < 0.2) {
      console.warn(`Character model ${url} has invalid dimensions.`)
      fallback.g.visible = true
      return
    }
    model.scale.multiplyScalar(1.75 / size.y)
    const scaled = new THREE.Box3().setFromObject(model)
    model.position.y -= scaled.min.y
    model.rotation.y = Math.PI
    model.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.frustumCulled = true
      const recolor = (material: THREE.Material) => {
        const copy = material.clone()
        const name = (copy.name || '').toLowerCase()
        const outfit = /shirt|top|jacket|hood|upper/.test(name) ? (tint || CHARS[safeIndex][2])
          : /pant|short|skirt|jeans|trouser|lower/.test(name) ? CHARS[safeIndex][3]
          : /shoe|boot|sneaker|footwear/.test(name) ? CHARS[safeIndex][4]
          : ''
        const std = copy as THREE.MeshStandardMaterial
        if (/skin/.test(name)) { std.color.set(SKIN[safeIndex % SKIN.length]); std.roughness = 0.62 }
        else if (/shirt|pant|cap|pack/.test(name)) std.roughness = 0.92
        else if (/eye|iris/.test(name)) std.roughness = 0.2
        if (outfit && 'color' in copy) (copy as THREE.MeshStandardMaterial).color.set(outfit)
        return copy
      }
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(recolor) : recolor(mesh.material)
    })
    group.add(model)
    if (safeIndex === 0) jersey(group, model)
    mixer = new THREE.AnimationMixer(model)
    actions = CLIPS.map(pattern => {
      const clip = file.animations.find(animation => pattern.test(animation.name))
      if (!clip || !Number.isFinite(clip.duration) || clip.duration <= 0) return null
      const action = mixer!.clipAction(clip)
      if (pattern === CLIPS[3] || pattern === CLIPS[4]) {
        action.setLoop(THREE.LoopOnce, 1)
        action.clampWhenFinished = true
      }
      return action
    })
    if (!actions[0] && file.animations[0]) actions[0] = mixer.clipAction(file.animations[0])
    current = -1
  }

  load(specificUrl).then(file => file ?? load(sharedUrl)).then(file => {
    if (!file) {
      fallback.g.visible = true
      return
    }
    wear(file, specificUrl)
  }).catch(error => {
    console.warn('Character setup failed; using fallback model.', error)
    fallback.g.visible = true
  })

  const update = (state: number, tagging: boolean, dt: number, turning = false) => {
    const safeState = Math.max(0, Math.min(3, state | 0))
    const step = Math.max(0, Math.min(0.1, dt))
    if (mixer) {
      let requested = tagging && actions[4] ? 4 : safeState
      if (!tagging && turning && actions[5] && safeState <= 1) requested = 5
      const fallbackOrder = requested === 5 ? [5, 0, 1]
        : requested === 4 ? [4, 0]
        : requested === 3 ? [3, 2, 1, 0]
        : requested === 2 ? [2, 1, 0]
        : requested === 1 ? [1, 2, 0]
        : [0, 1]
      const wanted = fallbackOrder.find(index => actions[index]) ?? -1
      if (wanted !== current) {
        if (current >= 0) actions[current]?.fadeOut(0.12)
        if (wanted >= 0) actions[wanted]?.reset().fadeIn(0.12).play()
        current = wanted
      }
      mixer.update(step)
      return
    }
    elapsed += step * (safeState === 2 ? 11 : safeState === 1 ? 7 : 2)
    fallback.limbs.forEach((limb, index) => {
      limb.rotation.x = safeState === 3
        ? (index % 2 ? 0.8 : 0.2)
        : safeState
          ? Math.sin(elapsed + (index % 2) * Math.PI) * (safeState === 2 ? 0.7 : 0.4)
          : 0
    })
  }

  const dispose = () => {
    alive = false
    mixer?.stopAllAction()
  }

  return { g: group, update, dispose }
}
