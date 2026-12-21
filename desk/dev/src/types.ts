import type * as THREE from 'three'
import type { AppState as DeskState } from '../../src/types'
import type { exposure } from './animations/exposure'

export interface AppState extends DeskState {
    isFocusingOnBooth: boolean
    filterEngaged: boolean
    softLights: boolean
    showOverrideUntil: number
    clubReady: boolean
    beat: number
    trip?: ReturnType<typeof exposure>
    untilKick?: number
    tripPeriod?: number
    updateMusic?: (feet?: THREE.Vector2) => void
    dance: number
    track?: HTMLAudioElement
    afterimageMix?: (amount: number) => void
    analyser?: THREE.AudioAnalyser
    scopePivot?: THREE.Group
    clubLinks: THREE.Object3D[]
}
