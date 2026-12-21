import { MathUtils } from 'three'

const { smootherstep: ease } = MathUtils

// Entry and exit line up with the live camera. The portion completely inside
// the tube needs only the memory scene, so the main render can sleep.
export function exposure(seconds: number, reduced: boolean) {
    if (reduced) {
        const amount = ease(seconds,0,1.6)*(1-ease(seconds,3.8,5.4))
        return { time: .58, amount, portal: .38*amount, done: seconds>=5.4 }
    }
    const amount = ease(seconds,0,1.65)*(1-ease(seconds,21.5,24))
    const portal = ease(seconds,.84,2.1)*(1-ease(seconds,21,23.2))
    return { time: seconds, amount, portal, done: seconds>=24 }
}
