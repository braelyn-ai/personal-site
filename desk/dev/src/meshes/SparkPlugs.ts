import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { AppState } from '../types'
import type { Walk } from '../club/walk'
import { plugSpot } from '../club/sparkQuest'

// Profile measurements in millimetres. Terminal at -Y, firing end at +Y.
// The 13B uses two plugs per rotor. Four low grounds surround the centre,
// without the tall hooked strap on a conventional automotive plug.
function plug(trailing: boolean) {
    const parts: T.BufferGeometry[] = []
    function add(geometry: T.BufferGeometry, tint: number, label = false) {
        const g = geometry.index ? geometry.toNonIndexed() : geometry
        const n = g.attributes.position.count
        const color = new T.Color(tint)
        const colors = new T.BufferAttribute(new Float32Array(n*3),3)
        const uv = g.attributes.uv
        for (let i=0;i<n;i++) {
            colors.setXYZ(i,color.r,color.g,color.b)
            if (label) uv.setXY(i,1-uv.getX(i),((trailing ? 1 : 2)-uv.getY(i))*.5)
            else uv.setXY(i,.01,.01)
        }
        g.setAttribute('color',colors)
        parts.push(g)
    }
    const steel = 0xc7c4c0, nickel = 0x918d88, ceramic = 0xfffcf4
    function turn(profile: number[][], color: number, label = false) {
        add(new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),24),color,label)
    }
    turn([[-42,0],[-42,2.4],[-41.5,3],[-38,3],[-37,2.2],[-34,2.2],[-33,3.8],[-32,3.8]],nickel)
    const ribs = [[-32.3,3.2],[-32,4.2]]
    for (let i=0;i<5;i++) {
        const y = -32+i*2.35
        ribs.push([y+.7,5.1],[y+1.5,5.1],[y+2.35,4.45])
    }
    turn([...ribs,[-19.5,5.4]],ceramic)
    turn([[-19.5,5.4],[-7.5,5.4]],ceramic,true)
    turn([[-8,5.4],[-7.5,7.6],[-6.2,8.2],[-5,8.2]],steel)
    const hex = new T.CylinderGeometry(11.9,11.9,8.4,6).translate(0,-1.3,0)
    add(hex,steel)
    turn([[2.9,10.2],[3.6,8.9],[6.8,8.9],[7.1,10.9],[8.9,10.9],[9.1,9.7],
          [9.5,10.9],[10.9,10.9],[11,7],[28.8,7],[29.6,6.6],[29.6,5.1],[26,5.1],[26,0]],nickel)
    const threads = []
    for (let i=0;i<=13*18;i++) {
        const a = i*Math.PI/9
        threads.push(new T.Vector3(7*Math.cos(a),11.7+i*1.25/18,7*Math.sin(a)))
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(threads),threads.length-1,.46,4),steel)
    turn([[26.1,0],[26.1,5],[29.1,5]],0x262329)
    turn([[26.3,3.1],[28.5,2.9],[28.5,0]],0xd7d0bc)
    turn([[28.5,1.3],[29.7,1.3],[29.7,0]],steel)
    for (let i=0;i<4;i++) {
        add(new T.BoxGeometry(2.6,1.5,3.9).translate(0,29.8,4.4).rotateY(i*Math.PI/2),steel)
    }
    return mergeGeometries(parts)
}

function wrap() {
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = 512
    const c = sheet.getContext('2d')!
    c.fillStyle = '#fff'
    c.fillRect(0,0,512,512)
    c.fillStyle = '#24398b'
    c.textAlign = 'center'
    for (const [i,code] of ['BUR7EQ','BUR9EQ'].entries()) {
        for (const x of [128,384]) {
            c.font = '900 86px Arial'
            c.fillText('NGK',x,116+i*256)
            c.font = 'bold 53px Arial'
            c.fillText(code,x,185+i*256,204)
        }
        for (const y of [16,218]) c.fillRect(0,y+i*256,512,7)
    }
    const label = new T.CanvasTexture(sheet)
    label.colorSpace = T.SRGBColorSpace
    label.anisotropy = 4
    return label
}

function spark() {
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = 128
    const c = sheet.getContext('2d')!
    const light = c.createRadialGradient(64,64,0,64,64,64)
    light.addColorStop(0,'#fffce7')
    light.addColorStop(.24,'#ffb93d73')
    light.addColorStop(1,'#ff990000')
    c.fillStyle = light
    c.fillRect(0,0,128,128)
    c.fillStyle = '#fff7b4'
    c.fill(new Path2D('M64 2 Q68 60 112 64 Q68 68 64 126 Q60 68 16 64 Q60 60 64 2'))
    return new T.CanvasTexture(sheet)
}

export function sparkPlugs(scene: T.Scene, camera: T.PerspectiveCamera, state: AppState, walk: Walk) {
    const group = new T.Group()
    group.name = 'Rotary spark plugs'
    const material = new T.ShaderMaterial({
        uniforms: { label: { value: wrap() } },
        vertexColors: true,
        vertexShader: `
            varying vec3 n, view, tint;
            varying vec2 tex;
            void main(){
                vec4 p=modelViewMatrix*vec4(position,1.);
                view=-p.xyz;
                n=normalMatrix*normal;
                tex=uv;
                tint=color;
                gl_Position=projectionMatrix*p;
            }`,
        fragmentShader: `
            uniform sampler2D label;
            varying vec3 n, view, tint;
            varying vec2 tex;
            void main(){
                vec3 normal=normalize(n);
                vec3 r=reflect(-normalize(view),normal);
                float softbox=pow(max(0.,dot(r,normalize(vec3(-.2,.9,.4)))),10.);
                float light=.6+.35*normal.y+.24*normal.z;
                float strip=pow(1.-abs(r.y*.8-r.x*.45),10.);
                vec3 colour=tint*texture2D(label,tex).rgb;
                vec3 steel=colour*(.24+.32*r.y+1.25*strip+softbox);
                vec3 glaze=colour*light+.38*softbox;
                gl_FragColor=vec4((tint.r>.8?glaze:steel)*vec3(1.,.86,.8),1.);
            }`,
    })
    const leading = plug(false), trailing = plug(true)
    const layout = [[-55,-7,-.18],[-18,4,.09],[15,3,-.12],[52,-8,.29]]
    for (const [i,[x,z,yaw]] of layout.entries()) {
        const model = new T.Mesh(i<2 ? leading : trailing,material)
        model.name = i<2 ? 'BUR7EQ' : 'BUR9EQ'
        model.position.set(x,10.9,z)
        model.rotation.set(Math.PI/2,yaw,0,'YXZ')
        model.rotateY(Math.PI/2)
        group.add(model)
    }
    const glint = new T.Sprite(new T.SpriteMaterial({
        map:spark(), color:0xffe6ae, blending:T.AdditiveBlending, depthWrite:false,
    }))
    // The amber edge strips on the top step end at z=35. Keep everything
    // on the rubber surface, away from the rail and the auto-walk landing.
    const spot = new T.Vector3().copy(plugSpot)
    group.position.copy(spot)
    group.scale.setScalar(.017)
    glint.position.copy(spot).add(new T.Vector3(.08,.51,0))
    scene.add(group,glint)
    const bounds = new T.Box3().setFromCenterAndSize(glint.position,new T.Vector3(2.9,1.25,2.06))
    let raisedAt = 0
    const near = () => walk.onFloor && !walk.touring && !walk.atDesk &&
        Math.hypot(walk.position.x-spot.x,walk.position.y-spot.z) < 14
    function hit(ray: T.Raycaster) {
        return state.quest.available && near() && ray.ray.intersectsBox(bounds)
    }
    function collect() {
        if (!state.quest.available || !near()) return false
        state.quest.collect()
        if (!state.softLights) raisedAt = performance.now()
        return true
    }
    function update() {
        const now = performance.now()
        const pickingUp = raisedAt > 0 && now-raisedAt < 1850 && walk.onFloor && walk.enabled
        const ready = state.quest.available && !state.isIntro && !state.isEmergencyStopped && walk.onFloor
        group.visible = ready || pickingUp
        glint.visible = ready && state.quest.progress === 'find'
        if (glint.visible) {
            glint.scale.setScalar(state.softLights ? 1.15 : 1.21+.53*Math.cos(now*.004))
        }
        if (!pickingUp) return
        // Let the player see the actual plugs close up on pickup. They
        // never have to dismiss an inspection or give up camera control.
        const t = (now-raisedAt)/1850
        const show = T.MathUtils.smoothstep(t,0,.18)*(1-T.MathUtils.smoothstep(t,.79,1))
        const size = Math.min(1,camera.aspect)*Math.tan(camera.fov*Math.PI/360)
        camera.updateMatrixWorld()
        group.position.set(0,-.55*size*(1-show),-.57).applyMatrix4(camera.matrixWorld)
        group.rotation.set(.84+.44*t,-.25+.5*t,.16-.24*t)
        group.quaternion.premultiply(camera.quaternion)
        group.scale.setScalar(.0035*size*show)
    }
    return { hit, collect, update }
}
