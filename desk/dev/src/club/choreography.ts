import { Euler, MathUtils, Matrix4, Quaternion, Vector3, Vector4 } from 'three'
import type { Walk } from './walk'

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
    role: 'floor' | 'dj' | 'visitor' | 'corner'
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
        const front = 1-smoothstep(Math.hypot(x*.64,100-z),11,59)
        const taste = random()
        const quiet = .355-.31*front
        const style = taste<quiet ? (taste < quiet*.53 ? 0 : 6) : 1+Math.floor((taste-quiet)/(1-quiet)*5)
        const yaw = Math.atan2(-x, 102 - z) + (random() - .5) * 1.43 + (i % 7 === 0 ? 1.7 : 0)
        people.push({
            x, z, yaw, style, role: 'floor', outfit: Math.floor(random() * 8),
            size: .93 + .136 * random(), breadth: .86 + random() * .25,
            phase: random() * 16, energy: .58 + .58*front + random()*.2, tint: random(),
        })
    }
    people.push({ x:-42, z:156.1, yaw:1.04, size:.966, breadth:.94, style:0, phase:0, tint:.7, energy:.22, outfit:4, role:'corner' })
    people.push({ x:-37.2, z:160.6, yaw:-2.61, size:1.045, breadth:1, style:0, phase:7, tint:.54, energy:.18, outfit:2, role:'corner' })
    people.push({ x: 0, z: 104.25, yaw: PI, size: 1.025, breadth: 1, style: 0, phase: 5, tint: .6, energy: .63, outfit: 5, role: 'dj' })
    people.push({ x: 0, z: 0, yaw: 0, size: 1, breadth: 1, style: 2, phase: 2, tint: .7, energy: 1, outfit: 1, role: 'visitor' })
    return people
}

// Each dancer comes back to a favourite move. A rocker will occasionally
// shuffle, a stomper will join a hands-up response, and the back row gets
// a breather between bursts of footwork. Never change steps in mid-air.
const phrases = [
    [0,1,6,2,0,5], [1,2,1,5,6,3], [2,3,4,2,5,1], [3,2,5,3,1,4],
    [4,2,3,4,5,2], [5,4,1,5,2,3], [6,5,0,1,6,2],
]

export function phrase(dancer: Dancer, beats: number) {
    const { role, phase, style, tint } = dancer
    if (role !== 'floor') return { from: style, to: style, mix: 0 }
    const pattern = phrases[style]
    const length = 12 + 4*(Math.floor(phase*7)%4)
    const count = beats + 4*Math.floor(tint*length/4)
    const index = Math.floor(count/length)
    const k = index*(tint>.5 ? 1 : -1)
    const mod = (i: number) => pattern[(i%pattern.length + pattern.length)%pattern.length]
    return {
        from: mod(k), to: mod(k+(tint>.5 ? 1 : -1)),
        mix: smoothstep(count-index*length,length-2,length),
    }
}

// The pose texture contains affine matrices in three RGBA texels per bone.
// Each transforms a rest-space point directly, including its pivot offset.
export const joints = ['hips', 'spine', 'head',
    'thighL', 'shinL', 'bootL', 'armL', 'forearmL', 'handL',
    'thighR', 'shinR', 'bootR', 'armR', 'forearmR', 'handR']

const pelvis = new V(0,7.36,0), waist = new V(0,8.35,0), neck = new V(0,11.72,0)
const palm = new V(), fingers = new V(), lateral = new V(), basis = new Matrix4()
// Local -Y runs along the fingers, local +Z towards the thumb. Unlike a
// shortest-arc rotation this frame stays continuous through a vertical arm.
function wristFrame(q: Quaternion, direction: Vector3, radial: Vector3, roll: number) {
    fingers.copy(direction).negate()
    lateral.crossVectors(fingers,radial).normalize().applyAxisAngle(direction,roll)
    palm.crossVectors(lateral,fingers)
    return q.setFromRotationMatrix(basis.makeBasis(lateral,fingers,palm))
}
const limbs = [-1,1].map(s => ({
    s, hip: new V(s*.79,7.36,0), knee: new V(s*.94,4,.2), ankle: new V(s*1.04,.85,0),
    shoulder: new V(s*1.55,11.03,0), elbow: new V(s*1.88,8.61,.12), wrist: new V(2*s,6.52,.38),
    upper: wristFrame(new Quaternion(),new V(.33*s,-2.42,.12).normalize(),new V(0,0,1),0).invert(),
    unroll: wristFrame(new Quaternion(),new V(.12*s,-2.09,.26).normalize(),new V(0,0,1),0).invert(),
}))

export function choreographer(count: number) {
    const data = new Float32Array(joints.length * count * 12)
    const matrices = joints.map(() => new Matrix4())
    const pivot = new V(), dest = new V(), start = new V(), goal = new V(), hinge = new V()
    const offset = new V(), axis = new V(), forward = new V(), rest = new V(), target = new V()
    const q = new Quaternion(), euler = new Euler()
    const radial = new V(), reach = new V(), aim = new V(), upperArm = new V()
    const first = new Vector4(), second = new Vector4()
    const swing = new Quaternion()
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
    function finishHand(at: number, side: number, roll: number, dx: number, dy: number, dz: number, player=false) {
        const { s,shoulder,elbow,wrist,upper,unroll } = limbs[side]
        reach.subVectors(goal,hinge).normalize()
        // Share the bend plane between both links. A world-space up
        // vector would flip the wrist when a forearm swings past it.
        upperArm.subVectors(hinge,start).normalize()
        if (player) radial.set(-s,.04,.05)
        else {
            wristFrame(q,upperArm,reach,0)
            joint(at+3,shoulder,start,q.multiply(upper))
            radial.copy(upperArm).negate()
        }
        wristFrame(q,reach,radial,roll)
        swing.copy(q).multiply(unroll)
        joint(at+4,elbow,hinge,swing)
        aim.set(dx,dy,dz).normalize()
        if (player) aim.lerp(reach,.24).normalize()
        swing.setFromUnitVectors(reach,aim)
        joint(at+5,wrist,goal,q.premultiply(swing))
    }

    function pose(index: number, dancer: Dancer, beats: number, clearance = 1, dance = 1, hands = 0,
        gait?: Walk['gait']) {
        row = index
        const { energy, phase, role } = dancer
        const dj = role === 'dj', player = role === 'visitor', waiting = role === 'corner'
        const { from, to, mix } = phrase(dancer,beats)
        const amount = (n: number) => (from===n ? 1-mix : 0)+(to===n ? mix : 0)
        const nod = amount(0)+amount(6)
        const stomp = amount(4), shuffle = amount(5), drive = amount(2)
        // The feet change on whole kicks. Keep the spread of the actual
        // impacts small (about 10 ms) while varying the lead leg and phrase.
        const count = beats + Math.round(phase) + (player ? 0 : .022*sin(phase*34))
        const step = PI*count, long = PI*(beats+phase)/4
        const reply = sin(long*.5+.71)
        const dip = .5+.5*cos(2*step-.18)
        const bounce = dip*(.75+.25*dip)
        const sway = cos(step-.18)
        const push = energy*(.84+.16*reply)*(1-nod*(dj||waiting ? .38 : .18))
        const turn = push*((.18+.14*drive)*sin(step+.64)+.16*sin(long))
        const lift = .17+(.49+.27*stomp-(dj||waiting ? .25 : .119)*nod)*push*bounce
        const lean = dj ? .28+.14*sin(long) : .064+push*((.14+.16*stomp)*bounce+.078*cos(long))
        const beatInBar = (beats+phase)%16
        const raise = smoothstep(beatInBar,2.4,4.7)*(1-smoothstep(beatInBar,6.6,8.7))
        const sniff = smoothstep(beatInBar,5.63,6.12)*(1-smoothstep(beatInBar,6.21,6.78))
        pivot.set(dj ? .56*sin(long) : (.4+.14*shuffle)*sway*push,7.36-lift,-.17+.13*cos(step+.4))
        const idle = player ? 1-dance : 0
        const speed = idle*(gait?.weight ?? 0)
        const stride = speed*cos(gait?.phase ?? 0)
        const shift = speed*sin(gait?.phase ?? 0)
        const breath = idle*(gait?.breath ?? 0)
        const armSwing = stride*(gait?.forward ?? 0)
        if (player) pivot.set(-.52*sin(PI*beats-.29)*dance+.15*shift,
            7.36-lift*dance-.21*idle-.32*Math.abs(stride)-.12*speed,-1.13+.19*idle)
        if (waiting) pivot.set(.14*sin(long*.5),7.18-.14*raise,-.14)
        joint(0,pelvis,pivot,q.setFromEuler(euler.set(.038,turn*.6*(1-idle)-.13*armSwing,
            -.062*sway*push*(1-idle)+.023*shift)))
        if (waiting) {
            rotate(1,0,waist,.083+.26*raise+.1*sniff,.07*sin(long),-.04*raise)
            rotate(2,1,neck,.28+.56*raise-.17*sniff,.24*sin(long)*(1-raise),.15*raise)
        } else {
            // The sternum follows the knees, shoulders counter-rotate the
            // hips. Head nods hit a fraction after the shoulders.
            rotate(1,0,waist,player ? .01+lean*.19*dance+.053*speed+.013*breath : lean,
                -turn*.74*(1-idle)+.18*armSwing,(.103+.077*shuffle)*push*sin(step+.75)*(1-idle)-.04*shift)
            rotate(2,1,neck,lean+(.09+.16*push)*cos(2*step-.59)+(dj ? .46 : .013),
                .39*sin(long*.5)-turn,.078*sin(step+.14)*push)
        }
        for (let side = 0; side < 2; side++) {
            const { s, hip, knee: restKnee, ankle, shoulder, elbow, wrist } = limbs[side]
            const at = 3 + side * 6
            // One boot stays planted for the whole weight transfer. Only
            // the unloaded foot can swing, and it lands before the kick.
            const foot = smoothstep(-s*sin(step),.08,1)
            const weight = foot*push*(1-nod)
            const cross = .26+shuffle*(.78*sin(long)-.26)
            const stepLength = .38+shuffle*(1.04*cos(long+side)-.48*cos(step)-.38)
                +stomp*(.53-.58*s*cos(step))+drive*(.74*cos(long)-.36*s*cos(step)-.38)
            start.copy(hip).applyMatrix4(matrices[0])
            goal.set(ankle.x+s*weight*cross,ankle.y+weight*(.32+.37*stomp+.22*shuffle),stepLength*weight)
            if (idle) {
                const travel = 2.08*s*stride
                const climb = gait?.slope ?? 0
                const rise = Math.max(0,-s*shift)
                // Shorten the stride on a flight. Lift the unloaded boot
                // above the next tread before shifting the body's weight.
                const ahead = travel*(1-.56*Math.abs(climb))
                dest.set(ankle.x+.76*s*stride*(gait?.lateral ?? 0),
                    ankle.y+(.58+.61*Math.abs(climb))*rise+climb*ahead,
                    -.74+ahead*(gait?.forward ?? 0))
                goal.lerp(dest,idle)
            }
            reachGoal(at,hip,restKnee,ankle,.19*s+.21*turn*(1-idle),0,1)
            joint(at+2,ankle,goal,q.setFromEuler(euler.set((.147+.113*shuffle)*weight*(1-idle)
                +.17*Math.max(0,-s*shift),s*.12+.21*weight*(1-idle),0)))
            if (waiting) {
                start.copy(shoulder).applyMatrix4(matrices[1])
                if (side===0) {
                    // The wrist follows the face. The tip of the key
                    // moves with it even when the head tips forward.
                    aim.set(.37,.54,-.54).normalize()
                    dest.set(-.1,12.377,1.215).applyMatrix4(matrices[2])
                    dest.addScaledVector(aim,-1.19)
                    goal.set(-1.65,8.83+.09*sin(long),2.02).lerp(dest,raise)
                    reachGoal(at+3,shoulder,elbow,wrist,-1,-1,.46)
                    finishHand(at,side,-.16,.52-.15*raise,.14+.4*raise,.65-1.19*raise)
                } else {
                    goal.set(1.45-.77*raise,8.67+.36*raise,1.97+.54*raise)
                    reachGoal(at+3,shoulder,elbow,wrist,1,-1,0)
                    finishHand(at,side,.58,-.59,.18,.54)
                }
                continue
            }

            if (dj) {
                // Hands move between the faders and the last row of EQs.
                // Follow the head when cueing, while the other hand mixes.
                const listen = side ? smoothstep(sin(long*.36), .12, .64) : 0
                const eq = smoothstep(sin(long*.48+s*1.7),-.54,.55)
                const travel = 4*listen*(1-listen)
                const channel = .59*(2+smoothstep(sin(long*.63+s),-.61,.78))
                start.copy(shoulder).applyMatrix4(matrices[1])
                goal.set(s*(channel+.19),9.63+.14*eq+.03*sin(step),1.96+.22*sin(long)+1.28*eq)
                dest.set(1.43,11.93,.19).applyMatrix4(matrices[2])
                goal.lerp(dest,listen)
                goal.x += .87*travel
                goal.z += .53*travel
                reachGoal(at+3,shoulder,elbow,wrist,s*.92,-1,-.28)
                finishHand(at,side,s*(1.25-.77*listen),-.08*s-.31*listen,
                    -.79+1.66*listen,.68+.23*eq-.92*listen)
                continue
            }

            start.copy(shoulder).applyMatrix4(matrices[1])
            if (player) {
                // Follow the visitor's shoulders and leave room for the
                // DJ between the hands even in a tall phone viewport.
                const t = PI*beats
                const sweep = sin(.25*t+s*.95)
                const pulse = s*cos(t-.15)
                const up = Math.max(hands,.92*smoothstep(sweep,-.46,.94))
                const accent = .5+.5*sin(.5*t+s)
                const inside = (2.18+.48*hands)*smoothstep(sin(t*.125-s*1.03),.05,.98)
                const width = 1.06+1.46*clearance
                const depth = 3.46-.49*clearance
                const eye = -.62*sin(t-.29)*dance
                const y = 8.86+up*(3.52+.42*sin(long+s))+(.81*up-.48)*bounce+.22*pulse
                goal.set(eye+s*(width+(.16+.27*clearance)*pulse+.29*(1-up)),y,
                    depth-.64*(1-up)+.163*sin(long*2+s))
                if (idle) {
                    // Soft elbows, wrists just ahead of the thighs. The
                    // trailing arm swings opposite the travelling boot.
                    dest.set(s*(2.36+.14*speed+.04*breath),6.61+.28*speed+.24*Math.abs(armSwing)
                        +.051*breath,.51-s*1.51*armSwing+.09*breath)
                    goal.lerp(dest,idle)
                }
                reachGoal(at+3,shoulder,elbow,wrist,1.32*s,-1,.03)
                finishHand(at,side,-s*((inside-.41+.19*pulse)*dance+1.23*idle),
                    (s*(.22-.38*accent)+.14*pulse)*dance-.12*s*idle,
                    (.47+.45*up+.15*pulse)*dance-idle,
                    (.56-.4*up+.19*accent)*dance+(.3-.27*s*armSwing)*idle,true)
                continue
            }
            const high = smoothstep(sin(long*.5+s*1.78),-.04,.78)*clearance
            const leading = .5+.5*s*cos(step-.1)
            const snap = leading*leading
            // Blend wrist goals, including the overhead response, before
            // solving the elbows. Mixing bone matrices would shorten the arms.
            function gesture(out: Vector4, style: number) {
                switch (style) {
                    case 0:
                        // Planted nod, weight rolling from hip to hip.
                        return side ? out.set(2.03,7.36+.45*sway,.91+.42*sin(long),0) :
                            out.set(1.43+.33*sway,8.94+.37*sin(step-.46),1.81+.24*bounce,0)
                    case 6:
                        return out.set(1.38+.31*sin(long),9.47+.47*sin(long+s)+.48*leading,1.98+.43*s*sway,0)
                    case 2:
                        // Two-step. Pump opposite the loaded leg, then send
                        // one arm up for the response in the second eight.
                        return out.set(1.26+.54*leading,9.03+1.47*snap-.38*bounce,2.19+.91*leading,
                            .87*high*smoothstep(reply,-.53,.39))
                    case 4:
                        // Downward chest accent, a cross-body drive and recoil.
                        return out.set(1.72-1.13*snap,10.36-1.86*bounce+.28*sin(long),2.19+1.25*snap,.39*high)
                    case 5:
                        return out.set(1.94+.86*s*sin(step-.61),8.78+1.45*leading+.47*sin(long),2.19+.93*(1-leading),.48*high)
                    case 3:
                        return out.set(1.49+.76*sin(long+s),10.64+.62*sway,2.34+.42*leading,(.37+.63*high)*clearance)
                    default:
                        return out.set(1.8+.41*sin(long),8.5+.76*s*sway,1.66+.78*leading,.22*high)
                }
            }
            gesture(first,from)
            if (mix>0) first.lerp(gesture(second,to),mix)
            const { x, y, z, w:liftArm } = first
            const volume=Math.min(1,push*1.25)
            const overhead=liftArm*volume
            const shoulderRoll=.42*push*s*sin(step-.23)
            goal.set(s*(1.9+(x-1.9)*volume)+.36*pivot.x,7.13+(y-7.13)*volume+shoulderRoll,
                1.02+(z-1.02)*volume)
            dest.set(s*(1.82+.73*sin(long+s)),14.31+.52*sin(step+s),1.37+.44*sway)
            goal.lerp(dest,overhead)
            reachGoal(at+3,shoulder,elbow,wrist,s*1.32,-1,-.28)
            reach.subVectors(goal,hinge).normalize()
            finishHand(at,side,s*(.61+.31*sin(long+s)),reach.x*.44-.061*s,
                reach.y-.14+.13*sin(step),reach.z+.36)
        }
    }
    return { data, pose }
}
