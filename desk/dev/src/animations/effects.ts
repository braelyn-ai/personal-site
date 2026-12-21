
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js'
import { TextureLoader, type Texture } from 'three'
import type { AppState } from '../types'

let gifRequested = false
let frameAt: ((elapsedMs: number) => Texture) | undefined

async function loadBurn() {
    try {
        const { loadAnimatedGIF } = await import('../utils/gifLoader')
        frameAt = await loadAnimatedGIF()
    } catch {
        // A browser can still decode and display the first frame if the
        // optional decoder chunk failed to load.
        const first = new TextureLoader().load('/k2.gif')
        frameAt = () => first
    }
}

export function updateEffects(
    crtPass: ShaderPass,
    whiteOutPass: ShaderPass,
    renderPixelatedPass: Pick<RenderPixelatedPass, 'pixelSize' | 'setPixelSize'>,
    state: AppState
): void {
    // Update Uniforms
    // A float shader cannot represent sub-seconds at Unix epoch magnitudes.
    const time = (performance.now() * 0.001) % 4096
    crtPass.uniforms['time'].value = time
    whiteOutPass.uniforms['time'].value = time

    // Pixelation Animation (power pile effect)
    if (state.pixelationAnimationStartTime) {
        // The first fifteen seconds of this effect need no GIF frames.
        if (!gifRequested) {
            gifRequested = true
            void loadBurn()
        }
        const elapsed = (Date.now() - state.pixelationAnimationStartTime) / 1000 // seconds
        const startPixelSize = 1.5
        const endPixelSize = 10
        const upDuration = 15 // 15 seconds to go up
        const fadeOutDuration = 5 // 5 seconds to fade out to white
        const whiteHoldDuration = 8 // 8 seconds to hold at full white (show pattern)
        const fadeInDuration = 5 // 5 seconds to fade back in
        const downDuration = 10 // 10 seconds to go down
        const holdDuration = fadeOutDuration + whiteHoldDuration + fadeInDuration
        const duration = upDuration + holdDuration + downDuration // total duration

        // Music filter: normal is ~2500Hz, muffled is ~800Hz
        const normalFilterFreq = 2500
        const muffledFilterFreq = 800

        if (elapsed < duration) {
            let pixelSize: number
            const isHoldPhase = elapsed >= upDuration && elapsed < upDuration + holdDuration
            const holdElapsed = elapsed - upDuration

            if (elapsed < upDuration) {
                // Phase 1: Going up from 1.5 to 10
                const t = elapsed / upDuration // 0 to 1
                pixelSize = startPixelSize + (endPixelSize - startPixelSize) * t
                whiteOutPass.enabled = false

                // Gradually lower the music filter as animation sets in
                if (state.musicFilter) {
                    state.musicFilter.frequency.value = normalFilterFreq - (normalFilterFreq - muffledFilterFreq) * t
                }
            } else if (isHoldPhase) {
                // Phase 2: Hold at max pixelation, fade to white, hold at white, then fade back
                pixelSize = endPixelSize
                whiteOutPass.enabled = true
                if (frameAt) whiteOutPass.uniforms.tImage.value = frameAt(state.softLights ? 0 : elapsed * 1000)

                // Keep music muffled during hold phase
                if (state.musicFilter) {
                    state.musicFilter.frequency.value = muffledFilterFreq
                }

                let fadeAmount: number
                if (holdElapsed < fadeOutDuration) {
                    // Fade out to white
                    fadeAmount = holdElapsed / fadeOutDuration // 0 to 1
                } else if (holdElapsed < fadeOutDuration + whiteHoldDuration) {
                    // Hold at full white (show pattern)
                    fadeAmount = 1.0
                } else {
                    // Fade back in from white
                    const fadeInElapsed = holdElapsed - fadeOutDuration - whiteHoldDuration
                    fadeAmount = 1.0 - (fadeInElapsed / fadeInDuration) // 1 to 0
                }

                whiteOutPass.uniforms['fadeAmount'].value = fadeAmount

                // Reduce vignette as white fade comes in (inverse of fadeAmount)
                crtPass.uniforms['vignetteStrength'].value = 1.0 - fadeAmount
            } else {
                // Phase 3: Going down from 10 to 1.5
                const t = (elapsed - upDuration - holdDuration) / downDuration // 0 to 1
                pixelSize = endPixelSize - (endPixelSize - startPixelSize) * t
                whiteOutPass.enabled = false

                // Gradually return music filter to normal as animation fades out
                if (state.musicFilter) {
                    state.musicFilter.frequency.value = muffledFilterFreq + (normalFilterFreq - muffledFilterFreq) * t
                }
            }

            // Each distinct size reallocates GPU targets. Quantize the long ramp.
            const nextSize = Math.round(pixelSize * 8) / 8
            if (nextSize !== renderPixelatedPass.pixelSize) renderPixelatedPass.setPixelSize(nextSize)
        } else {
            // Animation complete, reset to default
            renderPixelatedPass.setPixelSize(startPixelSize)
            whiteOutPass.enabled = false
            crtPass.uniforms['vignetteStrength'].value = 1.0 // Restore default vignette
            // Restore music filter to normal
            if (state.musicFilter) {
                state.musicFilter.frequency.value = normalFilterFreq
            }
            state.pixelationAnimationStartTime = undefined
        }
    } else {
        // Ensure fade effect is disabled when not animating
        whiteOutPass.enabled = false
    }
}
