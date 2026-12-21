import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import { assetUrl } from '../../../src/utils/assetUrl'

export function loadFloor(loader: GLTFLoader, scene: THREE.Scene, state: AppState): Promise<void> {
    return new Promise((resolve, reject) => {
    loader.load(assetUrl('floor.glb'), (gltf) => {
        const model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const size = box.getSize(new THREE.Vector3())
        const center = box.getCenter(new THREE.Vector3())

        const pivot = new THREE.Group()
        state.floorPivots.push(pivot)
        scene.add(pivot)

        model.position.copy(center).negate()
        pivot.add(model)

        // Reuse the original finish, cutting the slab at both stair openings.
        pivot.scale.set(60 / size.x, 40 / size.x, 29 / size.z)
        pivot.position.set(0, -9, 9.5)
        model.traverse(child => {
            if (child instanceof THREE.Mesh) child.receiveShadow = true
        })
        for (const x of [-37, 37]) {
            const landing = pivot.clone()
            landing.scale.set(14 / size.x, 40 / size.x, 15 / size.z)
            landing.position.set(x, -9, 2.5)
            state.floorPivots.push(landing)
            scene.add(landing)
        }
        resolve()
    }, undefined, (error) => {
        console.error('Failed to load floor.glb:', error)
        reject(error)
    })
    })
}
