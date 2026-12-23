import * as T from 'three'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { CRTShader } from '../src/shaders/CRTShader'
import surface from './surface.frag?raw'
import volume from './volume.frag?raw'
import beams from './src/club/beams.glsl?raw'
import resolve from './resolve.frag?raw'
import finish from './finish.frag?raw'
import giUrl from './irradiance.gi?url'

const vertexShader =
  'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
function probes(bytes, w, h, d) {
  const field = new T.Data3DTexture(bytes, w, h, d)
  field.format = T.RGBAFormat
  field.magFilter = field.minFilter = T.LinearFilter
  field.needsUpdate = true
  return field
}
export function lighting(scene, camera, state, mobile, hall, type, walk) {
  // The desk retains a static wall wash. The hall shades its own rig.
  state.raveLights = state.raveLights.filter(({ light, type }, i) => {
    if (type === 'rect' && [0, 2, 4, 8].includes(i)) return true
    scene.remove(light)
    if (light.target) scene.remove(light.target)
    return false
  })
  if (state.bouncingLight) scene.remove(state.bouncingLight)
  const key = state.roomLights.find((l) => l.isSpotLight)
  key.shadow.normalBias = 0.012
  key.shadow.bias = -0.00022
  key.shadow.radius = 2
  // The terminal phosphor and warning bulb colour the housing without
  // turning the keyboard, bare metal and paper into coloured lights.
  const neutral = new T.Color()
  for (const light of state.roomLights) {
    if (!light.isDirectionalLight && !light.isPointLight) continue
    const rgb = light.color
    const level = .26 * rgb.r + .65 * rgb.g + .09 * rgb.b
    rgb.lerp(neutral.setScalar(level), light.isDirectionalLight ? .81 : .38)
    if (light.isPointLight) light.intensity *= .73
  }
  const day = {
    grain: hall.grain,
    sunlight: hall.sunlight,
    toSun: hall.toSun,
    sunDirection: { value: new T.Vector3(1,.577,-.35).normalize() },
  }
  const uniforms = {
    ...day,
    bounceField: { value: probes(new Uint8Array(4), 1, 1, 1) },
    roomOn: { value: 1 },
    spill: { value: new T.Vector3() },
    door: { value: 0 },
    time: { value: 0 },
    eye: { value: camera.position },
    cue: hall.cue,
    stage: hall.stage,
    clubTime: hall.time,
    showClub: { value: 0 },
    paper: { value: new T.Vector2(0, 1) },
    source: hall.source,
    aim: hall.aim,
    optics: hall.optics,
    radiance: hall.radiance,
    blockers: hall.blockers,
    unproject: { value: new T.Matrix4() },
  }
  // A failed probe download leaves the physically lit originals usable.
  fetch(giUrl)
      .then((r) => r.arrayBuffer())
      .then((buffer) => {
        if (buffer.byteLength !== 112 * 48 * 64 * 4)
          throw Error('Incorrect probe dimensions')
        uniforms.bounceField.value.dispose()
        uniforms.bounceField.value = probes(new Uint8Array(buffer), 112, 48, 64)
      })
      .catch((e) => console.warn('Indirect light unavailable', e))

  function shade(object) {
    if (!object) return
    object.traverse((mesh) => {
      if (!mesh.isMesh) return
      for (const mat of [].concat(mesh.material)) {
        if (!mat.isMeshStandardMaterial) continue
        for (const map of [mat.map, mat.normalMap, mat.roughnessMap]) {
          if (map && !map.isCanvasTexture) map.anisotropy = 2
        }
        const page = mat.name === 'Notebook page'
        if (page) mat.customProgramCacheKey = () => 'notebook'
        mat.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, uniforms)
          shader.fragmentShader = shader.fragmentShader
            .replace('void main() {', surface + '\nvoid main() {')
            .replace(
              '#include <aomap_fragment>',
              `
        #include <aomap_fragment>
        vec3 worldN=inverseTransformDirection(normal,viewMatrix);
        vec3 worldV=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        vec3 P=cameraPosition-worldV*length(vViewPosition);
        reflectedLight.indirectDiffuse+=roomOn*reflectedRoom(P,worldN,worldV,diffuseColor.rgb,roughnessFactor,metalnessFactor);
      `,
            )
          // A matte sheet under the task lamp. Keep some of the room colour
          // and binding shadows, with highlights below the bloom threshold.
          if (page) shader.fragmentShader = 'uniform vec2 paper;\n' +
            shader.fragmentShader.replace('#include <opaque_fragment>', `
              vec2 toLamp = P.xz - vec2(3.,1.45);
              float pool = (.66 + .34 * max(worldN.y,0.)) / (1. + .14 * dot(toLamp,toLamp));
              vec3 sheet = diffuseColor.rgb * vec3(.39,.375,.34) * pool;
              outgoingLight = mix(outgoingLight, sheet, paper.x) * paper.y;
              #include <opaque_fragment>
            `)
        }
        mat.needsUpdate = true
      }
    })
  }
  function update() {
    const now = performance.now()
    uniforms.time.value = now * 0.001
    uniforms.door.value = state.doorPivot?.position.z ?? 0
    uniforms.showClub.value = !state.isIntro && !state.isEmergencyStopped && state.clubReady ? 1 : 0
    const text = state.isFocusingOnScreen || state.isFocusingOnNotepad ||
      state.isFocusingOnIpod || state.isFocusingOnBooth
    const daylight = T.MathUtils.smoothstep(-camera.position.x, 57, 78)
    // The figures and keys lie close to the vignette in the chair.
    // Ease the shading and scan lines back while the visitor is seated.
    const seated = state.isIntro || state.isEmergencyStopped ? 0 : walk.seat
    // Let the CRT give way to a full frame as we rise out of the chair.
    // Apply the same lens distortion to hits on the active canvas.
    const club = uniforms.showClub.value * (1 - daylight) * (1 - (state.trip?.onset ?? 0))
    const open = club * (1 - seated)
    // Compensate for the brighter film curve when reading on foot.
    uniforms.paper.value.set(state.isFocusingOnNotepad && !state.isBlackout ? .88 : 0, 1 - .46 * open)
    // Hold the focus on desk close-ups, easing into the softer club lens
    // while standing up or walking towards either staircase.
    const distance = Math.max(camera.position.z, Math.abs(camera.position.x) - 5)
    const wide = T.MathUtils.smoothstep(distance, 2.2, 8)
    crt.uniforms.clubLens.value.set(club * (.58 + .42 * wide), club * wide)
    crt.uniforms.openView.value = open
    crt.uniforms.curve.value = .2 * (1 - daylight) * (1 - open)
    crt.uniforms.reading.value = text ? 1 : Math.max(.93 * daylight,.63 * seated)
    crt.uniforms.daylight.value = daylight
    bloom.strength = text ? .105 : .68 - .53 * daylight - .17 * open
    const detail = text || daylight > .3 || seated > .6
    if (detail !== pass.reading) {
      pass.reading = detail
      pass.setPixelSize(pass.pixelSize)
    }
    uniforms.roomOn.value = state.isBlackout ? 0 : 1
    const spill = uniforms.spill.value.setScalar(0)
    for (const { light } of state.raveLights) {
      spill.x += light.color.r * light.intensity / 52
      spill.y += light.color.g * light.intensity / 52
      spill.z += light.color.b * light.intensity / 52
    }
  }
  // Use the beauty depth buffer instead of rendering all geometry and
  // shadows a second time for normal edges.
  class DeskPass extends Pass {
    constructor() {
      super()
      this.hdr = new T.WebGLRenderTarget(1, 1, {
        type,
        depthTexture: new T.DepthTexture(1, 1),
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      })
      this.haze = new T.WebGLRenderTarget(1, 1, {
        type,
        depthBuffer: false,
      })
      this.pixel = new T.Vector2()
      const shared = {
        ...uniforms,
        hdr: { value: this.hdr.texture },
        depthMap: { value: this.hdr.depthTexture },
        pixel: { value: this.pixel },
      }
      this.scatter = new FullScreenQuad(
        new T.ShaderMaterial({
          vertexShader,
          fragmentShader: beams + volume,
          defines: { STEPS: mobile ? 16 : 24 },
          uniforms: shared,
          depthTest: false,
          depthWrite: false,
        }),
      )
      this.resolve = new FullScreenQuad(
        new T.ShaderMaterial({
          vertexShader,
          fragmentShader: resolve,
          uniforms: { ...shared, haze: { value: this.haze.texture } },
          depthTest: false,
          depthWrite: false,
        }),
      )
      this.pixelSize = 1.5
      this.reading = false
    }
    setSize(w, h) {
      this.width = w
      this.height = h
      this.setPixelSize(this.pixelSize)
    }
    setPixelSize(size) {
      this.pixelSize = size
      const scale = Math.min(
        (this.reading ? 1.5 : mobile ? 1.35 : 1.5) / size,
        Math.sqrt((this.reading ? 2073600 : mobile ? 1280000 : 1600000) / (this.width * this.height)),
      )
      const w = Math.max(1, Math.floor(this.width * scale)),
        h = Math.max(1, Math.floor(this.height * scale))
      this.hdr.setSize(w, h)
      const factor = mobile ? 4 : 3
      this.haze.setSize(Math.ceil(w / factor), Math.ceil(h / factor))
      this.pixel.set(1 / w, 1 / h)
    }
    render(renderer, write) {
      update()
      renderer.setRenderTarget(this.hdr)
      renderer.render(scene, camera)
      uniforms.unproject.value.multiplyMatrices(
        camera.matrixWorld,
        camera.projectionMatrixInverse,
      )
      renderer.setRenderTarget(this.haze)
      this.scatter.render(renderer)
      renderer.setRenderTarget(write)
      this.resolve.render(renderer)
    }
  }
  class Bloom extends UnrealBloomPass {
    setSize(w, h) {
      super.setSize(Math.ceil(w * 0.62), Math.ceil(h * 0.62))
    }
  }
  const bloom = new Bloom(new T.Vector2(1, 1), 0.68, 0.46, 0.74)
  for (const target of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) {
    target.texture.type = type
  }
  const crt = new ShaderPass({ ...CRTShader, fragmentShader: finish })
  crt.uniforms.reading = { value: 0 }
  crt.uniforms.daylight = { value: 0 }
  crt.uniforms.clubLens = { value: new T.Vector2() }
  crt.uniforms.openView = { value: 0 }
  crt.uniforms.curve = { value: .2 }
  crt.uniforms.lid = { value: 0 }
  const pass = new DeskPass()
  return { shade, pass, bloom, crt, day }
}
