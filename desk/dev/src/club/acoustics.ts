import { MathUtils } from 'three'
import { frontMix, podiumHeight } from './path'

// Hard panning can sum both stereo channels on one side. Leave room
// for that sum and the wet return without limiting the direct feed.
export const hallLevel = .38

// The threshold at z=119 opens on either side of the stacks. Once
// behind the wall there is no direct line of sight to the horns.
export function roomMix(x: number, z: number, height = -14) {
    // The closed entrance on the upper gallery is directly over the podium.
    // At the front, leave the signal path through the mixer intact when
    // the camera rises to inspect the filter and lighting controls.
    const direct = z>80 ? frontMix(x,z)*MathUtils.smoothstep(-height,6,11) :
        height<0 && z>=25 && z<41 ? MathUtils.smoothstep(podiumHeight(x,z),0,5) : 0
    const throughWall = MathUtils.smootherstep(z,104,126)
    return { direct, throughWall, hall: Math.max(0, 1-direct-throughWall) }
}

export function acoustics(bus: GainNode, spatial: GainNode, master: AudioNode) {
    const ctx = bus.context
    // A separate line straight from the master bus preserves the source
    // channels and bypasses the panner, low-pass, room IR and delay.
    const direct = ctx.createGain()
    direct.gain.value = 0
    bus.connect(direct).connect(master)

    const wall = ctx.createGain()
    wall.gain.value = 0
    wall.connect(master)
    function filter(type: BiquadFilterType, hz: number, resonance: number) {
        const node = ctx.createBiquadFilter()
        node.type = type
        node.frequency.value = hz
        node.Q.value = resonance
        return node
    }
    const bass = filter('lowpass',139,-1.7)
    bus.connect(filter('lowpass',207,-.4)).connect(bass).connect(wall)
    // Only the bass that gets through the partition can excite the loose
    // panels. Band-limit the rattle so no hats bleed into the washroom.
    const panel = ctx.createWaveShaper()
    const curve = new Float32Array(1025)
    for (let i=0; i<curve.length; i++) {
        const x=i/512-1
        curve[i]=Math.sign(x)*Math.tanh(14*Math.max(0,Math.abs(x)-.27))
    }
    panel.curve = curve
    const trim = ctx.createGain()
    trim.gain.value = .23
    bass.connect(panel).connect(filter('bandpass',318,5.4)).connect(trim).connect(wall)

    let previous = -1, last = -1
    return (x: number, z: number, height?: number) => {
        const levels = roomMix(x,z,height)
        if (levels.direct === previous && levels.throughWall === last) return
        previous = levels.direct
        last = levels.throughWall
        const now = ctx.currentTime
        for (const [channel,gain] of [[spatial,hallLevel*levels.hall], [direct,.47*previous], [wall,.39*last]] as const) {
            channel.gain.setTargetAtTime(gain,now,.046)
        }
    }
}
