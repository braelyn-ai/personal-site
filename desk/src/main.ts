import { createRenderBudget } from './utils/renderBudget'
import './style.css'
import { trackPageview } from './utils/trackEvent'
import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { CRTShader } from './shaders/CRTShader'
import { WhiteOutShader } from './shaders/WhiteOutShader'
import { Terminal } from './meshes/Terminal'
import { Oscilloscope } from './meshes/Oscilloscope'
import { Notepad } from './meshes/Notepad'
import { loadSimpleObjects, loadComputer, loadOscilloscope, loadNotepad, loadDoor, prepareBackroomsLoader } from './objects/index'
import { createAnimationLoop } from './animate'

import { state } from './state'
import { setupLights } from './setup/lights'
import { setupInteractions } from './interaction'
import { setupInputListeners } from './input'
import { createDeathOverlay } from './utils/deathScreen'
import { prewarm } from './utils/prewarm'
import { isMobileDevice, setupMobile, MOBILE_DESK_ENABLED } from './mobile'

const IS_MOBILE = isMobileDevice()
setupMobile()

// --- CONSTANTS ---
const DEFAULT_POS = new THREE.Vector3(1, 4, 8)
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0)
const INTRO_POS = new THREE.Vector3(1, 4, 20)
const INTRO_TARGET = new THREE.Vector3(0, 0, 0)

// --- SCENE SETUP ---
const scene = new THREE.Scene()
scene.fog = new THREE.FogExp2(0x050505, 0.02)
RectAreaLightUniformsLib.init()

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
// Start camera at intro position (further back, behind the door)
camera.position.copy(INTRO_POS)
camera.lookAt(INTRO_TARGET)

// Geometry renders to offscreen targets. The canvas only receives a fullscreen quad.
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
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
const loader = new GLTFLoader()

// Setup Draco decoder for compressed models
const dracoLoader = new DRACOLoader()
// Decoder is bundled in public/draco (copied from three/examples/jsm/libs/draco/gltf)
dracoLoader.setDecoderPath(`${import.meta.env.BASE_URL}draco/`)
loader.setDRACOLoader(dracoLoader)

// If the decoder can't start (e.g. WebAssembly blocked), still load the scene;
// only meshopt-compressed models will fail instead of the whole page staying black
Promise.resolve(MeshoptDecoder.ready).then(
    () => MeshoptDecoder.supported && loader.setMeshoptDecoder(MeshoptDecoder),
    (err: unknown) => console.warn('Meshopt decoder unavailable:', err)
).then(() => {
    prepareBackroomsLoader(loader, scene, state)

    // Load door and walls first, then load everything else
    loadDoor(loader, scene, state).then(() => {
        if (IS_MOBILE && !MOBILE_DESK_ENABLED) return
        // Load into an offscreen staging scene so the render loop never compiles
        // shaders or uploads textures synchronously while models stream in.
        // allSettled: one broken model shouldn't keep the door shut forever.
        const staging = new THREE.Scene()
        Promise.allSettled([
            loadSimpleObjects(loader, staging, state),
            loadComputer(loader, staging, terminal, state),
            loadOscilloscope(loader, staging, oscilloscope),
            loadNotepad(loader, staging, state, notepad),
        ]).then(async () => {
            try {
                await prewarm(renderer, staging, camera, scene)
            } catch (err) {
                console.warn('Scene warm-up failed, continuing without it:', err)
            }
            // Move everything into the real scene in one go. World transforms are
            // unchanged because the staging scene sits at the origin.
            budget.stage(staging)
            try {
                budget.warmRoom(camera)
            } catch (err) {
                console.warn('Offscreen desk draw failed', err)
            }
            state.introSceneReady = true
        })
    })
})

// --- POST PROCESSING ---
const composer = new EffectComposer(renderer)

const renderPass = new RenderPass(scene, camera)
const renderPixelatedPass = new RenderPixelatedPass(1.5, scene, camera)

// The pixelated pass renders the scene at reduced resolution, so it is
// also the cheaper option on phones
renderPass.enabled = false
composer.addPass(renderPass)
composer.addPass(renderPixelatedPass)

const whiteOutPass = new ShaderPass(WhiteOutShader)
whiteOutPass.uniforms['resolution'].value = new THREE.Vector2(window.innerWidth, window.innerHeight)
whiteOutPass.uniforms['fadeAmount'].value = 0.0
whiteOutPass.enabled = false // Disabled by default

// Create death screen overlay
createDeathOverlay()

composer.addPass(whiteOutPass)

const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    1.5, 0.4, 0.85
)
bloomPass.strength = 0.8
bloomPass.radius = 0.5
bloomPass.threshold = 0.7
composer.addPass(bloomPass)

const crtPass = new ShaderPass(CRTShader)
crtPass.uniforms['resolution'].value = new THREE.Vector2(window.innerWidth, window.innerHeight)
crtPass.uniforms['vignetteStrength'].value = 1.0 // Default full vignette
composer.addPass(crtPass)

const outputPass = new OutputPass()
composer.addPass(outputPass)

// --- INTERACTION ---
setupInteractions(camera, scene, state, notepad, terminal, crtPass, () => prewarm(renderer, scene, camera))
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
    beforeRender: budget.beforeRender,
    controls,
    camera,
    state,
    crtPass,
    terminal,
    oscilloscope,
    composer,
    renderPixelatedPass,
    whiteOutPass
})

// --- RESIZE ---
function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight
    // In portrait (phones, before entering), widen the view so the door links fit across
    camera.fov = camera.aspect < 1
        ? Math.max(75, THREE.MathUtils.radToDeg(2 * Math.atan(0.5 / camera.aspect)))
        : 75
    camera.updateProjectionMatrix()
    budget.resize(composer)
    crtPass.uniforms['resolution'].value.set(window.innerWidth, window.innerHeight)
    whiteOutPass.uniforms['resolution'].value.set(window.innerWidth, window.innerHeight)
}
window.addEventListener('resize', handleResize)
// iOS sometimes reports stale sizes right after rotating, so check again shortly after
window.addEventListener('orientationchange', () => setTimeout(handleResize, 300))

handleResize()
animate()

trackPageview()
