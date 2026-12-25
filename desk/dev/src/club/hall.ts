import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import fragmentShader from './surface.frag?raw'
import vertexShader from './surface.vert?raw'
import cityShader from './city.frag?raw'
import glassShader from './glass.frag?raw'
import washroomShader from './washroom.frag?raw'
import hallUrl from './assets/hall.glb?url'
import type { Walk } from './walk'
import { Handoff } from './handoff'
import { templeDeck } from './templeDeck'
import { fillFloor } from './crowd'
import { clubRig, stillBeat } from './rig'
import { crowdShadows } from './shadows'
import beams from './beams.glsl?raw'
import { dust } from './dust'
import { mixerPrint, turntablePrint } from './decks'
import { addPosters } from './posters'
import { flyposting, signature } from './flyposting'
import { sightlines } from './sightlines'
import { passage } from '../home/plan'

const finishes = ['Iron', 'Stone', 'Floor', 'Window', 'Amber', 'Ruby', 'Lens', 'Signal', 'Horn', 'Console', 'Batten', 'Deck']
const street = ['Facade','Street','Apartment','Tower','Beacon','Tarmac','Sky']
const washroom = ['Enamel','Inox','Partition','Bottle','Fixture']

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
    const corridor = new THREE.Group()
    const leaves: THREE.Mesh[] = []
    corridor.name = 'Sound lock'
    corridor.visible = false
    room.name = 'Turbinenhalle'
    const rig = clubRig()
    const throughDoors = sightlines()
    const shadows = crowdShadows(rig.heads)
    let last = 0
    const handoff = new Handoff()
    let deck: ReturnType<typeof templeDeck> | undefined
    let crowd: (() => void) | undefined
    const uniforms = {
        grain: { value: noise() },
        panel: { value: mixerPrint() },
        deck: { value: turntablePrint() },
        platterAngle: { value: new THREE.Vector2() },
        levels: { value: new THREE.Vector4(0,0,0,0) },
        crossfade: { value: -1 },
        palms: { value: [new THREE.Vector3(),new THREE.Vector3()] },
        signature: { value: signature() },
        blockers: { value: shadows.texture },
        sunlight: { value: null as THREE.DepthTexture | null },
        toSun: { value: new THREE.Matrix4() },
        ...rig.uniforms,
        time: { value: 0 }, kick: { value: 0 },
        cue: { value: new THREE.Vector3() },
    }
    const particles = dust(uniforms, beams)
    room.add(particles)
    const pit = new THREE.Box3(new THREE.Vector3(-44,-27,12),new THREE.Vector3(44,18,101))
    const materials = finishes.map((name, i) => new THREE.ShaderMaterial({
        name, uniforms: { ...uniforms, finish: { value: i } }, vertexColors: true, vertexShader, fragmentShader: beams + fragmentShader,
    }))
    materials[finishes.indexOf('Window')] = new THREE.ShaderMaterial({
        name: 'Window', uniforms, vertexShader, fragmentShader: glassShader, vertexColors: true,
        side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true,
    })
    const outside = street.map((name, i) => new THREE.ShaderMaterial({
        name, uniforms: { ...uniforms, finish: { value: i } }, vertexShader, vertexColors: true, fragmentShader: cityShader,
    }))
    const fixtures = washroom.map((name, i) => new THREE.ShaderMaterial({
        name, uniforms: { ...uniforms, finish: { value: i } }, vertexShader, vertexColors: true, fragmentShader: washroomShader,
    }))
    const alleys = [-1,1].map(side => ({
        objects: [] as THREE.Mesh[],
        bounds: new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(side*49,1,44), new THREE.Vector3(1,48,138)),
    }))
    const view = new THREE.Matrix4(), frustum = new THREE.Frustum()

    async function load(loader: GLTFLoader) {
        const [hall, dance] = await Promise.all([
            loader.loadAsync(hallUrl),
            fillFloor(room, corridor, loader, camera, state, walk, uniforms, shadows,throughDoors.visible,handoff).catch(error => {
                console.warn('Floor performers unavailable', error)
                return undefined
            }),
        ])
        crowd = dance
        const { scene } = hall
        const tunnel: THREE.Mesh[] = []
        scene.traverse(child => {
            if (!(child instanceof THREE.Mesh)) return
            const finish = finishes.indexOf(child.material.name)
            if (finish >= 0) child.material = materials[finish]
            if (/^(Passage|Baffle)/.test(child.name)) tunnel.push(child)
            const fixture = washroom.indexOf(child.material.name)
            if (fixture >= 0) child.material = fixtures[fixture]
            const exterior = street.indexOf(child.material.name)
            if (exterior >= 0) {
                child.material = outside[exterior]
                child.userData.windowView = true
                alleys[Number(child.name.startsWith('East'))].objects.push(child)
            }
            if (child.name.startsWith('Podium')) {
                child.userData.podium = true
                state.clubLinks.push(child)
            }
            if (child.name.includes('stairs')) {
                child.userData.stairs = true
                state.clubLinks.push(child)
            }
            if (child.name.startsWith('Booth')) state.clubLinks.push(child)
        })
        for (const mesh of tunnel) {
            corridor.attach(mesh)
            if (mesh.name.startsWith('Baffle')) {
                mesh.userData.rest = mesh.position.z
                leaves.push(mesh)
            }
        }
        deck = templeDeck(scene,state.temple,handoff,uniforms.palms,uniforms.platterAngle.value)
        rig.mount(scene)
        room.add(scene)
        addPosters(room, state)
        flyposting(room)
        state.clubReady = true
    }

    function update(time: number) {
        const allowed = !state.isIntro && !state.isEmergencyStopped && state.clubReady
        const x = camera.position.x
        corridor.visible = allowed || !!walk.arrival
        room.visible = allowed && x > -61.5
        if (allowed) {
            const door = passage(x, state.warehouseReady)
            for (const mesh of leaves) {
                const gap = mesh.name[6] === '0' ? door.club : door.loft
                mesh.visible = gap < 1
                mesh.position.z = mesh.userData.rest + (mesh.name[7] === 'A' ? -5 : 5) * gap
            }
        }
        // The visitor's wrists catch the club's edge light before we
        // draw the main hall. Keep that colour through the end of the sit.
        if (state.currentLightShow === 'lightShow3') uniforms.cue.value.set(.085, .135, .37)
        else if (state.currentLightShow === 'lightShow1') uniforms.cue.value.set(.22, .21, .29)
        else uniforms.cue.value.set(.42, .036, .01)
        if (!room.visible) {
            if (corridor.visible) crowd?.()
            return
        }
        camera.updateWorldMatrix(true,false)
        frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
        throughDoors.update(camera.position,frustum)
        particles.visible = frustum.intersectsBox(pit) && throughDoors.visible(pit)
        for(const head of rig.heads) head.yoke.visible=particles.visible
        for (const { bounds, objects } of alleys) {
            const visible = x > -49.1 && frustum.intersectsBox(bounds) && throughDoors.visible(bounds)
            for (const mesh of objects) mesh.visible = visible
        }
        const fixed = motion.matches
        uniforms.time.value = fixed ? 0 : time % 3600
        const spectrum = state.analyser?.getFrequencyData()
        const bass = spectrum ? spectrum[1] / 255 : 0
        const pulse = Math.max(bass ** 5, (1 - state.beat % 1) ** 4)
        uniforms.kick.value = fixed ? 0 : pulse
        const elapsed = last && time > last ? Math.min(.13, time - last) : 0
        last = time
        handoff.update(state.temple,elapsed,fixed)
        uniforms.crossfade.value = deck?.(state.track,elapsed,fixed) ?? -1
        if (fixed) uniforms.levels.value.set(.57,.53,.74,.7)
        else if (camera.position.z > 42) state.readMeters?.(uniforms.levels.value,elapsed)
        rig.update(uniforms.time.value, uniforms.kick.value, state.currentLightShow, fixed ? 0 : elapsed, fixed ? stillBeat : state.beat)
        for (const palm of uniforms.palms.value) palm.set(0,0,0)
        crowd?.()
        if (!state.pixelationAnimationStartTime && state.musicFilter) {
            const distance = state.technoMusic?.position.distanceTo(camera.position) ?? 100
            const cutoff = 2500 + 11100 * (1 - THREE.MathUtils.smoothstep(distance, 8, 92))
            const cutoffHz = state.musicFilter.frequency
            cutoffHz.value += (cutoff - cutoffHz.value) * .18
        }
    }

    return { room, corridor, load, update, uniforms }
}
