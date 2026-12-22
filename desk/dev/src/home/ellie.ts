import * as T from 'three'
import { across, depth, entrance } from './plan'

const facing = -Math.PI/2
const neck = new T.Vector3(-5.021,1.194,-3.14)
const typing = [-1,1]
const clamp = T.MathUtils.clamp
const damp = T.MathUtils.damp

export const website = {
    label: 'visit ellie.wtf',
    run: () => { window.open('https://ellie.wtf','_blank','noopener,noreferrer') },
}

export function bySofa(position: T.Vector3) {
    return position.y < entrance.floor+2.6*entrance.units &&
        Math.hypot(across(position.z)-neck.x,depth(position.x)-neck.z) < 4.65
}

// The glTF has a single coordinate system. Attach the head, lids and
// fingertips at their anatomical pivots before offsetting the pose.
export function seatEllie(scene: T.Group, relaxHair: T.Matrix4) {
    const head = new T.Group(), lids = new T.Group()
    head.name = 'Gaze'
    head.position.copy(neck)
    head.rotation.set(0,facing,0,'YXZ')
    lids.position.set(0,.088,.072)
    scene.add(head)
    head.add(lids)
    head.attach(scene.getObjectByName('EllieHead_Solid')!)
    lids.attach(scene.getObjectByName('EllieLids_Solid')!)
    const rest = head.matrix.clone()
    const wrists = typing.map(s => {
        const joint = new T.Group()
        joint.position.set(-5.269,.722,-3.14+s*.106)
        joint.rotation.set(0,facing-s*.53,0,'YXZ')
        scene.add(joint)
        joint.attach(scene.getObjectByName(s<0?'TypeRight_Solid':'TypeLeft_Solid')!)
        return joint
    })
    let time = 0, near = false, focus = 0, yaw = 0, pitch = .54
    let blinkIn = 2.53
    function update(eye: T.Vector3,dt: number,quiet: boolean) {
        time += dt
        const x = depth(eye.x)-neck.z
        const z = neck.x-across(eye.z)
        const y = (eye.y-entrance.floor)/entrance.units-neck.y-.092
        const distance = Math.hypot(x,z)
        // Let her finish the glance at the edges of the conversation area.
        // If a visitor crosses behind the sofa, return to the MacBook.
        const watching = Math.abs(y)<1.02 && distance < (near?3.16:2.78) && z > (near?-.32:-.08)
        if (watching && !near) blinkIn = Math.min(blinkIn,.158)
        near = watching
        focus = quiet ? Number(near) : damp(focus,Number(near),near ? 6.7 : 3.8,dt)
        const turn = clamp(Math.atan2(x,Math.max(.05,z)),-1.13,1.13)
        const raise = clamp(-Math.atan2(y,distance),-.51,.33)
        const read = quiet ? 0 : (1-focus)*(.031*Math.sin(time*1.14)+.019*Math.sin(time*2.85))
        const look = turn*focus+read
        const tilt = T.MathUtils.lerp(.54,raise,focus)+.54*read
        yaw = quiet ? look : damp(yaw,look,10.4,dt)
        pitch = quiet ? tilt : damp(pitch,tilt,9.3,dt)
        head.rotation.set(pitch,facing+yaw,.041*focus-.052*yaw,'YXZ')
        head.updateMatrix()
        relaxHair.copy(head.matrix).invert().premultiply(rest)

        blinkIn -= dt
        if(blinkIn<0) blinkIn = 3.84+1.6*Math.sin(time*.687)
        lids.scale.y = quiet ? 1 : 1-.963*Math.max(0,1-Math.abs(blinkIn-.071)/.083)
        const type = quiet ? 0 : (1-focus)*T.MathUtils.smoothstep(Math.sin(2.07*time),-.78,-.36)
        for(let i=0;i<wrists.length;i++){
            const phase = i*Math.PI+time*19+.78*Math.sin(time*4.22)
            wrists[i].rotation.x = type*(.021-.129*(.5+.5*Math.cos(phase)))
        }
    }
    head.rotation.x = pitch
    return update
}
