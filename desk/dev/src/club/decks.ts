import * as THREE from 'three'
import type { AppState } from '../types'

// The controls are masking-tape labels on the cases. Picking the whole case
// gives the same target even if the labels are too small to tap on a phone.
export function deckLabels(room: THREE.Group, state: AppState) {
    function tape(x: number) {
        const canvas = document.createElement('canvas')
        canvas.width = 512
        canvas.height = 100
        const ctx = canvas.getContext('2d')!
        const texture = new THREE.CanvasTexture(canvas)
        texture.colorSpace = THREE.SRGBColorSpace
        const material = new THREE.MeshBasicMaterial({ map: texture })
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.35, 1.02), material)
        mesh.position.set(x, -15.39, 97.12)
        mesh.rotation.set(-Math.PI / 2, 0, Math.PI + x * .004)
        room.add(mesh)
        state.clubLinks.push(mesh)
        let last = ''
        return (value: string, tint: string) => {
            if (value === last) return
            last = value
            ctx.fillStyle = tint
            ctx.fillRect(0, 0, 512, 100)
            ctx.fillStyle = '#140f15'
            ctx.font = 'bold 72px monospace'
            ctx.textAlign = 'center'
            ctx.fillText(value, 256, 76)
            texture.needsUpdate = true
        }
    }
    const filter = tape(6.6), lights = tape(-6.6)
    return () => {
        filter(state.filterEngaged ? 'FILTER ON' : 'FILTER OFF', state.filterEngaged ? '#ff9758' : '#d6c9a7')
        lights('LIGHTS 0' + state.currentLightShow.slice(-1), state.currentLightShow === 'lightShow3' ? '#83dfad' : '#d6c9a7')
    }
}
