import * as THREE from 'three'
import type { AppState } from '../types'

// An enlarged, suspended counterpart of the bench oscilloscope. Sample a
// continuous trace with separate phosphor trails instead of uploading video.
export function makeSignal(room: THREE.Group, state: AppState) {
    const count = 384
    const traces = [0, 1, 2, 3].map(i => {
        const geometry = new THREE.BufferGeometry()
        const points = new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3)
        points.setUsage(THREE.DynamicDrawUsage)
        geometry.setAttribute('position', points)
        geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 14)
        const material = new THREE.LineBasicMaterial({
            color: 0xff5239, transparent: true, opacity: [1, .5, .25, .12][i],
            blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
        })
        const trace = new THREE.Line(geometry, material)
        trace.position.set(0, -1, 111.29 - .07 * i)
        room.add(trace)
        return { points, material }
    })
    let last = -Infinity
    let lastShow: AppState['currentLightShow'] | undefined
    return (time: number, kick: number, spectrum?: Uint8Array) => {
        // Reduced motion holds time at zero. A deliberate deck change still
        // needs exactly one new trace even with the animation clock stopped.
        if (lastShow === state.currentLightShow && time - last < 1 / 30 && time >= last) return
        lastShow = state.currentLightShow
        last = time
        const radial = state.currentLightShow === 'lightShow1'
        const xy = state.currentLightShow === 'lightShow3'
        traces.forEach(({ points, material }, i) => {
            material.color.setHex(xy ? 0x4eff99 : radial ? 0xff8a66 : 0xff4025).multiplyScalar(2.6)
            const t = time - i * .07
            for (let j = 0; j < count; j++) {
                const f = j / (count - 1)
                const a = f * Math.PI * 2
                const energy = spectrum && !state.softLights ? spectrum[Math.floor(f * 72)] / 255 : 0
                let x, y
                if (xy) {
                    x = 8.3 * Math.sin(3 * a + t)
                    y = 8.3 * Math.sin(4 * a + .2 * t)
                } else if (radial) {
                    const r = 8 + Math.sin(7 * a + t * 1.7) * (1.7 + kick) + 2.4 * energy
                    x = r * Math.cos(a)
                    y = r * Math.sin(a)
                } else {
                    x = (f - .5) * 25
                    const amplitude = Math.sin(f * Math.PI) * (3.4 + 2.7 * kick)
                    y = (Math.sin(2 * a - t * 3) + .36 * Math.sin(17 * a + t) * energy) * amplitude
                }
                points.setXYZ(j, x, y, 0)
            }
            points.needsUpdate = true
        })
    }
}
