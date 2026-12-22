import * as THREE from 'three'
import type { AppState } from '../types'
import { secondsPerBeat } from './rhythm'

// Pivot centres on the two trusses in hall.py. The pan axis is vertical,
// tilt is about the line through the two bearings in the rotating yoke.
const mounts = [[-19, 53], [19, 53], [-12, 93], [12, 93]]
const cold = new THREE.Color(0xd0dcff)
const pearl = new THREE.Color(0xffefd7)
const sodium = new THREE.Color(0xff3411)
const steel = new THREE.Color(0x527bc7)
const lilac = new THREE.Color(0xc7abff)
const amber = new THREE.Color(0xffaf55)
const { smoothstep, lerp } = THREE.MathUtils
const { sin, cos, PI } = Math

// Hold the white pair crossed above the centre aisle for reduced motion.
export const stillBeat = 6

// Each cue lasts four bars. All positions are points on the dance floor,
// so the yokes, beam, shadows and illuminated surfaces can share one axis.
function focus(cue: number, phase: number, side: number, back: boolean) {
    const arc = sin(phase+side*.48)
    if (cue===0) {
        // Two fine crossing diagonals, with a much slower sweep behind.
        return {
            x: side*(back ? -18+14*cos(phase) : 14+12*cos(phase)) + 6*sin(phase),
            z: back ? 49+13*arc : 82-13*arc,
            angle: .27*side+phase*.32, width: back ? .026 : .062,
            aspect: back ? .83 : .42, prism: 0, power: back ? 1.94 : .81,
        }
    }
    if (cue===1) {
        // Rear truss opens its prisms as the pair in front fades out.
        return {
            x: side*(back ? 10+9*cos(phase) : 28), z: back ? 43+8*arc : 72+17*arc,
            angle: side*.61*sin(phase*1.25), width: back ? .143 : .036,
            aspect: back ? .34 : .73, prism: back ? 1 : 0, power: back ? 1.94 : .065,
        }
    }
    if (cue===2) {
        // The narrow edge of each blade folds through the other three.
        return {
            x: side*(back ? 8 : 13)+13*sin(phase), z: (back ? 76 : 66)+12*cos(phase+.46*side),
            angle: side*(phase+(back ? 0 : PI*.5)), width: .124, aspect: .133,
            prism: 0, power: back ? 1.26 : 1.72,
        }
    }
    // Drop to the front truss. Let the rear pair graze the stage, then
    // pass over the podium just before the next sixteen-count phrase.
    const rise = smoothstep(phase,1.8,4.2)
    return {
        x: side*(back ? 24-19*rise : -14+21*arc), z: back ? 95-68*rise : 62+14*arc,
        angle: cos(phase)*side, width: back ? .039 : .028, aspect: .89, prism: 0,
        power: back ? .22+rise*1.31 : 1.71-.73*rise,
    }
}

export function clubRig() {
    const heads = mounts.map(([x, z]) => {
        const yoke = new THREE.Group()
        const barrel = new THREE.Group()
        yoke.position.set(x, 12.35, z)
        yoke.add(barrel)
        return { yoke, barrel, source: new THREE.Vector4(), aim: new THREE.Vector3(),
            color: new THREE.Color(), optics: new THREE.Vector4(1,0,1,0) }
    })
    const uniforms = {
        source: { value: heads.map(head => head.source) },
        aim: { value: heads.map(head => head.aim) },
        radiance: { value: heads.map(head => head.color) },
        optics: { value: heads.map(head => head.optics) },
        stage: { value: new THREE.Vector3() },
    }

    function mount(scene: THREE.Group) {
        const pieces: THREE.Mesh[] = []
        scene.traverse(child => {
            if (child instanceof THREE.Mesh && /^(Yoke|Head)\d/.test(child.name)) pieces.push(child)
        })
        heads.forEach(({ yoke }) => scene.add(yoke))
        scene.updateMatrixWorld(true)
        for (const mesh of pieces) {
            const { yoke, barrel } = heads[Number(mesh.name[4])]
            mesh.userData.moving = true
            const pivot = mesh.name.startsWith('Head') ? barrel : yoke
            pivot.attach(mesh)
        }
    }

    function update(t: number, kick: number, show: AppState['currentLightShow'], dt: number, beat = t/secondsPerBeat) {
        const cross = show === 'lightShow1'
        const blue = show === 'lightShow3'
        const blend = dt ? 1-Math.exp(-dt*3.35) : 1
        const part = Math.floor(beat/16)%4
        const count = beat%16
        const phase = count*PI/8
        const change = smoothstep(count,11.8,16)
        const pulse = .9+.09*cos(beat*.5*PI)+.17*kick
        // The long cues run underneath the faster yoke movements. Change
        // colour over a few beats rather than switching the entire wall.
        const stage = uniforms.stage.value
        const sweep = beat*PI/16
        const heat = .84+.17*cos(sweep)+.11*kick
        const tint = blue ? steel : cross ? cold : sodium
        stage.x = lerp(stage.x,tint.r*heat,blend)
        stage.y = lerp(stage.y,tint.g*heat,blend)
        stage.z = lerp(stage.z,tint.b*heat,blend)
        heads.forEach(({ yoke, barrel, source, aim, color, optics }, i) => {
            const { x, y, z } = yoke.position
            const side = Math.sign(x)
            const back = z > 80
            const a = focus(part,phase,side,back)
            const b = focus((part+1)%4,0,side,back)
            const dx = lerp(a.x,b.x,change)-x
            const dz = lerp(a.z,b.z,change)-z
            const pan = Math.atan2(dx,dz)
            const tilt = Math.atan2(Math.hypot(dx,dz),y+27)
            const angle = pan-yoke.rotation.y
            yoke.rotation.y += Math.atan2(sin(angle),cos(angle))*blend
            barrel.rotation.x += (-tilt-barrel.rotation.x)*blend
            // Derive the optical axis and lens origin from the posed body.
            aim.set(0,-1,0).applyQuaternion(barrel.quaternion).applyQuaternion(yoke.quaternion)
            const width = lerp(a.width,b.width,change)
            source.set(x+aim.x*1.73,y+aim.y*1.73,z+aim.z*1.73,lerp(source.w,width,blend))
            const gobo = a.angle+Math.atan2(sin(b.angle-a.angle),cos(b.angle-a.angle))*change
            optics.set(cos(gobo),sin(gobo),lerp(a.aspect,b.aspect,change),lerp(a.prism,b.prism,change))
            const tint = blue ? (back ? lilac : steel) : cross ? (back ? cold : steel) :
                back ? (part===3 && count<8 ? amber : pearl) : sodium
            const energy = pulse*lerp(a.power,b.power,change)*(.94+.09*sin(phase+i))
            color.r += (tint.r*energy-color.r)*blend
            color.g += (tint.g*energy-color.g)*blend
            color.b += (tint.b*energy-color.b)*blend
        })
    }

    return { mount, uniforms, update, heads }
}
