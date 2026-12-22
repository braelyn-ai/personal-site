import type * as THREE from 'three'
import type { Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import type { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import type { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import type { AppState } from './src/types'

export function lighting(scene: THREE.Scene, camera: THREE.PerspectiveCamera, state: AppState, mobile: boolean, hall: {
    time: THREE.IUniform, kick: THREE.IUniform, cue: THREE.IUniform, stage: THREE.IUniform,
    grain: THREE.IUniform, blockers: THREE.IUniform,
    source: THREE.IUniform, aim: THREE.IUniform, radiance: THREE.IUniform, sunlight: THREE.IUniform, toSun: THREE.IUniform
}, type: THREE.TextureDataType, walk: { seat: number }): {
    day: { grain: THREE.IUniform, sunlight: THREE.IUniform, toSun: THREE.IUniform, sunDirection: THREE.IUniform }
    shade(object: THREE.Object3D | null): void
    pass: Pass & { pixelSize: number; setPixelSize(size: number): void }
    bloom: UnrealBloomPass
    crt: ShaderPass
}
