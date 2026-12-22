import { interact } from '../easterEggs'
import * as T from 'three'
import { across, coffeeTable, depth, entrance } from './plan'

const facing = -Math.PI/2
const neck = new T.Vector3(-5.021,1.194,-3.14)
const clamp = T.MathUtils.clamp
const damp = T.MathUtils.damp

export const website = {
    label: 'visit ellie.wtf',
    run() {
        interact('ellie')
        window.open('https://ellie.wtf','_blank','noopener,noreferrer')
    },
}

export function bySofa(position: T.Vector3) {
    return position.y < entrance.floor+2.6*entrance.units &&
        Math.hypot(across(position.z)-neck.x,depth(position.x)-neck.z) < 4.65
}

// The glTF has a single coordinate system. Attach the head, lids and
// fingertips at their anatomical pivots before offsetting the pose.
export function seatEllie(scene: T.Group, relaxHair: T.Matrix4) {
    const head = new T.Group(), lids = new T.Group(), eyes = new T.Group()
    head.name = 'Gaze'
    head.position.copy(neck)
    head.rotation.set(0,facing,0,'YXZ')
    lids.position.set(0,.088,.072)
    scene.add(head)
    head.add(lids)
    lids.add(eyes)
    head.attach(scene.getObjectByName('EllieHead_Solid')!)
    lids.attach(scene.getObjectByName('EllieLids_Solid')!)
    eyes.attach(scene.getObjectByName('EllieEyes_Solid')!)
    const rest = head.matrix.clone()
    // Both knuckles in each hand lie on one axis. Their tips take turns
    // reaching the key tops, with a slightly longer stroke for the middle.
    const fingers = ['RightIndex','LeftMiddle','RightMiddle','LeftIndex'].map(name => {
        const s = name.startsWith('Right') ? -1 : 1
        const joint = new T.Group()
        joint.position.set(-5.269,.734,-3.14+s*.106)
        joint.rotation.set(0,facing-s*.53,0,'YXZ')
        scene.add(joint)
        joint.attach(scene.getObjectByName('Ellie'+name+'_Solid')!)
        return { joint, travel: name.endsWith('Middle') ? .053 : .048 }
    })
    const screen = .662
    let time = 0, away = 0, ready = true, glance = Infinity
    let focus = 0, yaw = 0, pitch = screen
    let blinkIn = 2.53
    function update(eye: T.Vector3,dt: number,quiet: boolean) {
        time += dt
        const u = across(eye.z), v = depth(eye.x)
        const x = v-neck.z
        const z = neck.x-u
        const y = (eye.y-entrance.floor)/entrance.units-neck.y-.092
        const distance = Math.hypot(x,z)
        // A single acknowledgement per approach. Stepping from side to
        // side to look at the laptop doesn't start another glance.
        away = distance > 2.75 || Math.abs(y) > 1.1 ? away+dt : 0
        if (away > .55) ready = true
        // The near edge of the coffee table stops a head-on approach
        // just over two metres away. Keep the shorter reach at the sides.
        const atTable = Math.abs(v-coffeeTable.z) < coffeeTable.halfDepth &&
            Math.abs(u-coffeeTable.x) < coffeeTable.halfWidth+.18
        if (ready && (distance < 1.98 || atTable) && z > .18 && Math.abs(y) < .96) {
            ready = false
            glance = 0
            blinkIn = .205
        }
        if (z < 0 || distance > 2.46 || Math.abs(y) > 1.04) glance = Infinity
        const looking = glance >= .13 && glance < 1.06
        if (glance < 1.06 && glance+dt >= 1.06) blinkIn = .168
        glance += dt
        focus = quiet ? Number(looking) : damp(focus,Number(looking),looking ? 11 : 7.6,dt)
        const turn = clamp(Math.atan2(x,Math.max(.05,z)),-.98,.98)
        const raise = clamp(-Math.atan2(y,distance),-.413,.27)
        const read = quiet ? 0 : (1-focus)*(.022*Math.sin(time*1.14)+.011*Math.sin(time*2.85))
        const look = turn*focus+read
        const tilt = T.MathUtils.lerp(screen,raise,focus)+.54*read
        yaw = quiet ? look : damp(yaw,look,10.4,dt)
        pitch = quiet ? tilt : damp(pitch,tilt,10.5,dt)
        head.rotation.set(pitch,facing+yaw,.026*focus-.04*yaw,'YXZ')
        // Her eyes lead the turn, then drop back to the terminal.
        eyes.position.x = clamp((look-yaw)*.004+read*.018,-.00165,.00165)
        eyes.position.y = clamp((pitch-tilt)*.003-.001*(1-focus),-.0013,.0009)
        // The socket slopes forward below the upper lid.
        eyes.position.z = .00135-.62*eyes.position.y+.47*Math.abs(eyes.position.x)
        head.updateMatrix()
        relaxHair.copy(head.matrix).invert().premultiply(rest)

        blinkIn -= dt
        if(blinkIn<0) blinkIn = 3.84+1.6*Math.sin(time*.687)
        lids.scale.y = quiet ? 1 : 1-.963*Math.max(0,1-Math.abs(blinkIn-.071)/.083)
        const type = quiet ? 0 : (1-focus)*T.MathUtils.smoothstep(Math.sin(2.07*time),-.78,-.36)
        const beat = time*9.6+.58*Math.sin(time*4.22)
        for(let i=0;i<fingers.length;i++){
            const { joint, travel } = fingers[i]
            const phase = beat-i*Math.PI/2+.24*Math.sin(time*3.1+i*3.5)
            const press = Math.max(0,Math.cos(phase))**3
            joint.rotation.x = type*((travel+.028)*press-.028)
        }
    }
    head.rotation.x = pitch
    return update
}
