import { MathUtils } from 'three'
import { doorZ, frontMix, podiumHeight } from './path'

// Hard panning can sum both stereo channels on one side. Leave room
// for that sum and the wet return without limiting the direct feed.
export const hallLevel = .38

// The club has distributed fills. Keep the record in stereo everywhere
// and let a little of the PA and its reflections locate us in the room.
// Only the entrance, partition and visual sequence can close the dry bus.
export function roomMix(x: number, z: number, height = -14, effect = 0) {
    const fade = MathUtils.smoothstep
    const distance = Math.hypot(x, 97-z)
    const platform = fade(podiumHeight(x,z),0,5)*fade(-height,2,8)
    const sweetSpot = Math.max(platform,frontMix(x,z))
    const reflection = .023 + .079*fade(distance,7,90) +
        .026*fade(Math.abs(x),10,44) + .022*fade(height,-9,4)
    // The closed leaf is above the podium and just beyond the walkable
    // gallery rail. A listener right up against that rail is still inside.
    const closedDoor = fade(z,doorZ+2.25,doorZ+7)*fade(height,-2,3)*(1-fade(z,30,39))
    const throughWall = MathUtils.smootherstep(z,104,126)
    const direct = (1-throughWall)*(1-closedDoor)*(1-effect)*(1-reflection*(1-sweetSpot))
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
    return (x: number, z: number, height?: number, effect?: number) => {
        const levels = roomMix(x,z,height,effect)
        if (levels.direct === previous && levels.throughWall === last) return
        previous = levels.direct
        last = levels.throughWall
        const now = ctx.currentTime
        for (const [channel,gain] of [[spatial,hallLevel*levels.hall], [direct,.47*previous], [wall,.39*last]] as const) {
            channel.gain.setTargetAtTime(gain,now,.046)
        }
    }
}
