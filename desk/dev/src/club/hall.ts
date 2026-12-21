import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import fragmentShader from './surface.frag?raw'
import vertexShader from './surface.vert?raw'
import hallUrl from './assets/hall.glb?url'
import { makeSignal } from './signal'
import { dust } from './dust'
import { deckLabels } from './decks'
import { addPosters } from './posters'

const finishes = ['Iron', 'Stone', 'Floor', 'Window', 'Amber', 'Ruby', 'Pulse', 'Signal']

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

export function createHall(state: AppState, cameraPosition: THREE.Vector3) {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const room = new THREE.Group()
    room.name = 'Turbinenhalle'
    const signal = makeSignal(room, state)
    const labels = deckLabels(room, state)
    const uniforms = {
        grain: { value: noise() },
        time: { value: 0 }, kick: { value: 0 },
        cue: { value: new THREE.Vector3() },
    }
    room.add(dust(uniforms.time, uniforms.cue))
    const materials = finishes.map((name, i) => new THREE.ShaderMaterial({
        name, uniforms: { ...uniforms, finish: { value: i } }, vertexColors: true, vertexShader, fragmentShader,
    }))

    async function load(loader: GLTFLoader) {
        const { scene } = await loader.loadAsync(hallUrl)
        scene.traverse(child => {
            if (!(child instanceof THREE.Mesh)) return
            const finish = finishes.indexOf(child.material.name)
            if (finish >= 0) child.material = materials[finish]
            if (child.name.startsWith('Booth')) state.clubLinks.push(child)
        })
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
        const pulse = Math.max(bass ** 5, (1 - (time * 140 / 60) % 1) ** 4)
        uniforms.kick.value = fixed ? 0 : pulse * (state.softLights ? .26 : 1)
        signal(uniforms.time.value, uniforms.kick.value, spectrum)
        const spot = state.raveLights.find(item => item.type === 'spot')!.light
        const level = spot.intensity / 300
        // Show 3 switches off the desk spots. Give the moving heads the CRT's
        // phosphor tint so the effect can be seen from above the turntables.
        if (state.currentLightShow === 'lightShow3') uniforms.cue.value.set(.038, .32, .195)
        else uniforms.cue.value.set(.19 + spot.color.r * level * .78, .005 + spot.color.g * level * .58, .01 + spot.color.b * level * .65)
        if (!state.pixelationAnimationStartTime && state.musicFilter) {
            const distance = state.technoMusic?.position.distanceTo(cameraPosition) ?? 100
            const cutoff = state.filterEngaged ? 540 : 2500 + 11100 * (1 - THREE.MathUtils.smoothstep(distance, 8, 92))
            const cutoffHz = state.musicFilter.frequency
            cutoffHz.value += (cutoff - cutoffHz.value) * .18
        }
    }

    return { room, load, update, uniforms }
}
