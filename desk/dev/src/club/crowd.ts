import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import type { Walk } from './walk'
import { gallery } from './guests'
import { choreographer, crowdLayout, joints, wardrobeSize } from './choreography'
import { crowdCue } from './steps'
import { periodOf } from './rhythm'
import { eyeHeight } from './path'
import { bay, driver, entrance } from '../home/plan'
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
    room: THREE.Group, passage: THREE.Group, loader: GLTFLoader, camera: THREE.Camera, state: AppState,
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
    const monitors = new THREE.ShaderMaterial({
        uniforms: material.uniforms, vertexColors: true, vertexShader,
        defines: { MONITORS: 1 }, fragmentShader: beams + fragmentShader,
    })
    const personal = new THREE.ShaderMaterial({
        uniforms: { ...material.uniforms, ink: { value: markings() }, beat: { value: 0 },
            dance: { value: 0 }, driving: { value: 0 }, daylight: { value: 0 } },
        vertexColors: true, vertexShader, defines: { VISITOR: 1 }, fragmentShader: beams + visitorShader,
    })
    function batch(name: string, geometry: THREE.BufferGeometry, mat: THREE.Material, max: number) {
        const mesh = new THREE.InstancedMesh(geometry, mat, max)
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        if (mat === material || mat === personal || mat === monitors) {
            mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max*3),3)
            mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
        }
        if (mat === material) {
            // The DJ and door keys share the shader and have no fabric dye.
            if (!geometry.hasAttribute('_fabric')) {
                geometry.setAttribute('_fabric',new THREE.BufferAttribute(new Uint8Array(geometry.attributes.position.count),1))
            }
            const gesture = new THREE.InstancedBufferAttribute(new Float32Array(max*4),4)
            geometry.setAttribute('gesture',gesture.setUsage(THREE.DynamicDrawUsage))
        }
        mesh.name = name
        mesh.userData.moving = true
        mesh.frustumCulled = false
        mesh.count = 0
        room.add(mesh)
        return mesh
    }
    const outfits = Array.from({length:wardrobeSize}, (_,i) => {
        const n = people.filter(p => p.outfit === i && p.role !== 'dj').length
        return ['Dancer','Distant'].map(prefix => {
            const name = prefix+i
            const model = scene.getObjectByName(name) as THREE.SkinnedMesh
            return batch(name,restMesh(model),material,n)
        })
    })
    const visitor = batch('Visitor',restMesh(scene.getObjectByName('Visitor') as THREE.SkinnedMesh),personal,1)
    const keys = batch('Keys',restMesh(scene.getObjectByName('Keys') as THREE.SkinnedMesh),material,2)
    const headphones = batch('Headphones',restMesh(scene.getObjectByName('Headphones') as THREE.SkinnedMesh),monitors,1)
    const resident = batch('Resident',restMesh(scene.getObjectByName('Resident') as THREE.SkinnedMesh),material,1)
    const shade = batch('Body shadow',new THREE.PlaneGeometry(6.6,6).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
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
                float shadow=.53*(1.-smoothstep(.0,.48,length(q)));
                gl_FragColor=vec4(0.,0.,0.,shadow);
            }`,
    }),people.length)
    // The sound lock remains visible on both sides. Mount the first-person
    // rig there so culling the rest of the crowd never hides the visitor.
    const self = people.findIndex(actor => actor.role === 'visitor')
    const contact = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.12,3.54).rotateX(-Math.PI/2),
        new THREE.ShaderMaterial({
            transparent: true, depthWrite: false,
            vertexShader: `
                varying vec2 uv0;
                varying float strength;
                void main(){
                    uv0=uv;
                    #ifdef USE_INSTANCING_COLOR
                    strength=instanceColor.r;
                    #else
                    strength=1.;
                    #endif
                    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
                }`,
            fragmentShader: `
                varying vec2 uv0;
                varying float strength;
                void main(){
                    float d=length(uv0-.5);
                    gl_FragColor=vec4(0.,0.,0.,.59*strength*(1.-smoothstep(.0,.49,d)));
                }`,
        }),2)
    const soles = ['bootL','bootR'].map(name => joints.indexOf(name))
    const boot = new THREE.Vector3()
    const sole = new THREE.Matrix4()
    contact.name = 'Boot contact'
    contact.frustumCulled = false
    contact.userData.moving = true
    visitor.setColorAt(0,new THREE.Color(self,people[self].tint,1))
    visitor.count = 1
    passage.add(visitor,contact)
    const footfalls = batch('Crowd footfalls',contact.geometry,contact.material,2*people.length)
    footfalls.setColorAt(0,new THREE.Color())
    footfalls.instanceColor!.setUsage(THREE.DynamicDrawUsage)
    const batches = [...outfits.flat(),resident,headphones,keys,shade,footfalls]
    const matrix = new THREE.Matrix4(), spin = new THREE.Quaternion()
    const position = new THREE.Vector3(), scale = new THREE.Vector3()
    const sphere = new THREE.Sphere(new THREE.Vector3(),9.2)
    const frustum = new THREE.Frustum()
    const floor = new THREE.Box3(new THREE.Vector3(-45,-27,22),new THREE.Vector3(45,7,118))
    const corner = new THREE.Box3(new THREE.Vector3(-47,-27,121),new THREE.Vector3(47,-9,167))
    const shifts = people.map(() => ({ offset:new THREE.Vector2(), side:new THREE.Vector2() }))
    const lastStep = new THREE.Vector2(), travel = new THREE.Vector2()
    const tint = new THREE.Color()
    const mobile = window.matchMedia('(pointer:coarse)').matches
    const detail = mobile ? 20 : 29
    let previous = -1
    let lastPose = -1
    const posed = new Set<number>()

    // Sample the same bone matrices the vertex shader uses, so contact
    // shadows follow a moving boot or hand without a second skinning pass.
    function jointPoint(out: THREE.Vector3, actor: number, bone: number, body: THREE.Matrix4, x: number, y: number, z: number) {
        const bones = palette.data
        const start = (actor*joints.length+bone)*12
        const point = (k: number) => bones[k]*x+bones[k+1]*y+bones[k+2]*z+bones[k+3]
        return out.set(point(start),point(start+4),point(start+8)).applyMatrix4(body)
    }

    function footPosition(actor: number, foot: number, body: THREE.Matrix4) {
        return jointPoint(boot,actor,soles[foot],body,foot ? 1.04 : -1.04,.85,.49)
    }

    function firstPerson(beat: number) {
        const trip = state.trip
        const driving = state.vehicle?.kind === 'cabin'
        visitor.visible = driving || walk.enabled && !(trip?.portal === 1 && !trip.shot)
        contact.visible = visitor.visible && !driving
        if (!visitor.visible) return
        const dance = state.softLights || driving ? 0 : state.dance
        const count = trip?.count ?? 0
        const lift = trip?.shot ? THREE.MathUtils.smoothstep(count,.8,2.4)*
            (1-THREE.MathUtils.smoothstep(count,5.5,7.9))*(trip.shot===1 ? .35 : 1) : walk.handsUp
        const clearance = 1-THREE.MathUtils.smoothstep(innerHeight/innerWidth,1.08,1.94)
        const seat = driving ? 1 : walk.seat
        palette.pose(self,people[self],beat,clearance,dance,lift,driving ? undefined : walk.gait,seat,driving,walk.armLift)
        texture.needsUpdate = true
        personal.uniforms.beat.value = beat
        personal.uniforms.dance.value = dance
        personal.uniforms.driving.value = driving ? 1 : 0
        personal.uniforms.daylight.value = THREE.MathUtils.smoothstep(-camera.position.x,57,78)

        if (driving) {
            const face = Math.PI/2 + bay.yaw
            const offset = (driver.baseZ-driver.eyeZ)*entrance.units
            position.set(offset*Math.sin(face),(driver.baseY-driver.eyeY)*entrance.units,offset*Math.cos(face)).add(camera.position)
            matrix.makeRotationY(face).setPosition(position)
            visitor.setMatrixAt(0,matrix)
            visitor.instanceMatrix.needsUpdate = true
            return
        }

        // Anchor to the rendered view, including the turn between frames.
        // Undo the forward lean and head sway so the feet stay on the floor.
        const m = camera.matrixWorld.elements
        const turn = Math.atan2(-m[8],-m[10])
        const lean = (1-seat)*1.24*THREE.MathUtils.smoothstep(Math.asin(THREE.MathUtils.clamp(m[9],-1,1)),.51,1.39)
        const sway = .62*Math.sin(beat*Math.PI-.29)*dance
        const x = camera.position.x-Math.sin(turn)*lean+Math.cos(turn)*sway
        const z = camera.position.z-Math.cos(turn)*lean-Math.sin(turn)*sway
        position.set(x,eyeHeight(x,z,walk.upstairs)-13,z)
        // The visitor can turn their head without swivelling their knees
        // through the chair arms. Blend on the short arc across +/- pi.
        position.z += seat*1.14
        const face = turn + seat*Math.atan2(Math.sin(Math.PI-turn),Math.cos(Math.PI-turn))
        matrix.makeRotationY(face).setPosition(position)
        visitor.setMatrixAt(0,matrix)
        visitor.instanceMatrix.needsUpdate = true
        // Project each boot onto the floor under it. A single fixed shadow
        // would stay behind in the empty space between strides.
        for (let i=0;i<2;i++) {
            footPosition(self,i,matrix)
            boot.y = eyeHeight(boot.x,boot.z,walk.upstairs)-13+.048
            contact.setMatrixAt(i,sole.copy(matrix).setPosition(boot))
        }
        contact.instanceMatrix.needsUpdate = true
    }

    return () => {
        camera.updateWorldMatrix(true,false)
        const beat = state.softLights ? 0 : state.beat
        crowdCue(palette.music,beat,state.track?.paused ? undefined : state.track?.dataset.record)
        firstPerson(beat)
        if (!room.visible) return
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
        // People step around the visitor's body. A glance at the boots
        // or a turn of the head shouldn't part the crowd.
        const px = visitor.visible ? walk.position.x : camera.position.x
        const pz = visitor.visible ? walk.position.y : camera.position.z
        travel.set(px,pz).sub(lastStep)
        const cut = travel.lengthSq() >= 12
        const crossing = !cut && travel.lengthSq() > .001
        travel.normalize()
        lastStep.set(px,pz)
        const inClub = frustum.intersectsBox(floor) && throughDoors(floor)
        const inCorner = camera.position.z > 104 && frustum.intersectsBox(corner)
        if (!inClub && !inCorner) {
            for (const mesh of batches) mesh.visible = false
            return
        }
        const now = performance.now() / 1000
        const casting = shadows.begin(now)
        const elapsed = previous < 0 ? 1 : Math.min(.25,now-previous)
        previous = now
        const tick = Math.floor(beat * periodOf(state.track) * 60)
        if (tick !== lastPose) {
            lastPose = tick
            posed.clear()
        }
        for (const mesh of batches) mesh.count = 0
        let changed = false
        for (let i=0; i<people.length; i++) {
            const dancer = people[i]
            const { x,z,size,breadth,yaw,role } = dancer
            if (role === 'visitor') continue
            if (role === 'corner' || role === 'washroom' ? !inCorner : !inClub) continue
            let clearance = 1
            const edge = role==='edge'
            const dancing = role==='floor' || edge
            const dj = role === 'dj'
            const upstairs = role==='gallery' || role==='balcony'
            const ground = upstairs ? gallery.floor : dj ? -23.66 : -27
            const mask = casting && (dancing || role==='pillar' || upstairs) ?
                shadows.affects(x,z,ground+7) : 0
            sphere.center.set(x,ground+7,z)
            const visible = frustum.intersectsSphere(sphere)
            if (!visible && !mask) continue
            const dx = x-px, dz = z-pz
            const distance = Math.hypot(dx,dz)
            // Pick a side as the visitor approaches, then keep it until
            // they've passed. A radial push alone would carry a dancer
            // down the aisle and snap them back through the camera.
            const { offset: shift, side } = shifts[i]
            const near = dancing && distance<7.8 && camera.position.y < -4
            if (!near || cut) side.set(0,0)
            if (near && side.lengthSq()===0) {
                if (edge && Math.abs(x)>32) {
                    // Give way across the aisle, away from the adjacent
                    // columns, instead of backing up into a speaker stack.
                    side.set(Math.sign(x),0)
                } else if (crossing) side.set(travel.y,-travel.x)
                else if (distance<.001) side.set(1,0)
                else side.set(dx,dz).normalize()
                if (dx*side.x+dz*side.y<0) side.negate()
            }
            const reach = near ? THREE.MathUtils.clamp((edge ? 5.94 : 5.12)-dx*side.x-dz*side.y,0,edge ? 6.1 : 5.32) *
                (1-THREE.MathUtils.smoothstep(distance,3.8,7.8)) : 0
            if (cut) shift.copy(side).multiplyScalar(reach)
            else {
                shift.x = THREE.MathUtils.damp(shift.x, side.x*reach, 15, elapsed)
                shift.y = THREE.MathUtils.damp(shift.y, side.y*reach, 15, elapsed)
            }
            if (near) {
                if (Math.hypot(dx+shift.x,dz+shift.y)<1.9) continue
                clearance = THREE.MathUtils.smoothstep(distance,3.4,6.8)
            }
            position.set(x+shift.x,ground,z+shift.y)
            const mesh = dj ? resident : outfits[dancer.outfit][distance < detail ? 0 : 1]
            if (!posed.has(i)) {
                palette.pose(i,dancer,beat,clearance)
                changed = true
                posed.add(i)
            }
            scale.set(breadth,size,breadth)
            spin.setFromAxisAngle(localY,yaw)
            matrix.compose(position,spin,scale)
            if (mask) shadows.cast(mask,matrix,palette.data,i)
            if (!visible) continue
            mesh.setColorAt(mesh.count,tint.setRGB(i,dancer.tint,dancer.energy))
            const g=palette.gestures, k=i*4
            mesh.geometry.getAttribute('gesture').setXYZW(mesh.count,g[k],g[k+1],g[k+2],g[k+3])
            mesh.setMatrixAt(mesh.count++,matrix)
            if (role === 'dj') {
                jointPoint(uniforms.palms.value[0],i,8,matrix,-1.79,5.73,.46)
                jointPoint(uniforms.palms.value[1],i,14,matrix,1.79,5.73,.46)
                headphones.setColorAt(0,tint)
                headphones.setMatrixAt(headphones.count++,matrix)
            } else if (role === 'corner') {
                keys.setColorAt(keys.count,tint)
                keys.setMatrixAt(keys.count++,matrix)
            }
            if (!dj) {
                for (let foot=0;foot<2;foot++) {
                    footPosition(i,foot,matrix)
                    // Soft contact fades as the heel lifts. Keep the oval
                    // aligned with the actual toe even on a pivot step.
                    const k=(i*joints.length+soles[foot])*12
                    const angle=Math.atan2(palette.data[k+2],palette.data[k+10])
                    const height=(boot.y-ground)/size-.85
                    footfalls.setColorAt(footfalls.count,tint.setScalar(1-.94*THREE.MathUtils.smoothstep(height,0,1.52)))
                    boot.y = ground+.048
                    footfalls.setMatrixAt(footfalls.count++,sole.makeRotationY(angle).premultiply(matrix).setPosition(boot))
                }
            }
            if (dancing || role==='corner') {
                jointPoint(boot,i,0,matrix,0,7.36,0)
                matrix.setPosition(boot.x,ground+.044,boot.z)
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
            if (mesh.material===material) mesh.geometry.getAttribute('gesture').needsUpdate = true
        }
    }
}
