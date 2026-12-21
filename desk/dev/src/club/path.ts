import { MathUtils, Vector2 } from 'three'

// Floor plan in Blender world coordinates (X, Z). Inset each edge so a
// visitor can look straight down without putting the lens through a rail.
export function walkable(x: number, z: number) {
    const side = Math.abs(x)
    if (z < -2 || z > 165.5 || side > 44.8) return false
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
export function move(position: Vector2, dx: number, dz: number) {
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .5)
    for (let i = 0; i < steps; i++) {
        if (walkable(position.x + dx / steps, position.y)) position.x += dx / steps
        if (walkable(position.x, position.y + dz / steps)) position.y += dz / steps
    }
}

// Five one-unit treads around the rear rostrum. The visitor can approach
// from either aisle or from the centre of the floor.
export function podiumHeight(x: number, z: number) {
    const edge = Math.max(Math.abs(x) - 9, z - 35)
    return MathUtils.clamp(5 - edge / 1.15, 0, 5)
}

// The DJ stands at z=104.25. Around five feet away, the centre aisle
// opens into a small oval. Use the same footprint for the dance and audio.
export function frontMix(x: number, z: number) {
    const distance = Math.hypot(x*1.28,z-90)
    return 1-MathUtils.smoothstep(distance,5.25,8.5)
}

export function eyeHeight(x: number, z: number) {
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

// At full sweep the latch travels 9.1 units behind the frame. The back
// of the wooden chair ends at z=9.72, including its caster wheels.
export const doorZ = 20.25

export function entryProgress(elapsed: number) {
    // The leaf has cleared the opening before we cross the sill.
    return MathUtils.smootherstep(elapsed, 990, 3770)
}

export function deskView(aspect: number) {
    const portrait = 1 - MathUtils.smoothstep(aspect, .48, 1.17)
    const homePitch = -Math.atan2(4, Math.hypot(8, 1))
    return {
        x: 1 - .9 * portrait,
        z: 8 + 1.05 * portrait,
        yaw: Math.atan2(-1 + .48 * portrait, 8 + 1.05 * portrait),
        pitch: MathUtils.lerp(homePitch, -.355, portrait),
        fov: 75 + 33 * portrait,
        walkingFov: 75 + 11 * portrait,
    }
}

// A sharp turn at the head of the stairs is necessary to clear the rail.
// Aim at the nearest landing when starting from the side of the mezzanine.
export function routeToFloor(x: number, z: number, side = x < 0 ? -1 : 1) {
    const route = []
    // If the visitor picked the opposite flight, cross along the open
    // gallery between the two rails, clear of the back of the desk.
    if (x * side < 0) {
        route.push(new Vector2(x, 7.4))
        z = 7.4
    } else if (Math.abs(x) < 30 && z > 8) route.push(new Vector2(side * 26, 7.4))
    if (z <= 9 || Math.abs(x) < 30) route.push(new Vector2(side * 37, 7.4))
    route.push(new Vector2(side * 37, 41), new Vector2(side * 26, 43), new Vector2(0, 62))
    return route
}
