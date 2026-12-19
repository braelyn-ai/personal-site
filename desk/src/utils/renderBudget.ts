import * as THREE from 'three'
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import type { AppState } from '../types'

// Measure consecutive animation frames. Ignore tab switches, loading stalls and
// short spikes. Recover more slowly than we downscale to avoid oscillation.
export class FrameBudget {
    private last = 0
    private elapsed = 0
    private count = 0
    private fastWindows = 0
    private level = 0

    get scale() {
        return [1, 0.82, 0.67, 0.52][this.level]
    }

    sample(now: number, active: boolean): boolean {
        const delta = now - this.last
        this.last = now
        if (!active || delta <= 0 || delta > 5000) {
            this.elapsed = this.count = this.fastWindows = 0
            return false
        }
        // Limit the influence of a single compilation or loading stall.
        this.elapsed += Math.min(delta, 250)
        this.count++
        if (this.elapsed < 1800 || this.count < 8) return false
        const average = this.elapsed / this.count
        this.elapsed = this.count = 0
        this.fastWindows = average < 20 ? this.fastWindows + 1 : 0
        if (average > 36 && this.level < 3) this.level++
        else if (this.fastWindows >= 5 && this.level > 0) this.level--
        else return false
        this.fastWindows = 0
        return true
    }
}

export function createRenderBudget(scene: THREE.Scene, renderer: THREE.WebGLRenderer, state: AppState) {
    const room = new THREE.Group()
    room.visible = false
    scene.add(room)
    function stage(staging: THREE.Scene) {
        // Keep lights present so opening the door doesn't recompile all shaders.
        for (const child of [...staging.children]) {
            if (child instanceof THREE.Light) scene.add(child)
            else room.add(child)
        }
    }

    const key = state.roomLights.find((light): light is THREE.SpotLight => light instanceof THREE.SpotLight)!
    key.shadow.autoUpdate = false
    key.shadow.camera.far = 14
    // Some WebGL drivers defer buffer uploads and pipeline creation until the
    // first actual draw, even after compileAsync. Do that before the hinge moves.
    function warmRoom(camera: THREE.PerspectiveCamera) {
        const view = camera.clone(false)
        view.position.set(1, 4, 8)
        view.lookAt(0, 0, 0)
        const target = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType })
        const previous = renderer.getRenderTarget()
        try {
            room.visible = true
            key.shadow.needsUpdate = true
            renderer.setRenderTarget(target)
            renderer.render(scene, view)
        } finally {
            room.visible = false
            renderer.setRenderTarget(previous)
            target.dispose()
        }
    }

    let lastShadow = -Infinity
    let lastWalls = -1
    let previousDoor: THREE.SpotLight | null = null
    const budget = new FrameBudget()
    function resize(composer?: EffectComposer) {
        const w = Math.max(1, window.innerWidth)
        const h = Math.max(1, window.innerHeight)
        const scale = Math.min(1, Math.sqrt(2073600 / (w * h))) * budget.scale
        const width = Math.max(Math.min(w, 640), Math.round(w * scale))
        const height = Math.max(1, Math.round(h * width / w))
        renderer.setSize(width, height, false)
        renderer.domElement.style.width = w + 'px'
        renderer.domElement.style.height = h + 'px'
        composer?.setSize(width, height)
    }
    function beforeRender(composer: EffectComposer) {
        const now = performance.now()
        const closed = state.isIntro && !state.introDoorOpenStartTime && state.isCameraLocked
        const opening = state.isIntro && !!state.introDoorOpenStartTime
        const door = state.doorLight
        if (door) {
            door.shadow.autoUpdate = false
            door.shadow.camera.far = 10
            if (opening || door !== previousDoor || lastWalls !== state.doorWalls.length) {
                door.shadow.needsUpdate = true
                lastWalls = state.doorWalls.length
                previousDoor = door
            }
        }
        if (!closed && !state.isBlackout && (!room.visible || now - lastShadow >= 75)) {
            key.shadow.needsUpdate = true
            lastShadow = now
        }
        room.visible = !closed
        if (budget.sample(now, !document.hidden && !opening && !state.renderPaused &&
            (!state.isIntro || state.introSceneReady || !!state.doorEnterMesh) && !state.pixelationAnimationStartTime)) {
            resize(composer)
        }
    }
    return { stage, warmRoom, resize, beforeRender }
}
