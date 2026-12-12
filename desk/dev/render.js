import * as T from 'three'
import vertexShader from './surface.vert?raw'
import fragmentShader from './surface.frag?raw'
import exitShader from './exit.frag?raw'
import volume from './volume.frag?raw'
import finish from './finish.frag?raw'
import giUrl from './irradiance.gi?url'

function noise() {
  const bytes = new Uint8Array(512 ** 2 * 4)
  let seed = 444
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < bytes.length; i++) bytes[i] = rand() * 256
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      let sum = 0
      for (let s = 2; s <= 128; s *= 2) {
        const a = (x % s) / s,
          b = (y % s) / s
        const val = (u, v) =>
          bytes[
            (((y - (y % s) + s * v) % 512) * 512 +
              ((x - (x % s) + s * u) % 512)) *
              4
          ]
        sum +=
          ((1 - a) * val(0, 0) + a * val(1, 0)) * (1 - b) +
          ((1 - a) * val(0, 1) + a * val(1, 1)) * b
      }
      bytes[(y * 512 + x) * 4 + 1] = Math.min(
        255,
        Math.max(0, (sum / 7 - 128) * 2.5 + 128),
      )
    }
  const t = new T.DataTexture(bytes, 512, 512)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = t.minFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}
export async function pipeline(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: false })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.04, 45)
  const volumeData = await fetch(giUrl)
  const bytes = new Uint8Array(await volumeData.arrayBuffer())
  if (!volumeData.ok || bytes.length !== 80 * 44 * 64 * 4)
    throw new Error('Invalid irradiance volume')
  const tex = new T.Data3DTexture(bytes, 80, 44, 64)
  tex.format = T.RGBAFormat
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  const lamp = new T.PerspectiveCamera(100, 1, 0.12, 6)
  lamp.position.set(1.28, 1.14, 0.22)
  lamp.up.set(0, 0, -1)
  lamp.lookAt(1.14, 0.14, 0.3)
  lamp.updateMatrixWorld()
  const target = (w = 1, h = 1, depth = false) =>
    new T.WebGLRenderTarget(w, h, {
      type: renderer.extensions.has('EXT_color_buffer_float')
        ? T.HalfFloatType
        : T.UnsignedByteType,
      depthBuffer: depth,
      depthTexture: depth ? new T.DepthTexture(w, h) : null,
    })
  const shadow = target(1024, 1024, true),
    frame = target(1, 1, true),
    haze = target(),
    x = target(),
    glow = target()
  const u = (values) =>
    Object.fromEntries(
      Object.entries(values).map(([k, value]) => [k, { value }]),
    )
  const uniforms = u({
    focalDistance: 4,
    time: 0,
    seconds: 0,
    show: 0,
    pulse: 1,
    flash: 0,
    fade: 1,
    grain: noise(),
    indirect: tex,
    lampMatrix: new T.Matrix4().multiplyMatrices(
      lamp.projectionMatrix,
      lamp.matrixWorldInverse,
    ),
    shadow: shadow.depthTexture,
    frame: frame.texture,
    depth: frame.depthTexture,
    haze: haze.texture,
    glow: glow.texture,
    pixel: new T.Vector2(),
    eye: camera.position,
    unproject: new T.Matrix4(),
  })
  const surface = (ink = null, mode = 0) =>
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...uniforms, ...u({ ink, mode }) },
      side: T.DoubleSide,
    })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const pass = (fragmentShader, extra = {}) =>
    new T.ShaderMaterial({
      vertexShader:
        'varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader,
      uniforms: { ...uniforms, ...u(extra) },
      depthTest: false,
      depthWrite: false,
    })
  const blur = `varying vec2 st;uniform sampler2D src;uniform vec2 axis;uniform bool first;
 void main(){vec3 c=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float f=float(i);float k=exp(-.053*f*f);vec3 v=texture2D(src,st+axis*f).rgb;if(first)v=max(v-.65,0.);c+=v*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`
  const horizontal = pass(blur, {
      src: frame.texture,
      first: true,
      axis: new T.Vector2(),
    }),
    vertical = pass(blur, {
      src: x.texture,
      first: false,
      axis: new T.Vector2(),
    })
  const corridor = pass(exitShader)
  const scatter = pass(volume),
    grade = pass(finish)
  function resize(scale) {
    const w = Math.ceil(innerWidth * scale),
      h = Math.ceil(innerHeight * scale)
    renderer.setSize(w, h, false)
    frame.setSize(w, h)
    haze.setSize(Math.ceil(w / 3), Math.ceil(h / 3))
    for (const t of [x, glow]) t.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
    horizontal.uniforms.axis.value.set(4 / w, 0)
    vertical.uniforms.axis.value.set(0, 4 / h)
    uniforms.pixel.value.set(1 / w, 1 / h)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  function cast() {
    scene.overrideMaterial = new T.MeshDepthMaterial({ side: T.DoubleSide })
    renderer.setRenderTarget(shadow)
    renderer.render(scene, lamp)
    scene.overrideMaterial = null
  }
  function draw() {
    if (uniforms.seconds.value > 0) {
      quad.material = corridor
      renderer.setRenderTarget(null)
      renderer.render(quad, camera)
      return
    }
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    uniforms.unproject.value.multiplyMatrices(
      camera.matrixWorld,
      camera.projectionMatrixInverse,
    )
    for (const [shader, out] of [
      [scatter, haze],
      [horizontal, x],
      [vertical, glow],
      [grade, null],
    ]) {
      quad.material = shader
      renderer.setRenderTarget(out)
      renderer.render(quad, camera)
    }
  }
  return { scene, camera, uniforms, surface, draw, cast, resize }
}
