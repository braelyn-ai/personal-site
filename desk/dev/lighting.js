import * as T from 'three'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { CRTShader } from '../src/shaders/CRTShader'
import surface from './surface.frag?raw'
import volume from './volume.frag?raw'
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
export function lighting(scene, camera, state) {
  const spots = state.raveLights
    .filter((item) => item.type === 'spot')
    .map((item) => item.light)
  // Cull the downward panels below the floor and distant side fills.
  // Keep the original cue data for every emitter, including the three
  // upward washes visible on the rear wall.
  state.raveLights.forEach(({ light, type }, i) => {
    if (type === 'rect' && ![0, 2, 4, 8].includes(i)) scene.remove(light)
  })
  // All five projectors aim away from the desk, at the rear wall.
  for (const light of spots) light.castShadow = false
  const key = state.roomLights.find((l) => l.isSpotLight)
  key.shadow.autoUpdate = false
  key.shadow.normalBias = 0.012
  key.shadow.bias = -0.00022
  key.shadow.radius = 2
  key.shadow.camera.far = 14
  const uniforms = {
    bounceField: { value: probes(new Uint8Array(4), 1, 1, 1) },
    roomOn: { value: 1 },
    spill: { value: new T.Vector3() },
    door: { value: 1 },
    time: { value: 0 },
    eye: { value: camera.position },
    direction: { value: spots.map(() => new T.Vector3()) },
    beamColor: { value: spots.map(() => new T.Vector3()) },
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
        }
        mat.needsUpdate = true
      }
    })
  }
  const room = new T.Group()
  scene.add(room)
  function stage(staging) {
    // Keep lights present even when the closed door occludes the geometry.
    for (const obj of [...staging.children])
      (obj.isLight ? scene : room).add(obj)
  }
  let lastShadow = -Infinity,
    wasClosed = true
  function update() {
    const now = performance.now()
    const closed = state.isIntro && !state.introDoorOpenStartTime
    room.visible = !closed
    if (state.doorLight) {
      const shadow = state.doorLight.shadow
      shadow.camera.far = 10
      shadow.autoUpdate = state.isIntro && !closed
      if (!shadow.map) shadow.needsUpdate = true
    }
    if (!closed && !state.isBlackout && (wasClosed || now - lastShadow >= 75)) {
      key.shadow.needsUpdate = true
      lastShadow = now
    }
    wasClosed = closed
    uniforms.time.value = now * 0.001
    uniforms.door.value = state.isIntro ? 1 : 0
    uniforms.roomOn.value = state.isBlackout ? 0 : 1
    const spill = uniforms.spill.value.setScalar(0)
    spots.forEach((s, i) => {
      uniforms.direction.value[i]
        .subVectors(s.target.position, s.position)
        .normalize()
      const c = uniforms.beamColor.value[i]
        .set(s.color.r, s.color.g, s.color.b)
        .multiplyScalar(s.intensity / 300)
      spill.addScaledVector(c, 1 / spots.length)
    })
  }
  // Use the beauty depth buffer instead of rendering all geometry and
  // shadows a second time for normal edges.
  class DeskPass extends Pass {
    constructor() {
      super()
      this.hdr = new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthTexture: new T.DepthTexture(1, 1),
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
      })
      this.haze = new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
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
          fragmentShader: volume,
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
    }
    setSize(w, h) {
      this.width = w
      this.height = h
      this.setPixelSize(this.pixelSize)
    }
    setPixelSize(size) {
      this.pixelSize = size
      const scale = Math.min(
        1.32 / size,
        Math.sqrt(1280000 / (this.width * this.height)),
      )
      const w = Math.max(1, Math.floor(this.width * scale)),
        h = Math.max(1, Math.floor(this.height * scale))
      this.hdr.setSize(w, h)
      this.haze.setSize(Math.ceil(w / 3), Math.ceil(h / 3))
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
  const crt = new ShaderPass({ ...CRTShader, fragmentShader: finish })
  return { shade, stage, pass: new DeskPass(), bloom, crt }
}
