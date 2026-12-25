import { MathUtils } from 'three'
import { leadIn, locked, park, type Handoff } from './handoff'
import type { TempleQuest } from './templeQuest'

const { clamp, lerp, smoothstep } = MathUtils
type Side = -1 | 1
type Title = 'sphinx' | 'club' | 'temple'
const turn = Math.PI*2

// One physical drive per plinth. The motor can coast with the needle
// lifted. A network retry can pause it without sending the arm home.
export class Turntable {
    angle = 0
    yaw = park
    lift = 0
    title: Title | undefined
    private speed = 0
    private travel = 0
    private groove = 0

    constructor(readonly side: Side) {}

    private moveArm(dt: number, down: boolean, immediate: boolean) {
        this.travel = immediate ? Number(down) : clamp(this.travel+(down ? dt : -dt)/1.13,0,1)
        this.yaw = lerp(park,lerp(leadIn,locked,this.groove),smoothstep(this.travel,.18,.81))
        this.lift = .064*(smoothstep(this.travel,0,.2)-smoothstep(this.travel,.79,1))
    }

    resident(title: Title | undefined, playing: boolean, groove: number, rpm: number, dt: number, still: boolean) {
        const first = !this.title && !!title
        if (this.title !== title || !this.travel) this.groove = 0
        this.title = title
        if (playing) this.groove = Math.max(this.groove,groove)
        this.moveArm(dt,playing,first || !title || still)
        // Smooth changes in speed without ever resetting the label angle.
        const target = title ? rpm : 0
        const reach = dt*(target > this.speed ? 3.2 : 1.85)
        const before = this.speed
        this.speed = first ? target : clamp(target,before-reach,before+reach)
        if (!still) this.angle = (this.angle+dt*(before+this.speed)*.5*turn*5/9)%turn
    }

    guest(q: TempleQuest, action: Handoff, dt: number, still: boolean) {
        this.title = action.showing ? 'temple' : undefined
        this.angle = action.spin
        this.groove = q.groove
        this.speed = 0
        if (q.platterRate) {
            this.travel = 1
            this.yaw = action.armYaw
            this.lift = action.armLift
        } else {
            this.moveArm(dt,false,still)
        }
    }
}

// Neither the room clock nor a camera cut should restart a pressing.
// Keep the outgoing media reference until its half of the blend ends.
export class Transport {
    readonly decks = [new Turntable(-1), new Turntable(1)]
    fader = 0
    private resident?: HTMLAudioElement
    private returned = false
    private initialized = false

    update(track: HTMLAudioElement | undefined, q: TempleQuest, action: Handoff, dt: number, still: boolean) {
        if (track?.dataset.record !== 'temple') this.resident = track
        const source = this.resident
        const playing = source?.dataset.record === 'club' ? 'club' : 'sphinx'
        const next = playing === 'club' ? 'sphinx' : 'club'
        const live = q.progress === 'done' && q.platterRate > 0
        const retired = q.progress === 'done' && !live
        const handoff = live || q.performing
        // At the end of Temple the incoming side is on the other deck.
        // Leave the spent copy on its mat until that machine is needed.
        const side = handoff ? -q.side : (playing === 'club' ? 1 : -1)*(retired ? -1 : 1)
        const time = source?.currentTime || 0
        const duration = source?.duration ?? 0
        const known = duration > 0 && Number.isFinite(duration)
        const progress = known ? clamp(time/duration,0,1) : 0
        const running = !!source && !source.paused && source.readyState >= 2 && !source.seeking
        const cue = !handoff && known && running && time >= duration-1.25
        const prepare = live && q.groove > .996
        if (retired && (side === q.side || (known && time > duration-10))) this.returned = true
        for (const deck of this.decks) {
            if (deck.side === q.side && (handoff || (retired && !this.returned))) {
                deck.guest(q,action,dt,still)
                continue
            }
            const main = deck.side === side
            const play = main ? !live || prepare : cue
            const title = main ? (prepare ? next : playing) : q.carrying && !cue ? undefined : next
            deck.resident(title,play,main && !live ? progress : 0,
                play && (running || prepare) ? (main && !live ? source?.playbackRate ?? 1 : 1) : 0,
                dt,still)
        }
        const target = handoff || (retired && !this.returned) ? action.fader : side*.46
        this.fader = handoff || still || !this.initialized || Math.abs(target-this.fader) < .0001 ?
            target : lerp(this.fader,target,1-Math.exp(-dt*13))
        this.initialized = true
    }
}
