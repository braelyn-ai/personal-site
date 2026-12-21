import { MathUtils } from 'three'
import { secondsPerBeat } from '../club/rhythm'

const { smootherstep: ease } = MathUtils

// The old desk took fifteen seconds (32 beats) to dissolve. Stop the
// tunnel's clock twice for eight beats without stopping the record.
export const buildup = 15
const cut = 8*secondsPerBeat
export const tripDuration = buildup + 24 + 2*cut

export function exposure(seconds: number, reduced: boolean, untilKick = 0, period = secondsPerBeat) {
    if (reduced) {
        const amount = ease(seconds,0,1.6)*(1-ease(seconds,3.8,5.4))
        return { time: .58, amount, portal: .38*amount, onset: 0, done: seconds>=5.4,
            live: 0, shot: 0, count: 0 }
    }
    const ramp = 32*period
    const hold = 8*period
    const elapsed = Math.max(0, seconds - ramp)
    // Let the first cut fall exactly on a kick regardless of when we
    // entered. Compensate on the way out so the trip stays the same length.
    const floor = elapsed - 16*period - untilKick
    const podium = elapsed - 36*period - untilKick
    const time = elapsed - MathUtils.clamp(floor,0,hold) - MathUtils.clamp(podium,0,hold)
    const shot = floor >= 0 && floor < hold ? 1 : podium >= 0 && podium < hold ? 2 : 0
    const count = shot ? (shot===1 ? floor : podium)/period : 0
    const live = ease(count,0,.81)*(1-ease(count,6.42,8))
    const amount = ease(time,0,1.65)*(1-ease(time,21.5,24))
    const portal = ease(time,.84,2.1)*(1-ease(time,21,23.2))
    const onset = MathUtils.smoothstep(seconds,0,ramp) * (1-ease(time,.12,2.1))
    return { time, amount, portal, onset, live, shot, count, done: time>=24 }
}
