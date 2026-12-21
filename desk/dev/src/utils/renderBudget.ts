import { FrameBudget } from '../../../src/utils/renderBudget'
import { viewport } from '../mobile'
import * as THREE from 'three'
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import type { AppState } from '../types'
import { sightlines } from '../club/sightlines'

// Some mobile WebGL 2 drivers only support 8-bit colour attachments.
export function colorType(renderer: THREE.WebGLRenderer) {
    return renderer.extensions.has('EXT_color_buffer_float') ||
        renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType
}

export function createRenderBudget(scene: THREE.Scene, renderer: THREE.WebGLRenderer, state: AppState) {
    const room = new THREE.Group()
    const deskProps = new THREE.Group()
    const throughDoors = sightlines()
    const miniatures = new THREE.Group()
    miniatures.name = 'Desk miniatures'
    room.add(deskProps)
    deskProps.add(miniatures)
    room.visible = false
    scene.add(room)
    const architecture: { mesh: THREE.Mesh, box: THREE.Box3 }[] = []
    function stage(staging: THREE.Scene, hall: THREE.Group) {
        // The stacked back wall and thin stair and truss meshes often span
        // the room with their bounding spheres. Static world boxes fit closer.
        for (const group of [hall, ...state.wallPivots]) {
            group.updateWorldMatrix(true, true)
            group.traverse(mesh => {
                if (mesh instanceof THREE.Mesh && !mesh.userData.moving && !mesh.userData.windowView) {
                    architecture.push({ mesh, box: new THREE.Box3().setFromObject(mesh) })
                }
            })
        }
        // Below the mezzanine the miniatures are a handful of pixels behind
        // the railing. Keep their individual visibility flags for Backrooms.
        const detail = new Set<THREE.Object3D | null>([state.carPivot, state.bikePivot, state.cessnaPivot, state.octocatPivot,
            state.bagelPivot, state.powerPilePivot, state.ipodPivot, state.ipodScreenMesh, state.napkinPivot])
        // Keep lights present so opening the door doesn't recompile all shaders.
        for (const child of [...staging.children]) {
            if (child instanceof THREE.Light) scene.add(child)
            else if (detail.has(child)) miniatures.add(child)
            else if (child===hall) room.add(child)
            else deskProps.add(child)
        }
    }

    const key = state.roomLights.find((light): light is THREE.SpotLight => light instanceof THREE.SpotLight)!
    key.shadow.autoUpdate = false
    key.shadow.camera.far = 14
    // Some WebGL drivers defer buffer uploads and pipeline creation until the
    // first actual draw, even after compileAsync. Do that before the hinge moves.
    function warmRoom(camera: THREE.PerspectiveCamera) {
        const view = camera.clone(false)
        view.position.set(1, 4, 8)
        view.lookAt(0, 0, 0)
        const target = new THREE.WebGLRenderTarget(8, 8, { type: colorType(renderer) })
        const previous = renderer.getRenderTarget()
        try {
            room.visible = true
            key.shadow.needsUpdate = true
            renderer.setRenderTarget(target)
            renderer.render(scene, view)
        } finally {
            room.visible = false
            renderer.setRenderTarget(previous)
            target.dispose()
        }
    }

    const view = new THREE.Frustum()
    const projection = new THREE.Matrix4()
    const desk = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 8)
    const gallery = new THREE.Box3(new THREE.Vector3(-49,-24,-35),new THREE.Vector3(49,33,23))
    let lastShadow = -Infinity
    let lastWalls = -1
    let previousDoor: THREE.SpotLight | null = null
    const budget = new FrameBudget()
    let reading = false
    function resize(composer?: EffectComposer) {
        const { width: w, height: h } = viewport()
        const density = Math.min(window.devicePixelRatio || 1, reading ? 1.7 : 1.35)
        const scale = Math.min(density, Math.sqrt(2073600 / (w * h))) * (reading ? 1 : budget.scale)
        const width = Math.max(Math.min(w, 640), Math.round(w * scale))
        const height = Math.max(1, Math.round(h * width / w))
        renderer.setSize(width, height, false)
        renderer.domElement.style.width = w + 'px'
        renderer.domElement.style.height = h + 'px'
        composer?.setSize(width, height)
    }
    function beforeRender(composer: EffectComposer, camera: THREE.Camera) {
        const now = performance.now()
        const closed = state.isIntro && !state.introDoorOpenStartTime && state.isCameraLocked
        const opening = state.isIntro && !!state.introDoorOpenStartTime
        const door = state.doorLight
        if (door && state.isIntro) {
            door.shadow.autoUpdate = false
            door.shadow.camera.far = 10
            if (opening || door !== previousDoor || lastWalls !== state.doorWalls.length) {
                door.shadow.needsUpdate = true
                lastWalls = state.doorWalls.length
                previousDoor = door
            }
        }
        camera.updateWorldMatrix(true, false)
        view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
        throughDoors.update(camera.position,view)
        deskProps.visible = camera.position.x > -61.5 && throughDoors.visible(gallery)
        if (!state.isIntro && !state.isEmergencyStopped) {
            for (const { mesh, box } of architecture) mesh.visible = view.intersectsBox(box) && throughDoors.visible(box)
        }
        const near = camera.position.lengthSq() < 36 ** 2
        miniatures.visible = near || !state.isCameraLocked
        const deskVisible = !closed && !state.renderPaused && near && view.intersectsSphere(desk)
        const text = state.isFocusingOnScreen || state.isFocusingOnNotepad || state.isFocusingOnIpod || state.isFocusingOnBooth
        if (!state.isBlackout && deskVisible && !text && (!room.visible || now - lastShadow >= 75)) {
            key.shadow.needsUpdate = true
            lastShadow = now
        }
        room.visible = !closed
        const changed = text !== reading
        reading = text
        if (changed || budget.sample(now, !reading && !document.hidden && !opening && !state.renderPaused &&
            (!state.isIntro || state.introSceneReady || !!state.doorEnterMesh) && !state.pixelationAnimationStartTime)) {
            resize(composer)
        }
        return deskVisible
    }
    return { stage, warmRoom, resize, beforeRender }
}
