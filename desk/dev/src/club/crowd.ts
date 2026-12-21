import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import type { Walk } from './walk'
import { choreographer, crowdLayout, joints } from './choreography'
import { secondsPerBeat } from './rhythm'
import type { crowdShadows } from './shadows'
import crowdUrl from './assets/crowd.glb?url'
import vertexShader from './dancer.vert?raw'
import fragmentShader from './dancer.frag?raw'
import visitorShader from './visitor.frag?raw'
import { markings } from './markings'
import beams from './beams.glsl?raw'

// Bake the exporter's position quantisation into the rest mesh once.
// Keep weights and normals packed, remapping the Blender joint order by name.
export function restMesh(model: THREE.SkinnedMesh) {
    const geometry = model.geometry
    const n = geometry.attributes.position.count
    const position = new THREE.BufferAttribute(new Float32Array(n*3), 3)
    const indices = geometry.getAttribute('skinIndex')
    const order = model.skeleton.bones.map(b => joints.indexOf(b.name))
    if (order.some(id => id < 0)) throw new Error('Unrecognised dancer joint')
    const p = new THREE.Vector3()
    for (let i=0; i<n; i++) {
        model.getVertexPosition(i, p)
        position.setXYZ(i, p.x,p.y,p.z)
    }
    geometry.setAttribute('position',position)
    for (let i=0; i<n; i++) indices.setXY(i, order[indices.getX(i)],order[indices.getY(i)])
    geometry.computeBoundingSphere()
    return geometry
}

const localY = new THREE.Vector3(0,1,0)

export async function fillFloor(
    room: THREE.Group, loader: GLTFLoader, camera: THREE.Camera, state: AppState,
    walk: Walk, uniforms: Record<string, THREE.IUniform>,
    shadows: ReturnType<typeof crowdShadows>,
    throughDoors: (box: THREE.Box3) => boolean,
) {
    const { scene } = await loader.loadAsync(crowdUrl)
    scene.updateMatrixWorld(true)
    const people = crowdLayout()
    const palette = choreographer(people.length)
    const texture = new THREE.DataTexture(palette.data, joints.length*3, people.length, THREE.RGBAFormat, THREE.FloatType)
    const material = new THREE.ShaderMaterial({
        uniforms: { ...uniforms, poses: { value: texture } }, vertexColors: true, vertexShader,
        fragmentShader: beams + fragmentShader,
    })
    const personal = new THREE.ShaderMaterial({
        uniforms: { ...material.uniforms, ink: { value: markings() }, beat: { value: 0 } },
        vertexColors: true, vertexShader, defines: { VISITOR: 1 }, fragmentShader: beams + visitorShader,
    })
    function batch(name: string, geometry: THREE.BufferGeometry, mat: THREE.Material, max: number) {
        const mesh = new THREE.InstancedMesh(geometry, mat, max)
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        if (mat === material || mat === personal) {
            mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max*3),3)
            mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
        }
        mesh.name = name
        mesh.userData.moving = true
        mesh.frustumCulled = false
        mesh.count = 0
        room.add(mesh)
        return mesh
    }
    const outfits = Array.from({length:8}, (_,i) => {
        const n = people.filter(p => p.outfit === i).length
        return ['Dancer','Distant'].map(prefix => {
            const name = prefix+i
            const model = scene.getObjectByName(name) as THREE.SkinnedMesh
            return batch(name,restMesh(model),material,n)
        })
    })
    const visitor = batch('Visitor',restMesh(scene.getObjectByName('Visitor') as THREE.SkinnedMesh),personal,1)
    const keys = batch('Keys',restMesh(scene.getObjectByName('Keys') as THREE.SkinnedMesh),material,2)
    const headphones = batch('Headphones',restMesh(scene.getObjectByName('Headphones') as THREE.SkinnedMesh),material,1)
    const shade = batch('Foot contact',new THREE.PlaneGeometry(6.6,6).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        vertexShader: `
            varying vec2 uv0;
            void main(){
                uv0=uv;
                gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
            }`,
        fragmentShader: `
            varying vec2 uv0;
            void main(){
                vec2 q=uv0-.5;
                vec2 r=vec2(abs(q.x)-.16,q.y);
                float shadow=.62*(1.-smoothstep(.0,.48,length(q)))+.39*(1.-smoothstep(.0,.21,length(r)));
                gl_FragColor=vec4(0.,0.,0.,shadow);
            }`,
    }),people.length)
    const batches = [...outfits.flat(),visitor,headphones,keys,shade]
    const matrix = new THREE.Matrix4(), spin = new THREE.Quaternion()
    const position = new THREE.Vector3(), scale = new THREE.Vector3()
    const sphere = new THREE.Sphere(new THREE.Vector3(),9.2)
    const frustum = new THREE.Frustum()
    const floor = new THREE.Box3(new THREE.Vector3(-35,-27,22),new THREE.Vector3(35,-7,110))
    const corner = new THREE.Box3(new THREE.Vector3(-47,-27,149),new THREE.Vector3(-27,-9,167))
    const shifts = people.map(() => ({ offset:new THREE.Vector2(), side:new THREE.Vector2() }))
    const lastEye = new THREE.Vector2(), travel = new THREE.Vector2()
    const tint = new THREE.Color()
    const mobile = window.matchMedia('(pointer:coarse)').matches
    const detail = mobile ? 20 : 29
    let previous = -1
    let lastPose = -1
    const posed = new Set<number>()

    return () => {
        camera.updateWorldMatrix(true,false)
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
        travel.set(camera.position.x,camera.position.z).sub(lastEye)
        const crossing = travel.lengthSq() > .001 && travel.lengthSq() < 12
        travel.normalize()
        lastEye.set(camera.position.x,camera.position.z)
        const inClub = frustum.intersectsBox(floor) && throughDoors(floor)
        const inCorner = camera.position.z > 112 && frustum.intersectsBox(corner)
        if (!inClub && !inCorner) {
            for (const mesh of batches) mesh.visible = false
            return
        }
        const now = performance.now() / 1000
        const casting = shadows.begin(now)
        const elapsed = previous < 0 ? 1 : Math.min(.25,now-previous)
        previous = now
        const beat = state.softLights ? 0 : state.beat
        personal.uniforms.beat.value = beat
        const tick = Math.floor(beat * secondsPerBeat * 36)
        if (tick !== lastPose) {
            lastPose = tick
            posed.clear()
        }
        for (const mesh of batches) mesh.count = 0
        let changed = false
        for (let i=0; i<people.length; i++) {
            const dancer = people[i]
            const { x,z,size,breadth,yaw,role } = dancer
            if (role === 'corner' ? !inCorner : !inClub) continue
            let turn = yaw
            let visible = true
            let clearance = 1
            const mask = casting && role==='floor' ? shadows.affects(x,z) : 0
            let mesh: THREE.InstancedMesh
            if (role === 'visitor') {
                const shot = state.trip?.shot
                if ((!shot && (state.dance < .025 || !walk.danceSpot || !walk.enabled)) || state.softLights) continue
                mesh = visitor
                clearance = 1-THREE.MathUtils.smoothstep(innerHeight/innerWidth,1.08,1.94)
                turn = Math.PI - walk.yaw
                position.set(walk.position.x,walk.onPodium ? -22 : -27,walk.position.y)
                if (shot) {
                    turn = Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10])
                    position.set(0,shot===1 ? -27 : -22,shot===1 ? 68 : 31)
                }
            } else {
                const dj = role === 'dj'
                sphere.center.set(x,-19,z)
                visible = frustum.intersectsSphere(sphere)
                if (!visible && !mask) continue
                const dx = x-camera.position.x, dz = z-camera.position.z
                const distance = Math.hypot(dx,dz)
                // Pick a side as the visitor approaches, then keep it until
                // they've passed. A radial push alone would carry a dancer
                // down the aisle and snap them back through the camera.
                const { offset: shift, side } = shifts[i]
                const near = role==='floor' && distance<7.8 && camera.position.y < -4
                if (!near) side.set(0,0)
                else if (side.lengthSq()===0) {
                    if (crossing) side.set(travel.y,-travel.x)
                    else side.set(dx,dz).normalize()
                    if (dx*side.x+dz*side.y<0) side.negate()
                }
                const reach = near ? THREE.MathUtils.clamp(4.28-dx*side.x-dz*side.y,0,4.72) *
                    (1-THREE.MathUtils.smoothstep(distance,2.1,7.8)) : 0
                shift.x = THREE.MathUtils.damp(shift.x, side.x*reach, 13, elapsed)
                shift.y = THREE.MathUtils.damp(shift.y, side.y*reach, 13, elapsed)
                if (near) {
                    if (Math.hypot(dx+shift.x,dz+shift.y)<1.9) continue
                    clearance = THREE.MathUtils.smoothstep(distance,3.4,6.8)
                }
                position.set(x+shift.x,dj ? -23.66 : -27,z+shift.y)
                mesh = outfits[dancer.outfit][dj || distance < detail ? 0 : 1]
            }
            if (!posed.has(i) || role === 'visitor') {
                const count = state.trip?.count ?? 0
                const lift = state.trip?.shot ? THREE.MathUtils.smoothstep(count,.8,2.4)*
                    (1-THREE.MathUtils.smoothstep(count,5.5,7.9))*(state.trip.shot===1 ? .35 : 1) : walk.handsUp
                palette.pose(i,dancer,beat,clearance,state.trip?.shot ? 1 : state.dance,role === 'visitor' ? lift : 0)
                changed = true
                posed.add(i)
            }
            scale.set(breadth,size,breadth)
            spin.setFromAxisAngle(localY,turn)
            matrix.compose(position,spin,scale)
            if (mask) shadows.cast(mask,matrix,palette.data,i)
            if (!visible) continue
            mesh.setColorAt(mesh.count,tint.setRGB(i,dancer.tint,dancer.energy))
            mesh.setMatrixAt(mesh.count++,matrix)
            if (role === 'dj') {
                headphones.setColorAt(0,tint)
                headphones.setMatrixAt(headphones.count++,matrix)
            } else if (role === 'corner') {
                keys.setColorAt(keys.count,tint)
                keys.setMatrixAt(keys.count++,matrix)
            }
            if (role === 'floor' || role === 'corner') {
                matrix.elements[13]+=.044
                shade.setMatrixAt(shade.count++,matrix)
            }
        }
        if (casting) shadows.end()
        if (changed) texture.needsUpdate = true
        for (const mesh of batches) {
            mesh.visible = mesh.count > 0
            if (!mesh.visible) continue
            mesh.instanceMatrix.needsUpdate = true
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
        }
    }
}
