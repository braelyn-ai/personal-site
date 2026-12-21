import * as THREE from 'three'
import type { AppState } from '../types'

// Pivot centres on the two trusses in hall.py. The pan axis is vertical,
// tilt is about the line through the two bearings in the rotating yoke.
const mounts = [[-19, 53], [19, 53], [-12, 93], [12, 93]]
const cold = new THREE.Color(0xd0dcff)
const pearl = new THREE.Color(0xffefd7)
const sodium = new THREE.Color(0xff4725)
const steel = new THREE.Color(0x7197c4)
const lilac = new THREE.Color(0xc3b9fc)

export function clubRig() {
    const heads = mounts.map(([x, z]) => {
        const yoke = new THREE.Group()
        const barrel = new THREE.Group()
        yoke.position.set(x, 12.35, z)
        yoke.add(barrel)
        return { yoke, barrel, source: new THREE.Vector4(), aim: new THREE.Vector3(), color: new THREE.Color() }
    })
    const uniforms = {
        source: { value: heads.map(head => head.source) },
        aim: { value: heads.map(head => head.aim) },
        radiance: { value: heads.map(head => head.color) },
    }

    function mount(scene: THREE.Group) {
        const pieces: THREE.Mesh[] = []
        scene.traverse(child => {
            if (child instanceof THREE.Mesh && /^(Yoke|Head)\d/.test(child.name)) pieces.push(child)
        })
        heads.forEach(({ yoke }) => scene.add(yoke))
        scene.updateMatrixWorld(true)
        for (const mesh of pieces) {
            const { yoke, barrel } = heads[Number(mesh.name[4])]
            mesh.userData.moving = true
            const pivot = mesh.name.startsWith('Head') ? barrel : yoke
            pivot.attach(mesh)
        }
    }

    function update(t: number, kick: number, show: AppState['currentLightShow'], dt: number) {
        const cross = show === 'lightShow1'
        const blue = show === 'lightShow3'
        const blend = dt ? 1 - Math.exp(-dt * 1.65) : 1
        heads.forEach(({ yoke, barrel, source, aim, color }, i) => {
            const { x, y, z } = yoke.position
            const side = Math.sign(x)
            const back = z > 80
            const phase = t * (back ? .26 : .19) + (back ? .28 : 1.9)
            const spread = cross ? 18 * Math.sin(phase) : blue ? 19 : 10 * Math.cos(phase)
            const tx = side * spread + Math.sin(t * .31 + (back ? 0 : 1)) * (cross ? 2 : 9)
            const tz = (back ? 57 : 77) + (blue ? 8 : 17) * Math.sin(phase * 1.43 + side * .43)
            const pan = Math.atan2(tx - x, tz - z)
            const tilt = Math.atan2(Math.hypot(tx - x, tz - z), y + 27)
            const angle = pan - yoke.rotation.y
            yoke.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend
            barrel.rotation.x += (-tilt - barrel.rotation.x) * blend
            // Derive the actual optical axis and lens origin from the body.
            aim.set(0, -1, 0).applyQuaternion(barrel.quaternion).applyQuaternion(yoke.quaternion)
            source.set(x + aim.x * 1.73, y + aim.y * 1.73, z + aim.z * 1.73,
                (back ? .052 : .066) + .014 * Math.cos(phase))
            const tint = blue ? (back ? lilac : steel) : cross ? (back ? cold : pearl) : back ? pearl : sodium
            const energy = (.87 + .22 * Math.sin(phase * 2 + i) + .23 * kick) * (back ? 1.2 : .95)
            color.r += (tint.r * energy - color.r) * blend
            color.g += (tint.g * energy - color.g) * blend
            color.b += (tint.b * energy - color.b) * blend
        })
    }

    return { mount, uniforms, update, heads }
}
