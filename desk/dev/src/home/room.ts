import * as T from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import vertexShader from './daylight.vert?raw'
import fragmentShader from './daylight.frag?raw'
import { entrance } from './plan'
import { turntablePrint } from '../club/decks'
import { listener } from '../sound'
import { mechanisms, shelfCameras } from './mechanisms'
import { contactSheet } from './photos'
import { markFound } from '../easterEggs'
import { graphics } from './graphics'
import { updateInstruments } from './instruments'
import { details } from './details'
import { vanityMirror } from './mirror'
import warehouseUrl from '../club/assets/warehouse.glb?url'
import contactUrl from '../club/assets/footprint.png?url'
import gateUrl from '../club/assets/golden-gate.webp?url'

export function warehouse(state: AppState, renderer: T.WebGLRenderer, camera: T.Camera,
    light: { grain: T.IUniform, sunlight: T.IUniform, toSun: T.IUniform, sunDirection: T.IUniform }, mobile: boolean) {
    // Separate scene to let the orthographic sun see only the day room.
    const building = new T.Scene()
    building.name = 'Workshop'
    building.position.set(entrance.x, entrance.floor, entrance.z)
    building.rotation.y = Math.PI / 2
    building.scale.setScalar(entrance.units)
    building.visible = false
    const interactive = mechanisms(state,listener)
    const resolution = Math.min(renderer.capabilities.maxTextureSize, mobile ? 2048 : 3072)
    // White leaves the floor lit while the baked contact shadows download.
    const unshaded = new T.DataTexture(new Uint8Array([255,255,255,255]), 1, 1)
    unshaded.needsUpdate = true
    const uniforms = {
        grain: light.grain, sunlight: light.sunlight, toSun: light.toSun, sunDirection: light.sunDirection,
        atlas: { value: null as T.Texture | null }, contact: { value: unshaded as T.Texture },
        gate: { value: null as T.Texture | null },
        deck: { value: turntablePrint() },
        relaxHair: { value: interactive.relaxHair }, shelfGap: { value: interactive.shelfGap },
        gauges: { value: new T.Vector2() },
        lightSize: { value: 1.21 / resolution }, time: { value: 0 }, rpm: { value: 0 },
        spin: { value: 0 }, lock: { value: 0 }, height: { value: .91 }, fridgeLight: { value: 0 }, headlights: { value: 1 },
    }
    const decals = { value: null as T.Texture | null }
    const surfaces = new Map<string,T.ShaderMaterial>()
    function finish(kind: string) {
        let surface = surfaces.get(kind)
        if (!surface) {
            surface = new T.ShaderMaterial({
                name: kind, vertexShader, fragmentShader, vertexColors: true,
                uniforms: kind === 'Detail' ? { ...uniforms, atlas: decals } : uniforms,
                defines: kind === 'Detail' ? { PRINT: 1, DETAIL: 1 } : { [kind.toUpperCase()]: 1 },
                side: T.DoubleSide, transparent: kind === 'Glass', depthWrite: kind !== 'Glass', forceSinglePass: true,
            })
            surfaces.set(kind, surface)
        }
        return surface
    }

    const sun = new T.OrthographicCamera(-108,108,90,-90,10,388)
    const focus = new T.Vector3(-126,-8,79)
    const { x, y, z } = uniforms.sunDirection.value
    sun.position.copy(focus).addScaledVector(new T.Vector3(z,y,-x),200)
    sun.lookAt(focus)
    sun.layers.set(3)
    sun.updateMatrixWorld()
    uniforms.toSun.value.makeScale(.5,.5,.5).setPosition(.5,.5,.5)
        .multiply(sun.projectionMatrix).multiply(sun.matrixWorldInverse)
    const cast = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
    const shadows = new T.WebGLRenderTarget(resolution,resolution, {
        depthTexture: new T.DepthTexture(resolution,resolution,T.UnsignedIntType),
        format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter,
    })
    let dirty = true
    renderer.domElement.addEventListener('webglcontextrestored', () => { dirty = true })

    function traceSun() {
        const previous = renderer.getRenderTarget()
        try {
            building.overrideMaterial = cast
            renderer.setRenderTarget(shadows)
            renderer.clear()
            renderer.render(building, sun)
            uniforms.sunlight.value = shadows.depthTexture
            dirty = false
        } finally {
            building.overrideMaterial = null
            renderer.setRenderTarget(previous)
        }
    }

    let reflect: ReturnType<typeof vanityMirror>
    let prints: ReturnType<typeof contactSheet>
    // Start the artwork once. A slow print or a missing shadow map must
    // never lock the inner door or make us download the geometry again.
    async function applyTexture(slot: T.IUniform<T.Texture | null>, image: Promise<T.Texture>) {
        try {
            const texture = await image
            slot.value?.dispose()
            slot.value = texture
        } catch (error) {
            console.warn('Workshop texture unavailable', error)
        }
    }
    let pending = false
    let retryAt = 0, failures = 0
    async function load(loader: GLTFLoader) {
        if (state.warehouseReady || pending || performance.now() < retryAt) return
        pending = true
        try {
            const model = loader.loadAsync(warehouseUrl)
            if (!failures) {
                void applyTexture(uniforms.contact, new T.TextureLoader().loadAsync(contactUrl))
                void applyTexture(uniforms.gate, new T.TextureLoader().loadAsync(gateUrl).then(paint => {
                    paint.colorSpace = T.SRGBColorSpace
                    paint.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy())
                    return paint
                }))
                void applyTexture(uniforms.atlas, graphics())
                void applyTexture(decals, details())
            }
            const { scene } = await model
            scene.traverse(child => {
                if (!(child instanceof T.Mesh)) return
                const kind = child.name.startsWith('Outside') && child.material.name === 'Solid' ? 'Outside' : child.material.name
                const cameraBody = kind === 'Solid' && shelfCameras.some(([mesh]) => child.name === mesh+'_Solid')
                child.material = finish(cameraBody ? 'Camera' : kind)
                if (kind === 'Solid' || child.name === 'ShoeiBlue_Detail' || child.name === 'EllieInk_Detail') child.layers.enable(3)
            })
            interactive.mount(scene)
            building.add(scene)
            prints = contactSheet(building)
            reflect = vanityMirror(building,renderer,mobile)
            state.warehouseReady = true
        } catch (error) {
            retryAt = performance.now() + 1000 * 2 ** Math.min(failures, 3)
            failures++
            console.warn('Workshop model unavailable', error)
        } finally {
            pending = false
        }
    }
    let frame = 0, shadowTime = 0
    function update(time: number, loader: GLTFLoader) {
        const active = !state.isIntro && !state.isEmergencyStopped && state.clubReady
        // A brief flash of the floor in the desk sequence is not an
        // approach to the warehouse. Avoid loading the model over the cut.
        const approaching = !state.trip && camera.position.z > 28 && camera.position.x < 14
        const pastOuterDoor = camera.position.x < -61
        if (active && !state.warehouseReady && (approaching || pastOuterDoor)) void load(loader)
        building.visible = active && state.warehouseReady && pastOuterDoor
        if (active && pastOuterDoor && !state.warehouseReady) return failures ? 'retrying warehouse…' : 'loading warehouse…'
        if (!building.visible) return
        uniforms.time.value = state.softLights ? 0 : time % 3600
        uniforms.rpm.value = state.engineRpm ?? 0
        const dt = T.MathUtils.clamp(time-frame,0,.12)
        updateInstruments(uniforms.gauges.value,uniforms.rpm.value,dt)
        if (prints && !state.vehicle && !state.heldItem && prints(camera, dt)) {
            prints = undefined
            markFound('contact_sheet')
        }
        const { moving, spin, lock, height, fridgeLight, headlights } = interactive.step(dt,camera.position)
        frame = time
        uniforms.spin.value = spin
        uniforms.lock.value = lock
        uniforms.height.value = height
        uniforms.fridgeLight.value = fridgeLight
        uniforms.headlights.value = headlights
        dirty ||= moving
        if (dirty && (!moving || time-shadowTime > .12)) {
            traceSun()
            shadowTime = time
        }
        reflect?.(camera)
    }
    return {
        building, update, load, dashboard: interactive.dashboard, hoodOpen: interactive.hoodOpen,
        hit: (ray: T.Raycaster) => building.visible ? interactive.hit(ray) : undefined,
        nearby: () => building.visible ? interactive.nearby(camera.position) : [],
    }
}

export type Warehouse = ReturnType<typeof warehouse>
