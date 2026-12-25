import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import type { Handoff } from './handoff'
import { steps } from './steps'
import type { Sidestep } from './sidestep'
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

// Sleeve radii at the elbow, in the same order as clubwear.looks.
const sleeves = [
    .51,.297,.33,.559,.329,.279,.309,.557,
    .309,.297,.33,.329,.309,.279,.297,.309,
]
export const wardrobeSize = sleeves.length
const longHair = new Set([1,7,9,14,15])

// Keep repeats well apart, including the people on the outside of the
// floor. The original seeded choice breaks ties without changing poses,
// timing or the walking space between people.
function dressFloor(people: Dancer[]) {
    const worn = Array.from({length:wardrobeSize}, () => [] as Dancer[])
    for (const p of people) {
        if (p.role==='edge' || p.role==='pillar') worn[p.outfit].push(p)
    }
    // Work in rows so a lone gap in a dense area is never filled last.
    const floor = people.filter(p=>p.role==='floor').sort((a,b)=>a.z-b.z)
    for (const p of floor) {
        let best = Infinity
        const start = p.outfit
        for (let j=0;j<wardrobeSize;j++) {
            const index = (start+j)%wardrobeSize
            const matches = worn[index]
            let cost = matches.length
            for (const other of matches) {
                const d2 = (p.x-other.x)**2+(p.z-other.z)**2
                cost += Math.max(0,23*23-d2)/36
            }
            if (cost<best) {
                p.outfit = index
                best = cost
            }
        }
        worn[p.outfit].push(p)
    }
}

// Relax tight pairs once at load time. Keep the two open aisles, the
// staggered rows and the reserved space for the travelling steps.
function makeRoom(people: Dancer[]) {
    for (let pass=0;pass<20;pass++) {
        for (let i=0;i<people.length;i++) {
            const a=people[i]
            if (a.role!=='floor') continue
            for(let j=i+1;j<people.length;j++) {
                const b=people[j], fixed=b.role==='edge'
                const x=a.x-b.x, z=a.z-b.z
                const gap=fixed ? 8.25 : 4.86+.5*(a.breadth+b.breadth)
                const d=x*x+z*z
                if (d>=gap*gap) continue
                const scale=(gap/Math.sqrt(d)-1)*(fixed ? 1 : .5)
                a.x+=x*scale
                a.z+=z*scale
                if (!fixed) {
                    b.x-=x*scale
                    b.z-=z*scale
                }
            }
            a.x=MathUtils.clamp(a.x,-27.5,27.5)
            a.z=MathUtils.clamp(a.z,42,89.9)
            if (a.z<46 && Math.abs(a.x)<14) a.z=46
            if (a.z>58 && Math.abs(a.x)<3.4) {
                if (a.z-58<3.4-Math.abs(a.x)) a.z=58
                else a.x=Math.sign(a.x)*3.4
            }
        }
    }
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
            x, z, yaw, style, role: 'floor', outfit: Math.floor(random() * wardrobeSize),
            size: .93 + .136 * random(), breadth: .86 + random() * .25,
            phase: random() * 16, energy: .58 + .58*front + random()*.2, tint: random(),
        })
    }
    // Leave at least a metre between the big steps and the next dancer,
    // clear of the stacks, rear steps and the way into the warehouse.
    for (const [x,z,yaw,style,outfit] of [
        [-20.95,33.9,.45,8,10], [20.39,34.41,-.89,10,11],
        [-36.77,55.55,.97,9,9], [36.57,56.78,-1.47,7,3],
        [-37.6,65.53,1.52,7,1], [37.76,65.77,-.74,9,6],
        [-36.55,87.89,1.22,10,14], [36.34,87.23,-1.68,8,8],
    ]) people.push({
        x,z,yaw,style,outfit, role:'edge', size:.925+random()*.046, breadth:.91+random()*.085,
        phase:random()*16, energy:1.45+random()*.14, tint:random(),
    })
    makeRoom(people)
    for (const person of guests) people.push({...person})
    dressFloor(people)
    // Keep an arm's length behind the people on the rail. The two
    // returns over the stairs have a clear sight line to the booth.
    for (const [x,z,yaw,style,outfit,energy] of [
        [-39.4,46.6,.68,3,7,1.12], [39.9,52.4,-.57,1,14,.94],
        [-40.3,58.4,.74,0,8,.91], [37.8,66.1,-.93,2,2,1.19],
        [-37.6,76.8,1.24,2,13,1.08], [-41.2,88.4,.44,5,3,.97],
        [40.7,80.8,-.83,6,12,1.15], [37.8,90.3,-1.34,4,7,1.08],
        [-38.2,110.8,1.71,1,5,1.16], [39.3,101.2,-1.42,3,11,.93],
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

export { phrase } from './steps'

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

export function choreographer(count: number, handoff?: Handoff) {
    const data = new Float32Array(joints.length * count * 12)
    const gestures = new Float32Array(4*count)
    const matrices = joints.map(() => new Matrix4())
    const pivot = new V(), dest = new V(), start = new V(), goal = new V(), hinge = new V()
    const offset = new V(), axis = new V(), forward = new V(), rest = new V(), target = new V()
    const q = new Quaternion(), euler = new Euler()
    const radial = new V(), reach = new V(), aim = new V(), upperArm = new V()
    const music = { ease:0, lift:0 }
    const sample = steps(music)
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
    function finishHand(at: number, side: number, roll: number, dx: number, dy: number, dz: number, player=false, listen=0, grip=0) {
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
        aim.set(dx,dy,dz).normalize()
        if (player) aim.lerp(reach,.24).normalize()
        if (grip && handoff) {
            // Turn the forearm with the palm. Twisting only the hand
            // would pinch the wrist at the edge of the wristband.
            wristFrame(cue,aim,handoff.normal,-s*handoff.roll)
            cue.premultiply(swing.setFromUnitVectors(aim,reach))
            q.slerp(cue,grip)
        }
        joint(at+4,elbow,hinge,swing.copy(q).multiply(unroll))
        q.premultiply(swing.setFromUnitVectors(reach,aim))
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
        const padding = sleeves[p.outfit]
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

    function dancePose(index: number, person: Dancer, beats: number, clearance: number, step?: Sidestep) {
        row = index
        const motion = sample(person,beats,clearance)
        step?.apply(motion)
        const { center, hips, chest, head, hands, boots, pitch, grip, trail } = motion
        grip.toArray(gestures,4*row)
        if (longHair.has(person.outfit)) trail.toArray(gestures,4*row+2)
        q.setFromEuler(euler.set(hips.x,hips.y,hips.z,'YXZ'))
        // Don't drag a planted boot toward the body at full extension.
        // Settle into the knees when either ankle would be out of reach.
        for (let side=0;side<2;side++) {
            const foot=boots[side]
            offset.subVectors(limbs[side].hip,pelvis).applyQuaternion(q)
            const x=center.x+offset.x-foot.x, z=center.z+offset.z-foot.z
            const top=foot.y-offset.y+Math.sqrt(Math.max(0,6.51**2-x*x-z*z))
            center.y=Math.min(center.y,top)
        }
        joint(0,pelvis,center,q)
        rotate(1,0,waist,chest.x,chest.y,chest.z)
        rotate(2,1,neck,head.x,head.y,head.z)
        for(let side=0;side<2;side++) {
            const { s,hip,knee,ankle,shoulder,elbow,wrist }=limbs[side]
            const at=3+side*6, boot=boots[side], arm=hands[side]
            start.copy(hip).applyMatrix4(matrices[0])
            goal.set(boot.x,boot.y,boot.z)
            reachGoal(at,hip,knee,ankle,s*.134+.49*boot.w+.45*hips.y,0,1)
            joint(at+2,ankle,goal,q.setFromEuler(euler.set(pitch.getComponent(side),boot.w,0,'YXZ')))

            start.copy(shoulder).applyMatrix4(matrices[1])
            goal.set(arm.x,arm.y,arm.z)
            // On the way overhead, sweep in front of the shoulder instead
            // of folding both links back on themselves in a straight line.
            const tuck=Math.max(0,6.25-goal.distanceToSquared(shoulder))
            goal.z=Math.sqrt(arm.z*arm.z+tuck*tuck/9)
            goal.applyMatrix4(matrices[1])
            // Inside the crowd hands can still go straight up, but a
            // sideways or forward stroke has to stay close to the body.
            if (person.role==='floor') {
                const radius=Math.sqrt(goal.x*goal.x+goal.z*goal.z)
                if (radius>2.32) {
                    const scale=(2.32+.67*Math.tanh((radius-2.32)/.67))/radius
                    goal.x*=scale
                    goal.z*=scale
                }
            }
            // Leave a little bend at the end of a punch. Ease into full
            // extension so the elbow won't snap straight on the recoil.
            axis.subVectors(goal,start)
            const length=axis.length()
            if (length>4) goal.copy(start).addScaledVector(axis,(4+.48*Math.tanh((length-4)/.48))/length)
            const high=smoothstep(arm.y,7.36,11.43)
            const overhead=smoothstep(arm.y,10.96,13.43)
            const space=(person.role==='edge' ? 1 : .45)*(.6+.4*clearance)
            radial.set(s*((.55+.72*high)*space+.32*overhead),-1.11+.42*high*space,
                -1.16+.42*high+.92*overhead).transformDirection(matrices[1])
            reachGoal(at+3,shoulder,elbow,wrist,radial.x,radial.y,radial.z)
            reach.subVectors(goal,hinge).normalize()
            finishHand(at,side,arm.w,reach.x-.058*s,reach.y-.17+.19*grip.getComponent(side),reach.z+.16)
        }
    }

    function pose(index: number, dancer: Dancer, beats: number, clearance = 1, dance = 1, hands = 0,
        gait?: Walk['gait'], seat = 0, driving = false, armLift = 1) {
        row = index
        if ('activity' in dancer) return guestPose(dancer,beats)
        const { energy, phase, role } = dancer
        if (role==='floor' || role==='edge' || role==='balcony') return dancePose(index,dancer,beats,clearance)
        const dj = role === 'dj', player = role === 'visitor', waiting = role === 'corner'
        const count = beats + Math.round(phase) + (player ? 0 : .022*sin(phase*34))
        const step = PI*count, long = PI*(beats+phase)/4
        const reply = sin(long*.5+.71)
        const dip = .5+.5*cos(2*step-.18)
        const bounce = dip*(1-.25*(1-dip))
        const sway = cos(step-.18)
        const push = energy*(.84+.16*reply)*(player ? 1 : .62)
        const turn = push*((player ? .32 : .18)*sin(step+.64)+.16*sin(long))
        const lift = .17+(player ? .49 : .24)*push*bounce
        const handling = dj && handoff ? handoff.weight : 0
        const lean = dj ? MathUtils.lerp(.28+.14*sin(long),handoff?.lean ?? 0,handling) : .064+push*(.14*bounce+.078*cos(long))
        const beatInBar = (beats+phase)%16
        const raise = smoothstep(beatInBar,2.4,4.7)*(1-smoothstep(beatInBar,6.6,8.7))
        const sniff = smoothstep(beatInBar,5.63,6.12)*(1-smoothstep(beatInBar,6.21,6.78))
        pivot.set(dj ? .56*sin(long) : .4*sway*push,7.36-lift,-.17+.13*cos(step+.4))
        const idle = player ? 1-dance : 0
        const speed = idle*(1-seat)*(gait?.weight ?? 0)
        const cycle = gait?.phase ?? 0
        const stride = speed*cos(cycle)
        const shift = speed*sin(cycle)
        const breath = idle*(gait?.breath ?? 0)
        const along = gait?.forward ?? 0, across = gait?.lateral ?? 0, climb = gait?.slope ?? 0
        const run = gait?.run ?? 0
        const length = player ? stepDistance(across,climb,run) : 0
        const armSwing = speed*cos(cycle-.17)*along
        // Settle over the back heel, leaving the other foot half a step
        // ahead. Extend the knees as the walking bounce dies away.
        const restWeight = (1-speed)*(1-seat)
        if (player) pivot.set(-.52*sin(PI*beats-.29)*dance+.25*shift-.08*stride*across-.091*idle*restWeight,
            7.36-lift*dance-(.21-.163*restWeight)*idle-(.195+.39*cos(cycle-.03)**2+.29*across**2+.71*Math.abs(climb))*speed-1.21*seat,
            -1.13+.19*idle+.24*seat-.08*speed*sin(2*cycle))
        if (handling) pivot.lerp(dest.set(.05*sin(long),7.16-lift*.35,.27),handling)
        if (waiting) pivot.set(.14*sin(long*.5),7.18-.14*raise,-.14)
        joint(0,pelvis,pivot,q.setFromEuler(euler.set(.038-.13*seat,turn*.6*(1-idle)-.144*stride*along-.07*shift*across,
            -.062*sway*push*(1-idle)+.046*shift)))
        if (waiting) {
            rotate(1,0,waist,.083+.26*raise+.1*sniff,.07*sin(long),-.04*raise)
            rotate(2,1,neck,.28+.56*raise-.17*sniff,.24*sin(long)*(1-raise),.15*raise)
        } else {
            // The sternum follows the knees, shoulders counter-rotate the
            // hips. Head nods hit a fraction after the shoulders.
            const roll = .103*push*sin(step+.75)*(1-idle)-.052*shift
            rotate(1,0,waist,player ? .01+lean*.19*dance+(.062+.066*run*along)*speed+.013*breath+(driving ? .026 : .102)*seat : lean,
                -turn*.74*(1-idle)+.15*armSwing,roll)
            const lookUp = dj ? smoothstep(cos(long*.25-.84),.55,.97) : 0
            const nodPhase = 2*step-.59
            const look = lean+(.09+.16*push)*cos(nodPhase)+(dj ? .29-.76*lookUp : .013)
            rotate(2,1,neck,MathUtils.lerp(look,lean+.21+.045*cos(nodPhase),handling),
                MathUtils.lerp(.34*sin(long*.5)-.75*turn,handoff?.glance ?? 0,handling),.078*sin(step+.14)*push-.36*roll)
        }
        for (let side = 0; side < 2; side++) {
            const { s, hip, knee: restKnee, ankle, shoulder, elbow, wrist } = limbs[side]
            const at = 3 + side * 6
            // One boot stays planted for the whole weight transfer. Only
            // the unloaded foot can swing, and it lands before the kick.
            const weight = player ? smoothstep(-s*sin(step),.08,1)*push : 0
            const stepLength = .74*cos(long)-.36*s*cos(step)
            start.copy(hip).applyMatrix4(matrices[0])
            goal.set(ankle.x+s*weight*.26,ankle.y+weight*.32,stepLength*weight)
            if (dj && handoff?.slide) {
                // Step the leading foot first and gather the other one
                // under the moving hips. Reverse the order on the way back.
                const t = handoff.slide/handoff.target
                const leading = s*handoff.target < 0
                const foot = smoothstep(t,leading ? 0 : .25,leading ? .75 : 1)
                goal.x += handoff.slide-handoff.target*foot
                goal.y += 1.04*foot*(1-foot)
            }
            let rock = 0
            if (idle) {
                // In contact the sole recedes at walking speed. During the
                // swing the boot rolls off the toe, passes under the hip
                // and reaches forward again, easing into heel strike.
                const t = (cycle/(2*PI)+(side ? 0 : .5)) % 1
                // Shorter ground contact leaves a brief flight phase in a
                // run. Keep the same ground speed while the boot is down.
                const contact = .5-.115*run
                const forward = contact-2*t+2*MathUtils.smootherstep(t,contact,1)
                const ahead = forward*length*speed
                const swing = smoothstep(t,contact-.02,contact+.18)*(1-smoothstep(t,.71,.99))
                const toe = smoothstep(t,contact-.19,contact+.02)*(1-smoothstep(t,.55,.81))
                const heel = smoothstep(t,.85,.98)+1-smoothstep(t,0,.1)
                rock = speed*(.29*toe-.095*heel)*along
                const rise = (.79+.57*run+.72*Math.abs(climb))*swing*speed+Math.max(1.18*rock,-.747*rock)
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
            reachGoal(at,hip,restKnee,ankle,driving ? .316*s : .19*s+.21*turn*(1-idle)-.06*seat*s,driving ? 1 : 0,1)
            joint(at+2,ankle,goal,q.setFromEuler(euler.set(.147*weight*(1-idle)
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
                const listen = side ? smoothstep(sin(long*.36), .12, .64)*(1-handling) : 0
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
                aim.set(-.08*s-.31*listen,-.79+1.66*listen,.68+.23*eq-.92*listen)
                if (handling && handoff) {
                    handoff.wrist(dest,reach,s)
                    goal.lerp(dest,handling)
                    aim.lerp(reach,handling)
                    radial.lerp(dest.set(.79*s,-.34,-1.09),handling*handoff.controls)
                }
                reachGoal(at+3,shoulder,elbow,wrist,radial.x,radial.y,radial.z)
                finishHand(at,side,s*(1.25-.77*listen),aim.x,aim.y,aim.z,false,listen,handling && handoff ? handoff.grip : 0)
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
                    const upper = -.073-(.384+.17*run)*swing-.29*run+.014*breath
                    const lower = .314+.043*s-(.492+.13*run)*follow+.047*speed+.61*run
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
        }
    }
    return { data, gestures, pose, dancePose, music }
}
