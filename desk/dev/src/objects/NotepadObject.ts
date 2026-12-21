import { fitSheet } from '../meshes/pageLayout'
import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import type { Notepad } from '../meshes/Notepad'
import { assetUrl } from '../../../src/utils/assetUrl'

export function loadNotepad(loader: GLTFLoader, scene: THREE.Scene, state: AppState, notepad: Notepad): Promise<void> {
    return new Promise((resolve, reject) => {
    loader.load(assetUrl('Notepad/scene.glb'), (gltf) => {
        const model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const size = box.getSize(new THREE.Vector3())
        const center = box.getCenter(new THREE.Vector3())

        const pivot = new THREE.Group()
        state.notepadPivot = pivot
        scene.add(pivot)

        model.position.copy(center).negate()
        pivot.add(model)

        const targetWidth = 2
        const scale = targetWidth / size.x
        pivot.scale.set(scale, scale, scale)

        pivot.position.set(3, -1 + (size.y * scale) / 2, 1.6)
        pivot.rotation.y = Math.PI / 1.1
        pivot.rotation.z = Math.PI

        model.traverse(child => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true
                child.receiveShadow = true

                // The paper part of the notepad (identified as the larger mesh from GLTF inspection)
                // Name in GLTF is Torus.002_Material.002_0
                if (child.name === 'Torus002_Material002_0' || child.name.includes('Torus.002')) {
                    // The top sheet occupies one UV island of the same mesh as
                    // the binding. Keep ink inside its edges, including at a tilt.
                    fitSheet(notepad.texture)
                    notepad.paper = child
                    child.material = new THREE.MeshStandardMaterial({
                        name: 'Notebook page',
                        map: notepad.texture,
                        emissiveMap: notepad.texture,
                        emissive: 0xffffff,
                        emissiveIntensity: .02,
                        roughness: 0.9,
                        metalness: 0.0,
                        side: THREE.DoubleSide
                    })
                }
            }
        })
        resolve()
    }, undefined, (error) => {
        console.error('Failed to load Notepad/scene.glb. File may not be served correctly by the server:', error)
        reject(error)
    })
    })
}
