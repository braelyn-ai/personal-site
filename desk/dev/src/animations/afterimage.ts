import * as T from 'three'
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { choreographer, crowdLayout, joints } from '../club/choreography'
import { secondsPerBeat } from '../club/rhythm'
import { printRoom } from './particles'
import { tunnel } from './tunnel'
import { loadAnimatedGIF } from '../utils/gifLoader'
import pointsVertex from './afterimage.vert?raw'
import fragmentShader from './afterimage.frag?raw'
import dreamShader from './dream.frag?raw'
import type { exposure } from './exposure'
import { screen } from './cameraAnimation'

const { smootherstep: ease } = T.MathUtils
const layers = 5
const intoGlass = new T.Vector3().subVectors(screen.eye,screen.center).setLength(.31).add(screen.center)

export class AfterimagePass extends Pass {
    private stage = new T.Scene()
    private lens = new T.PerspectiveCamera(64,1,.05,160)
    private snapshot: T.WebGLRenderTarget
    private writeLight: T.WebGLRenderTarget
    private lastLight: T.WebGLRenderTarget
    private exposureTime = -1
    private exposureShot = -1
    private shot = 0
    private lastView = new T.Quaternion()
    private relativeView = new T.Quaternion()
    private lastTime = 0
    private period = secondsPerBeat
    private surface?: T.Mesh
    private points?: T.Points<T.InstancedBufferGeometry>
    private frames?: T.Mesh
    private gif?: (ms: number) => T.Texture
    private solo = { ...crowdLayout().find(person => person.role==='visitor')!, role: 'floor' as const }
    private pose = choreographer(layers)
    private bones = new T.DataTexture(this.pose.data,joints.length*3,layers,T.RGBAFormat,T.FloatType)
    private uniforms = {
        poses: { value: this.bones },
        room: { value: null as T.Texture | null },
        memory: { value: null as T.Texture | null },
        previous: { value: null as T.Texture | null },
        trail: { value: 0 }, live: { value: 0 }, count: { value: 0 },
        shutter: { value: new T.Vector2() }, steer: { value: new T.Vector3() }, lid: { value: 0 },
        pattern: { value: null as T.Texture | null },
        hasPattern: { value: 0 },
        terminal: { value: null as T.Texture | null },
        time: { value: 0 }, portal: { value: 0 }, amount: { value: 0 }, onset: { value: 0 },
        density: { value: 1 }, pulse: { value: 0 }, still: { value: 0 },
        pixel: { value: new T.Vector2() },
    }
    private quad = new FullScreenQuad(new T.ShaderMaterial({
        uniforms: this.uniforms, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader,
    }))
    private diffusion = new FullScreenQuad(new T.ShaderMaterial({
        uniforms: this.uniforms, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: dreamShader,
    }))

    constructor(private world: T.Scene, private eye: T.PerspectiveCamera, private mobile: boolean,
        type: T.TextureDataType, private drift: T.Vector3) {
        super()
        this.enabled = false
        this.stage.background = new T.Color(0)
        this.snapshot = new T.WebGLRenderTarget(1,1,{ type, depthBuffer:false })
        this.writeLight = this.snapshot.clone()
        this.lastLight = this.snapshot.clone()
        this.uniforms.memory.value = this.snapshot.texture
    }

    private prepare() {
        const uniforms = this.uniforms
        // Fetch while sampling the room. A procedural frame covers slow
        // connections and also works if the GIF request never succeeds.
        void loadAnimatedGIF()
            .then(frame => { this.gif=frame })
            .catch(() => {})
        const geometry = printRoom(this.world,this.mobile ? 63000 : 115000)
        this.points = new T.Points(geometry,new T.ShaderMaterial({
            uniforms, vertexShader: pointsVertex,
            depthTest:false, depthWrite:false, transparent:true, blending:T.AdditiveBlending,
            fragmentShader:`
                varying vec3 tint;
                void main(){
                    vec2 p=gl_PointCoord*2.-1.;
                    gl_FragColor=vec4(tint*(1.-smoothstep(.0,1.,dot(p,p))),1.);
                }`,
        }))
        this.points.frustumCulled = false
        this.frames = tunnel(uniforms)
        this.stage.add(this.points,this.frames)

        const crt = this.world.getObjectByName('Cube_screen_0')
        if (crt instanceof T.Mesh) {
            uniforms.terminal.value = crt.material.map
            this.surface = new T.Mesh(crt.geometry,new T.ShaderMaterial({
                uniforms, depthTest:false, depthWrite:false, transparent:true, side:T.DoubleSide,
                vertexShader:`
                    varying vec2 coord;
                    void main(){
                        coord=vec2(uv.y,1.-uv.x);
                        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
                    }`,
                fragmentShader:`
                    varying vec2 coord;
                    uniform sampler2D pattern, terminal;
                    uniform float time, hasPattern;
                    void main(){
                        vec3 crt=texture2D(terminal,coord).rgb;
                        vec2 q=abs(coord-.5);
                        float radius=max(q.x,q.y);
                        float rings=sin(27.*log(.008+radius)+time*4.);
                        float hatch=cos(min(q.x,q.y)*196.);
                        float backup=.43+.42*sign(rings)*smoothstep(-.4,.4,hatch);
                        float stripe=mix(backup,texture2D(pattern,coord).r,hasPattern);
                        vec3 hole=stripe*vec3(.16,.88,.62);
                        vec3 ink=mix(crt,hole,smoothstep(1.72,3.25,time)*(1.-step(5.,time)));
                        gl_FragColor=vec4(ink,1.-smoothstep(3.64,4.59,time)+smoothstep(20.6,21.58,time));
                    }`,
            }))
            this.surface.matrixAutoUpdate = false
            this.surface.matrix.copy(crt.matrixWorld)
            this.surface.renderOrder = 1
            this.stage.add(this.surface)
        }
    }

    setSize(width: number, height: number) {
        const scale = Math.min(1,Math.sqrt((this.mobile ? 540000 : 1150000)/(width*height)))
        const w = Math.max(1,Math.round(width*scale)), h = Math.max(1,Math.round(height*scale))
        this.snapshot.setSize(w,h)
        this.writeLight.setSize(w,h)
        this.lastLight.setSize(w,h)
        this.exposureTime = -1
        this.uniforms.pixel.value.set(1/w,1/h)
        this.uniforms.density.value = T.MathUtils.clamp(Math.sqrt(w*h/690000)*(this.mobile?1.32:1),.68,1.5)
    }

    update(frame: ReturnType<typeof exposure>, beat: number, still: boolean, period = secondsPerBeat) {
        this.enabled = true
        this.period = period
        if (!this.points) this.prepare()
        const { time:t, amount, portal } = frame
        const { lens, eye, uniforms } = this
        // Approximate an angular shutter in screen space. A cut has no
        // meaningful velocity and never drags the last view into the next.
        const now = performance.now()
        const delta = now-this.lastTime
        const angle = this.relativeView.copy(this.lastView).invert().multiply(eye.quaternion)
        const scale = 1/Math.tan(eye.fov*Math.PI/360)
        const sameShot = frame.shot === this.shot
        this.shot = frame.shot
        if (!still && sameShot && this.lastTime && delta>0 && delta<180) {
            uniforms.shutter.value.set(-angle.y/eye.aspect,angle.x).multiplyScalar(118*scale/delta).clampLength(0,.14)
        } else uniforms.shutter.value.set(0,0)
        this.lastView.copy(eye.quaternion)
        this.lastTime = now
        uniforms.steer.value.copy(this.drift)
        uniforms.lid.value = frame.lid
        uniforms.amount.value = amount
        uniforms.onset.value = frame.onset
        uniforms.live.value = frame.live
        uniforms.count.value = frame.count
        uniforms.time.value = t
        uniforms.portal.value = portal
        uniforms.still.value = Number(still)
        uniforms.pulse.value = still ? 0 : (1-beat%1)**3
        this.frames!.visible = t > 3.63 && t < 18.88
        if (this.surface) {
            this.surface.visible = t < 4.59 || t > 20.6
            if (this.surface.visible && this.gif) {
                uniforms.hasPattern.value = 1
                uniforms.pattern.value = this.gif(still ? 0 : t*340)
            }
        }
        const points = this.points!
        points.visible = t<4.76 || t>5.3
        points.geometry.instanceCount = t>9 && t<17.4 ? (this.mobile ? 3 : layers) : 1
        lens.aspect = eye.aspect
        const wide = T.MathUtils.smoothstep(lens.aspect,.47,1.42)
        const fov = 84-20*wide
        if (t < 5.3) {
            const zoom = ease(t,1.42,4.57)
            lens.position.lerpVectors(eye.position,intoGlass,zoom)
            lens.lookAt(screen.center)
            lens.quaternion.slerp(eye.quaternion,1-ease(t,1.33,4.42))
            lens.fov = T.MathUtils.lerp(eye.fov,fov,zoom)
        } else {
            // Drift outside the body, arc above it, then unwind the camera
            // and reassemble the desk exactly where the visitor left it.
            const crane = ease(t,14.2,18.3), home = ease(t,18.18,21.38)
            lens.position.set(-5.65*crane,.53+7.86*crane,10.6+1.4*(1-wide)-3.4*crane)
            lens.lookAt(0,0,0)
            lens.translateX(this.drift.x*1.72)
            lens.translateY(this.drift.y*1.35)
            lens.translateZ(-this.drift.z*2.7)
            lens.position.lerp(eye.position,home)
            lens.quaternion.slerp(eye.quaternion,home)
            lens.fov = T.MathUtils.lerp(fov,eye.fov,home)
            for (let i=0; i<points.geometry.instanceCount; i++) {
                this.pose.pose(i,this.solo,(t-5.3)*.5/this.period-.49*i)
            }
            this.bones.needsUpdate = true
        }
        lens.updateProjectionMatrix()
    }

    render(renderer: T.WebGLRenderer, write: T.WebGLRenderTarget, read: T.WebGLRenderTarget) {
        this.uniforms.room.value = read.texture
        const { live, count, trail, previous, room, amount, memory, still, time } = this.uniforms
        memory.value = this.snapshot.texture
        if (amount.value > 0 && live.value < 1) {
            renderer.setRenderTarget(this.snapshot)
            renderer.render(this.stage,this.lens)
        }
        // The live glimpses and the CRT never share a frame. Reuse the
        // same two targets and discard their contents at each eyelid cut.
        if (amount.value > 0 && !still.value) {
            const clock = live.value ? count.value*this.period : time.value
            const step = clock-this.exposureTime
            const continuous = this.shot===this.exposureShot && this.exposureTime>=0 && step>0 && step<.27
            const decay = live.value ? 4.2/this.period : 7
            trail.value = continuous ? Math.min(.93, Math.exp(-step*decay)) : 0
            previous.value = this.lastLight.texture
            const source = room.value
            if (!live.value) room.value = this.snapshot.texture
            renderer.setRenderTarget(this.writeLight)
            this.diffusion.render(renderer)
            room.value = live.value ? this.writeLight.texture : source
            if (!live.value) memory.value = this.writeLight.texture
            this.exposureTime = clock
            this.exposureShot = this.shot
            const temp = this.writeLight
            this.writeLight = this.lastLight
            this.lastLight = temp
        } else this.exposureTime = -1
        renderer.setRenderTarget(this.renderToScreen ? null : write)
        this.quad.render(renderer)
    }

    stop() {
        this.enabled = false
        this.lastTime = 0
        this.uniforms.shutter.value.set(0,0)
        this.uniforms.room.value = null
        this.snapshot.dispose()
        this.writeLight.dispose()
        this.lastLight.dispose()
        this.exposureTime = -1
    }
}
