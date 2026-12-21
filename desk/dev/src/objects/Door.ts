import { doorZ } from '../club/path'
import doorUrl from '../club/assets/door.glb?url'
import { listener } from '../sound'
import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import { assetUrl } from '../../../src/utils/assetUrl'
import { isMobileDevice } from '../mobile'

// Helper to create text texture
export function createTextTexture(text: string, fontSize = 64, color = '#ffffff', width = 512): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!

    canvas.width = width
    canvas.height = 128

    ctx.font = `bold ${fontSize}px Arial, sans-serif`
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (isMobileDevice()) {
        ctx.shadowBlur = 12
        ctx.shadowColor = '#080605'
        ctx.lineWidth = 6
        ctx.strokeStyle = 'rgba(0,0,0,.62)'
        ctx.strokeText(text, canvas.width / 2, canvas.height / 2)
    }
    ctx.fillText(text, canvas.width / 2, canvas.height / 2)

    const texture = new THREE.CanvasTexture(canvas)
    texture.needsUpdate = true
    return texture
}

// Social media URLs
const SOCIAL_URLS = {
    x: 'https://x.com/braelyn_ai',
    instagram: 'https://instagram.com/braelyn.b__',
    linkedin: 'https://www.linkedin.com/in/braelyn-ai/',
    onlyfans: 'https://www.youtube.com/watch?v=xvFZjo5PgG0',
    blog: 'https://blog.braelyn.ai'
}

// The entrance is only seen once. The cloned walls share textures, so dispose
// each resource once. Keep the unlit spotlight to avoid a shader recompile.
export function releaseDoor(state: AppState) {
    const textures = new Set<THREE.Texture>()
    const materials = new Set<THREE.Material>()
    const geometry = new Set<THREE.BufferGeometry>()
    for (const group of [state.doorPivot, state.doorUI, ...state.doorWalls]) {
        group?.removeFromParent()
        group?.traverse(object => {
            if (!(object instanceof THREE.Mesh)) return
            geometry.add(object.geometry)
            if (object.customDepthMaterial) materials.add(object.customDepthMaterial)
            for (const material of [object.material].flat()) materials.add(material)
        })
    }
    for (const material of materials) {
        for (const value of Object.values(material)) {
            if (value instanceof THREE.Texture) textures.add(value)
        }
        material.dispose()
    }
    for (const buffer of geometry) buffer.dispose()
    for (const texture of textures) {
        texture.dispose()
        const image = texture.source.data
        if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close()
    }
    state.doorPivot = state.doorHingePivot = state.doorUI = null
    state.doorEnterMesh = null
    state.doorWalls.length = 0
}

export function loadDoor(loader: GLTFLoader, scene: THREE.Scene, state: AppState): Promise<void> {
    return new Promise((resolve) => {
        loader.load(doorUrl, (gltf) => {
        // The default shadow material can retain its last map when the next
        // caster is untextured. Keep those uniforms private to the entrance
        // so the desk's shadows never try to upload a closed door bitmap.
        const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
        const model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const size = box.getSize(new THREE.Vector3())
        const center = box.getCenter(new THREE.Vector3())

        const pivot = new THREE.Group()
        scene.add(pivot)

        model.position.copy(center).negate()
        pivot.add(model)

        // Scale the door to a reasonable size
        const targetHeight = 20
        const scale = targetHeight / size.y
        pivot.scale.set(scale, scale, scale)

        pivot.position.set(0, 3, doorZ)

        // Rotate to face the camera
        pivot.rotation.y = Math.PI

        // Find the door mesh and create a hinge pivot for it
        let largestMesh: THREE.Mesh | null = null
        let largestVolume = 0
        const handleMeshes: THREE.Mesh[] = []

        model.traverse(child => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true
                child.customDepthMaterial = depth
                child.receiveShadow = true
                // Make door material not reflect lights
                if (child.material) {
                    const mat = child.material as THREE.MeshStandardMaterial
                    if (mat.metalness !== undefined) {
                        mat.metalness = 0
                        mat.roughness = 1
                    }
                }

                const meshBox = new THREE.Box3().setFromObject(child)
                const meshSize = meshBox.getSize(new THREE.Vector3())
                const volume = meshSize.x * meshSize.y * meshSize.z

                const nameLower = child.name.toLowerCase()

                // Collect handle/knob meshes to move with door
                if (nameLower.includes('handle') || nameLower.includes('knob') || nameLower.includes('door')) {
                    if (!nameLower.includes('frame') && !nameLower.includes('jamb')) {
                        handleMeshes.push(child)
                    }
                }

                // Track the largest mesh (likely the door panel)
                if (volume > largestVolume) {
                    // Exclude frame, jamb, handle, knob for the main door panel
                    if (!nameLower.includes('frame') && !nameLower.includes('jamb') &&
                        !nameLower.includes('handle') && !nameLower.includes('knob')) {
                        largestVolume = volume
                        largestMesh = child
                    }
                }
            }
        })

        // Use the largest mesh as the door (most likely the door panel)
        if (largestMesh !== null) {
            const doorPanel = largestMesh as THREE.Mesh

            // Compute bounding box in the mesh's local space
            doorPanel.geometry.computeBoundingBox()
            const localBox = doorPanel.geometry.boundingBox!
            const localMax = localBox.max.clone()

            // Create hinge pivot
            const hingePivot = new THREE.Group()
            hingePivot.name = 'doorHingePivot'

            // Get the door's parent
            const doorParent = doorPanel.parent
            if (doorParent) {
                // Store door's original local transform
                const origPos = doorPanel.position.clone()
                const origRot = doorPanel.rotation.clone()
                const origScale = doorPanel.scale.clone()

                // Position hinge at the door's position but at the LEFT edge (max X from camera view)
                // Since door is rotated 180 degrees, left from camera is max X in local space
                hingePivot.position.set(
                    origPos.x + localMax.x * origScale.x,
                    origPos.y,
                    origPos.z
                )
                hingePivot.rotation.copy(origRot)

                doorParent.add(hingePivot)

                // Move the door to the hinge pivot
                doorPanel.removeFromParent()
                hingePivot.add(doorPanel)

                // Reset door rotation (hinge has the rotation now)
                doorPanel.rotation.set(0, 0, 0)

                // Offset door so its left edge (max X) is at the hinge pivot origin
                doorPanel.position.set(
                    -localMax.x * origScale.x,
                    0,
                    0
                )
                doorPanel.scale.copy(origScale)

                // Also move handle/knob meshes to the hinge pivot
                handleMeshes.forEach(handleMesh => {
                    if (handleMesh !== doorPanel && handleMesh.parent) {
                        // Get handle's world position before reparenting
                        const handleWorldPos = new THREE.Vector3()
                        handleMesh.getWorldPosition(handleWorldPos)

                        const handleOrigRot = handleMesh.rotation.clone()
                        const handleOrigScale = handleMesh.scale.clone()

                        handleMesh.removeFromParent()
                        hingePivot.add(handleMesh)

                        // Convert world position to hinge pivot's local space
                        hingePivot.worldToLocal(handleWorldPos)
                        handleMesh.position.copy(handleWorldPos)
                        handleMesh.rotation.copy(handleOrigRot)
                        handleMesh.scale.copy(handleOrigScale)

                    }
                })
            }

            state.doorHingePivot = hingePivot
        }

        // Create door UI group (positioned in front of door, facing camera)
        const doorUI = new THREE.Group()
        doorUI.position.set(0, 2.5, doorZ + 1) // In front of door
        // Bigger text and tap targets on phones
        if (isMobileDevice()) doorUI.scale.setScalar(1.31)
        scene.add(doorUI)

        // Transparent, depth-tested lettering. Writing the entire quad to the
        // depth texture cuts a rectangular hole in the haze and contact pass.
        function lettering(map: THREE.Texture) {
            return new THREE.MeshBasicMaterial({
                map, transparent: true, depthWrite: false, side: THREE.DoubleSide,
            })
        }

        // "braelyn.ai" title
        const titleTexture = createTextTexture('braelyn.ai', 72)
        const titleMaterial = lettering(titleTexture)
        const titleGeom = new THREE.PlaneGeometry(4, 1)
        const titleMesh = new THREE.Mesh(titleGeom, titleMaterial)
        titleMesh.position.set(0, 2.5, 0)
        doorUI.add(titleMesh)

        // On touchscreens, match the texture aspect to the plane. The
        // lettering keeps its width and adjacent targets never overlap.
        const mobile = isMobileDevice()
        function link(key: keyof typeof SOCIAL_URLS, x: number, row: number, width: number) {
            const label = key === 'x' ? 'twitter' : key
            const map = mobile ? createTextTexture(label, 54, '#ffffff', 384) : createTextTexture(label, 52, '#ffffff', 390)
            const material = lettering(map)
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(mobile ? 1.48 : width, .5), material)
            mesh.position.set(x, 1 - row * (mobile ? .64 : .6), 0)
            mesh.name = 'social_' + key
            mesh.userData.url = SOCIAL_URLS[key]
            mesh.userData.label = label
            doorUI.add(mesh)
        }
        link('x', -.75, 0, 1.2)
        link('instagram', .75, 0, 1.8)
        link('linkedin', -.75, 1, 1.6)
        link('onlyfans', .75, 1, 1.6)
        link('blog', 0, 2, 1.2)

        // "enter" button
        const enterTexture = createTextTexture('enter', 72)
        const enterMaterial = lettering(enterTexture)
        const enterGeom = new THREE.PlaneGeometry(3, 1)
        const enterMesh = new THREE.Mesh(enterGeom, enterMaterial)
        enterMesh.position.set(0, -1.5, 0)
        enterMesh.name = 'door_enter'
        doorUI.add(enterMesh)

        state.doorUI = doorUI
        state.doorEnterMesh = enterMesh

        // Load door sounds
        const audioLoader = new THREE.AudioLoader()

        // Door open sound
        const doorOpenSound = new THREE.Audio(listener)
        audioLoader.load(assetUrl('sfx/open-aim.mp3'), (buffer) => {
            doorOpenSound.setBuffer(buffer)
            doorOpenSound.setVolume(0.5)
            state.doorOpenSound = doorOpenSound
        }, undefined, (error) => {
            console.warn('Failed to load sfx/open-aim.mp3:', error)
        })

        // Door knock sound (plays when enter is clicked)
        const doorKnockSound = new THREE.Audio(listener)
        audioLoader.load(assetUrl('knock-on-the-door.mp3'), (buffer) => {
            doorKnockSound.setBuffer(buffer)
            doorKnockSound.setVolume(0.7)
            state.doorKnockSound = doorKnockSound
        }, undefined, (error) => {
            console.warn('Failed to load knock-on-the-door.mp3:', error)
        })

        // Add a light in front of the door to illuminate it
        const doorLight = new THREE.SpotLight(0xffffff, 200)
        doorLight.position.set(0, 8, doorZ + 4) // In front of and above the door
        doorLight.target.position.set(0, 3, doorZ) // Point at the door
        doorLight.angle = Math.PI / 4
        doorLight.penumbra = 0.5
        doorLight.castShadow = true
        scene.add(doorLight)
        scene.add(doorLight.target)

        state.doorPivot = pivot
        state.doorLight = doorLight

        // Calculate the door's scaled width
        const doorScaledWidth = size.x * scale

        // Load walls on either side of the door
        loader.load(assetUrl('Concrete Wall 3D Model.glb'), (wallGltf) => {
            const wallModel = wallGltf.scene
            const wallBox = new THREE.Box3().setFromObject(wallModel)
            const wallSize = wallBox.getSize(new THREE.Vector3())
            const wallCenter = wallBox.getCenter(new THREE.Vector3())

            // Scale wall to match door height
            const wallScale = 20 / wallSize.y
            const wallScaledWidth = wallSize.x * wallScale

            // Calculate wall offset: half door width + half wall width
            const wallOffset = (doorScaledWidth / 2) + (wallScaledWidth / 2)

            // Create left wall
            const leftWallPivot = new THREE.Group()
            scene.add(leftWallPivot)

            const leftWallModel = wallModel.clone()
            leftWallModel.position.copy(wallCenter).negate()
            leftWallPivot.add(leftWallModel)

            leftWallPivot.scale.set(wallScale, wallScale, wallScale)

            // Position to the left of the door
            leftWallPivot.position.set(-wallOffset, 3, doorZ)
            leftWallPivot.rotation.y = Math.PI

            leftWallModel.traverse(child => {
                if (child instanceof THREE.Mesh) {
                    child.castShadow = true
                    child.customDepthMaterial = depth
                    child.receiveShadow = true
                }
            })

            // Create right wall
            const rightWallPivot = new THREE.Group()
            scene.add(rightWallPivot)

            const rightWallModel = wallModel.clone()
            rightWallModel.position.copy(wallCenter).negate()
            rightWallPivot.add(rightWallModel)

            rightWallPivot.scale.set(wallScale, wallScale, wallScale)

            // Position to the right of the door
            rightWallPivot.position.set(wallOffset, 3, doorZ)
            rightWallPivot.rotation.y = Math.PI

            rightWallModel.traverse(child => {
                if (child instanceof THREE.Mesh) {
                    child.castShadow = true
                    child.customDepthMaterial = depth
                    child.receiveShadow = true
                }
            })

            state.doorWalls = [leftWallPivot, rightWallPivot]
            resolve()
        }, undefined, (error) => {
            console.error('Failed to load Concrete Wall 3D Model.glb:', error)
            resolve() // Still resolve to prevent hanging
        })
    }, undefined, (error) => {
        console.error('Failed to load door.glb:', error)
        resolve() // Still resolve to prevent hanging
    })
    })
}
