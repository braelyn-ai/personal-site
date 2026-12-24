import { MathUtils, Vector3 } from 'three'
import { needleDown, type TempleQuest } from './templeQuest'

const { smoothstep, lerp } = MathUtils

// The same millimetre-to-stage transform as at_deck() in hall.py.
// Work in stage space up to the last step so neither the arms nor the
// record need a camera-specific path.
const mm = .0155
export const deckX = 6.28-46*mm
const spindle = new Vector3(deckX,-15.485+26.85*mm,100.3)
export const armPivot = new Vector3(6.28+159*mm,-15.485+53*mm,100.3-82*mm)
const button = new Vector3(6.28-197*mm,-15.485+6*mm,100.3+148*mm)
const lift = new Vector3(-94*mm,3*mm,184*mm)
const contact = new Vector3()
const heldY = -13.1
const park = .626
// The tip lands 144 mm from the spindle. The locked groove in
// vinyl.frag is 66 mm out, clear of the raised paper label.
const leadIn = .095, locked = -.266
export const radius = 150*mm

export class Handoff {
    center = new Vector3()
    tilt = 0
    armYaw = 0
    armLift = 0
    fader = 0
    slide = 0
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
        this.showing = t >= .22
        // Brake in place once the other channel takes over. Integrate
        // the pitch changes instead of multiplying an absolute angle.
        this.brake = quest.platterRate ? 0 : Math.min(.72,this.brake+seconds)
        const drive = 1-smoothstep(this.brake,0,.72)
        this.fader = quest.available ? 0 : .46*(2*blend*drive-1)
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
        this.center.set(lerp(2.12,spindle.x,carry),
            lerp(-17.3,heldY,smoothstep(t,.22,1.07))+.33*Math.sin(carry*Math.PI)+(spindle.y-heldY)*lower,
            94.2+6.53*smoothstep(t,.51,1.53)-.43*carry)
        this.tilt = -.54*(1-smoothstep(t,1.86,3.23))
        // Advance the platter, including after the quest clock has stopped.
        const speed = (quest.platterRate || drive)*smoothstep(t,4.5,4.86)
        if (!reduced) this.spin = (this.spin+seconds*(Math.PI*10/9)*speed)%(2*Math.PI)
        this.slide = 2.12*receive+(spindle.x-2.12)*carry-spindle.x*across
        this.lean = .31+.23*carry+.09*lower-.18*across
        this.glance = -.36*smoothstep(t,3.69,4.73)+.65*smoothstep(t,5.42,6.6)-.29*across
    }

    // One wrist approaches each outer edge. The left hand picks up the
    // finger lift while the right taps start. Both return over the mixer.
    wrist(position: Vector3, aim: Vector3, s: number) {
        const t = this.t
        const reach = smoothstep(t,3.97,s<0 ? 4.77 : 4.54)
        const mix = smoothstep(t,s<0 ? 6.09 : 5.85,7.5)
        position.copy(this.center)
        position.x -= s*(radius+.265)
        position.y += .52
        position.z += .43
        aim.set(-s*.46,-.48,.67)
        if (s < 0) {
            const c = Math.cos(this.armYaw), k = Math.sin(this.armYaw)
            const z = lift.z*Math.cos(this.armLift)-lift.y*Math.sin(this.armLift)
            contact.set(c*lift.x+k*z,lift.y*Math.cos(this.armLift)+lift.z*Math.sin(this.armLift),c*z-k*lift.x)
            contact.add(armPivot)
        } else {
            contact.copy(button)
            contact.y += .89*smoothstep(t,4.56,5.08)
        }
        contact.x -= .22*s
        contact.y += .89
        contact.z += .5
        position.lerp(contact,reach)
        position.y += 1.53*reach*(1-reach)
        aim.lerp(contact.set(-s*.2,-.81,.49),reach)
        // Crossfader cap and the high-pass knob, in front of the DJ.
        if (s < 0) contact.set(.279+this.fader+.15,-14.12,103.47)
        else contact.set(-1.3,-13.99,102.82)
        position.lerp(contact,mix)
        position.y += 3.53*mix*(1-mix)
        aim.lerp(contact.set(-s*.15,-.82,.57),mix)
        // Convert to the resident's local space, rotated a half-turn.
        position.set(this.slide-position.x,(position.y+23.66)/1.025,105.7-position.z)
    }
}
