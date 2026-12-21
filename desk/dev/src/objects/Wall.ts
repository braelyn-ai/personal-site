import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import wallUrl from '../club/assets/wall.glb?url'

export function loadWall(loader: GLTFLoader, scene: THREE.Scene, state: AppState): Promise<void> {
    return new Promise((resolve, reject) => {
    loader.load(wallUrl, (gltf) => {
        const model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const size = box.getSize(new THREE.Vector3())
        const center = box.getCenter(new THREE.Vector3())

        const pivot = new THREE.Group()
        state.wallPivots.push(pivot)
        scene.add(pivot)

        model.position.copy(center).negate()
        pivot.add(model)

        const targetWidth = 100
        const scale = targetWidth / size.x
        pivot.scale.set(scale, scale, scale)

        // Position behind barrier (z = -5)
        pivot.position.set(0, -12 + (size.y * scale) / 2, -30)

        model.traverse(child => {
            if (child instanceof THREE.Mesh) {
                // Behind every projector and well outside the desk light.
                child.castShadow = false
                child.receiveShadow = true
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(mat => {
                            mat.side = THREE.DoubleSide
                            mat.needsUpdate = true
                        })
                    } else {
                        child.material.side = THREE.DoubleSide
                        child.material.needsUpdate = true
                    }
                }
            }
        })

        // Create lower copy
        const pivotLower = pivot.clone()
        pivotLower.position.y -= size.y * scale
        state.wallPivots.push(pivotLower)
        scene.add(pivotLower)

        // Create upper copy
        const pivotUpper = pivot.clone()
        pivotUpper.position.y += size.y * scale
        state.wallPivots.push(pivotUpper)
        scene.add(pivotUpper)

        resolve()
    }, undefined, (error) => {
        console.error('Failed to load Industrial Factory Wall 3D Model (1).glb:', error)
        reject(error)
    })
    })
}
