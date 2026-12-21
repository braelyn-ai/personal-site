import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import fragmentShader from './surface.frag?raw'
import vertexShader from './surface.vert?raw'
import hallUrl from './assets/hall.glb?url'
import type { Walk } from './walk'
import { fillFloor } from './crowd'
import { clubRig } from './rig'
import { crowdShadows } from './shadows'
import beams from './beams.glsl?raw'
import { dust } from './dust'
import { deckLabels } from './decks'
import { addPosters } from './posters'

const finishes = ['Iron', 'Stone', 'Floor', 'Window', 'Amber', 'Ruby', 'Lens', 'Signal', 'Horn']

function noise() {
    const data = new Uint8Array(256 * 256)
    let seed = 140
    for (let i = 0; i < data.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        data[i] = seed >>> 24
    }
    const texture = new THREE.DataTexture(data, 256, 256, THREE.RedFormat)
    texture.magFilter = THREE.LinearFilter
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.needsUpdate = true
    return texture
}

export function createHall(state: AppState, camera: THREE.Camera, walk: Walk) {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const room = new THREE.Group()
    room.name = 'Turbinenhalle'
    const rig = clubRig()
    const shadows = crowdShadows(rig.heads)
    let last = 0
    let crowd: (() => void) | undefined
    const labels = deckLabels(room, state)
    const uniforms = {
        grain: { value: noise() },
        blockers: { value: shadows.texture },
        ...rig.uniforms,
        time: { value: 0 }, kick: { value: 0 },
        cue: { value: new THREE.Vector3() },
    }
    room.add(dust(uniforms, beams))
    const materials = finishes.map((name, i) => new THREE.ShaderMaterial({
        name, uniforms: { ...uniforms, finish: { value: i } }, vertexColors: true, vertexShader, fragmentShader: beams + fragmentShader,
    }))

    async function load(loader: GLTFLoader) {
        const [hall, dance] = await Promise.all([
            loader.loadAsync(hallUrl),
            fillFloor(room, loader, camera, state, walk, uniforms, shadows).catch(error => {
                console.warn('Floor performers unavailable', error)
                return undefined
            }),
        ])
        crowd = dance
        const { scene } = hall
        scene.traverse(child => {
            if (!(child instanceof THREE.Mesh)) return
            const finish = finishes.indexOf(child.material.name)
            if (finish >= 0) child.material = materials[finish]
            if (child.name.startsWith('Podium')) {
                child.userData.podium = true
                state.clubLinks.push(child)
            }
            if (child.name.startsWith('Booth')) state.clubLinks.push(child)
        })
        rig.mount(scene)
        room.add(scene)
        addPosters(room, state)
        state.clubReady = true
    }

    function update(time: number) {
        room.visible = !state.isIntro && !state.isEmergencyStopped && state.clubReady
        if (!room.visible) return
        labels()
        const fixed = motion.matches
        uniforms.time.value = fixed ? 0 : time % 3600
        const spectrum = state.analyser?.getFrequencyData()
        const bass = spectrum ? spectrum[1] / 255 : 0
        const pulse = Math.max(bass ** 5, (1 - state.beat % 1) ** 4)
        uniforms.kick.value = fixed ? 0 : pulse
        const elapsed = last && time > last ? Math.min(.13, time - last) : 0
        last = time
        rig.update(uniforms.time.value, uniforms.kick.value, state.currentLightShow, fixed ? 0 : elapsed)
        crowd?.()
        if (state.currentLightShow === 'lightShow3') uniforms.cue.value.set(.085, .135, .37)
        else if (state.currentLightShow === 'lightShow1') uniforms.cue.value.set(.22, .21, .29)
        else uniforms.cue.value.set(.42, .036, .01)
        if (!state.pixelationAnimationStartTime && state.musicFilter) {
            const distance = state.technoMusic?.position.distanceTo(camera.position) ?? 100
            const cutoff = state.filterEngaged ? 540 : 2500 + 11100 * (1 - THREE.MathUtils.smoothstep(distance, 8, 92))
            const cutoffHz = state.musicFilter.frequency
            cutoffHz.value += (cutoff - cutoffHz.value) * .18
        }
    }

    return { room, load, update, uniforms }
}
