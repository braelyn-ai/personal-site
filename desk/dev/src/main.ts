import { doorZ } from './club/path'
import { colorType, createRenderBudget } from './utils/renderBudget'
import './style.css'
import { startVisit } from './club/analytics'
import { trackPageview } from './utils/trackEvent'
import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { AfterimagePass } from './animations/afterimage'
import { Terminal } from './meshes/Terminal'
import { Oscilloscope } from '../../src/meshes/Oscilloscope'
import { Notepad } from './meshes/Notepad'
import { loadSimpleObjects, loadComputer, loadOscilloscope, loadNotepad, loadDoor, prepareBackroomsLoader } from './objects/index'
import { createAnimationLoop } from './animate'

import { state } from './state'
import { setupLights } from '../../src/setup/lights'
import { compactModels } from './utils/compactModels'
import { setupInteractions } from './interaction'
import { setupInputListeners } from './input'
import { createDeathOverlay } from '../../src/utils/deathScreen'
import { prewarm } from './utils/prewarm'
import { isMobileDevice, setupMobile, viewport } from './mobile'
import { Walk } from './club/walk'
import { createRenderer, loading, unavailable } from './club/entry'
import { createHall } from './club/hall'
import { warehouse } from './home/room'
import { lighting } from '../lighting.js'

const IS_MOBILE = isMobileDevice()
setupMobile()

const renderer = createRenderer()
if (renderer) start(renderer)

function start(renderer: THREE.WebGLRenderer) {
    // --- CONSTANTS ---
    const DEFAULT_POS = new THREE.Vector3(1, 4, 8)
    const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0)
    const INTRO_POS = new THREE.Vector3(1, 4, doorZ + 8)
    const INTRO_TARGET = new THREE.Vector3(0, 0, doorZ - 12)

    // --- SCENE SETUP ---
    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x050505, 0.02)
    RectAreaLightUniformsLib.init()

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
    // Start camera at intro position (further back, behind the door)
    camera.position.copy(INTRO_POS)
    camera.lookAt(INTRO_TARGET)

    // Geometry renders to offscreen targets. The canvas only receives a fullscreen quad.
    const updateLoading = loading(state)
    renderer.setPixelRatio(1)
    renderer.shadowMap.enabled = true
    if (IS_MOBILE) renderer.shadowMap.type = THREE.BasicShadowMap
    renderer.toneMapping = THREE.ReinhardToneMapping
    renderer.domElement.style.position = 'absolute'
    renderer.domElement.style.top = '0'
    renderer.domElement.style.zIndex = '1'
    document.body.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.enabled = false // Locked by default

    // --- LIGHTING ---
    setupLights(scene, state)
    const budget = createRenderBudget(scene, renderer, state)
    budget.resize()
    const walk = new Walk(state)
    const hall = createHall(state, camera, walk)
    const type = colorType(renderer)
    const studio = lighting(scene, camera, state, IS_MOBILE, hall.uniforms, type, walk)
    const home = warehouse(state, renderer, camera, studio.day, IS_MOBILE)
    scene.add(home.building)

    // --- TERMINAL ---
    const terminal = new Terminal()
    terminal.onTypingStart = () => {
        if (state.isFocusingOnScreen && !state.isTypingOnScreen) {
            state.isTypingOnScreen = true
        }
    }
    const oscilloscope = new Oscilloscope()
    const notepad = new Notepad()

    // --- ASSET LOADING ---
    const loader = new GLTFLoader(IS_MOBILE ? compactModels() : undefined)

    // A blocked decoder must not leave the visitor waiting at a black screen.
    async function loadRoom() {
        await MeshoptDecoder.ready
        if (!MeshoptDecoder.supported) {
            unavailable('The room needs WebAssembly to load the models.')
            return
        }
        loader.setMeshoptDecoder(MeshoptDecoder)
        prepareBackroomsLoader(loader, scene, state)
        await loadDoor(loader, scene, state)
        if (!state.doorUI) {
            unavailable('The room could not load. Check your connection or visit the blog.')
            return
        }
        studio.shade(state.doorPivot)
        state.doorWalls.forEach(studio.shade)
        // Load into an offscreen staging scene so the render loop never compiles
        // shaders or uploads textures synchronously while models stream in.
        // allSettled: one broken model shouldn't keep the door shut forever.
        const staging = new THREE.Scene()
        await Promise.allSettled([
            loadSimpleObjects(loader, staging, state),
            loadComputer(loader, staging, terminal, state),
            loadOscilloscope(loader, staging, oscilloscope, state),
            hall.load(loader).catch(error => console.warn('Hall unavailable', error)),
            loadNotepad(loader, staging, state, notepad),
        ])
        if (import.meta.env.VITE_CAPTURE === 'true' && location.pathname.startsWith('/dev')) {
            const { capture } = await import('../capture.js')
            const link = document.createElement('a')
            link.href = URL.createObjectURL(new Blob([capture(staging)]))
            link.download = 'desk.vox'
            link.click()
        }
        studio.shade(staging)
        // Warm the visitor shader and the hand tattoos before the chair
        // turns. The first-person mesh lives outside the hall for culling.
        staging.add(hall.room,hall.corridor)
        try {
            await prewarm(renderer, staging, camera, scene)
        } catch (err) {
            console.warn('Scene warm-up failed, continuing without it:', err)
        }
        // Move everything into the real scene in one go. World transforms are
        // unchanged because the staging scene sits at the origin.
        scene.add(hall.corridor)
        budget.stage(staging, hall.room)
        try {
            // Complete the hidden draw with the rig in the scene. The
            // first visible frame of the slide then reuses its buffers.
            hall.corridor.visible = true
            budget.warmRoom(camera)
        } catch (err) {
            console.warn('Offscreen desk draw failed', err)
        } finally {
            hall.corridor.visible = false
        }
        state.introSceneReady = true
    }

    loadRoom().catch(error => {
        console.error('Unable to prepare the room', error)
        unavailable('The room could not load. Check your connection or visit the blog.')
    })

    // --- POST PROCESSING ---
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type }))

    const renderPass = new RenderPass(scene, camera)
    const renderPixelatedPass = studio.pass

    // The pixelated pass renders the scene at reduced resolution, so it is
    // also the cheaper option on phones
    renderPass.enabled = false
    composer.addPass(renderPass)
    composer.addPass(renderPixelatedPass)

    const afterimage = new AfterimagePass(scene, camera, IS_MOBILE, type, walk.drift)

    // Create death screen overlay
    createDeathOverlay()

    composer.addPass(afterimage)

    const bloomPass = studio.bloom
    const crtPass = studio.crt
    composer.addPass(bloomPass)
    composer.addPass(crtPass)

    // --- INTERACTION ---
    const updateControls = setupInteractions(camera, scene, state, notepad, terminal, crtPass, renderer.domElement, walk, home,
        () => prewarm(renderer, scene, camera))
    setupInputListeners(
        state,
        terminal,
        renderPixelatedPass,
        crtPass,
        bloomPass,
        renderPass,
        controls,
        camera,
        DEFAULT_POS,
        DEFAULT_TARGET
    )

    // --- ANIMATION LOOP ---
    const animate = createAnimationLoop({
        walk,
        updateRoom(time) {
            hall.update(time)
            updateLoading(home.update(time, loader))
            updateControls()
        },
        beforeRender: budget.beforeRender,
        controls,
        camera,
        state,
        crtPass,
        terminal,
        oscilloscope,
        composer,
        renderPixelatedPass,
        afterimage
    })

    // --- RESIZE ---
    function placeViewport() {
        const { left, top, height } = viewport()
        const style = document.documentElement.style
        style.setProperty('--view-x', left + 'px')
        style.setProperty('--view-y', top + 'px')
        style.setProperty('--view-height', height + 'px')
    }

    function handleResize() {
        placeViewport()
        const { width, height } = viewport()
        terminal.resizeView(width, height)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        budget.resize(composer)
        crtPass.uniforms['resolution'].value.set(width, height)
    }
    window.visualViewport?.addEventListener('resize', handleResize)
    window.visualViewport?.addEventListener('scroll', placeViewport)
    window.addEventListener('resize', handleResize)
    // iOS sometimes reports stale sizes right after rotating, so check again shortly after
    window.addEventListener('orientationchange', () => setTimeout(handleResize, 300))

    handleResize()
    animate()

    trackPageview()
    startVisit(state, walk, IS_MOBILE)
}
