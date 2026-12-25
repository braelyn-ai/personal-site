import { MathUtils, Vector3 } from 'three'
import { needleDown, type TempleQuest } from './templeQuest'

const { smoothstep, lerp } = MathUtils

// The same millimetre-to-stage transform as at_deck() in hall.py.
// Work in stage space up to the last step so neither the arms nor the
// record need a camera-specific path.
export const mm = .0155
export const separation = 2*6.28
export const deckX = 6.28-46*mm
export const spindle = new Vector3(deckX,-15.485+26.85*mm,100.3)
export const armPivot = new Vector3(6.28+159*mm,-15.485+53*mm,100.3-82*mm)
const button = new Vector3(6.28-197*mm,-15.485+6*mm,100.3+148*mm)
const lift = new Vector3(-94*mm,3*mm,184*mm)
const contact = new Vector3()
const acrossDisc = new Vector3(1,0,0)
const up = new Vector3(0,1,0)
const heldY = -13.1
export const park = .626
// The tip lands 144 mm from the spindle. The locked groove in
// vinyl.frag is 66 mm out, clear of the raised paper label.
export const leadIn = .095, locked = -.266
export const radius = 150*mm

export class Handoff {
    center = new Vector3()
    tilt = 0
    normal = new Vector3(0,1,0)
    grip = 0
    controls = 0
    roll = 0
    private release = 0
    armYaw = 0
    armLift = 0
    fader = 0
    slide = 0
    target = deckX
    weight = 0
    lean = 0
    glance = 0
    spin = 0
    showing = false
    private t = -1
    private brake = 0

    update(quest: TempleQuest, seconds: number, reduced: boolean) {
        const { elapsed: t, blend } = quest
        this.t = t
        const side = quest.side
        this.target = deckX - (side < 0 ? separation : 0)
        this.showing = t >= .22
        // Brake in place once the other channel takes over. Integrate
        // the pitch changes instead of multiplying an absolute angle.
        this.brake = quest.platterRate ? 0 : Math.min(.72,this.brake+seconds)
        const drive = 1-smoothstep(this.brake,0,.72)
        this.fader = quest.available ? 0 : side*.46*(2*blend*drive-1)
        const groove = lerp(leadIn,locked,quest.groove)
        this.armYaw = quest.available ? 0 : lerp(park,groove,smoothstep(t,4.92,5.9))
        this.armLift = .064*(smoothstep(t,4.69,4.94)-smoothstep(t,5.82,needleDown))
        this.weight = reduced ? 0 : smoothstep(t,.32,1.34)*(1-smoothstep(blend,.86,1))
        this.slide = 0
        if (!this.showing) {
            this.spin = 0
            return
        }

        // Accept it over the front of the booth, keep the label up, turn
        // it flat and line up the hole before lowering it onto the spindle.
        const receive = smoothstep(t,.22,1.53)
        const carry = smoothstep(t,1.77,3.28)
        const lower = smoothstep(t,3.31,3.94)
        const across = smoothstep(t,5.95,7.53)
        this.center.set(lerp(side*2.12,this.target,carry),
            lerp(-17.3,heldY,smoothstep(t,.22,1.07))+.33*Math.sin(carry*Math.PI)+(spindle.y-heldY)*lower,
            94.2+6.53*smoothstep(t,.51,1.53)-.43*carry)
        this.tilt = -.54*(1-smoothstep(t,1.86,3.23))
        // Advance the platter, including after the quest clock has stopped.
        const speed = (quest.platterRate || drive)*smoothstep(t,4.5,4.86)
        if (!reduced) this.spin = (this.spin+seconds*(Math.PI*10/9)*speed)%(2*Math.PI)
        // Slide the supporting fingers out as the spindle takes the weight.
        // Stay on the outside of the rim until the record is down.
        this.normal.set(0,Math.cos(this.tilt),-Math.sin(this.tilt))
        this.release = smoothstep(t,3.22,3.82)
        this.controls = smoothstep(t,4.01,4.54)
        this.roll = lerp(lerp(.69,.38,this.release),-1.79,this.controls)
        this.grip = this.weight*smoothstep(t,.84,1.28)
        this.slide = side*2.12*(receive-carry)+this.target*(carry-across)
        this.lean = .31+.23*carry+.09*lower-.27*this.controls-.08*across
        this.glance = -.36*smoothstep(t,3.69,4.73)+.65*smoothstep(t,5.42,6.6)-.29*across
    }

    // One wrist approaches each outer edge. The left hand picks up the
    // finger lift while the right taps start. Both return over the mixer.
    wrist(position: Vector3, aim: Vector3, s: number) {
        const t = this.t
        const reach = smoothstep(t,3.97,s<0 ? 4.77 : 4.54)
        const mix = smoothstep(t,s<0 ? 6.09 : 5.85,7.5)
        // Thumb at the lip, curled fingers underneath. Follow the
        // plane of the record, including while it tips towards the crowd.
        const open = this.release
        const rise = lerp(-.834,.155,smoothstep(t,3.252,3.807))
        const back = lerp(.59,.92,open)
        const spread = lerp(.14,.79,open)+.063*smoothstep(t,3.21,3.31)
            +.169*smoothstep(t,3.466,3.545)-.232*smoothstep(t,3.635,3.8)
        // Shift the left grip around the rim, clear of the parked tonearm.
        const angle = s < 0 ? -.38*smoothstep(t,3.2,3.7) : 0
        position.set(-s*(radius+spread),rise,back)
            .applyAxisAngle(up,angle).applyAxisAngle(acrossDisc,this.tilt).add(this.center)
        if (t < 1.49) {
            // Open his hands before the near edge arrives, then close
            // them from the sides instead of reaching through the disc.
            const catchUp = smoothstep(t,1.12,1.49)
            position.x -= s*.54*(1-catchUp)
            position.y = lerp(-13.23,position.y,catchUp)
            position.z = lerp(101.55,position.z,catchUp)
        }
        const yaw = lerp(.16,.3,open), pitch = lerp(-.234,.18,open)
        aim.set(-s*Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
            .applyAxisAngle(up,angle).applyAxisAngle(acrossDisc,-this.tilt)
        if (s < 0) {
            const c = Math.cos(this.armYaw), k = Math.sin(this.armYaw)
            const z = lift.z*Math.cos(this.armLift)-lift.y*Math.sin(this.armLift)
            contact.set(c*lift.x+k*z,lift.y*Math.cos(this.armLift)+lift.z*Math.sin(this.armLift),c*z-k*lift.x)
            contact.add(armPivot)
        } else {
            contact.copy(button)
            contact.y += .43*smoothstep(t,4.56,5.08)
        }
        // Both machines are right-handed. Translate the controls to
        // the other plinth without mirroring the arm or the cartridge.
        contact.x += this.target-deckX
        // Reach to the index pad, keeping the wrist behind the knuckles.
        contact.x -= .618*s
        contact.y += .994
        contact.z += .898
        position.lerp(contact,reach)
        position.y += (s < 0 ? 3.2 : 2.26)*reach*(1-reach)
        aim.lerp(contact.set(-s*.193,-.38,.905),reach)
        // Crossfader cap and the high-pass knob, in front of the DJ.
        if (s < 0) contact.set(.279+this.fader+.858,-14.164,103.703)
        else contact.set(-1.959,-14.082,102.912)
        position.lerp(contact,mix)
        position.y += 1.89*mix*(1-mix)
        aim.lerp(contact.set(-s*.43,-.315,.846),mix)
        // Convert to the resident's local space, rotated a half-turn.
        position.set(this.slide-position.x,(position.y+23.66)/1.025,105.7-position.z)
    }
}
