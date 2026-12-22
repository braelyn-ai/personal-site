import type * as THREE from 'three'
import type { AppState as DeskState } from '../../src/types'
import type { exposure } from './animations/exposure'
import type { record } from './home/record'
import type { bikeView, cabinView } from './home/mechanisms'

export interface AppState extends DeskState {
    isFocusingOnBooth: boolean
    softLights: boolean
    showOverrideUntil: number
    clubReady: boolean
    warehouseReady: boolean
    photo?: 'driver' | 'hood'
    vehicle?: ReturnType<typeof bikeView | typeof cabinView>
    helmet?: {
        pivot: THREE.Group
        center: THREE.Vector3
        eye: THREE.Vector3
        width: number
        height: number
    }
    vinyl?: ReturnType<typeof record>
    beat: number
    trip?: ReturnType<typeof exposure>
    untilKick?: number
    tripPeriod?: number
    updateMusic?: (feet?: THREE.Vector2) => void
    engineRpm?: number
    dance: number
    track?: HTMLAudioElement
    afterimageMix?: (amount: number) => void
    analyser?: THREE.AudioAnalyser
    scopePivot?: THREE.Group
    clubLinks: THREE.Object3D[]
}
