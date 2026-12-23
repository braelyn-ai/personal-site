import { MathUtils } from 'three'

// The passage is on the west wall (negative X). In the workshop we
// measure in metres, with -Z ahead as you enter, +X on the window side.
export const entrance = { x: -74, z: 79, floor: -27, units: 8 }
// Inset the walking lane for shoulders. The door frames themselves have
// 4.63 units of clearance on either side of the centreline.
export const soundLock = { clubX: -44.8, loftX: entrance.x - .29 * entrance.units, halfOpening: 4.6 }
export const across = (z: number) => (entrance.z - z) / entrance.units
export const depth = (x: number) => (x - entrance.x) / entrance.units
export const bay = { x: 2.26, z: -5.75, yaw: -.96 }
// Open end of the engine on the rolling stand in rebuild.py.
export const rebuild = { x: 7.08, y: 1.098, z: -10.47, yaw: -.60 }
// Driver and lens in the RX-7's local frame, before the lift is raised.
export const driver = { x: .369, eyeY: 1.121, eyeZ: -.447, baseY: -.33, baseZ: -.473 }
export const fridgeHinge = { x: -.989, z: -17.214 }
export const coffeeTable = { x: -6.43, z: -3.16, halfWidth: .6, halfDepth: .99 }
export const motorcycles = [
    { mesh: 'MT10', name: 'Yamaha MT-10 SP', x: 1.646, z: -11.344, yaw: -.571, left: -.935, right: 1.212 },
    { mesh: 'SuperDuke', name: 'KTM 1290 Super Duke', x: -.173, z: -11.575, yaw: -.53, left: -1.804, right: .341 },
]
// Match build_enduros(). Stagger the front wheels so that the bars clear
// one another. Each camera arc follows the outside of its own bike.
export const enduros = [
    { mesh: 'EXC500', name: 'KTM 500 EXC-F', x: 7.593, z: -2.556, yaw: -1.826, left: -1.63, right: -.41, start: -.71 },
    { mesh: 'FE501', name: 'Husqvarna FE 501s', x: 7.235, z: -3.295, yaw: -1.795, left: -3.57, right: -2.28, start: -2.66 },
].map(bike => ({ ...bike, sin: Math.sin(bike.yaw), cos: Math.cos(bike.yaw) }))
const cs = Math.cos(bay.yaw), sn = Math.sin(bay.yaw)
const standCos = Math.cos(rebuild.yaw), standSin = Math.sin(rebuild.yaw)
const landing = 3.52

// The two pocket doors never reveal the day and night scenes together.
// Progress is a function of distance, so a reversal never traps anyone.
export function passage(x: number, ready: boolean) {
    return {
        club: 1 - MathUtils.smoothstep(-x, 54, 60),
        loft: ready ? MathUtils.smoothstep(-x, 62, 70) : 0,
    }
}

// The gallery overlaps the kitchen approach. The only place the two
// paths join is at the foot of the stairs, well clear of the counter.
export function onGallery(x: number, z: number, upper: boolean) {
    const v = depth(x)
    return v <= -11.3 && v >= -12.64 && (upper || across(z) < -7.85)
}

export function warehouseFloor(x: number, z: number, upper = false) {
    if (upper) return landing
    const u = across(z), v = depth(x)
    if (u >= -7.52 || v > -5.42 || v < -12.64) return 0
    return landing * MathUtils.clamp((-v - 5.42) / 5.88, 0, 1)
}

export function warehouseWalk(x: number, z: number, ready: boolean, upper = false) {
    const u = across(z), v = depth(x)
    if (x > soundLock.loftX) return Math.abs(u) < .385 && (ready || x >= -69.6)
    if (Math.abs(u) > 9.09 || v < -17.91) return false

    // A continuous path up the floating treads, across the gallery and
    // up to (but never through) the bedroom door and glazed partition.
    if (upper) return v >= -12.64 && (u < -7.85 || u <= -4.43 && v < -11.61)
    if (u < -7.52 && v < -5.42 && v > -13.46) return u < -7.85 && v >= -12.64
    if (v <= -12.61 && v >= -13.46 && (u < -6.54 || u > -1.96)) return false
    if (v < -13.46) {
        if (u < -8.97 || u > -1.18 || v < -17.07) return false
        if (u < -7.51 && v < -16.93) return false
        // Keep the entire door swing clear, even if it is opened mid-step.
        if (Math.hypot(u-fridgeHinge.x,v-fridgeHinge.z)<1.17) return false
        if (u < -7.89 && v > -14.49) return false
        return !(u > -6.41 && u < -2.58 && v > -16.21 && v < -14.13)
    }
    const inside = (a: number, b: number, w: number, d: number) => Math.abs(u - a) < w && Math.abs(v - b) < d
    if (inside(-8.78, -3.2, .63, 1.89) || inside(-8.54, -.73, .75, .68)) return false
    if (inside(-4.81, -3.14, .83, 1.82)) return false
    if (inside(coffeeTable.x, coffeeTable.z, coffeeTable.halfWidth, coffeeTable.halfDepth)) return false
    if (inside(-7.3, -9.45, .34, 3.95)) return false
    if (inside(-6.88, -6.18, .49, .47) || inside(-6.68,-11.74,.81,.76)) return false
    if (inside(-6.57,-.64,.77,.55) || inside(-3.17,-.74,.58,.54) || inside(-2.16,-.59,.41,.42)) return false
    if (inside(8.51,-.89,1.24,.81) || inside(8.98,-3.56,.42,.48) || inside(1.37,-.55,.47,.42)) return false
    if (u>5.6 && v>-4.5) for (const bike of enduros) {
        const side = (u-bike.x)*bike.cos - (v-bike.z)*bike.sin
        const along = (u-bike.x)*bike.sin + (v-bike.z)*bike.cos
        const bars = along > .02 && along < .65
        if (Math.abs(along)<1.296 && Math.abs(side-.08)<(bars ? .59 : .403)) return false
    }
    if (inside(4.51, -.51, 2.01, .54)) return false
    if (inside(8.72,-10.31,.54,.63) || inside(7.81,-11.39,.42,.45)) return false
    if (inside(6.26, -12.5, 3.34, .86) || inside(8.97, -6.72, .68, 2.82)) return false
    if (inside(8.09, -9.60, .55, .587)) return false
    // Leave room to lean in over the block from the front and sides.
    // Keep feet clear of the two crossbars, and shoulders off the post.
    if (inside(rebuild.x, rebuild.z, 1, 1)) {
        const x = u - rebuild.x, z = v - rebuild.z
        const along = x * standSin + z * standCos
        const side = Math.abs(x * standCos - z * standSin)
        if (along > -.76 && along < .48 && side < (along > .16 ? .5 : .41)) return false
    }
    if (inside(-.32, -11.42, 1, 1.35) || inside(1.61, -11.46, 1, 1.35)) return false
    // Bring collision into the rotated footprint of the car. Leave space
    // to walk around the nose and between either wing and the lift towers.
    const side = (u - bay.x) * cs - (v - bay.z) * sn
    const b = (u - bay.x) * sn + (v - bay.z) * cs
    // Both tools sit behind their respective posts in the lift's frame.
    // Allow for the cart's end handle and the jack's sloping pump lever.
    if (Math.abs(side - 1.54) < .55 && Math.abs(b + 1.18) < .79) return false
    if (Math.abs(side + 1.57) < .73 && Math.abs(b + 1.35) < .37) return false
    const a = Math.abs(side)
    return !(a < 1.12 && Math.abs(b) < 2.46 || a < 1.95 && Math.abs(b + .12) < .53)
}
