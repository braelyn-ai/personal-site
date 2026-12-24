import type { AppState } from './types'
import { state as desk } from '../../src/state'
import { savedQuest } from './club/sparkQuest'

export const state: AppState = {
    ...desk,
    isFocusingOnBooth: false,
    softLights: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    showOverrideUntil: 0,
    clubReady: false,
    warehouseReady: false,
    quest: savedQuest(),
    beat: 0,
    dance: 0,
    clubLinks: [],
}
