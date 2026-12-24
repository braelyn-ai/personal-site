import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { AppState } from '../types'
import { inspecting, type Walk } from '../club/walk'
import { terminalBand, viewport } from '../mobile'
import { doorZ, entryProgress } from '../club/path'
import { releaseDoor } from '../objects/Door'

const V = THREE.Vector3
const station = (eye: THREE.Vector3, center: THREE.Vector3, width: number, height: number) =>
    ({ eye, center, width, height })

// Aim normal to the convex tube, and down the turned page. The short tilt
// above the page establishes its up direction without a roll discontinuity.
export const screen = station(new V(-3.76, 2.76, 1.48), new V(-4.39, 2.59, -.43), 2.32, 1.85)
const notebook = station(new V(2.89, 2.63, 1.97), new V(2.98, .23, 1.64), 1.97, 2.69)
const booth = station(new V(0, -4.5, 94.2), new V(0, -15.26, 101.17), 24.7, 15.26)
// Look along the length of the two decks on a tall screen.
const endOfBooth = station(new V(15, -.6, 96.3), new V(-.22, -15.08, 100.38), 11.84, 26.4)
// Frame his hands, the open deck and the mixer during the handoff.
const handoff = station(new V(6.7,-5.7,91.6),new V(3.61,-13.65,101.35),15.95,10.85)
const verticalHandoff = station(new V(13.4,-5.9,95.3),new V(3.68,-13.13,101.44),10.75,16)
const button = station(new V(3, 1.5, .5), new V(3, .5, -1.5), 1.6, 2.3)
const ipod = station(new V(1.5, 1.2, 1.63), new V(1.5, .08, 1.55), .61, 1.04)
const bike = station(new V(-6, 2.12, 1.5), new V(-5.4, 1.68, .6), 1.38, 1.15)
const car = station(new V(-2.2, 2.16, .91), new V(-3, 1.6, -.22), 1.56, 1.18)
const intro = new V(1, 4, doorZ + 8)
const origin = new V(0, 0, doorZ - 12)
const offset = new V()
const rotation = new THREE.Quaternion()
const look = new THREE.Matrix4()
let lastFrame = 0

export function updateCamera(camera: THREE.PerspectiveCamera, controls: OrbitControls, state: AppState, walk: Walk) {
    const now = performance.now()
    const dt = Math.min(.12, (now - lastFrame) / 1000)
    lastFrame = now
    if (!state.isCameraLocked) {
        controls.update()
        return
    }

    let fov = walk.update(dt, camera.aspect)
    let eye = walk.eye, target = walk.target
    let roll = 0
    let blend = walk.motion.matches || walk.cut ? 1 : 1 - Math.exp(-dt * (inspecting(state) ? 5.7 : 12))
    walk.cut = false
    if (state.isIntro) {
        const elapsed = state.introDoorOpenStartTime ? Date.now() - state.introDoorOpenStartTime : 0
        const t = walk.motion.matches ? Number(elapsed >= 2500) : entryProgress(elapsed)
        // Center the lettering in portrait. Keep the desktop offset and hinge.
        intro.x = THREE.MathUtils.smoothstep(camera.aspect, .54, 1.15)
        const doorFov = camera.aspect < 1 ? Math.max(75, THREE.MathUtils.radToDeg(2 * Math.atan(.5 / camera.aspect))) : 75
        fov = THREE.MathUtils.lerp(doorFov, fov, t)
        // A single dolly through a stationary jamb. Rise under the lintel,
        // then settle directly over the seat at the normal walking height.
        eye.lerp(intro, 1 - t)
        eye.y += 6.8 * t * (1 - t)
        target.lerp(origin, 1 - t)
        blend = 1
        if (t >= 1) {
            state.isIntro = false
            releaseDoor(state)
            if (state.doorLight) {
                state.doorLight.intensity = 0
                state.doorLight.shadow.autoUpdate = false
            }
        }
    } else if (state.trip?.shot) {
        // Keep the walk camera, including its floor height and user input.
        // Add only a small moving head tilt over that pose.
        const { count, shot } = state.trip
        const platform = shot === 2
        const b = count * Math.PI
        const hit = (.5+.5*Math.cos(b*2-.18))**1.45
        const sway = Math.sin(b*(platform ? .5 : 1)-.29)
        const pan = platform ? -.11*Math.cos(b*.2) : .22*Math.cos(.16*b+.38)
        const tilt = platform ? -.11+.085*Math.sin(.28*b) : .055+.102*Math.sin(.21*b-.53)
        const pitch = THREE.MathUtils.clamp(walk.pitch+tilt+.026*hit,-1.52,1.4)
        const yaw = walk.yaw-pan
        target.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).add(eye)
        roll = .023*sway + .039*Math.sin(b*.27+.68)
        fov = (camera.aspect<1 ? 89 : 74)+3.6*Math.sin(b*.35)-hit*1.6
        blend = 1
    } else if (state.vehicle?.kind === 'cabin') {
        // Cut through the windscreen, keeping the viewpoint attached to
        // the seat without blending the lens through the shell or posts.
        blend = 1
        eye = state.vehicle.eye
        target = state.vehicle.center
        fov = state.vehicle.lens(camera.aspect)
    } else {
        const portrait = camera.aspect<.93
        const station = state.temple.performing ? (portrait ? verticalHandoff : handoff) : (portrait ? endOfBooth : booth)
        const focus = state.isFocusingOnBooth ? station :
            state.isFocusingOnScreen ? screen : state.isFocusingOnNotepad ? notebook :
            state.isFocusingOnButton ? button : state.isFocusingOnIpod ? ipod :
            state.isFocusingOnBike ? bike : state.isFocusingOnCar ? car : state.heldItem ?? state.vehicle
        if (focus) {
            let height = focus.height
            if (focus === screen) {
                const view = viewport()
                height *= terminalBand(view.width, view.height)
            }
            const size = Math.max(height, focus.width / camera.aspect)
            const distance = focus.eye.distanceTo(focus.center)
            // Pulling back from the enduros in portrait would put the
            // camera inside the plants. Widen the lens on that arc.
            const fit = 'fixedOrbit' in focus && focus.fixedOrbit ? distance : Math.max(distance, size / 1.75)
            target = focus.center
            eye = offset.subVectors(focus.eye, target).setLength(fit).add(target)
            fov = THREE.MathUtils.radToDeg(2 * Math.atan(size / (2 * fit)))
        }
    }

    controls.target.lerp(target, blend)
    // Let navigation ease into place, then follow the actual kick without
    // adding the camera's smoothing delay to a stationary two-step.
    camera.position.lerp(eye, walk.enabled ? THREE.MathUtils.lerp(blend,1,state.dance) : blend)
    rotation.setFromRotationMatrix(look.lookAt(eye, target, camera.up))
    camera.quaternion.slerp(rotation, blend)
    if (roll) camera.rotateZ(roll)
    if (Math.abs(fov - camera.fov) > .001) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, fov, blend)
        camera.updateProjectionMatrix()
    }
}
