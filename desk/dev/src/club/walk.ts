import * as THREE from 'three'
import type { AppState } from '../types'
import { deskView, eyeHeight, move, routeToFloor } from './path'

export function inspecting(s: AppState) {
    return s.isFocusingOnBooth || s.isFocusingOnScreen || s.isFocusingOnNotepad || s.isFocusingOnIpod ||
        s.isFocusingOnButton || s.isFocusingOnBike || s.isFocusingOnCar
}

export function clearFocus(s: AppState) {
    s.isFocusingOnBooth = s.isFocusingOnScreen = s.isTypingOnScreen = s.isFocusingOnNotepad = false
    s.isFocusingOnButton = s.isFocusingOnIpod = s.isFocusingOnBike = s.isFocusingOnCar = false
}

const keys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const clamp = THREE.MathUtils.clamp
const stage = new THREE.Vector2(0, 100)

// The walk pose lives separately from the animated inspection camera. Closing
// the notebook or terminal restores the spot the reader was standing in.
export class Walk {
    readonly position = new THREE.Vector2()
    readonly target = new THREE.Vector3()
    readonly eye = new THREE.Vector3()
    readonly stick = new THREE.Vector2()
    readonly pressed = new Set<string>()
    readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    readonly direction = new THREE.Vector3()
    yaw = 0
    pitch = 0
    cut = false
    atDesk = true
    touring = false
    private path: THREE.Vector2[] = []
    private lookAhead = new THREE.Vector2()
    private reveal = 0
    private startYaw = 0
    private startPitch = 0
    private phase = 0
    private stride = 0
    private velocity = new THREE.Vector2()
    private delta = new THREE.Vector2()

    constructor(private state: AppState) {
        this.home()
        window.addEventListener('keydown', e => {
            if (!keys.has(e.code) || !this.enabled || e.altKey || e.ctrlKey || e.metaKey) return
            e.preventDefault()
            this.pressed.add(e.code)
        })
        window.addEventListener('keyup', e => this.pressed.delete(e.code))
        window.addEventListener('blur', () => this.stop())
    }

    get enabled() {
        return !this.state.isIntro && this.state.isCameraLocked && !this.state.isEmergencyStopped &&
            !inspecting(this.state) && this.state.clubReady
    }

    get downstairs() { return this.position.y >= 25 }

    home(cut = false) {
        this.cut = cut
        this.stop()
        this.touring = false
        this.atDesk = true
        const view = deskView(innerWidth / innerHeight)
        this.position.set(view.x, view.z)
        this.yaw = view.yaw
        this.pitch = view.pitch
    }

    stop() {
        this.pressed.clear()
        this.stick.set(0, 0)
        this.velocity.set(0, 0)
    }

    look(dx: number, dy: number, touch: boolean) {
        if (!this.enabled) return
        this.atDesk = this.touring = false
        const sensitivity = (touch ? 2.45 : 1.8) / Math.max(300, Math.min(innerWidth, innerHeight))
        this.yaw -= dx * sensitivity
        this.pitch = clamp(this.pitch + dy * sensitivity, -1.42, 1.4)
    }

    // Follow the same physical staircase as manual movement. Both sides work
    // and grabbing the camera or using a movement key immediately takes over.
    descend() {
        if (!this.enabled || this.downstairs) return
        this.stop()
        this.reveal = this.atDesk ? 2.35 : 0
        this.startYaw = this.yaw
        this.startPitch = this.pitch
        this.atDesk = false
        this.path = routeToFloor(this.position.x, this.position.y)
        this.touring = true
    }

    update(dt: number, aspect: number) {
        const view = deskView(aspect)
        if (!this.enabled) {
            this.stop()
            this.touring = false
            if (this.state.isEmergencyStopped) this.home()
        }
        const held = (key: string) => Number(this.pressed.has(key))
        const dx = held('KeyD') - held('KeyA') + this.stick.x
        const dz = held('KeyW') - held('KeyS') + held('ArrowUp') - held('ArrowDown') - this.stick.y
        const turn = held('ArrowRight') - held('ArrowLeft')
        if (dx || dz || turn) this.touring = this.atDesk = false
        if (this.atDesk) {
            this.position.set(view.x, view.z)
            this.yaw = view.yaw
            this.pitch = view.pitch
        }
        if (this.touring && this.reveal > 0) {
            // From the desk, take in the entire hall over the balcony first.
            // Allow time for the eye to settle before walking to the stairs.
            this.reveal -= dt
            const turn = THREE.MathUtils.smootherstep(2.35 - this.reveal, 0, 1.65)
            this.yaw = THREE.MathUtils.lerp(this.startYaw, -Math.PI, turn)
            this.pitch = THREE.MathUtils.lerp(this.startPitch, -.055, turn)
        } else if (this.touring) {
            this.delta.subVectors(this.path[0], this.position)
            const distance = this.delta.length()
            // Look ahead through the turns and line up with the stage on the final approach.
            const next = this.path[1] ?? stage
            const look = this.path.length === 1 ? stage :
                this.lookAhead.copy(this.path[0]).lerp(next, .55 * (1 - THREE.MathUtils.smoothstep(distance, 0, 12)))
            const stairs = this.path.length === 3
            let heading = Math.atan2(look.x - this.position.x, this.position.y - look.y)
            if (stairs) {
                // Look across the balustrade while descending. On narrow
                // screens a straight-ahead view only shows the end pillar.
                const stageYaw = Math.atan2(stage.x - this.position.x, this.position.y - stage.y)
                const difference = stageYaw - heading
                const weight = THREE.MathUtils.smoothstep(distance, 4, 17) * (aspect < 1 ? .86 : .55)
                heading += Math.atan2(Math.sin(difference), Math.cos(difference)) * weight
            }
            const angle = heading - this.yaw
            const ease = 1 - Math.exp(-dt * 4.2)
            this.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * ease
            const pitch = stairs ? -.09 - .25 * THREE.MathUtils.smoothstep(distance, 3, 25) : this.path.length === 1 ? .085 : -.08
            this.pitch += (pitch - this.pitch) * ease
            this.position.addScaledVector(this.delta, Math.min(1, dt * 17 / Math.max(.001, distance)))
            if (distance <= dt * 17) this.path.shift()
            if (!this.path.length) {
                this.touring = false
                this.yaw = Math.PI
                this.pitch = .08
            }
        } else {
            this.yaw += turn * dt * 1.9
            const c = Math.cos(this.yaw), s = Math.sin(this.yaw)
            this.delta.set(dx * c + dz * s, dx * s - dz * c).clampLength(0, 1)
            this.velocity.lerp(this.delta, 1 - Math.exp(-dt * 14))
            move(this.position, this.velocity.x * dt * 16, this.velocity.y * dt * 16)
        }
        const speed = this.motion.matches ? 0 : this.velocity.length()
        this.phase += speed * dt * 11
        this.stride = Math.sin(this.phase) * speed * .085
        const { x, y: z } = this.position
        this.eye.set(x, eyeHeight(x, z) + this.stride, z)
        this.direction.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch))
        this.target.copy(this.eye).addScaledVector(this.direction, 9)
        return view.fov
    }
}
