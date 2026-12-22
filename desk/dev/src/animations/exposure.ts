import { MathUtils } from 'three'
import { secondsPerBeat } from '../club/rhythm'

const { smootherstep: ease } = MathUtils

// One bar sooner, on the same downbeat in the phrase.
export const onsetBeats = 28
export const buildup = onsetBeats * secondsPerBeat
export const tripDuration = buildup + 24 + 16 * secondsPerBeat

// Faster downstroke, a very brief seal over the camera cut and a slower
// opening. Seconds keep the blink human even on a faster record.
function blink(offset: number) {
    return ease(offset,-.33,-.038) * (1-ease(offset,.032,.51))
}

export function exposure(seconds: number, reduced: boolean, untilKick = 0, period = secondsPerBeat) {
    if (reduced) {
        const amount = ease(seconds,0,1.6)*(1-ease(seconds,3.8,5.4))
        return { time: .58, amount, portal: .38*amount, onset: 0, done: seconds>=5.4,
            live: 0, shot: 0, count: 0, lid: 0 }
    }
    const ramp = onsetBeats*period
    const hold = 8*period
    const elapsed = Math.max(0, seconds - ramp)
    const floor = elapsed - 16*period - untilKick
    const podium = elapsed - 36*period - untilKick
    // Keep the tunnel, the orbit and the dancer on one uninterrupted clock.
    // Spread the extra sixteen beats across the solo, including the parts
    // hidden by the two glimpses of the club. The descent and exit play 1:1.
    const extra = 2*hold
    const time = elapsed - extra*MathUtils.clamp((elapsed-5.3)/(12.1+extra),0,1)
    const shot = floor >= 0 && floor < hold ? 1 : podium >= 0 && podium < hold ? 2 : 0
    const count = shot ? (shot===1 ? floor : podium)/period : 0
    const lid = Math.max(blink(time-1.42),blink(floor),blink(floor-hold),
        blink(podium),blink(podium-hold),blink(time-22.11))
    const amount = ease(time,0,1.65)*(1-ease(time,21.5,24))
    const portal = ease(time,.84,2.1)*(1-ease(time,21,23.2))
    const onset = MathUtils.smoothstep(seconds,0,ramp) * (1-ease(time,.12,2.1))
    return { time, amount, portal, onset, live: Number(!!shot), shot, count, lid, done: time>=24 }
}
