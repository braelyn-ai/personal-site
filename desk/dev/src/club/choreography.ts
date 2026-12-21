import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'

const V = Vector3
const { sin, cos, PI } = Math
const { smoothstep } = MathUtils

export interface Dancer {
    x: number
    z: number
    yaw: number
    size: number
    breadth: number
    outfit: number
    phase: number
    energy: number
    style: number
    tint: number
    role: 'floor' | 'dj' | 'visitor'
}

export function crowdLayout(): Dancer[] {
    let seed = 1989
    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
    }
    const people: Dancer[] = []
    // Stagger the gaps in the crowd. Keep the landings, perimeter and a
    // sightline from the foot of the stairs to the mixer clear.
    for (let i = 0; i < 5000 && people.length < 88; i++) {
        const x = (random() - .5) * 55
        const z = 42 + random() * 48
        if (z < 46 && Math.abs(x) < 14 || z > 58 && Math.abs(x) < 3.4) continue
        if (people.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 4.65 ** 2)) continue
        const style = Math.floor(random() * 7)
        const yaw = Math.atan2(-x, 102 - z) + (random() - .5) * 1.48 + (i % 7 === 0 ? 1.7 : 0)
        people.push({
            x, z, yaw, style, role: 'floor', outfit: Math.floor(random() * 8),
            size: .93 + .136 * random(), breadth: .86 + random() * .25,
            phase: random() * 16, energy: .55 + random() * .51, tint: random(),
        })
    }
    people.push({ x: 0, z: 104.25, yaw: PI, size: 1.025, breadth: 1, style: 0, phase: 5, tint: .6, energy: .63, outfit: 5, role: 'dj' })
    people.push({ x: 0, z: 0, yaw: 0, size: 1, breadth: 1, style: 2, phase: 2, tint: .7, energy: 1, outfit: 1, role: 'visitor' })
    return people
}

// The pose texture contains affine matrices in three RGBA texels per bone.
// Each transforms a rest-space point directly, including its pivot offset.
export const joints = ['hips', 'spine', 'head',
    'thighL', 'shinL', 'bootL', 'armL', 'forearmL', 'handL',
    'thighR', 'shinR', 'bootR', 'armR', 'forearmR', 'handR']

const pelvis = new V(0,7.36,0), waist = new V(0,8.35,0), neck = new V(0,11.72,0)
const limbs = [-1,1].map(s => ({
    s, hip: new V(s*.79,7.36,0), knee: new V(s*.94,4,.2), ankle: new V(s*1.04,.85,0),
    shoulder: new V(s*1.55,11.03,0), elbow: new V(s*1.88,8.61,.12), wrist: new V(2*s,6.52,.38),
}))

export function choreographer(count: number) {
    const data = new Float32Array(joints.length * count * 12)
    const matrices = joints.map(() => new Matrix4())
    const pivot = new V(), dest = new V(), start = new V(), goal = new V(), hinge = new V()
    const offset = new V(), axis = new V(), forward = new V(), rest = new V(), target = new V()
    const q = new Quaternion(), euler = new Euler()
    let row = 0
    function joint(index: number, anchor: Vector3, to: Vector3, orientation: Quaternion) {
        const matrix = matrices[index].makeRotationFromQuaternion(orientation)
        offset.copy(anchor).applyQuaternion(orientation).negate().add(to)
        matrix.setPosition(offset)
        const m = matrix.elements
        const base = (row * joints.length + index) * 12
        for (let i = 0; i < 3; i++) {
            const j = base + 4*i
            data[j] = m[i]
            data[j+1] = m[i+4]
            data[j+2] = m[i+8]
            data[j+3] = m[i+12]
        }
    }
    function rotate(index: number, parent: number, point: Vector3, x: number, y: number, z: number) {
        dest.copy(point).applyMatrix4(matrices[parent])
        joint(index, point, dest, q.setFromEuler(euler.set(x,y,z,'YXZ')))
    }
    function segment(index: number, a: Vector3, b: Vector3, from: Vector3, to: Vector3) {
        rest.subVectors(b,a).normalize()
        target.subVectors(to,from).normalize()
        joint(index, a, from, q.setFromUnitVectors(rest,target))
    }
    // Two links between start and goal. The pole keeps each elbow/knee
    // bending in the same direction even as the torso twists.
    function reachGoal(at: number, a: Vector3, b: Vector3, c: Vector3, x: number, y: number, z: number) {
        axis.subVectors(goal,start)
        const upper = a.distanceTo(b), lower = b.distanceTo(c)
        const length = MathUtils.clamp(axis.length(),Math.abs(upper-lower)+.001,upper+lower-.001)
        axis.normalize()
        goal.copy(start).addScaledVector(axis,length)
        forward.set(x,y,z).addScaledVector(axis,-forward.dot(axis)).normalize()
        const along = (upper*upper-lower*lower+length*length)/(2*length)
        hinge.copy(start).addScaledVector(axis,along).addScaledVector(forward,Math.sqrt(Math.max(0,upper*upper-along*along)))
        segment(at,a,b,start,hinge)
        segment(at+1,b,c,hinge,goal)
    }

    function pose(index: number, dancer: Dancer, beats: number, clearance = 1, dance = 1, hands = 0) {
        row = index
        const { style, energy, phase, role } = dancer
        const dj = role === 'dj', player = role === 'visitor'
        const step = PI * (beats + Math.round(phase) + .108 * sin(phase*34))
        const long = PI * (beats + phase) / 4
        const bounce = .5 + .5 * cos(2 * step - .5)
        const sway = sin(step - .23)
        const push = energy * (.81 + .19 * sin(long * .5))
        const turn = push * (.18 * sin(step + .64) + .18 * sin(long))
        const lift = .15 + (style === 4 ? .71 : .46) * push * bounce
        pivot.set((dj ? .56 * sin(long) : .39 * sway * push),7.36-lift,-.17 + .13 * cos(step+.4))
        if (player) pivot.set(-.42*sin(PI*beats-.29)*dance,7.36-lift*dance,-.68)
        joint(0,pelvis,pivot,q.setFromEuler(euler.set(.038,turn*.6,-.062*sway*push)))
        const lean = dj ? .28+.14*sin(long) : .055 + push * (.11 * bounce + .074*cos(long))
        rotate(1,0,waist,lean,-turn*.7,.114 * push * sin(step+.75))
        rotate(2,1,neck,lean + .128*push*sin(2*step-.48) + (dj ? .46 : .013),
            .4*sin(long*.4) - turn, .07*sin(step + .14)*push)
        for (let side = 0; side < 2; side++) {
            const { s, hip, knee: restKnee, ankle, shoulder, elbow, wrist } = limbs[side]
            const at = 3 + side * 6
            // Solve the bent knee between the swaying pelvis and a planted
            // boot. Only the unloaded foot steps, returning on the next beat.
            const foot = smoothstep(-s*sway, .06, 1)
            const weight = foot * push
            start.copy(hip).applyMatrix4(matrices[0])
            goal.set(ankle.x + s*weight*.31, ankle.y+.28*weight, .57*weight*cos(long+side))
            reachGoal(at,hip,restKnee,ankle,.19*s,0,1)
            joint(at+2,ankle,goal,q.setFromEuler(euler.set(.11*weight,s*.12+.14*weight,0)))

            if (dj) {
                // Hands move between the faders and the last row of EQs.
                // Follow the head when cueing, while the other hand mixes.
                const listen = side ? smoothstep(sin(long*.36), .12, .64) : 0
                const eq = smoothstep(sin(long*.48+s*1.7),-.54,.55)
                const travel = 4*listen*(1-listen)
                const channel = .59*(2+smoothstep(sin(long*.63+s),-.61,.78))
                start.copy(shoulder).applyMatrix4(matrices[1])
                goal.set(s*(channel+.19),9.39+.14*eq+.03*sin(step),1.81+.22*sin(long)+1.38*eq)
                dest.set(1.43,11.93,.19).applyMatrix4(matrices[2])
                goal.lerp(dest,listen)
                goal.x += .87*travel
                goal.z += .53*travel
                reachGoal(at+3,shoulder,elbow,wrist,s*.92,-1,-.28)
                rotate(at+5,at+4,wrist,-.44-.17*eq-2.37*listen,s*.25*cos(long),-.13*s)
                continue
            }

            // Alternate short punches, shoulder rolls, loose arms and longer
            // overhead phrases. A different side leads every eight counts.
            const liftArm = smoothstep(sin(long*.52 + s*1.78), -.24, .61)
            const both = style === 3 ? .88 : 0
            let up = style < 3 ? liftArm : style === 5 ? .52*liftArm : both
            // Lower raised hands as the visitor squeezes past. In first
            // person the available horizontal field sets the arm spacing.
            up *= clearance
            const narrow = player ? 1-clearance : 0
            if (player) up = dance*Math.max(hands,smoothstep(sin(long+.93*s), .16, .95))
            const wave = push * sin(step + s*.63)
            const elbowBend = style === 6 ? .24 : .96+.53*push
            let swing = .08+.24*wave+.2*push + up*(1.64+.31*sin(long))
            let bend = swing + (1.-up) * (elbowBend + .34*cos(2*step+phase)) + up*(.82+.29*wave)
            let reach = .11+.05*wave+up*.4
            if (player) {
                swing = .44+up*.91+.16*wave
                bend = swing + .76 + up*(.64-.42*narrow)
                reach = .06+up*.047-.18*narrow-.085*hands
            }
            const inward = player ? narrow*.32 : 0
            rotate(at+3,1,shoulder,-swing,-turn*.7-s*inward,s*reach)
            rotate(at+4,at+3,elbow,-bend,-s*(.3+inward) - turn + .17*wave,s*(.16+.2*up))
            rotate(at+5,at+4,wrist,-bend + .16*sin(step), -s*.42 - turn,s*.16)
        }
    }
    return { data, pose }
}
