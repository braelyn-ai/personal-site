import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Oscilloscope } from '../meshes/Oscilloscope'
import { assetUrl } from '../utils/assetUrl'

export function loadOscilloscope(loader: GLTFLoader, scene: THREE.Scene, oscilloscope: Oscilloscope): Promise<void> {
    return new Promise((resolve, reject) => {
    loader.load(assetUrl('scope/scene.gltf'), (gltf) => {
        const model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const size = box.getSize(new THREE.Vector3())
        const center = box.getCenter(new THREE.Vector3())

        const pivot = new THREE.Group()
        scene.add(pivot)

        model.position.copy(center).negate()
        pivot.add(model)

        const scale = 3.5 / size.x
        pivot.scale.set(scale, scale, scale)
        pivot.position.set(0, size.y * scale / 2, -2)

        model.traverse(child => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true
                child.receiveShadow = true

                if (child.name === 'Cube012_Material102_0') {
                    oscilloscope.texture.center.set(0.5, 0.5)
                    oscilloscope.texture.rotation = -Math.PI / 2

                    // Width is compressed to 25% (repeat 4x)
                    // Height is compressed to 75% (repeat 1.33x)
                    oscilloscope.texture.repeat.set(4, 1.33)

                    // Position 10% from left
                    // Calculation: We want the window (0.1 to 0.35) to map to texture (0 to 1)
                    // With repeat=4 and center=0.5:
                    // 0 = (0.1 - 0.5) * 4 + 0.5 + offset
                    // 0 = -1.6 + 0.5 + offset
                    // offset = 1.1
                    oscilloscope.texture.offset.set(-0.53, 0)
                    child.material = new THREE.MeshStandardMaterial({
                        map: oscilloscope.texture,
                        emissiveMap: oscilloscope.texture,
                        emissive: 0xffffff,
                        emissiveIntensity: 1.0,
                        roughness: 0.2,
                        metalness: 0.5,
                        color: 0x000000
                    })
                }
            }
        })
        batchStaticParts(model)
        resolve()
    }, undefined, (error) => {
        console.error('Failed to load scope/scene.gltf. File may be corrupted or not served correctly:', error)
        reject(error)
    })
    })
}

// The scope has dozens of separate knobs and screws sharing the same finish.
// Bake only static opaque parts into model-local space. The screen stays live.
function batchStaticParts(model: THREE.Group): void {
    const groups = new Map<THREE.Material, THREE.Mesh[]>()
    model.updateWorldMatrix(true, true)
    const inverse = model.matrixWorld.clone().invert()
    model.traverseVisible(mesh => {
        if (!(mesh instanceof THREE.Mesh) || mesh.children.length || mesh instanceof THREE.SkinnedMesh ||
            mesh instanceof THREE.InstancedMesh || mesh.morphTargetInfluences || Array.isArray(mesh.material) ||
            mesh.material.transparent || mesh.material.map?.isCanvasTexture ||
            mesh.matrixWorld.determinant() < 0) return
        const parts = groups.get(mesh.material) ?? []
        parts.push(mesh)
        groups.set(mesh.material, parts)
    })
    for (const [material, parts] of groups) {
        if (parts.length < 2) continue
        const geometry = mergeGeometries(parts.map(part =>
            part.geometry.clone().applyMatrix4(inverse.clone().multiply(part.matrixWorld))
        ))
        if (!geometry) continue
        const batch = new THREE.Mesh(geometry, material)
        batch.castShadow = batch.receiveShadow = true
        model.add(batch)
        for (const part of parts) part.removeFromParent()
    }
}
