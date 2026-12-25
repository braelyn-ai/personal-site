import type * as THREE from 'three'
import type { AppState as DeskState } from '../../src/types'
import type { exposure } from './animations/exposure'
import type { record } from './home/record'
import type { bikeView, cabinView } from './home/mechanisms'
import type { TempleQuest } from './club/templeQuest'
import type { SparkQuest } from './club/sparkQuest'

export interface AppState extends DeskState {
    isFocusingOnBooth: boolean
    isReadingNote?: boolean
    softLights: boolean
    showOverrideUntil: number
    clubReady: boolean
    warehouseReady: boolean
    vehicle?: ReturnType<typeof bikeView | typeof cabinView>
    heldItem?: {
        title?: string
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
    throttle?: (down: boolean, manual?: boolean) => void
    quest: SparkQuest
    temple: TempleQuest
    dance: number
    track?: HTMLAudioElement
    afterimageMix?: (amount: number) => void
    analyser?: THREE.AudioAnalyser
    readMeters?: (out: THREE.Vector4, dt: number) => void
    deskChair?: THREE.Group
    scopePivot?: THREE.Group
    clubLinks: THREE.Object3D[]
}
