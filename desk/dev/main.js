import { createRenderBudget } from '../src/utils/renderBudget'
import { lighting } from './lighting'
import '../src/style.css'
import { trackPageview } from '../src/utils/trackEvent'
import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { WhiteOutShader } from '../src/shaders/WhiteOutShader'
import { Terminal } from '../src/meshes/Terminal'
import { Oscilloscope } from '../src/meshes/Oscilloscope'
import { Notepad } from '../src/meshes/Notepad'
import {
  loadSimpleObjects,
  loadComputer,
  loadOscilloscope,
  loadNotepad,
  loadDoor,
  prepareBackroomsLoader,
} from '../src/objects/index'
import { createAnimationLoop } from '../src/animate'

import { state } from '../src/state'
import { setupLights } from '../src/setup/lights'
import { setupInteractions } from '../src/interaction'
import { setupInputListeners } from '../src/input'
import { createDeathOverlay } from '../src/utils/deathScreen'
import { prewarm } from '../src/utils/prewarm'
import { isMobileDevice, setupMobile, MOBILE_DESK_ENABLED } from '../src/mobile'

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

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
)
// Start camera at intro position (further back, behind the door)
camera.position.copy(INTRO_POS)
camera.lookAt(INTRO_TARGET)

// All rendering goes through the offscreen HDR pass.
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance',
})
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
const studio = lighting(scene, camera, state, !IS_MOBILE || MOBILE_DESK_ENABLED)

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
dracoLoader.setDecoderPath('/draco/')
loader.setDRACOLoader(dracoLoader)

// If the decoder can't start (e.g. WebAssembly blocked), still load the scene;
// only meshopt-compressed models will fail instead of the whole page staying black
Promise.resolve(MeshoptDecoder.ready)
  .then(
    () => MeshoptDecoder.supported && loader.setMeshoptDecoder(MeshoptDecoder),
    (err) => console.warn('Meshopt decoder unavailable:', err),
  )
  .then(() => {
    prepareBackroomsLoader(loader, scene, state)

    // Load door and walls first, then load everything else
    loadDoor(loader, scene, state).then(() => {
      studio.shade(state.doorPivot)
      state.doorWalls.forEach(studio.shade)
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
        if (import.meta.env.VITE_CAPTURE === 'true') {
          const { capture } = await import('./capture')
          const link = document.createElement('a')
          link.href = URL.createObjectURL(new Blob([capture(staging)]))
          link.download = 'desk.vox'
          link.click()
        }
        studio.shade(staging)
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
const renderPixelatedPass = studio.pass

renderPass.enabled = false
composer.addPass(renderPass)
composer.addPass(renderPixelatedPass)

const whiteOutPass = new ShaderPass(WhiteOutShader)
whiteOutPass.uniforms['resolution'].value = new THREE.Vector2(
  window.innerWidth,
  window.innerHeight,
)
whiteOutPass.uniforms['fadeAmount'].value = 0.0
whiteOutPass.enabled = false // Disabled by default

// Create death screen overlay
createDeathOverlay()

composer.addPass(whiteOutPass)

const bloomPass = studio.bloom
composer.addPass(bloomPass)
const crtPass = studio.crt
composer.addPass(crtPass)

// --- INTERACTION ---
setupInteractions(camera, scene, state, notepad, terminal, crtPass, () =>
  prewarm(renderer, scene, camera),
)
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
  DEFAULT_TARGET,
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
  whiteOutPass,
})

// --- RESIZE ---
function handleResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  // In portrait (phones, before entering), widen the view so the door links fit across
  camera.fov =
    camera.aspect < 1
      ? Math.max(
          75,
          THREE.MathUtils.radToDeg(2 * Math.atan(0.5 / camera.aspect)),
        )
      : 75
  camera.updateProjectionMatrix()
  budget.resize(composer)
  crtPass.uniforms['resolution'].value.set(
    window.innerWidth,
    window.innerHeight,
  )
  whiteOutPass.uniforms['resolution'].value.set(
    window.innerWidth,
    window.innerHeight,
  )
}
window.addEventListener('resize', handleResize)
// iOS sometimes reports stale sizes right after rotating, so check again shortly after
window.addEventListener('orientationchange', () =>
  setTimeout(handleResize, 300),
)

handleResize()
animate()

trackPageview()
