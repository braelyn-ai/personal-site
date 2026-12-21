import type { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import type { AppState } from '../types'
import type { AfterimagePass } from './afterimage'
import { exposure } from './exposure'

export function updateEffects(
    crt: ShaderPass,
    pass: AfterimagePass,
    desk: { enabled: boolean },
    state: AppState,
) {
    // A float uniform cannot represent sub-seconds at epoch magnitudes.
    crt.uniforms.time.value = performance.now() * .001 % 4096
    if (state.pixelationAnimationStartTime) {
        const seconds = (Date.now()-state.pixelationAnimationStartTime)*.001
        const frame = exposure(seconds,state.softLights)
        if (!frame.done) {
            pass.update(frame,state.beat,state.softLights)
            desk.enabled = frame.portal < 1
            crt.uniforms.vignetteStrength.value = 1-.57*frame.amount
            state.afterimageMix?.(frame.amount)
            return
        }
        state.pixelationAnimationStartTime = undefined
    }
    // A tap and Escape also take this path, even during the first fade.
    if (pass.enabled) {
        pass.stop()
        desk.enabled = true
        crt.uniforms.vignetteStrength.value = 1
        state.afterimageMix?.(0)
    }
}
