import type { AppState } from './types'
import { state as desk } from '../../src/state'

export const state: AppState = {
    ...desk,
    isFocusingOnBooth: false,
    filterEngaged: false,
    softLights: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    showOverrideUntil: 0,
    clubReady: false,
    warehouseReady: false,
    beat: 0,
    dance: 0,
    clubLinks: [],
}
