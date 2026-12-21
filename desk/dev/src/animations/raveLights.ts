import type { AppState } from '../types'

export function cycleShow(state: AppState) {
    state.currentLightShow = state.currentLightShow === 'lightShow1' ? 'lightShow2' :
        state.currentLightShow === 'lightShow2' ? 'lightShow3' : 'lightShow1'
    state.showOverrideUntil = Date.now() / 1000 + 30
}

// Slow reflected light over the original wall. The four physical heads live
// downstairs. Leave the desk's practical lights and readable CRT in place.
export function updateRaveLights(state: AppState, time: number) {
    if (state.isEmergencyStopped) {
        for (const { light } of state.raveLights) light.intensity = 0
        return
    }
    if (state.isAudioPlaying && !state.softLights && time > state.showOverrideUntil) {
        state.currentLightShow = Math.floor(state.beat / 64) % 2 ? 'lightShow1' : 'lightShow2'
    }
    const blue = state.currentLightShow === 'lightShow3'
    const t = state.softLights ? 0 : time % 3600
    for (const { light, offset } of state.raveLights) {
        const breath = Math.sin(t * .53 + (offset ?? 0) * 1.7)
        const spill = state.currentLightShow === 'lightShow1' ? .14 * (1 + breath) : 0
        light.color.setRGB(blue ? .27 : 1, blue ? .28 : .013 + spill, blue ? .88 : .006 + spill * .92)
        light.intensity = 8.5 + 2.4 * breath
    }
}
