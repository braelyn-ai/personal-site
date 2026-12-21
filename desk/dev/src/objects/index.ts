import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as THREE from 'three'
import type { AppState } from '../types'


import { loadDesk } from '../../../src/objects/Desk'
import { loadDeskChair } from '../../../src/objects/DeskChair'
import { loadRoboticArm } from '../../../src/objects/RoboticArm'
import { loadBarrier } from '../../../src/objects/Barrier'
import { loadWall } from './Wall'
import { loadFloor } from './Floor'
import { loadCar } from './Car'
import { loadBike } from './Bike'
import { loadCessna } from './Cessna'
import { loadKPile } from './KPile'
import { loadEmergencyButton } from '../../../src/objects/EmergencyButton'
export { prepareBackroomsLoader, ensureBackroomsLoaded } from './Backrooms'
import { loadGitHubOctocat } from '../../../src/objects/GitHubOctocat'
import { loadEverythingBagel } from './EverythingBagel'
import { loadNapkin } from '../../../src/objects/Napkin'
import { loadIpodClassic } from './IpodClassic'
// Re-export objects that need additional parameters
export { loadComputer } from './Computer'
export { loadOscilloscope } from './OscilloscopeObject'
export { loadNotepad } from './NotepadObject'
export { loadDoor } from './Door'

// Leave space to stand at the desk and turn around on the gallery.
async function chairBesideDesk(loader: GLTFLoader, scene: THREE.Scene) {
    const staged = new THREE.Scene()
    await loadDeskChair(loader, staged)
    const chair = staged.children[0]
    chair.position.set(12.1,chair.position.y,1.3)
    chair.rotation.y = 1.17
    scene.add(chair)
}

// Load all simple objects that only need loader, scene, and state (or just loader and scene)
// Note: Door is loaded separately in main.ts to ensure it loads first
export function loadSimpleObjects(loader: GLTFLoader, scene: THREE.Scene, state: AppState): Promise<PromiseSettledResult<void>[]> {
    return Promise.allSettled([
        loadDesk(loader, scene),
        chairBesideDesk(loader, scene),
        loadRoboticArm(loader, scene, state),
        loadBarrier(loader, scene, state),
        loadWall(loader, scene, state),
        loadFloor(loader, scene, state),
        loadCar(loader, scene, state),
        loadBike(loader, scene, state),
        loadCessna(loader, scene, state),
        loadKPile(loader, scene, state),
        loadEmergencyButton(loader, scene, state),
        loadGitHubOctocat(loader, scene, state),
        loadEverythingBagel(loader, scene, state),
        loadNapkin(loader, scene, state),
        loadIpodClassic(loader, scene, state),
    ])
}
