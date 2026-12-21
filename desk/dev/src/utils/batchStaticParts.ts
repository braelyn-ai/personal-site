import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Combine opaque knobs, screws and keycaps sharing one finish in model
// space. Keep the CRT glass, live screens and individually animated parts.
export function batchStaticParts(model: THREE.Group): void {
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
        const geometry = mergeGeometries(parts.map(part => {
            const local = part.geometry.clone()
            // Meshopt stores each part in its own normalized [-1, 1] box.
            // Applying the part transform in-place would clamp knobs to that box.
            const position = local.getAttribute('position')
            const floats = new THREE.Float32BufferAttribute(new Float32Array(position.count * 3), 3)
            for (let i = 0; i < position.count; i++) {
                floats.setXYZ(i, position.getX(i), position.getY(i), position.getZ(i))
            }
            local.setAttribute('position', floats)
            return local.applyMatrix4(inverse.clone().multiply(part.matrixWorld))
        }))
        if (!geometry) continue
        const batch = new THREE.Mesh(geometry, material)
        batch.castShadow = batch.receiveShadow = true
        model.add(batch)
        for (const part of parts) part.removeFromParent()
    }
}
