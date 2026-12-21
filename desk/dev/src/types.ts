import type * as THREE from 'three'
import type { AppState as DeskState } from '../../src/types'

export interface AppState extends DeskState {
    isFocusingOnBooth: boolean
    filterEngaged: boolean
    softLights: boolean
    showOverrideUntil: number
    clubReady: boolean
    beat: number
    dance: number
    track?: HTMLAudioElement
    afterimageMix?: (amount: number) => void
    analyser?: THREE.AudioAnalyser
    scopePivot?: THREE.Group
    clubLinks: THREE.Object3D[]
}
