import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import carUrl from '../club/assets/car.glb?url'

export function loadCar(loader: GLTFLoader, scene: THREE.Scene, state: AppState): Promise<void> {
    return new Promise((resolve, reject) => {
    loader.load(carUrl, (gltf) => {
        const model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const size = box.getSize(new THREE.Vector3())
        const center = box.getCenter(new THREE.Vector3())

        const pivot = new THREE.Group()
        state.carPivot = pivot
        scene.add(pivot)

        model.position.copy(center).negate()
        pivot.add(model)

        const targetLength = 1.2
        const maxDim = Math.max(size.x, size.y, size.z)
        const scale = targetLength / maxDim
        pivot.scale.set(scale, scale, scale)

        pivot.position.set(-3, 1.4 + (size.y * scale) / 2, -0.22)
        pivot.rotation.y = -Math.PI / 2.5 // Angle it slightly

        model.traverse(child => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true
                child.receiveShadow = true
            }
        })
        resolve()
    }, undefined, (error) => {
        console.error("Failed to load Mazda RX-7 Akagi's White Comet Remake/scene.glb:", error)
        reject(error)
    })
    })
}
