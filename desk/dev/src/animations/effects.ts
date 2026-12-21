import type { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import type { AppState } from '../types'
import type { AfterimagePass } from './afterimage'

export function updateEffects(
    crt: ShaderPass,
    pass: AfterimagePass,
    desk: { enabled: boolean },
    state: AppState,
) {
    // A float uniform cannot represent sub-seconds at epoch magnitudes.
    crt.uniforms.time.value = performance.now() * .001 % 4096
    if (state.trip) {
        const frame = state.trip
        if (!frame.done) {
            pass.update(frame,state.beat,state.softLights,state.tripPeriod)
            desk.enabled = frame.portal < 1 || frame.live > 0
            crt.uniforms.vignetteStrength.value = 1-.57*frame.amount
            crt.uniforms.lid.value = frame.lid
            // Ease down through the old ~800 Hz cutoff before the echo takes over.
            state.afterimageMix?.(frame.amount*(1-.96*frame.live) + .6*frame.onset*(1-frame.amount))
            return
        }
        state.pixelationAnimationStartTime = undefined
    }
    // A tap and Escape also take this path, even during the first fade.
    if (pass.enabled) {
        pass.stop()
        desk.enabled = true
        crt.uniforms.vignetteStrength.value = 1
        crt.uniforms.lid.value = 0
        state.afterimageMix?.(0)
    }
}
