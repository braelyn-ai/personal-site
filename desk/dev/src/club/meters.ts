import type { Vector4 } from 'three'

// Short attack, slower return and one dot held above each column.
// Keep the integration time in seconds so the display reads the same
// at 30 Hz on a phone and at 144 Hz on a desktop.
export class LevelMeter {
    level = 0
    peak = 0
    private hold = 0

    update(samples: Float32Array, dt: number) {
        let power = 0
        for (const sample of samples) power += sample*sample
        // Map -39 .. -3 dBFS onto the scale. Below the noise floor
        // the bottom LED extinguishes too.
        const db = 10*Math.log10(Math.max(1e-8,power/samples.length))
        const target = Math.min(1,Math.max(0,(db+39)/36))
        this.level += (target-this.level)*(1-Math.exp(-dt*(target > this.level ? 76 : 7)))
        this.hold -= dt
        if (this.level >= this.peak) {
            this.peak = this.level
            this.hold = .38
        } else if (this.hold < 0) {
            this.peak = Math.max(this.level,this.peak-1.6*Math.min(dt,-this.hold))
        }
    }
}

// Read only the master, before room acoustics, listener movement and
// volume. Both analysers are leaves with no connection to the output.
export function boothMeters(bus: GainNode) {
    const split = bus.context.createChannelSplitter(2)
    const samples = new Float32Array(512)
    const pair = [0,1].map(side => {
        const input = bus.context.createAnalyser()
        input.fftSize = samples.length
        split.connect(input,side)
        return { input, meter: new LevelMeter() }
    })
    bus.connect(split)
    return (out: Vector4, dt: number) => {
        for (const { input, meter } of pair) {
            input.getFloatTimeDomainData(samples)
            meter.update(samples,dt)
        }
        const left = pair[0].meter, right = pair[1].meter
        out.set(left.level,right.level,left.peak,right.peak)
    }
}
