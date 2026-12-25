import { MathUtils, Vector2 } from 'three'

// Fraction of each small gauge's arc, from the bottom tick to the top.
// The voltmeter dips under the starter, then settles once the alternator
// picks up. Oil pressure takes longer to build and levels off at speed.
export function updateInstruments(gauges: Vector2, rpm: number, dt: number) {
    const running = MathUtils.smoothstep(rpm,420,1120)
    const pressure = .12*MathUtils.smoothstep(rpm,60,650) + .32*running +
        .37*MathUtils.smoothstep(rpm,1020,5250)
    const voltage = (rpm > 0 ? .29 : 0) + .46*running +
        .031*MathUtils.smoothstep(rpm,1020,2680)
    gauges.x = MathUtils.damp(gauges.x,pressure,pressure > gauges.x ? 3.2 : 2.4,dt)
    gauges.y = MathUtils.damp(gauges.y,voltage,8,dt)
}
