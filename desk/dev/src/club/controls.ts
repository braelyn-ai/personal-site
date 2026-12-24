import type { AppState } from '../types'
import type { Walk } from './walk'
import { inspecting } from './walk'
import { isMobileDevice, viewport } from '../mobile'
import type { Terminal } from '../meshes/Terminal'

// Track one finger per control. A browser can end a swipe without delivering
// lostpointercapture to the original element, especially across a tab switch.
function trackPointer(element: HTMLElement, end: (up?: PointerEvent) => void, dragging = () => true) {
    let id: number | null = null
    function finish(e?: PointerEvent) {
        if (id === null || (e && e.pointerId !== id)) return
        id = null
        end(e?.type === 'pointerup' ? e : undefined)
    }
    const cancel = () => finish()
    // Listen above the target so a release over another control still counts
    // if the browser declined capture. Only a normal release can complete a tap.
    window.addEventListener('pointerup', finish, true)
    window.addEventListener('pointercancel', finish, true)
    element.onlostpointercapture = e => {
        if (e.target === element) finish(e)
    }
    // A native fling can consume the next tap even with touch-action: none.
    // Leave small movements alone so a slightly unsteady tap still clicks.
    element.addEventListener('touchmove', e => {
        if (id !== null && dragging() && e.cancelable) e.preventDefault()
    }, { passive: false })
    window.addEventListener('blur', cancel)
    window.addEventListener('pagehide', cancel)
    document.addEventListener('visibilitychange', cancel)

    return {
        begin(e: PointerEvent) {
            if (e.button !== 0) return false
            // If every end event went missing, the next contact can reclaim
            // the control. Never steal it from a finger still dragging.
            if (id !== null && id !== e.pointerId && element.hasPointerCapture?.(id)) return false
            cancel()
            id = e.pointerId
            try {
                element.setPointerCapture(id)
            } catch {
                // A short touch can already be over when its down event runs.
            }
            return true
        },
        get active() { return id !== null },
        owns: (e: PointerEvent) => id === e.pointerId,
        cancel,
    }
}

const icon = (path: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`

export function mountControls(state: AppState, walk: Walk, terminal: Terminal, close: () => void, capture: () => void) {
    const mobile = isMobileDevice()
    const root = document.createElement('nav')
    root.className = 'walk'
    root.setAttribute('aria-label', 'Room controls')
    root.hidden = true
    root.innerHTML = `
      <div class="stick" aria-hidden="true"><i></i></div>
      <button class="rev" hidden aria-label="Hold to rev the RX-7" aria-keyshortcuts="W">
        ${icon('M3 17a9 9 0 1 1 18 0M12 14l5-6M6 17h12')}rev
      </button>
      <button class="stand" aria-label="Stand up" aria-keyshortcuts="Space" hidden>${mobile
        ? icon('M6 11l6-6 6 6M12 5v14')+'stand' : '<kbd>space</kbd> to stand'}</button>
      <span class="instructions"></span>
      <div class="controls">
        <button class="home" aria-label="Return to desk">${icon('M4 10h10a6 6 0 0 1 0 12h-2M9 5l-5 5 5 5')}desk</button>
      </div>
      <div class="shell-keys" aria-label="Terminal keys"></div>
      <span class="rotate-hint">drag to turn</span>`
    document.body.appendChild(root)
    const home = root.querySelector<HTMLButtonElement>('.home')!
    const instructions = root.querySelector<HTMLElement>('.instructions')!
    const controls = root.querySelector<HTMLElement>('.controls')!
    const rotateHint = root.querySelector<HTMLElement>('.rotate-hint')!
    const shell = root.querySelector<HTMLElement>('.shell-keys')!
    function placeKeys() {
        const { width, height } = viewport()
        shell.classList.toggle('vertical', width / height > 1.65)
        shell.classList.toggle('compact', width / height > 1.65 && height < 250)
    }
    placeKeys()
    window.visualViewport?.addEventListener('resize', placeKeys)
    window.addEventListener('resize', placeKeys)
    for (const [label, key] of [['tab', '\t'], ['esc', '\x1b'], ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['ctrl+c', '\x03']]) {
        const control = document.createElement('button')
        control.textContent = label
        // Keep focus on the xterm textarea and the native keyboard open.
        control.onpointerdown = e => e.preventDefault()
        control.onclick = () => terminal.sendKey(key)
        shell.appendChild(control)
    }
    const stick = root.querySelector<HTMLElement>('.stick')!
    const rev = root.querySelector<HTMLButtonElement>('.rev')!
    const canRev = () => state.isCameraLocked && !state.isIntro && !state.isEmergencyStopped &&
        state.vehicle?.kind === 'cabin' && state.quest.installed
    // Keep the pedal independent of walking. A key held on the way up to
    // the door shouldn't rev the car, and a cancelled hold isn't a lift-off.
    let keyDown = false
    const pedal = trackPointer(rev, up => {
        if (!keyDown) state.throttle?.(false,!!up && canRev())
    })
    rev.onpointerdown = e => {
        if (canRev() && pedal.begin(e)) {
            e.preventDefault()
            state.throttle?.(true)
        }
    }
    window.addEventListener('keydown', e => {
        if (e.code !== 'KeyW' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || !canRev()) return
        e.preventDefault()
        keyDown = true
        state.throttle?.(true)
    })
    window.addEventListener('keyup', e => {
        if (e.code !== 'KeyW' || !keyDown) return
        keyDown = false
        if (!pedal.active) state.throttle?.(false,canRev())
    })
    function release() {
        keyDown = false
        pedal.cancel()
        state.throttle?.(false,false)
    }
    window.addEventListener('blur',release)
    document.addEventListener('visibilitychange',release)
    const stand = root.querySelector<HTMLButtonElement>('.stand')!
    stand.onclick = () => { if (walk.stand()) capture() }
    const thumb = stick.querySelector('i')!
    walk.motion.addEventListener('change', e => { state.softLights = e.matches })
    function reset() {
        const far = walk.downstairs || walk.position.distanceToSquared({ x: 1, y: 8 }) > 300
        if (far && !walk.motion.matches) {
            // A short cut avoids flying the camera through stairs and cabinets.
            document.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360 })
        }
        walk.home(far)
    }
    home.onclick = reset
    // xterm consumes Escape before it bubbles. Intercept it once on the way
    // in so it exits the close-up without sending an extra byte to the PTY.
    window.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || e.isComposing || state.isIntro || !state.isCameraLocked) return
        if (state.vinyl?.close()) {
            e.preventDefault()
            return
        }
        if (state.pixelationAnimationStartTime) {
            e.preventDefault()
            close()
            return
        }
        if (!inspecting(state) && walk.atDesk) return
        e.preventDefault()
        e.stopPropagation()
        if (inspecting(state)) close()
        else reset()
    }, true)
    const holder = trackPointer(stick, () => {
        walk.stick.set(0, 0)
        thumb.style.transform = ''
    })
    function moveThumb(e: PointerEvent) {
        if (!holder.owns(e)) return
        const rect = stick.getBoundingClientRect()
        walk.stick.set(e.clientX - rect.x - rect.width / 2, e.clientY - rect.y - rect.height / 2)
            .divideScalar(rect.width * .35).clampLength(0, 1)
        thumb.style.transform = `translate(${walk.stick.x * 28}px,${walk.stick.y * 28}px)`
    }
    stick.onpointerdown = e => {
        if (holder.begin(e)) moveThumb(e)
    }
    stick.onpointermove = moveThumb
    let previous = ''
    return () => {
        const focus = inspecting(state)
        const mode = !state.isCameraLocked ? 'off' : state.isIntro ? 'intro' : state.pixelationAnimationStartTime ? 'trip' :
            state.isFocusingOnScreen ? 'terminal' : state.isFocusingOnBike || state.isFocusingOnCar || state.heldItem || state.vehicle ? 'model' :
            focus ? 'focus' : state.isEmergencyStopped ? 'off' : walk.atDesk ? 'desk' : 'explore'
        const ignition = canRev()
        const key = mode + state.clubReady + ignition
        if (key === previous) return
        previous = key
        root.hidden = mode === 'off'
        shell.hidden = !mobile || mode !== 'terminal' || state.isEmergencyStopped
        if (!ignition && (keyDown || pedal.active)) release()
        rev.hidden = !mobile || !ignition
        rotateHint.hidden = mode !== 'model' || (!mobile && state.vehicle?.kind === 'cabin' && !ignition)
        rotateHint.textContent = ignition && !mobile ? 'hold W to rev' :
            state.vehicle?.kind === 'cabin' ? 'drag to look · tap to leave' :
            state.heldItem?.title ? state.heldItem.title+' · drag to turn' : 'drag to turn'
        controls.hidden = focus || mode === 'trip'
        stand.hidden = mode !== 'desk' || !state.clubReady
        instructions.hidden = !state.clubReady || (mode !== 'desk' && mode !== 'explore') ||
            walk.downstairs || (!mobile && walk.atDesk)
        instructions.textContent = walk.atDesk ? 'swipe to look' :
            mobile ? 'left stick to walk' : 'wasd to walk · shift to run · esc to release mouse'
        stick.hidden = !mobile || state.isIntro || focus || !state.clubReady || mode === 'desk'
        if (stick.hidden || root.hidden) holder.cancel()
        home.hidden = walk.atDesk
    }
}

// One gesture owns the view. A second thumb can use the stick simultaneously.
// Keep actual taps as native clicks to allow new tabs and the iOS keyboard.
export function gestures(canvas: HTMLCanvasElement, walk: Walk, state: AppState, terminal: Terminal,
    tap: (x: number, y: number) => void, hover: (x: number, y: number) => void, close: () => void,
    aiming: () => boolean) {
    let startX = 0, startY = 0, x = 0, y = 0
    let moved = false, tapped = false
    let pending = false
    let mx = 0, my = 0
    function move(e: PointerEvent) {
        const dx = e.clientX - x, dy = e.clientY - y
        if (!dx && !dy) return
        if (!moved && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 8 : 4)) return
        moved = true
        x = e.clientX
        y = e.clientY
        const prop = state.isFocusingOnBike ? state.bikePivot : state.isFocusingOnCar ? state.carPivot : state.heldItem?.pivot
        if (prop) prop.rotation.y += dx * 6 / Math.min(innerWidth, innerHeight)
        else if (state.vehicle?.kind === 'cabin') {
            const gain = (e.pointerType === 'touch' ? 2.45 : 1.8) / Math.max(300,Math.min(innerWidth,innerHeight))
            state.vehicle.turn(dx*gain,dy*gain)
        } else if (state.vehicle) state.vehicle.turn(dx * 3 / Math.min(innerWidth, innerHeight))
        else if (state.isFocusingOnScreen) terminal.scroll(-dy)
        else walk.look(dx, dy, e.pointerType === 'touch')
        if (prop || state.vehicle) canvas.style.cursor = 'grabbing'
    }
    const drag = trackPointer(canvas, up => {
        // A fast flick may reach pointerup before the last move is delivered.
        if (up) move(up)
        canvas.style.cursor = ''
        tapped = !!up && !moved
        if (!up || !moved || !inspecting(state)) return
        if (state.vehicle?.kind === 'cabin') return
        // Pull down to leave a close-up. Reserve the rest of the CRT for scrolling.
        const rect = canvas.getBoundingClientRect()
        if (state.isFocusingOnScreen && startY - rect.top > Math.max(44, rect.height * .15)) return
        const dy = up.clientY - startY
        if (dy > Math.min(85, rect.height * .28) && dy > Math.abs(up.clientX - startX) * 1.6) close()
    }, () => moved)
    canvas.onpointerdown = e => {
        if (e.pointerType === 'mouse' && aiming()) {
            tapped = false
            return
        }
        if (!drag.begin(e)) return
        startX = x = e.clientX
        startY = y = e.clientY
        moved = tapped = false
    }
    canvas.onpointermove = e => {
        if (drag.active) {
            if (drag.owns(e)) move(e)
        } else if (e.pointerType === 'mouse' && !aiming()) {
            mx = e.clientX
            my = e.clientY
            if (!pending) requestAnimationFrame(() => {
                if (!drag.active && !aiming()) hover(mx, my)
                pending = false
            })
            pending = true
        }
    }
    canvas.onclick = e => {
        if (!tapped) return
        tapped = false
        tap(e.clientX, e.clientY)
    }
    canvas.onwheel = e => {
        if (!state.isFocusingOnScreen) return
        e.preventDefault()
        terminal.scroll(e.deltaY * (e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 20 : 1))
    }
}
