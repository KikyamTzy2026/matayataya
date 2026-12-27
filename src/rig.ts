import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { body, CHARS } from './chars'

const cache = new Map<string, Promise<any>>()
const loader = new GLTFLoader()
const load = (url: string) => {
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url).catch(error => {
    console.warn(`Could not load character model: ${url}`, error)
    return null
  }))
  return cache.get(url)!
}
const CLIPS = [
  /idle|stand|breath/i,
  /walk|move|locomotion/i,
  /run|sprint|jog/i,
  /jump|fall|air/i,
  /tag|punch|attack|interact|hit/i
]
const disposeMaterials = (root: THREE.Object3D) => {
  root.traverse((o: any) => {
    if (!o.isMesh) return
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    mats.forEach((m: THREE.Material) => m?.dispose())
  })
}

// State: 0 idle, 1 walk, 2 run, 3 jump. If no GLB is present, use the built-in fallback.
export function character(i: number, tint = '') {
  const safeIndex = Math.abs(i | 0) % CHARS.length
  const fallback = body(safeIndex, tint)
  const group = new THREE.Group()
  group.add(fallback.g)
  let mixer: THREE.AnimationMixer | undefined
  let actions: (THREE.AnimationAction | null)[] = []
  let current = -1
  let alive = true
  let loadedModel: THREE.Object3D | undefined
  let elapsed = safeIndex

  const base = import.meta.env.BASE_URL || '/'
  const specificUrl = `${base}models/char${safeIndex + 1}.glb`
  const sharedUrl = `${base}models/character.glb`

  load(specificUrl).then(file => file ?? load(sharedUrl)).then(file => {
    if (!file || !alive) return
    const model = clone(file.scene)
    const initialBounds = new THREE.Box3().setFromObject(model)
    const size = initialBounds.getSize(new THREE.Vector3())
    if (!Number.isFinite(size.y) || size.y < 0.01) {
      console.warn(`Character model ${specificUrl} has invalid dimensions.`)
      return
    }
    model.scale.multiplyScalar(1.75 / size.y)
    const scaledBounds = new THREE.Box3().setFromObject(model)
    model.position.y -= scaledBounds.min.y
    model.rotation.y = Math.PI

    model.traverse((object: any) => {
      if (!object.isMesh) return
      object.castShadow = true
      object.receiveShadow = true
      object.frustumCulled = true
      const recolor = (material: THREE.Material) => {
        const copy = material.clone()
        const name = (copy.name || '').toLowerCase()
        const outfit = /shirt|top|jacket|hood|upper/.test(name) ? (tint || CHARS[safeIndex][2])
          : /pant|short|skirt|jeans|trouser|lower/.test(name) ? CHARS[safeIndex][3]
          : /shoe|boot|sneaker|footwear/.test(name) ? CHARS[safeIndex][4]
          : ''
        if (outfit && 'color' in copy) (copy as THREE.MeshStandardMaterial).color.set(outfit)
        return copy
      }
      object.material = Array.isArray(object.material)
        ? object.material.map(recolor)
        : recolor(object.material)
    })

    group.remove(fallback.g)
    fallback.g.traverse((object: any) => { if (object.geometry) object.geometry.dispose() })
    group.add(model)
    loadedModel = model
    mixer = new THREE.AnimationMixer(model)
    actions = CLIPS.map(pattern => {
      const clip = file.animations.find((animation: THREE.AnimationClip) => pattern.test(animation.name))
      return clip && Number.isFinite(clip.duration) && clip.duration > 0
        ? mixer!.clipAction(clip)
        : null
    })
    // Some free models ship with only one or two clips. Use the closest
    // available locomotion clip rather than leaving the rig frozen.
    if (!actions[0] && file.animations[0]) actions[0] = mixer.clipAction(file.animations[0])
    current = -1
  }).catch(error => console.warn('Character setup failed; using fallback model.', error))

  const update = (state: number, tagging: boolean, dt: number) => {
    const safeState = Math.max(0, Math.min(3, state | 0))
    if (mixer) {
      const requested = tagging && actions[4] ? 4 : safeState
      const fallbackOrder = requested === 3 ? [3, 2, 1, 0]
        : requested === 2 ? [2, 1, 0]
        : requested === 1 ? [1, 2, 0]
        : [0, 1, 2]
      const wanted = fallbackOrder.find(index => actions[index]) ?? -1
      if (wanted !== current) {
        if (current >= 0) actions[current]?.fadeOut(.15)
        if (wanted >= 0) actions[wanted]?.reset().fadeIn(.15).play()
        current = wanted
      }
      mixer.update(Math.max(0, Math.min(.1, dt)))
      return
    }

    elapsed += Math.max(0, dt) * (safeState === 2 ? 11 : safeState === 1 ? 7 : 2)
    fallback.legs.forEach((limb, index) => {
      limb.rotation.x = safeState === 3
        ? (index % 2 ? 2.2 : .5)
        : safeState
          ? Math.sin(elapsed + [0, 1, 1, 0][index] * Math.PI) * (safeState === 2 ? .9 : .5)
          : Math.sin(elapsed) * .03
    })
    if (tagging && fallback.legs[3]) fallback.legs[3].rotation.x = 1.7
  }

  const dispose = () => {
    alive = false
    if (mixer) mixer.stopAllAction()
    if (loadedModel) disposeMaterials(loadedModel)
  }

  return { g: group, update, dispose }
}
