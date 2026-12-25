import { MathUtils, type Vector3 } from 'three'
import { chair, doorZ, entryProgress } from './path'

const { lerp, smootherstep, radToDeg } = MathUtils

export const doorOpenDuration = 2500
export const entranceEnd = 3770
const boardAt = 2210

// One absolute clock drives the seat, the view and the visitor's skeleton.
// Always sample from the unmodified desk view, including after a resize.
export function arrival(elapsed: number, aspect: number, eye: Vector3, target: Vector3, deskFov: number, reduced = false) {
    // Keep the doorway still in reduced motion, then cut straight to
    // the final view when the door finishes swinging.
    const ms = reduced ? (elapsed < doorOpenDuration ? 0 : entranceEnd) : elapsed
    const ease = (start: number, end: number) => smootherstep(ms,start,end)
    const approach = entryProgress(ms)
    const sit = ease(2450,3340)
    const slide = ease(2220,3090)
    const turn = ease(boardAt,3610)
    const settle = ease(3110,entranceEnd)
    const pivot = chair.z+chair.swivelZ
    const radius = eye.z+chair.hipOffset-pivot
    const swivel = -3.015*(ease(1160,2140)-turn)
    const hipX = chair.x+Math.sin(swivel)*radius+1.56*(1-slide)
    // Keep the near shoulder behind the bottom of the lens throughout
    // the turn, including the much wider field of view on phones.
    const tuck = ease(2440,2790)*(1-ease(2850,3130))
    const hipZ = pivot+Math.cos(swivel)*radius+8.8*(1-slide)+(doorZ+8-eye.z)*(1-approach)+.35*tuck

    // Look down into the empty seat, then let the gaze lead the knees
    // around. Release the extra pitch as the hands settle on the lap.
    const glance = ease(2070,2910)*(1-settle)
    const dip = ease(2220,3080)*(1-settle)
    const doorFov = Math.max(75,radToDeg(2*Math.atan(.5/aspect)))
    const fov = lerp(lerp(doorFov,Math.min(deskFov,88),approach),deskFov,settle)
    const startX = MathUtils.smoothstep(aspect,.54,1.15)
    const yaw = lerp(Math.atan2(-startX,20),Math.atan2(target.x-eye.x,eye.z-target.z),approach)+.437*glance
    const pitch = lerp(Math.atan2(-4,Math.hypot(startX,20)),Math.asin((target.y-eye.y)/9),approach)-(.619-.079*smootherstep(deskFov,75,129))*dip
    eye.set(
        lerp(startX,eye.x,approach)+.77*glance,
        lerp(4,eye.y,sit)+.34*Math.sin(approach*Math.PI)-.092*ease(2980,3300)*(1-settle),
        lerp(doorZ+8,eye.z,approach),
    )
    target.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
        .multiplyScalar(9).add(eye)
    return { swivel, hipX, hipZ, sit, fov, boarding: ms >= boardAt && ms < entranceEnd, done: ms >= entranceEnd }
}
