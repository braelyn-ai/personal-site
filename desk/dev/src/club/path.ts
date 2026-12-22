import { MathUtils, Vector2, type Vector3 } from 'three'
import { occupied } from './guests'
import { entrance, onGallery, warehouseFloor, warehouseWalk } from '../home/plan'

// Floor plan in Blender world coordinates (X, Z). Inset each edge so a
// visitor can look straight down without putting the lens through a rail.
export function walkable(x: number, z: number, homeReady = true, upper = false) {
    if (x < -44.8) return warehouseWalk(x, z, homeReady, upper)
    const side = Math.abs(x)
    if (z < -2 || z > 165.5 || side > 44.8 || occupied(x,z)) return false
    // Both side aisles continue behind the stacks. Pass either end of
    // the privacy screen, keeping out of the basins, pipes and cubicles.
    if (z > 95) {
        if (z < 121.8) return side > 37.4
        if (z < 128.2 && side < 15) return false
        if (z > 129.6 && z < 134 && side > 28) return false
        if (z > 151 && side < 24) {
            if (z > 160 || (x>0 && x<11)) return false
            const cubicle = side % 11
            if (cubicle < 2.55 || cubicle > 8.45) return false
        }
        if (x < -34 && z > 151) return false
        return true
    }
    // At arm's length from the controls, the front row can reach up and
    // turn sideways without putting a hand through the lip of the booth.
    if (z > 92.4 + 2.6*MathUtils.smoothstep(side,4.4,11)) return false
    if (z < 5.2 && side < 8.6) return false // desk
    if (z < 9 && side < 43) return true
    if (side > 31.4 && side < 42.6 && z >= 8 && z <= 39) return true
    if (side < 28.5 && z < 22.3) return true
    if (z < 39 && !(side < 28 && z > 25.5)) return false
    if (Math.abs(side - 33) < 3.3 && [48, 72, 96].some(p => Math.abs(z - p) < 3.7)) return false
    return true
}

// The Vector2's y component is world Z. Resolve axes separately to slide along
// rails, and substep long frames so the camera never crosses a narrow barrier.
export function move(position: Vector2, dx: number, dz: number, homeReady = true, upper = false) {
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .5)
    for (let i = 0; i < steps; i++) {
        if (walkable(position.x + dx / steps, position.y, homeReady, upper)) position.x += dx / steps
        if (walkable(position.x, position.y + dz / steps, homeReady, upper)) position.y += dz / steps
        upper = onGallery(position.x, position.y, upper)
    }
    return upper
}

// Five one-unit treads around the rear rostrum. The visitor can approach
// from either aisle or from the centre of the floor.
export function podiumHeight(x: number, z: number) {
    const edge = Math.max(Math.abs(x) - 9, z - 35)
    return MathUtils.clamp(5 - edge / 1.15, 0, 5)
}

// The DJ stands at z=105.7. Keep the unfiltered feed in the sweet spot.
export function frontMix(x: number, z: number) {
    const distance = Math.hypot(x*1.28,z-90)
    return 1-MathUtils.smoothstep(distance,5.25,8.5)
}

// Carry the hands-up response a few more rows down the centre aisle.
// Stepping back into the crowd still brings back the sound of the room.
export function frontDance(x: number, z: number) {
    return Math.hypot(x*1.28, Math.max(0,77-z,z-90)) <= 5.25
}

export function eyeHeight(x: number, z: number, upper = false) {
    if (x < entrance.x) return -14 + entrance.units * warehouseFloor(x,z,upper)
    if (Math.abs(x) < 30) return z < 24 ? 4 : -14 + podiumHeight(x, z)
    return 4 - 18 * MathUtils.clamp((z - 10) / 28, 0, 1)
}

export function routeToPodium(x: number, z: number) {
    const route = []
    // Cross the row of supports through an opening, not through a column.
    if (Math.abs(x) >= 28) {
        const lane = z < 48 ? 41 : z < 72 ? 59 : 83
        route.push(new Vector2(x, lane), new Vector2(Math.sign(x) * 26, lane))
    }
    if (z > 42) route.push(new Vector2(0, 43))
    route.push(new Vector2(0, 31))
    return route
}

export type PassageSide = 'warehouse' | 'club'

// Only the lit frame and the space between the jambs count as a tap.
// Check the angle against both the club entrance and the door back.
export function passageTarget(eye: Vector3, direction: Vector3): PassageSide | undefined {
    const inward = direction.x < 0
    const { x, z } = eye
    if (eye.y > -11 || Math.abs(direction.x) < .1) return
    if (inward) {
        if (x > 5 || x < -72 || z < 40 || z > 95) return
    } else {
        if (x > -49 || x < -105 || Math.abs(z-79) > (x < -83 ? 15 : 5)) return
    }
    const wall = inward ? x > -48 ? -49 : -73 : x < -74 ? -74 : -48
    const t = (wall-x)/direction.x
    const y = eye.y + t*direction.y
    if (y < -27 || y > -8.57 || Math.abs(z+t*direction.z-79) > 5.2) return
    return inward ? 'warehouse' : 'club'
}

export function routeThroughPassage(x: number, z: number, side: PassageSide) {
    const route = []
    if (side === 'warehouse') {
        // Clear the supports before lining up with the narrow corridor.
        if (x > -29.7) route.push(new Vector2(-28,79))
        else if (x > -36.3) route.push(new Vector2(-38,z))
        if (x >= -44.8) route.push(new Vector2(-43,79))
        if (x > -68) route.push(new Vector2(-68,79))
        route.push(new Vector2(-83,79))
    } else {
        if (x < -83) route.push(new Vector2(-83,79))
        if (x <= -76.32) route.push(new Vector2(-77,79))
        route.push(new Vector2(-40,79))
    }
    return route
}

// At full sweep the latch travels 9.1 units behind the frame.
export const doorZ = 20.25

export function entryProgress(elapsed: number) {
    // The leaf has cleared the opening before we cross the sill.
    return MathUtils.smootherstep(elapsed, 990, 3770)
}

// The wooden chair sits at (.5, -5, 6), with the cushion at y = -4.
// Include approaches from the sides but leave the path along the rail open.
export const chair = { x: .5, z: 6, arc: MathUtils.degToRad(80) }

// Keep the bottom edge of the lens in front of the neck as the head
// turns. Distances are measured from the eyes to the posed collar in
// scene units, with a little room for breathing.
export function seatedPitch(yaw: number, fov: number, drop: number, behind: number) {
    return Math.atan2(-drop, .55-behind*Math.cos(yaw)) + MathUtils.degToRad(fov/2)
}

export function stepDistance(lateral: number, slope: number) {
    return 5.84 * (1-.39*Math.abs(lateral)) * (1-.68*Math.abs(slope))
}

export function nearChair(x: number, z: number) {
    return z < 11.3 && Math.hypot(Math.max(0, Math.abs(x-chair.x)-1.9), Math.max(0,z-chair.z-1.6)) < 3.7
}

export function deskView(aspect: number) {
    // Keep the keyboard and paper in reach at the front of the desk.
    // A tall viewport needs a wider vertical lens to fit both edges.
    // Only the viewport changes this view, never the angle of a glance.
    const portrait = 1 - MathUtils.smoothstep(aspect,.48,1.56)
    const width = 1.184-.084*portrait
    const fov = MathUtils.clamp(MathUtils.radToDeg(2*Math.atan(width/aspect)),75,143)
    return {
        x: chair.x, y: 3.04, z: chair.z-.46+.56*portrait,
        yaw: -.087,
        pitch: -.403-.037*portrait,
        fov,
        walkingFov: 75 + 11 * portrait,
    }
}

// A sharp turn at the head of the stairs is necessary to clear the rail.
// Aim at the nearest landing when starting from the side of the mezzanine.
export function routeToFloor(x: number, z: number, side = x < 0 ? -1 : 1) {
    const route = []
    // Cross behind the backrest before lining up with the opposite stairs.
    if (x * side < 0 && Math.abs(x) >= 28) {
        route.push(new Vector2(x, 7.4),new Vector2(Math.sign(x)*26, 7.4))
        x = Math.sign(x)*26
        z = 7.4
    }
    if (Math.abs(x)<28 && (x*side < 5 || z > 8)) {
        if (z < 11.8 && x*side < 5) route.push(new Vector2(x, 12))
        route.push(new Vector2(17*side, 12), new Vector2(side*26, 7.4))
    }
    if (z <= 9 || Math.abs(x) < 30) route.push(new Vector2(side * 37, 7.4))
    route.push(new Vector2(side * 37, 41), new Vector2(side * 26, 43), new Vector2(0, 62))
    return route
}
