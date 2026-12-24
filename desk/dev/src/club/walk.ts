import { interact } from '../easterEggs'
import { periodOf } from './rhythm'
import { plugSpot } from './sparkQuest'
import * as THREE from 'three'
import type { AppState } from '../types'
import { soundLock } from '../home/plan'
import { chair, deskView, eyeHeight, frontDance, move, nearChair, podiumHeight, routeToFloor, routeToPodium,
    seatedPitch, stepDistance } from './path'

export function inspecting(s: AppState) {
    return !!s.heldItem || !!s.vehicle || s.isFocusingOnBooth || s.isFocusingOnScreen || s.isFocusingOnNotepad || s.isFocusingOnIpod ||
        s.isFocusingOnButton || s.isFocusingOnBike || s.isFocusingOnCar
}

export function clearFocus(s: AppState) {
    s.heldItem = undefined
    s.vehicle = undefined
    s.isFocusingOnBooth = s.isFocusingOnScreen = s.isTypingOnScreen = s.isFocusingOnNotepad = false
    s.isFocusingOnButton = s.isFocusingOnIpod = s.isFocusingOnBike = s.isFocusingOnCar = false
}

const keys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const walkSpeed = 16, runSpeed = 26
const clamp = THREE.MathUtils.clamp
const stage = new THREE.Vector2(0, 100)
const podium = new THREE.Vector2(0, 31)
const leanDistance = 1.24
const plugYaw = Math.atan2(plugSpot.x-podium.x,podium.y-plugSpot.z)
const plugPitch = Math.atan2(plugSpot.y+.5-eyeHeight(podium.x,podium.y),
    Math.hypot(plugSpot.x-podium.x,plugSpot.z-podium.y)-leanDistance)
const shortest = (angle: number) => Math.atan2(Math.sin(angle),Math.cos(angle))

// The walk pose lives separately from the animated inspection camera. Closing
// the notebook or terminal restores the spot the reader was standing in.
export class Walk {
    readonly position = new THREE.Vector2()
    readonly target = new THREE.Vector3()
    readonly eye = new THREE.Vector3()
    readonly stick = new THREE.Vector2()
    // Requested direction before acceleration. People can read a change
    // of course before the visitor has shed their previous momentum.
    readonly course = new THREE.Vector2()
    crowdPace?: (position: THREE.Vector2, direction: THREE.Vector2, travel: number) => number
    readonly pressed = new Set<string>()
    readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    readonly direction = new THREE.Vector3()
    readonly drift = new THREE.Vector3()
    private shot = 0
    private saved?: { position: THREE.Vector2, yaw: number, pitch: number, seated: boolean, upper: boolean }
    yaw = 0
    pitch = 0
    cut = false
    atDesk = true
    // Keep the seat independent of looking around and of the close-up camera.
    private transfer?: { start: THREE.Vector2, end: THREE.Vector2, yaw: number, pitch: number,
        from: number, time: number, duration: number }
    seat = 1
    touring = false
    private destination: 'floor' | 'podium' = 'floor'
    private path: THREE.Vector2[] = []
    private lookAhead = new THREE.Vector2()
    private reveal = 0
    private pan?: { start: number, pitch: number, endPitch: number, angle: number, duration: number, time: number, step?: THREE.Vector2 }
    private accent = -Infinity
    armLift = 0
    private startYaw = 0
    private startPitch = 0
    readonly gait = { phase: 0, weight: 0, run: 0, forward: 0, lateral: 0, slope: 0, breath: 0 }
    private previous = new THREE.Vector2()
    private upper = false
    private dancingAt = ''
    private dancingTime = 0
    private velocity = new THREE.Vector2()
    private delta = new THREE.Vector2()

    constructor(private state: AppState) {
        this.home()
        window.addEventListener('keydown', e => {
            if (!this.enabled || e.altKey || e.ctrlKey || e.metaKey) return
            if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement) &&
                (this.atDesk ? this.stand() : this.raiseHands())) {
                e.preventDefault()
                return
            }
            // Track the two modifiers separately. Leave Shift+Tab and
            // browser shortcuts alone, including while using the terminal.
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
                this.pressed.add(e.code)
                return
            }
            if (!keys.has(e.code)) return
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

    get inPassage() { return this.position.x < soundLock.clubX }
    get changingSeat() { return !!this.transfer }
    get upstairs() { return this.upper }
    get downstairs() { return this.inPassage || this.position.y >= 25 }
    get onFloor() { return !this.inPassage && this.downstairs && this.position.y <= 95 && (Math.abs(this.position.x) < 30 || this.position.y >= 39) }
    get onPodium() { return this.onFloor && podiumHeight(this.position.x, this.position.y) === 5 }
    get handsSpot() { return this.onPodium || (this.onFloor && frontDance(this.position.x,this.position.y)) }
    private get sensitivity() { return this.state.pixelationAnimationStartTime ? .34 : 1 }
    private get inTunnel() { return this.state.trip?.portal === 1 && !this.state.trip.shot }

    // Both glimpses are walkable. Keep a separate footprint for each so
    // a skip never drops the visitor on a different floor of the building.
    private switchShot(next: number) {
        if (next === this.shot) return
        if (this.saved) {
            const { position, yaw, pitch, seated, upper } = this.saved
            this.position.copy(position)
            this.yaw = yaw
            this.pitch = pitch
            this.atDesk = seated
            this.upper = upper
            this.saved = undefined
        }
        if (next) {
            this.saved = { position: this.position.clone(), yaw: this.yaw, pitch: this.pitch,
                seated: this.atDesk, upper: this.upper }
            this.atDesk = this.upper = false
            this.position.set(0,next===1 ? 68 : 31)
            this.yaw = Math.PI
            this.pitch = 0
        }
        this.shot = next
        this.transfer = undefined
        this.seat = Number(this.atDesk)
        this.velocity.set(0,0)
        this.cut = true
    }

    raiseHands() {
        if (!this.enabled || !this.handsSpot || this.motion.matches || this.touring) return false
        interact('hands')
        this.accent = performance.now()
        return true
    }

    get handsUp() {
        const t = performance.now() - this.accent
        return THREE.MathUtils.smoothstep(t,0,280)*(1-THREE.MathUtils.smoothstep(t,950,1560))
    }

    home(cut = false) {
        this.shot = 0
        this.saved = undefined
        this.drift.set(0,0,0)
        this.upper = false
        this.cut = cut
        this.stop()
        this.touring = false
        this.pan = undefined
        this.state.dance = 0
        this.armLift = 0
        this.accent = -Infinity
        this.atDesk = true
        this.transfer = undefined
        this.seat = 1
        const view = deskView(innerWidth / innerHeight)
        this.position.set(view.x, view.z)
        this.yaw = view.yaw
        this.pitch = view.pitch
    }

    stand() {
        if (!this.atDesk || !this.enabled) return false
        interact('stand')
        this.stop()
        this.atDesk = false
        const side = this.yaw > .25 ? 1 : -1
        this.transfer = { start:this.position.clone(), end:new THREE.Vector2(chair.x+side*5.92,11.86),
            yaw:this.yaw, pitch:this.pitch, from:this.seat, time:0, duration:.72 }
        return true
    }

    private sit(view: ReturnType<typeof deskView>) {
        interact('sit')
        this.stop()
        this.atDesk = true
        this.transfer = { start:this.position.clone(), end:new THREE.Vector2(view.x, view.z),
            yaw:this.yaw, pitch:this.pitch, from:0, time:0, duration:.82 }
    }

    private settle(dt: number, view: ReturnType<typeof deskView>) {
        const move = this.transfer
        if (!move) return
        const t = this.motion.matches ? 1 : Math.min(1,(move.time+=dt)/move.duration)
        const sit = this.atDesk
        // Turn towards the desk first. On the way out lift off the seat
        // before stepping sideways, leaving the chair clear for re-entry.
        const travel = THREE.MathUtils.smootherstep(t,sit ? 0 : .11,sit ? .85 : 1)
        this.position.lerpVectors(move.start,move.end,travel)
        this.seat = THREE.MathUtils.lerp(move.from,Number(sit),THREE.MathUtils.smootherstep(t,sit ? .22 : 0,sit ? 1 : .68))
        if (sit) {
            const turn = THREE.MathUtils.smootherstep(t,0,.8)
            this.yaw = move.yaw + shortest(view.yaw-move.yaw)*turn
            this.pitch = THREE.MathUtils.lerp(move.pitch,view.pitch,turn)
        }
        if (t===1) {
            if (sit) this.yaw = view.yaw
            this.transfer = undefined
        }
    }

    stop() {
        this.pressed.clear()
        this.stick.set(0, 0)
        this.course.set(0, 0)
        this.velocity.set(0, 0)
        this.gait.weight = this.gait.run = 0
    }

    look(dx: number, dy: number, touch: boolean) {
        if (!this.enabled) return
        const sensitivity = this.sensitivity * (touch ? 2.45 : 1.8) / Math.max(300, Math.min(innerWidth, innerHeight))
        if (this.inTunnel) {
            this.drift.x += dx*sensitivity*2
            this.drift.y -= dy*sensitivity*2
            return
        }
        this.touring = false
        if (this.atDesk && this.transfer) return
        this.yaw += dx * sensitivity
        if (this.atDesk) this.yaw = clamp(this.yaw,-chair.arc,chair.arc)
        this.pitch = clamp(this.pitch - dy * sensitivity, -1.52, 1.4)
    }

    // Follow the same physical staircase as manual movement. Both sides work
    // and grabbing the camera or using a movement key immediately takes over.
    descend(side?: number) {
        if (!this.enabled || this.downstairs || this.atDesk || this.transfer) return
        interact('stairs')
        this.stop()
        if (this.motion.matches) {
            this.atDesk = this.touring = false
            this.position.set(0, 62)
            this.yaw = Math.PI
            this.pitch = .08
            this.cut = true
            return
        }
        this.reveal = Math.hypot(this.position.x-chair.x,this.position.y-chair.z) < 9 && Math.abs(shortest(this.yaw)) < .55 ? 2.35 : 0
        this.startYaw = this.yaw
        this.startPitch = this.pitch
        this.atDesk = false
        this.destination = 'floor'
        this.pan = undefined
        this.path = routeToFloor(this.position.x, this.position.y, side)
        this.touring = true
    }

    toPodium() {
        if (!this.enabled || !this.onFloor || this.onPodium) return
        interact('podium')
        this.stop()
        this.reveal = 0
        this.atDesk = false
        if (this.motion.matches) {
            this.position.copy(podium)
            const hunting = this.state.quest.progress === 'find'
            this.yaw = hunting ? plugYaw : Math.PI
            this.pitch = hunting ? plugPitch : -.12
            this.cut = true
            this.touring = false
            return
        }
        this.path = routeToPodium(this.position.x, this.position.y)
        this.destination = 'podium'
        this.touring = true
        this.pan = undefined
        const first = this.path.find(end => end.distanceTo(this.position)>1)
        if (first && (this.path.length>1 || first.distanceTo(this.position)>15)) {
            const heading = Math.atan2(first.x-this.position.x,this.position.y-first.y)
            if (Math.abs(shortest(heading-this.yaw))>.42) this.turnTo(heading)
        }
    }

    // Both ends of the trip can require a full half-turn. Ease the look
    // direction independently of the speed through the crowd, including
    // when the visitor starts almost on top of the last step.
    private turnTo(heading: number, step?: THREE.Vector2, endPitch = -.12) {
        const angle = shortest(heading-this.yaw)
        const duration = Math.max(.54,Math.abs(angle)*.44,Math.abs(endPitch-this.pitch)*.57,
            step ? step.distanceTo(this.path[0])/12 : 0)
        this.pan = { start:this.yaw, pitch:this.pitch, endPitch, angle, duration, time:0, step }
    }

    // Measure displacement after collisions, including guided walks. Holding
    // forward against a closed door should not keep the boots marching.
    private stride(dt: number) {
        const gait = this.gait
        const d = this.delta.subVectors(this.position,this.previous)
        const distance = d.length()
        this.previous.copy(this.position)
        if (this.cut || this.motion.matches || !this.enabled || dt<=0 || distance>3.4) {
            gait.weight = gait.breath = gait.run = 0
            return 0
        }
        const pace = Math.sqrt(Math.min(1,distance/(walkSpeed*dt)))
        const run = this.touring || this.onFloor ? 0 : THREE.MathUtils.smoothstep(distance/dt,walkSpeed+1,runSpeed)
        gait.run = THREE.MathUtils.damp(gait.run,run,14,dt)
        gait.weight = THREE.MathUtils.damp(gait.weight,pace,16,dt)
        gait.breath = Math.sin(performance.now()*.0023)
        if (distance>.0001) {
            const c = Math.cos(this.yaw), s = Math.sin(this.yaw)
            const ease = 1-Math.exp(-dt*17)
            const height = eyeHeight(this.position.x,this.position.y,this.upper)
            const rise = height-eyeHeight(this.position.x-d.x,this.position.y-d.y,this.upper)
            gait.slope += (clamp(rise/distance,-.68,.68)-gait.slope)*ease
            gait.forward += ((s*d.x-c*d.y)/distance-gait.forward)*ease
            gait.lateral += (-(c*d.x+s*d.y)/distance-gait.lateral)*ease
            // A half cycle advances by one step, including short steps on
            // stairs. Keep the tempo tied to travel even after a slow frame.
            const length = stepDistance(gait.lateral,gait.slope,gait.run)
            gait.phase = (gait.phase + Math.PI*distance/(length*Math.max(.3,pace)))%(2*Math.PI)
        }
        return gait.weight
    }

    update(dt: number, aspect: number) {
        this.course.set(0,0)
        this.switchShot(this.state.trip?.shot ?? 0)
        const view = deskView(aspect)
        if (!this.enabled) {
            this.stop()
            this.touring = false
            if (this.state.isEmergencyStopped) this.home()
        }
        const held = (key: string) => Number(this.pressed.has(key))
        let dx = held('KeyD') - held('KeyA') + this.stick.x
        let dz = held('KeyW') - held('KeyS') + held('ArrowUp') - held('ArrowDown') - this.stick.y
        let turn = held('ArrowRight') - held('ArrowLeft')
        if (this.inTunnel) {
            // Steer the point cloud without blindly walking into scenery.
            this.velocity.set(0,0)
            this.drift.x += (dx+turn)*dt*1.4
            this.drift.z += dz*dt*1.4
            this.drift.clampScalar(-1,1)
            dx = dz = turn = 0
        }
        if (this.state.trip) this.drift.multiplyScalar(Math.exp(-dt*(this.inTunnel ? 1.23 : 5)))
        else this.drift.set(0,0,0)
        // The sequence has its own slow movement controls. Rise in place
        // on the first step, preserving the seat if the visitor just looks.
        if (this.state.pixelationAnimationStartTime && this.atDesk && (dx || dz)) {
            this.atDesk = false
            this.transfer = undefined
        }
        if (dx || dz || turn) this.touring = false
        const podium = this.destination === 'podium'
        if (this.touring && podium && !this.pan && this.path.length===1 &&
            this.path[0].distanceTo(this.position)<=15) {
            // Only the guided climb during the search looks down at the plugs.
            const hunting = this.state.quest.progress === 'find'
            this.turnTo(hunting ? plugYaw : Math.PI,this.position.clone(),hunting ? plugPitch : -.12)
        }
        const changingSeat = !!this.transfer
        if (this.transfer) {
            this.settle(dt,view)
        } else if (this.atDesk) {
            this.position.set(view.x, view.z)
            this.yaw = clamp(this.yaw + turn * dt * 1.9,-chair.arc,chair.arc)
        } else if (this.touring && this.pan) {
            const pan = this.pan
            pan.time += dt
            const progress = THREE.MathUtils.smootherstep(pan.time,0,pan.duration)
            this.yaw = pan.start + pan.angle*progress
            this.pitch = THREE.MathUtils.lerp(pan.pitch,pan.endPitch,progress)
            if (pan.step) this.position.lerpVectors(pan.step,this.path[0],THREE.MathUtils.smoothstep(pan.time,0,pan.duration))
            if (progress === 1) {
                this.pan = undefined
                if (pan.step) this.touring = false
            }
        } else if (this.touring && this.reveal > 0) {
            // From the desk, take in the entire hall over the balcony first.
            // Allow time for the eye to settle before walking to the stairs.
            this.reveal -= dt
            const turn = THREE.MathUtils.smootherstep(2.35 - this.reveal, 0, 1.65)
            this.yaw = THREE.MathUtils.lerp(this.startYaw, -Math.PI, turn)
            this.pitch = THREE.MathUtils.lerp(this.startPitch, -.21, turn)
        } else if (this.touring) {
            this.delta.subVectors(this.path[0], this.position)
            const distance = this.delta.length()
            // Look ahead through the turns and line up with the stage on the final approach.
            const next = this.path[1] ?? stage
            const look = this.path.length === 1 && !podium ? stage :
                this.lookAhead.copy(this.path[0]).lerp(next, .55 * (1 - THREE.MathUtils.smoothstep(distance, 0, 12)))
            const stairs = !podium && this.path.length === 3
            let heading = Math.atan2(look.x - this.position.x, this.position.y - look.y)
            if (stairs) {
                // Look across the balustrade while descending. On narrow
                // screens a straight-ahead view only shows the end pillar.
                const stageYaw = Math.atan2(stage.x - this.position.x, this.position.y - stage.y)
                const difference = stageYaw - heading
                const weight = THREE.MathUtils.smoothstep(distance, 4, 17) * (aspect < 1 ? .86 : .55)
                heading += shortest(difference) * weight
            }
            const angle = heading - this.yaw
            const ease = 1 - Math.exp(-dt * 4.2)
            this.yaw += shortest(angle) * ease
            const pitch = podium ? -.12 : stairs ? -.09 - .25 * THREE.MathUtils.smoothstep(distance, 3, 25) : this.path.length === 1 ? .04 : -.08
            this.pitch += (pitch - this.pitch) * ease
            this.course.copy(this.delta).normalize()
            const travel = Math.min(distance,dt*17)
            const advance = travel*(this.onFloor ? this.crowdPace?.(this.position,this.course,travel) ?? 1 : 1)
            this.position.addScaledVector(this.course,advance)
            if (distance <= advance) this.path.shift()
            if (!this.path.length) {
                this.touring = false
                this.yaw = Math.PI
                this.pitch = podium ? -.12 : .04
            }
        } else {
            this.yaw += turn * dt * 1.9 * this.sensitivity
            const c = Math.cos(this.yaw), s = Math.sin(this.yaw)
            const run = (held('ShiftLeft') || held('ShiftRight')) && !this.onFloor && !this.state.pixelationAnimationStartTime
            const pace = run ? runSpeed/walkSpeed : this.sensitivity
            this.course.set(dx * c + dz * s, dx * s - dz * c).clampLength(0, 1).multiplyScalar(pace)
            this.velocity.lerp(this.course, 1 - Math.exp(-dt * 14))
            // Don't carry running momentum onto the dance floor, including
            // when coming back through either door with Shift still held.
            if (this.onFloor) this.velocity.clampLength(0,1)
            let stride = dt * walkSpeed
            if (this.onFloor && this.crowdPace) {
                stride *= this.crowdPace(this.position,this.velocity,stride*this.velocity.length())
            }
            this.upper = move(this.position, this.velocity.x * stride, this.velocity.y * stride, this.state.warehouseReady, this.upper)
            if (this.enabled && !this.state.pixelationAnimationStartTime && this.velocity.lengthSq()>.001 &&
                nearChair(this.position.x,this.position.y)) this.sit(view)
        }
        if (!changingSeat && !this.transfer) {
            this.seat = !this.atDesk && this.state.pixelationAnimationStartTime && !this.motion.matches ?
                THREE.MathUtils.damp(this.seat,0,9,dt) : Number(this.atDesk)
        }
        if (changingSeat || this.atDesk) this.previous.copy(this.position)
        const speed = this.stride(dt)
        const { x, y: z } = this.position
        this.eye.set(x, THREE.MathUtils.lerp(eyeHeight(x,z,this.upper),view.y,this.seat)
            - Math.cos(2*this.gait.phase-.23)*speed*.113, z)
        const stepSway = .105*speed*Math.sin(this.gait.phase-.12)
        this.eye.x -= stepSway * Math.cos(this.yaw)
        this.eye.z -= stepSway * Math.sin(this.yaw)
        if (this.atDesk && !changingSeat) {
            this.pitch = Math.max(this.pitch, seatedPitch(this.yaw,view.fov,1.79,1.55))
        }
        this.direction.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch))
        // Stop anywhere on the floor to pick up the beat. Keep hands
        // lower in the crowd and reach up near the DJ and on the podium.
        const stopped = this.enabled && !this.touring && speed < .1 && !this.course.lengthSq()
        const active = (this.onFloor || this.shot) && stopped && !this.motion.matches
        // Stay for a bar. A pass through the podium during the visual
        // sequence does not count. Reduced motion keeps the same timing.
        const place = stopped && this.velocity.lengthSq() < .01 && this.onFloor && !this.state.pixelationAnimationStartTime
            ? (this.onPodium ? 'dance_podium' : 'dance') : ''
        if (place !== this.dancingAt) {
            this.dancingAt = place
            this.dancingTime = 0
        }
        if (place && this.dancingTime < 4) {
            this.dancingTime += dt / periodOf(this.state.track)
            if (this.dancingTime >= 4) interact(place)
        }
        this.armLift = THREE.MathUtils.damp(this.armLift, this.handsSpot || this.shot ? 1 : 0, 7, dt)
        const dance = this.state.dance = THREE.MathUtils.damp(this.state.dance, active ? 1 : 0, 5, dt)
        if (dance > .001) {
            const phase = this.state.beat * Math.PI
            const sway = .62 * Math.sin(phase - .29) * dance
            this.eye.x += sway * Math.cos(this.yaw)
            this.eye.z += sway * Math.sin(this.yaw)
            this.eye.y -= (.36 + .33 * Math.cos(phase * 2) - this.handsUp*.22) * dance
            this.direction.y += Math.sin(phase * 2 - .35) * dance * .018
        }
        // Turning in the chair is pure rotation. Blend in the standing
        // lean and walking lens only as the visitor actually rises.
        const lean = (1-this.seat) * leanDistance * THREE.MathUtils.smoothstep(-this.pitch,.51,1.39)
        this.eye.x += lean * Math.sin(this.yaw)
        this.eye.z -= lean * Math.cos(this.yaw)
        this.target.copy(this.eye).addScaledVector(this.direction, 9)
        return THREE.MathUtils.lerp(view.walkingFov, view.fov, this.seat)
    }
}
