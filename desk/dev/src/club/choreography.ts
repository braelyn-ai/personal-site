import { Euler, MathUtils, Matrix4, Quaternion, Vector3, Vector4 } from 'three'
import type { Walk } from './walk'
import { stepDistance } from './path'
import { gallery, guests, type Guest } from './guests'
import { driver, entrance } from '../home/plan'

const V = Vector3
const { sin, cos, PI } = Math
const { smoothstep } = MathUtils

export type Dancer = {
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
} & ({ role: 'floor' | 'edge' | 'balcony' | 'dj' | 'visitor' | 'corner' } | Guest)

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
    // Leave at least a metre between the big steps and the next dancer,
    // clear of the stacks, rear steps and the way into the warehouse.
    for (const [x,z,yaw,style,outfit] of [
        [-20.95,33.9,.45,8,2], [20.39,34.41,-.89,10,5],
        [-36.77,55.55,.97,9,4], [36.57,56.78,-1.47,7,3],
        [-37.6,65.53,1.52,7,1], [37.76,65.77,-.74,9,6],
        [-36.55,87.89,1.22,10,7], [36.34,87.23,-1.68,8,0],
    ]) people.push({
        x,z,yaw,style,outfit, role:'edge', size:.925+random()*.046, breadth:.91+random()*.085,
        phase:random()*16, energy:1.45+random()*.14, tint:random(),
    })
    for (const person of guests) people.push({...person})
    // Keep an arm's length behind the people on the rail. The two
    // returns over the stairs have a clear sight line to the booth.
    for (const [x,z,yaw,style,outfit,energy] of [
        [-39.4,46.6,.68,3,7,1.12], [39.9,52.4,-.57,1,6,.94],
        [-40.3,58.4,.74,0,1,.91], [37.8,66.1,-.93,2,2,1.19],
        [-37.6,76.8,1.24,2,4,1.08], [-41.2,88.4,.44,5,3,.97],
        [40.7,80.8,-.83,6,0,1.15], [37.8,90.3,-1.34,4,7,1.08],
        [-38.2,110.8,1.71,1,5,1.16], [39.3,101.2,-1.42,3,4,.93],
    ]) people.push({
        x,z,yaw,style,outfit,energy, role:'balcony', size:.94+random()*.08, breadth:.9+random()*.09,
        phase:random()*16, tint:random(),
    })
    people.push({ x:-42, z:156.1, yaw:1.04, size:.966, breadth:.94, style:0, phase:0, tint:.7, energy:.22, outfit:4, role:'corner' })
    people.push({ x:-37.2, z:160.6, yaw:-2.61, size:1.045, breadth:1, style:0, phase:7, tint:.54, energy:.18, outfit:2, role:'corner' })
    people.push({ x: 0, z: 105.7, yaw: PI, size: 1.025, breadth: 1, style: 0, phase: 5, tint: .6, energy: .63, outfit: 5, role: 'dj' })
    people.push({ x: 0, z: 0, yaw: 0, size: 1, breadth: 1, style: 2, phase: 2, tint: .7, energy: 1, outfit: 1, role: 'visitor' })
    return people
}

// Each dancer comes back to a favourite move. A rocker will occasionally
// shuffle, a stomper will join a hands-up response, and the back row gets
// a breather between bursts of footwork. Never change steps in mid-air.
const phrases = [
    [0,1,6,2,0,5], [1,2,11,5,6,3], [2,3,4,2,5,12], [3,2,5,3,11,4],
    [4,12,3,4,5,2], [5,4,1,5,2,11], [6,5,0,1,6,12],
    [7,10,8,7,9,12], [8,7,9,8,10,5], [9,8,10,9,12,7], [10,9,7,10,4,8],
]

export function phrase(dancer: Dancer, beats: number) {
    const { role, phase, style, tint } = dancer
    if (role !== 'floor' && role !== 'edge' && role !== 'balcony') return { from: style, to: style, mix: 0 }
    const pattern = phrases[style]
    const length = (role==='edge' ? 8 : 12) + 4*(Math.floor(phase*7)%4)
    const count = beats + 4*Math.floor(tint*length/4)
    const index = Math.floor(count/length)
    const k = index*(tint>.5 ? 1 : -1)
    const mod = (i: number) => pattern[(i%pattern.length + pattern.length)%pattern.length]
    return {
        from: mod(k), to: mod(k+(tint>.5 ? 1 : -1)),
        mix: smoothstep(count-index*length,length-2,length),
    }
}

// Each travelling foot has its own landing marks two beats apart. A new
// phrase changes the path through the air, never a planted footprint.
function landing(out: Vector3, phase: number, beat: number, s: number) {
    const angle = PI*.25*beat+phase
    const x = 1.21*sin(angle)+.28*sin(angle*.5+phase)
    const z = .72*cos(angle)+.27*sin(angle*1.5)
    return out.set(s*(1.12+.19*sin(angle*2+s))+x,.85,z)
}

// The pose texture contains affine matrices in three RGBA texels per bone.
// Each transforms a rest-space point directly, including its pivot offset.
export const joints = ['hips', 'spine', 'head',
    'thighL', 'shinL', 'bootL', 'armL', 'forearmL', 'handL',
    'thighR', 'shinR', 'bootR', 'armR', 'forearmR', 'handR']

const pelvis = new V(0,7.36,0), waist = new V(0,8.35,0), neck = new V(0,11.72,0)
// In head space the wrist sits just ahead of the jaw. The palm presses
// the cup, with the fingers curving over the far side of the swivel.
const cupGrip = new Quaternion().setFromEuler(new Euler(2.12,.018,-.115,'YXZ'))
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
    const swing = new Quaternion(), cue = new Quaternion()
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
    function finishHand(at: number, side: number, roll: number, dx: number, dy: number, dz: number, player=false, listen=0) {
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
        q.premultiply(swing)
        if (listen) q.slerp(cue.setFromRotationMatrix(matrices[2]).multiply(cupGrip),smoothstep(listen,.28,.97))
        joint(at+5,wrist,goal,q)
    }

    // These guests are planted. Movement comes from a shift of weight,
    // a glance or a gesture while the contact points stay in the room.
    function guestPose(p: Dancer & Guest, beat: number) {
        const { activity: action, phase, lead } = p
        const overhead = p.role==='gallery', resting = p.role==='pillar' || action==='rest'
        const basin = action==='rinse' || action==='hair'
        const roll = sin(beat*(.165+.017*cos(phase))+phase)
        const breath = cos(.69*beat+phase)
        const nod = cos(PI*beat+phase*.18)
        const chat = smoothstep(sin(.53*beat+phase),-.6,.77)
        const aside = smoothstep(sin(.28*beat+phase),.5,.96)
        const idle = .09*roll+.027*breath
        const lean = overhead ? .608+.049*sin(phase)+.014*breath : resting ? -.235+.004*breath :
            basin ? (action==='hair' ? .19 : .38)+.025*roll : .051+.034*breath
        const tilt = overhead ? .16 : resting ? -.081 : .075
        // Different jacket hems need a little more room than bare elbows.
        const padding = [.51,.297,.33,.559,.329,.279,.309,.557][p.outfit]
        const contact = (gallery.height+gallery.radius)/p.size+padding
        if (overhead) {
            // Derive the hip position from the pipe, not the other way
            // around. A tall and a short guest can share the same rail.
            pivot.set(idle,contact+1.98-.99*cos(tilt)-2.68*cos(lean),
                gallery.setback-1.23-.99*sin(tilt)-2.68*sin(lean))
        } else pivot.set(.19*lead+idle,6.91+.037*breath,resting ? (p.outfit===3 ? -.153 : -.324) : basin ? -.08 : 0)
        joint(0,pelvis,pivot,q.setFromEuler(euler.set(tilt,0,0)))
        rotate(1,0,waist,lean,overhead ? 0 : (resting ? .012 : .055)*lead*roll,overhead ? 0 : .035*roll)
        const look = overhead ? lead*(.17+.89*aside) : resting ? lead*(.54-.37*aside) :
            action==='wait' ? .17*roll-.82*aside : basin ? idle : .28*aside*lead
        const down = overhead ? .47-.28*aside : action==='rinse' ? .61-.32*aside :
            action==='hair' ? -.08 : resting ? .075 : action==='wait' ? .26 : .018
        rotate(2,1,neck,down+.06*roll+nod*(basin ? .016 : .059),look+idle,.062*breath+.055*lead)

        for (let side=0;side<2;side++) {
            const { s,hip,knee,ankle,shoulder,elbow,wrist } = limbs[side]
            const at = 3+6*side, main = s===lead
            start.copy(hip).applyMatrix4(matrices[0])
            const toe = resting ? (main ? 1.77 : .21) : basin ? (main ? -.38 : .104) : main ? -.49 : .52
            goal.set(s*(main ? 1.14 : .994),.85,toe)
            reachGoal(at,hip,knee,ankle,.31*s,0,1)
            joint(at+2,ankle,goal,q.setFromEuler(euler.set(0,s*(main ? .21 : .112),0)))

            start.copy(shoulder).applyMatrix4(matrices[1])
            if (overhead) {
                // Both elbows on the top rail. Solve the lateral splay
                // for a constant upper-arm length, then turn the wrists.
                const support = action==='listen' && main ? contact-(p.outfit===7 ? .32 : .163) : contact
                const dx = Math.sqrt(Math.max(.04,shoulder.distanceToSquared(elbow)-(support-start.y)**2-(gallery.setback-start.z)**2))
                hinge.set(start.x+s*dx,support,gallery.setback)
                if (action==='listen' && main) {
                    goal.set(-.57*s,.83,.21+.06*roll)
                    aim.set(-.23*s,.91,-.32)
                } else if (action==='watch' || (main && action==='hang')) {
                    goal.set(-.91*s,.06,.58+.104*roll)
                    aim.set(-.42*s,-.57,.82+.12*breath)
                } else {
                    goal.set(-s*(.22+.13*roll),-.4+.15*breath,1)
                    aim.set(-.14*s,-.88,.5+.13*nod)
                }
                goal.setLength(elbow.distanceTo(wrist)).add(hinge)
                finishHand(at,side,s*.64,aim.x,aim.y,aim.z)
                continue
            }
            if (action==='fold' || action==='wait') {
                const level = action==='fold' ? 8.53 : 7.94
                goal.set(-s*1.08+idle,level+(main ? .38 : -.32)+.066*breath,1.33+(main ? 0 : .11))
                aim.set(-s,.24,-.35)
            } else if (action==='rinse') {
                const rub = beat*3.13+phase
                goal.set(s*(.55+.093*sin(rub)),7.93+sin(rub+s*1.7)*.116,3.54+.24*s*cos(rub))
                aim.set(-.41*s,-.31+.14*breath,1)
            } else if ((action==='hair'||action==='ear') && main) {
                goal.set(1.13*s,12.06+.39*chat,action==='hair' ? .94+.23*roll : -.48)
                aim.set(-.2*s,.92,action==='hair' ? -.28-.38*chat : .057)
            } else if (action==='hair') {
                goal.set(s*1.81,7.99,2.38)
                aim.set(-.16*s,-.24,.98)
            } else if (action==='talk' || action==='listen' && main) {
                const gesture = action==='talk' ? (main ? .53+.46*chat : .1+.52*aside) : .11+.23*aside
                goal.set(s*(1.64-.24*chat),7.51+gesture*2.83,1.27+1.09*gesture)
                aim.set(-.5*s,-.71+1.48*gesture,.83)
            } else {
                goal.set(s*(main ? 1.86 : 1.96)+idle,6.61+.074*breath,main ? .75 : .13)
                aim.set(-.18*s,-1,.16+.044*nod)
            }
            reachGoal(at+3,shoulder,elbow,wrist,.79*s,-1,-.38)
            finishHand(at,side,s*(action==='rinse' ? 1.23 : .47),aim.x,aim.y,aim.z)
        }
    }

    function pose(index: number, dancer: Dancer, beats: number, clearance = 1, dance = 1, hands = 0,
        gait?: Walk['gait'], seat = 0, driving = false, armLift = 1) {
        row = index
        if ('activity' in dancer) return guestPose(dancer,beats)
        const { energy, phase, role } = dancer
        const dj = role === 'dj', player = role === 'visitor', waiting = role === 'corner'
        const edge = role === 'edge', floor = edge || role==='floor' || role==='balcony'
        const { from, to, mix } = phrase(dancer,beats)
        const amount = (n: number) => (from===n ? 1-mix : 0)+(to===n ? mix : 0)
        const nod = amount(0)+amount(6)
        const stomp = amount(4)+amount(9), shuffle = amount(5)+amount(8), drive = amount(2)+amount(7)
        // The feet change on whole kicks. Keep the spread of the actual
        // impacts small (about 10 ms) while varying the lead leg and phrase.
        const count = beats + Math.round(phase) + (player ? 0 : .022*sin(phase*34))
        const pulse = PI*count, long = PI*(beats+phase)/4
        // A straight or swung recovery, a favourite side and a different
        // amount of weight on the backbeat. The kick itself stays put.
        const lead = sin(phase*17.64)
        const step = floor ? pulse+.17*lead*sin(2*pulse) : pulse
        const shoulder = step-.27+.26*cos(phase*2.7)+.09*sin(long)
        const armPhase = shoulder-.19+.18*lead
        const pocket = sin(.5*long+phase*3)
        const accent = (.5+.5*cos(pulse-.24))*lead
        const reply = sin(long*.5+.71)
        const dip = .5+.5*cos(2*pulse-.18)
        const spring = floor ? .24+.21*lead : .25
        const bounce = dip*(1-spring*(1-dip))
        const sway = floor ? sin(step+.33+.46*lead) : cos(step-.18)
        const strength = floor ? .84+.115*reply+.115*accent+.084*pocket : .84+.16*reply
        const push = energy*strength*(1-nod*(dj||waiting ? .38 : .18))
        const turn = push*((.18+.14*drive)*sin(step+.64)+.16*sin(long))+(floor ? .12*lead*pocket : 0)
        const lift = (edge ? .43 : .17)+(.49+.27*stomp-(dj||waiting ? .25 : .119)*nod)*push*bounce
        const lean = dj ? .28+.14*sin(long) : .064+push*((.14+.16*stomp)*bounce+.078*cos(long))
            +(floor ? .058*sin(shoulder+phase)+.1*amount(11)+.052*lead : 0)
        const beatInBar = (beats+phase)%16
        const raise = smoothstep(beatInBar,2.4,4.7)*(1-smoothstep(beatInBar,6.6,8.7))
        const sniff = smoothstep(beatInBar,5.63,6.12)*(1-smoothstep(beatInBar,6.21,6.78))
        pivot.set(dj ? .56*sin(long) : (.4+.14*shuffle)*sway*push,7.36-lift,-.17+.13*cos(step+.4))
        if (edge) {
            landing(dest,phase,count-.49,0)
            pivot.x = .27*pivot.x+.91*dest.x
            pivot.z += .83*dest.z
        }
        const idle = player ? 1-dance : 0
        const speed = idle*(1-seat)*(gait?.weight ?? 0)
        const cycle = gait?.phase ?? 0
        const stride = speed*cos(cycle)
        const shift = speed*sin(cycle)
        const breath = idle*(gait?.breath ?? 0)
        const along = gait?.forward ?? 0, across = gait?.lateral ?? 0, climb = gait?.slope ?? 0
        const length = player ? stepDistance(across,climb) : 0
        const armSwing = speed*cos(cycle-.17)*along
        // Settle over the back heel, leaving the other foot half a step
        // ahead. Extend the knees as the walking bounce dies away.
        const restWeight = (1-speed)*(1-seat)
        if (player) pivot.set(-.52*sin(PI*beats-.29)*dance+.25*shift-.08*stride*across-.091*idle*restWeight,
            7.36-lift*dance-(.21-.163*restWeight)*idle-(.195+.39*cos(cycle-.03)**2+.29*across**2+.71*Math.abs(climb))*speed-1.21*seat,
            -1.13+.19*idle+.24*seat-.08*speed*sin(2*cycle))
        if (waiting) pivot.set(.14*sin(long*.5),7.18-.14*raise,-.14)
        joint(0,pelvis,pivot,q.setFromEuler(euler.set(.038-.13*seat,turn*.6*(1-idle)-.144*stride*along-.07*shift*across,
            -.062*sway*push*(1-idle)+.046*shift)))
        if (waiting) {
            rotate(1,0,waist,.083+.26*raise+.1*sniff,.07*sin(long),-.04*raise)
            rotate(2,1,neck,.28+.56*raise-.17*sniff,.24*sin(long)*(1-raise),.15*raise)
        } else {
            // The sternum follows the knees, shoulders counter-rotate the
            // hips. Head nods hit a fraction after the shoulders.
            const roll = floor ? (.105+.08*shuffle)*push*sin(shoulder+.75)+.07*lead*pocket :
                .103*push*sin(step+.75)*(1-idle)-.052*shift
            const twist = floor ? .16*lead*sin(shoulder-.37)+.15*sin(long+.9*phase) : 0
            rotate(1,0,waist,player ? .01+lean*.19*dance+.062*speed+.013*breath+(driving ? .026 : .102)*seat : lean,
                -turn*.74*(1-idle)+.15*armSwing+twist,roll)
            const glance = floor ? .63*(smoothstep(sin(.37*long+phase),.51,.94))*lead : 0
            const lookUp = dj ? smoothstep(cos(long*.25-.84),.55,.97) : 0
            const nodPhase = floor ? 2*shoulder-.32 : 2*step-.59
            rotate(2,1,neck,lean+(.09+.16*push)*cos(nodPhase)+(dj ? .29-.76*lookUp : .013),
                .34*sin(long*.5)-.75*turn+glance,.078*sin(step+.14)*push-.36*roll)
        }
        for (let side = 0; side < 2; side++) {
            const { s, hip, knee: restKnee, ankle, shoulder, elbow, wrist } = limbs[side]
            const at = 3 + side * 6
            // One boot stays planted for the whole weight transfer. Only
            // the unloaded foot can swing, and it lands before the kick.
            const foot = smoothstep(-s*sin(pulse),.08,1)
            const weight = foot*push*(1-nod)
            const cross = .26+shuffle*(.78*sin(long)-.26)
            const stepLength = .38+shuffle*(1.04*cos(long+side)-.48*cos(step)-.38)
                +stomp*(.53-.58*s*cos(step))+drive*(.74*cos(long)-.36*s*cos(step)-.38)
            start.copy(hip).applyMatrix4(matrices[0])
            goal.set(ankle.x+s*weight*cross,ankle.y+weight*(.32+.37*stomp+.22*shuffle),stepLength*weight)
            if (edge) {
                const k = Math.floor((count+1-side)*.5)*2-1+side
                landing(goal,phase,k,s)
                landing(dest,phase,k+2,s)
                goal.lerp(dest,MathUtils.smootherstep(count-k,1.025,1.975))
                goal.x += foot*s*(.37+.66*drive-.42*shuffle)*clearance
                goal.y += foot*(.73+.39*push+.42*stomp+.25*s*lead)
                goal.z += foot*(.87*stomp-.96*shuffle+.71*sin(step+.27)+.35)
            } else if (floor) {
                goal.x += s*(.136*lead+.11*cos(phase*13))
                goal.z += s*.27*sin(phase*2.4)
            }
            let rock = 0
            if (idle) {
                // In contact the sole recedes at walking speed. During the
                // swing the boot rolls off the toe, passes under the hip
                // and reaches forward again, easing into heel strike.
                const t = (cycle/(2*PI)+(side ? 0 : .5)) % 1
                const forward = .5-2*t+2*MathUtils.smootherstep(t,.5,1)
                const ahead = forward*length*speed
                const swing = smoothstep(t,.48,.68)*(1-smoothstep(t,.71,.99))
                const toe = smoothstep(t,.31,.52)*(1-smoothstep(t,.55,.81))
                const heel = smoothstep(t,.85,.98)+1-smoothstep(t,0,.1)
                rock = speed*(.29*toe-.095*heel)*along
                const rise = (.79+.72*Math.abs(climb))*swing*speed+Math.max(1.18*rock,-.747*rock)
                // Open the stance for a sidestep. The trailing foot closes
                // the gap without crossing through the planted ankle.
                const spread = 1.04+.117*restWeight+speed*Math.max(-.2,.5*length*Math.abs(across)-.48)
                dest.set(s*spread+ahead*across,.85+rise+climb*ahead,-.77+ahead*along+(.282+.236*s)*restWeight)
                // This seat is higher than the knee. Let the heels hang
                // below the cushion instead of forcing the shins through it.
                if (seat) dest.lerp(aim.set(s*1.36,2.36,2.91+s*.36),seat)
                if (driving) dest.set(s*.922,5.881,5.452+s*.003)
                goal.lerp(dest,idle)
            }
            reachGoal(at,hip,restKnee,ankle,driving ? .316*s : .19*s+.21*turn*(1-idle)-.06*seat*s+(edge ? s*.3*foot : 0),driving ? 1 : 0,1)
            joint(at+2,ankle,goal,q.setFromEuler(euler.set((.147+.113*shuffle)*weight*(1-idle)
                +rock+(driving ? -.156 : .44*seat),s*.12+.21*weight*(1-idle)+.12*speed*across,0)))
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
                // Channels one and four. Lift over the cue switches,
                // then settle the index and thumb around the low EQ.
                const channel = MathUtils.lerp(side ? .52 : 1.12,side ? .62 : 1.185,eq)
                start.copy(shoulder).applyMatrix4(matrices[1])
                goal.set(s*(channel+.237),9.811-.041*eq+.28*eq*(1-eq)+.009*sin(step),
                    (side ? 3.32 : 3.15)+.025*sin(long)+1.64*eq)
                dest.set(1.31,12.228,0.612).applyMatrix4(matrices[2])
                goal.lerp(dest,listen)
                goal.x += .87*travel
                goal.z += .53*travel
                radial.set(s*.92,-1,-.28)
                if (listen) radial.lerp(aim.set(0.34,-0.6,0.98).transformDirection(matrices[2]),listen)
                reachGoal(at+3,shoulder,elbow,wrist,radial.x,radial.y,radial.z)
                finishHand(at,side,s*(1.25-.77*listen),-.08*s-.31*listen,
                    -.79+1.66*listen,.68+.23*eq-.92*listen,false,listen)
                continue
            }

            start.copy(shoulder).applyMatrix4(matrices[1])
            if (player) {
                if (driving) {
                    // Car coordinates in the rig's +Z forward frame. Rest
                    // the left elbow on the door pad, holding the wheel low.
                    // The other hand stays on the shifter.
                    if (s > 0) goal.set(.562019,.715630,-.212129)
                    else goal.set(-.014,.7115,-.09875)
                    goal.x -= driver.x
                    goal.y -= driver.baseY
                    goal.z -= driver.baseZ
                    goal.multiplyScalar(entrance.units)
                    if (s > 0) {
                        reachGoal(at+3,shoulder,elbow,wrist,.265135,-.875152,.404738)
                        finishHand(at,side,-2.8121,-.4368,-.1905,1,true)
                    } else {
                        reachGoal(at+3,shoulder,elbow,wrist,-.381,-1,-.732)
                        finishHand(at,side,-.19576,-.50534,-.2558,1,true)
                    }
                    continue
                }
                // Follow the visitor's shoulders and leave room for the
                // DJ between the hands even in a tall phone viewport.
                const t = PI*beats
                const sweep = sin(.25*t+s*.95)
                const pulse = s*cos(t-.15)
                const up = Math.max(hands,(.37+.55*armLift)*smoothstep(sweep,-.46,.94))
                const accent = .5+.5*sin(.5*t+s)
                const inside = (2.18+.48*hands)*smoothstep(sin(t*.125-s*1.03),.05,.98)
                const width = 1.06+1.46*clearance
                const depth = 3.46-.49*clearance
                const eye = -.62*sin(t-.29)*dance
                const y = 8.86+up*(3.52+.42*sin(long+s))+(.81*up-.48)*bounce+.22*pulse
                    +(1-armLift)*(.39*sin(t+s*.75)-.55)
                goal.set(eye+s*(width+(.16+.27*clearance)*pulse+.29*(1-up)),y,
                    depth-.64*(1-up)+.163*sin(long*2+s))
                if (idle) {
                    // The upper arm swings first, opposite the travelling
                    // boot. Let the elbow open on the backswing. Measuring
                    // both arcs from the shoulder keeps the hands from
                    // pumping up and down when the hips roll.
                    const swing = s*armSwing
                    const follow = s*speed*along*cos(cycle-.43)
                    const upper = -.073-.384*swing+.014*breath
                    const lower = .314+.043*s-.492*follow+.047*speed
                    const reachAcross = .31*across*stride
                    const out = .727+.062*s+.023*breath+.11*speed+.147*swing
                    const scale = Math.sqrt(1-((out+s*reachAcross)/4.55)**2)
                    dest.set(start.x+s*out+reachAcross,
                        start.y-scale*(2.437*cos(upper)+2.106*cos(lower)),
                        start.z+scale*(2.437*sin(upper)+2.106*sin(lower)))
                    if (seat) {
                        // Lift the forearms out and over the cargo cuffs on
                        // the way down. Rest the palms on the uneven knees.
                        dest.lerp(aim.set(1.29*s,6.735+.049*s,1.34-.18*s),seat)
                        dest.y += 3.1 * seat * (1-seat)
                        dest.x += 2.49 * s * seat * (1-seat)
                    }
                    goal.lerp(dest,idle)
                }
                // Tuck the walking elbow behind the wrist and open it out
                // gradually as the hands rise to dance.
                reachGoal(at+3,shoulder,elbow,wrist,(1.32-.97*idle)*s,-1+.74*idle,.03-1.12*idle)
                finishHand(at,side,-s*((inside-.41+.19*pulse)*dance+(1.23-1.11*seat)*idle),
                    (s*(.22-.38*accent)+.14*pulse)*dance-(.12+.18*seat)*s*idle,
                    (.47+.45*up+.15*pulse)*dance-(1-.82*seat)*idle,
                    (.56-.4*up+.19*accent)*dance+(.195-.459*s*armSwing+.785*seat)*idle,true)
                continue
            }
            const high = smoothstep(sin(long*.5+s*1.78+.38*lead),-.04,.78)*clearance
            // Some arms ride half time for a bar. Others catch an
            // offbeat with one hand while the feet keep both kicks.
            const half = smoothstep(pocket*s*lead,.13,.79)
            const stroke = cos(armPhase)*(1-half)+sin(long*2+.23*s)*half
            const leading = .5+.5*s*stroke
            const snap = leading*leading
            const arc = armPhase+s*.84+phase*.47
            // Blend wrist goals, including the overhead response, before
            // solving the elbows. Mixing bone matrices would shorten the arms.
            function gesture(out: Vector4, style: number) {
                switch (style) {
                    case 7:
                        // Swing the elbows wide, sweeping the opposite hand
                        // across the sternum before the next downbeat.
                        return out.set(1.95+clearance*(4.48*leading-2.37),
                            9.91+.87*sin(arc)+.55*leading,2.52-.82*leading+.23*pocket,.29*high)
                    case 8:
                        // Running shuffle with a tucked backswing and a high guard.
                        return out.set(2.07-.86*leading+.45*s*pocket,
                            7.77+3.49*leading+.29*sin(arc),1.71+1.6*leading,.18*high)
                    case 9:
                        // Heavy double-time pushes from high to low.
                        return out.set(1.81+1.32*clearance*cos(arc),10.59-2.04*bounce+.88*s*pocket,
                            2.67+.88*snap+.19*sin(arc),.14*high)
                    case 10:
                        // One arm extends as the other pulls the next beat down.
                        return out.set(2.5+.72*sin(arc),10.38+.96*leading,2.03+.61*sin(arc),
                            clearance*(.23+.72*leading))
                    case 11:
                        // A low pocket with one wrist held just below the chest.
                        return out.set(1.71-.62*leading,8.35+.68*s+.52*sin(arc),2.13+.47*leading,0)
                    case 12:
                        // Slower forearm circles over the faster footwork.
                        return out.set(1.41+.97*cos(long*2+s),9.33+1.37*sin(long*2+s),2.39+.72*s*reply,.36*high)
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
            const volume=Math.min(1,push*1.25) * (1-(edge ? .17 : .32)*half)
            const overhead=liftArm*volume
            const shoulderRoll=.42*push*s*sin(armPhase)+.19*lead*sin(long+arc)
            goal.set(s*(1.9+(x-1.9)*volume+.13*sin(arc))+.36*pivot.x,7.13+(y-7.13)*volume+shoulderRoll,
                1.02+(z-1.02)*volume+.22*sin(arc-.38))
            dest.set(s*(1.82+.73*sin(long+s)),14.31+.52*sin(armPhase+s),1.37+.44*sway)
            goal.lerp(dest,overhead)
            if (edge) {
                goal.x += .64*pivot.x
                // A deep forward fold carries the guard with the chest.
                // Keep the wrist in front of its own turning shoulder.
                goal.z += start.z
            }
            reachGoal(at+3,shoulder,elbow,wrist,s*1.32,-1,-.28)
            reach.subVectors(goal,hinge).normalize()
            finishHand(at,side,s*(.61+.31*sin(long+s)+.21*sin(arc-.58)),reach.x*.44-.061*s,
                reach.y-.14+.13*sin(armPhase-.41),reach.z+.36)
        }
    }
    return { data, pose }
}
