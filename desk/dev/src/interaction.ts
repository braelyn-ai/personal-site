import * as THREE from 'three'
import { periodOf } from './club/rhythm'
import type { AppState } from './types'
import type { Terminal } from './meshes/Terminal'
import type { Notepad } from './meshes/Notepad'
import type { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { setupAudio } from './sound'
import { trackEvent } from './utils/trackEvent'
import { interact } from './easterEggs'
import { ensureBackroomsLoaded } from './objects/Backrooms'
import { gestures, mountControls } from './club/controls'
import { mouseLook } from './club/mouseLook'
import { keyboardActions } from './club/keyboardActions'
import { stickyNotes } from './meshes/StickyNote'
import { sparkPlugs } from './meshes/SparkPlugs'
import { atBooth } from './club/templeQuest'
import { questDisplay } from './club/questDisplay'
import { inspecting, clearFocus, type Walk } from './club/walk'
import { isMobileDevice } from './mobile'
import { cycleShow } from './animations/raveLights'
import { unavailable } from './club/entry'
import type { Warehouse } from './home/room'

export function setupInteractions(
    camera: THREE.PerspectiveCamera,
    scene: THREE.Scene,
    state: AppState,
    notepad: Notepad,
    terminal: Terminal,
    crtPass: ShaderPass,
    canvas: HTMLCanvasElement,
    walk: Walk,
    home: Warehouse,
    prewarmScene: () => Promise<void>
): () => void {
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const notes = stickyNotes()
    const plugs = sparkPlugs(scene,camera,state,walk)
    scene.add(notes.desk)
    home.dashboard.add(notes.dash)
    const updateQuest = questDisplay(state,home.hoodOpen)

    function readNote() {
        if (!state.vehicle) state.isReadingNote = true
        interact('todo')
        state.quest.read()
    }

    function collect() {
        if (plugs.collect()) interact('plugs')
    }

    function dashNote() {
        return notes.dash.visible && (raycaster.intersectObject(notes.dash).length > 0 ||
            mobile && distanceOnScreen(notes.dash) < 24)
    }

    const { startMusic, stopMusic } = setupAudio(camera, scene, state)

    function enter() {
        if (!state.isIntro || !state.doorUI || state.introGlitchStartTime) return
        // Resume audio inside the user gesture, before any async work.
        void startMusic()
        if (state.doorKnockSound && !state.doorKnockSound.isPlaying) state.doorKnockSound.play()
        trackEvent({ eventType: 'door_enter' })
        interact('enter')
        state.introGlitchStartTime = Date.now()
        document.body.style.cursor = ''
    }

    window.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.repeat && event.target === document.body) enter()
    })

    const projected = new THREE.Vector3()
    function distanceOnScreen(object: THREE.Object3D) {
        object.getWorldPosition(projected)
        if (projected.distanceTo(camera.position) > 25) return Infinity
        projected.project(camera)
        if (projected.z < -1 || projected.z > 1) return Infinity
        const dx = (projected.x - pointer.x) * canvas.clientWidth * .5
        const dy = (projected.y - pointer.y) * canvas.clientHeight * .5
        return Math.hypot(dx, dy)
    }

    function doorLink(allowNear: boolean) {
        const links = state.doorUI?.children.filter(o => o.name.startsWith('social_') || o.name === 'door_enter')
        if (!links) return
        const hit = raycaster.intersectObjects(links)[0]?.object
        if (hit || !allowNear) return hit
        let nearest, distance = 36
        for (const link of links) {
            const d = distanceOnScreen(link)
            if (d < distance) {
                nearest = link
                distance = d
            }
        }
        return nearest
    }

    const mobile = isMobileDevice()
    function aim(clientX: number, clientY: number) {
        const rect = canvas.getBoundingClientRect()
        pointer.set((clientX - rect.x) * 2 / rect.width - 1, 1 - (clientY - rect.y) * 2 / rect.height)
        // The CRT curves the source image before displaying it. Sample exactly
        // the same point when picking paper rows, controls and small objects.
        if (crtPass.enabled) pointer.multiplyScalar(1 + crtPass.uniforms.curve.value * (pointer.length() * .5) ** 2.5)
        raycaster.setFromCamera(pointer, camera)
    }

    function close() {
        if (state.vehicle?.kind === 'cabin') walk.cut = true
        state.pixelationAnimationStartTime = undefined
        clearFocus(state)
        terminal.setFocused(false)
        notepad.setHovered(-1)
        if (navigator.userActivation?.isActive) mouse.capture()
    }

    function openDoorLink(link: THREE.Object3D) {
        interact('social')
        trackEvent({ eventType: 'social_click', eventData: link.name })
        window.open(link.userData.url, '_blank', 'noopener,noreferrer')
    }

    function openPost(row: number) {
        const post = notepad.blogPosts[row]
        interact('article')
        trackEvent({ eventType: 'blog_post_click', eventData: post?.slug ?? 'archive' })
        window.open(post ? notepad.getPostUrl(post.slug) : 'https://blog.braelyn.ai/posts/', '_blank', 'noopener')
    }

    function hitDesk() {
        if (camera.position.lengthSq() > 33 ** 2 || !state.isCameraLocked || (state.isEmergencyStopped && !state.backroomsPivot?.visible)) return
        const options = {
            powder: state.powerPilePivot, screen: state.computerPivot, paper: state.notepadPivot,
            button: state.emergencyButtonPivot, ipod: state.ipodPivot, bike: state.bikePivot,
            car: state.carPivot, octocat: state.octocatPivot, bagel: state.bagelPivot, scope: state.scopePivot,
            todo: notes.desk,
        }
        let closest: keyof typeof options | undefined
        let distance = 25, caseDistance = Infinity
        for (const [key, object] of Object.entries(options)) {
            if (!object?.visible || (key === 'scope' && state.isEmergencyStopped)) continue
            const hit = raycaster.intersectObject(object).find(h => h.object.visible)
            if (!hit || hit.distance >= distance) continue
            // The casing is solid even where it has no action of its own.
            if (key === 'screen') caseDistance = hit.distance
            if (key === 'todo' && hit.distance > caseDistance) continue
            if (key === 'screen' && !hit.object.name.toLowerCase().includes('cube_screen_0') &&
                !(mobile && hit.point.y > 1.8)) continue
            closest = key as keyof typeof options
            distance = hit.distance
        }
        // Viewed edge-on from the chair, the note is only a few pixels
        // wide. Allow a near miss on the side panel, away from the CRT.
        if (walk.atDesk && notes.desk.visible && !inspecting(state) &&
            (!closest || closest === 'screen' && mobile) && distanceOnScreen(notes.desk) < (mobile ? 20 : 11)) {
            return 'todo'
        }
        // A 1-unit iPod can occupy less than a fingertip in portrait. Only
        // expand missed taps, after testing all physical geometry first.
        if (!closest && mobile && !inspecting(state)) {
            let nearest = 22
            for (const [key, object] of Object.entries(options)) {
                if (!object?.visible || key === 'screen' || key === 'scope' || key === 'todo') continue
                const d = distanceOnScreen(object)
                if (d < nearest) {
                    closest = key as keyof typeof options
                    nearest = d
                }
            }
        }
        return closest
    }

    function paperRow() {
        return notepad.hit(notepad.paper && raycaster.intersectObject(notepad.paper)[0]?.uv)
    }

    function clubObject() {
        if (!state.clubReady || state.isEmergencyStopped || walk.position.y > 95 || inspecting(state)) return
        const hit = raycaster.intersectObjects(state.clubLinks, false)[0]
        if (hit?.object.userData.stairs) {
            // Only the real flight and its banister. Steam pipes and the
            // flyer at the top share the same batched Blender mesh.
            const { x, y, z } = hit.point
            if (walk.atDesk || walk.downstairs || z < 9.8 || z > 38 || y > -1 || Math.abs(x) > 44.1) return
        }
        if (hit?.object.userData.podium && (!walk.onFloor || walk.onPodium)) return
        // Both staircases should be reachable just after standing beside
        // the chair, including the farther flight across the mezzanine.
        if (hit && hit.distance < (hit.object.userData.url ? 32 : hit.object.userData.stairs ? 57 : 45)) return hit
    }

    // Both touch and desktop use the same reach, occlusion and priority rules.
    // A non-interactive point on the floor can still trigger a dance on tap.
    // The resident is a skinned instance. His bind mesh is nowhere
    // near the booth, so give the visible head and torso their own hit area.
    const dj = new THREE.Box3(new THREE.Vector3(-3,-16.5,102),new THREE.Vector3(3,-9.15,107))
    const djHit = new THREE.Vector3()
    function viewBooth() {
        state.isFocusingOnBooth = true
        state.temple.request()
        interact('booth')
    }
    function handOver() {
        if (!state.temple.give(state.track?.dataset.record)) return
        interact('give_temple')
        state.isFocusingOnBooth = true
    }
    function target() {
        if (state.vehicle?.kind === 'cabin') return dashNote() ? readNote : undefined
        if (walk.inPassage) return home.hit(raycaster)?.run
        if (!inspecting(state) && plugs.hit(raycaster)) return collect
        const giving = state.temple.carrying && atBooth(walk.position.x,walk.position.y)
        if (state.clubReady && !state.isEmergencyStopped && walk.onFloor && !inspecting(state) &&
            raycaster.ray.intersectBox(dj,djHit) && djHit.distanceTo(raycaster.ray.origin) < 45) {
            return giving ? handOver : viewBooth
        }
        const link = clubObject()
        if (link) {
            if (link.object.userData.url) return () => { interact('poster'); window.open(link.object.userData.url, '_blank', 'noopener') }
            if (link.object.userData.stairs) return () => walk.descend(Math.sign(link.point.x))
            if (link.object.userData.podium) return () => walk.toPodium()
            return giving ? handOver : viewBooth
        }
        const hit = hitDesk()
        if (hit) return () => activate(hit)
    }

    function centerTarget() {
        pointer.set(0,0)
        camera.updateMatrixWorld()
        raycaster.setFromCamera(pointer,camera)
        return target()
    }

    function hover(x: number, y: number) {
        if (state.pixelationAnimationStartTime) return
        aim(x, y)
        let active = false
        if (state.isIntro) {
            if (!state.doorUI || state.introGlitchStartTime) return
            const over = doorLink(false)
            for (const child of state.doorUI.children) {
                if (!child.name) continue
                child.scale.setScalar(child === over ? 1.08 : 1)
                if (child === over) active = true
            }
        } else if (state.isReadingNote) {
            active = true
        } else if (state.isFocusingOnNotepad) {
            const row = paperRow()
            notepad.setHovered(row)
            active = row >= 0
        } else {
            active = !!target()
        }
        document.body.style.cursor = active ? "url('/click.png'), pointer" : "url('/pointer.png'), auto"
    }

    function tap(clientX: number, clientY: number) {
        if (state.isReadingNote) return close()
        if (state.vehicle?.kind === 'cabin') {
            aim(clientX,clientY)
            if (dashNote()) return readNote()
        }
        if (state.heldItem || state.vehicle || state.pixelationAnimationStartTime) return close()
        aim(clientX, clientY)
        if (state.isIntro) {
            if (state.introGlitchStartTime) return
            const link = doorLink(mobile)
            if (link?.userData.url) openDoorLink(link)
            else if (link?.name === 'door_enter') enter()
            return
        }

        if (state.isFocusingOnNotepad && notepad.paper && raycaster.intersectObject(notepad.paper).length) {
            const row = paperRow()
            if (row >= 0) openPost(row)
            else close()
            return
        }

        if (!inspecting(state)) {
            const action = target()
            if (action) action()
            else walk.raiseHands()
            return
        }
        if (state.isFocusingOnBooth) return close()

        const hit = hitDesk()
        if (hit === 'button' && state.isFocusingOnButton) {
            if (!state.isEmergencyStopped) void emergency()
            return
        }
        if (hit === 'screen' && state.isFocusingOnScreen) {
            terminal.setFocused(true)
            return
        }
        if (hit === 'ipod' && state.isFocusingOnIpod || hit === 'bike' && state.isFocusingOnBike ||
            hit === 'car' && state.isFocusingOnCar) return
        close()
    }

    function activate(hit: ReturnType<typeof hitDesk>) {
        switch (hit) {
            case 'todo':
                readNote()
                break
            case 'powder':
                if (!state.pixelationAnimationStartTime) {
                    state.pixelationAnimationStartTime = Date.now()
                    state.tripPeriod = periodOf(state.track)
                    state.untilKick = (Math.ceil(state.beat)-state.beat)*state.tripPeriod
                    if (state.sniffSound?.buffer && !state.sniffSound.isPlaying) state.sniffSound.play()
                    trackEvent({ eventType: 'power_pile_click' })
                    interact('powder')
                }
                break
            case 'screen':
                state.isFocusingOnScreen = true
                terminal.setFocused(true)
                trackEvent({ eventType: 'computer_click' })
                interact('terminal')
                break
            case 'paper':
                state.isFocusingOnNotepad = true
                trackEvent({ eventType: 'notepad_click' })
                interact('notebook')
                break
            case 'octocat':
                trackEvent({ eventType: 'octocat_click' })
                interact('github')
                window.open('https://github.com/braelyn-ai/personal-site', '_blank', 'noopener')
                break
            case 'bagel':
                trackEvent({ eventType: 'bagel_click' })
                interact('bagel')
                window.open('https://goldenboy.pizza/bagel-ratings', '_blank', 'noopener')
                break
            case 'ipod':
                state.isFocusingOnIpod = true
                trackEvent({ eventType: 'ipod_click' })
                interact('ipod')
                break
            case 'bike':
                state.isFocusingOnBike = true
                trackEvent({ eventType: 'bike_click' })
                interact('r1')
                break
            case 'car':
                state.isFocusingOnCar = true
                trackEvent({ eventType: 'car_click' })
                interact('rx7')
                break
            case 'scope':
                cycleShow(state)
                interact('scope')
                break
            case 'button':
                state.isFocusingOnButton = true
                interact('button')
                trackEvent({ eventType: 'emergency_button_focus' })
                void ensureBackroomsLoaded()
        }
    }

    function switchSound() {
        const sound = state.emergencySwitchSound
        if (!sound?.buffer) return
        if (sound.isPlaying) sound.stop()
        sound.play()
    }

    async function emergency() {
        const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
        trackEvent({ eventType: 'emergency_button_activate' })
        interact('emergency')
        const ready = ensureBackroomsLoaded()
        state.isEmergencyStopped = true
        state.emergencyButtonPressTime = Date.now()
        switchSound()
        stopMusic()
        if (state.emergencyText) state.emergencyText.visible = false

        // Hold on the pressed button, pull back, then cut the lights.
        await delay(1000)
        state.isFocusingOnButton = false
        await delay(1000)
        state.isBlackout = true
        switchSound()
        // Changing light counts would recompile the scene before the blackout.
        state.roomLights.forEach(light => {
            light.intensity = 0
            if (light.castShadow && light.shadow) light.shadow.autoUpdate = false
        })

        await Promise.all([delay(3000), ready])
        if (!state.backroomsPivot) {
            unavailable('The next room could not load.')
            return
        }
        // Hold the blackout frame while compiling the new lighting and fog.
        state.renderPaused = true
        const props = [
            ...state.floorPivots, ...state.barrierPivots, ...state.wallPivots, ...state.speakerPivots,
            state.carPivot, state.bikePivot, state.powerPilePivot, state.cessnaPivot, state.octocatPivot,
            state.bagelPivot, state.ipodPivot, state.ipodScreenMesh, state.napkinPivot,
        ]
        for (const prop of props) if (prop) prop.visible = false
        state.backroomsPivot.visible = true
        scene.fog = null
        crtPass.uniforms.vignetteStrength.value = .3
        state.backroomsLights.forEach(light => light.visible = true)
        const buzz = state.lampBuzzSound
        if (buzz?.buffer && !buzz.isPlaying) {
            if (buzz.context.state === 'suspended') void buzz.context.resume()
            buzz.play()
        }
        notepad.setBackroomsMode(true)
        terminal.setBackroomsMode(true)
        try {
            await Promise.race([prewarmScene(), delay(4000)])
        } catch (error) {
            console.warn('Backrooms warm-up failed:', error)
        } finally {
            state.renderPaused = false
        }
    }

    const mouse = mouseLook(canvas, walk, state, centerTarget, close)
    gestures(canvas, walk, state, terminal, tap, hover, close, mouse.looking)
    const updateActions = keyboardActions(state, walk, notepad, { enter, openDoorLink, openPost, activate, collect, viewBooth, handOver, home })
    const updateControls = mountControls(state, walk, terminal, close, mouse.capture)
    return () => {
        notes.desk.visible = !state.isEmergencyStopped && !state.quest.installed
        notes.update(camera,!!state.isReadingNote,walk.motion.matches)
        notes.dash.visible = state.vehicle?.kind === 'cabin' && !state.quest.installed
        plugs.update()
        updateQuest()
        updateActions()
        updateControls()
        mouse.update()
    }
}
