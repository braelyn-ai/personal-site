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

export function mountControls(state: AppState, walk: Walk, terminal: Terminal, close: () => void) {
    const mobile = isMobileDevice()
    const root = document.createElement('nav')
    root.className = 'walk'
    root.setAttribute('aria-label', 'Room controls')
    root.hidden = true
    root.innerHTML = `
      <div class="stick" aria-hidden="true"><i></i></div>
      <span class="instructions">${mobile ? 'swipe to look · left stick to walk' : 'drag to look · wasd to walk'}</span>
      <div class="controls">
        <button class="home" aria-label="Return to desk">${icon('M4 10h10a6 6 0 0 1 0 12h-2M9 5l-5 5 5 5')}desk</button>
        <button class="floor" aria-label="Walk to the dance floor">${icon('M2 5h5v5h5v5h5v5h5M14 4l6 6m-5 0h5V5')}club</button>
        <button class="podium" aria-label="Step onto the dance podium">${icon('M2 19h6v-5h6V9h8 M5 10V3m-3 3 3-3 3 3')}podium</button>
      </div>
      <div class="shell-keys" aria-label="Terminal keys"></div>
      <span class="rotate-hint">drag to turn</span>`
    document.body.appendChild(root)
    const button = (name: string) => root.querySelector<HTMLButtonElement>('.' + name)!
    const home = button('home'), floor = button('floor'), podium = button('podium')
    const instructions = root.querySelector<HTMLElement>('.instructions')!
    const entryHint = instructions.textContent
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
    const thumb = stick.querySelector('i')!
    walk.motion.addEventListener('change', e => { state.softLights = e.matches })
    podium.onclick = () => walk.toPodium()
    function reset() {
        const far = walk.downstairs || walk.position.distanceToSquared({ x: 1, y: 8 }) > 300
        if (far && !walk.motion.matches) {
            // A short cut avoids flying the camera through stairs and cabinets.
            document.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360 })
        }
        walk.home(far)
    }
    home.onclick = reset
    floor.onclick = () => {
        if (!walk.motion.matches) walk.descend()
        else {
            walk.atDesk = false
            walk.position.set(0, 62)
            walk.yaw = Math.PI
            walk.pitch = .08
        }
    }
    // xterm consumes Escape before it bubbles. Intercept it once on the way
    // in so it exits the close-up without sending an extra byte to the PTY.
    window.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || e.isComposing || state.isIntro || !state.isCameraLocked) return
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
        const mode = !state.isCameraLocked || state.pixelationAnimationStartTime ? 'off' : state.isIntro ? 'intro' :
            state.isFocusingOnScreen ? 'terminal' : state.isFocusingOnBike || state.isFocusingOnCar ? 'model' :
            focus ? 'focus' : state.isEmergencyStopped ? 'off' : walk.atDesk ? 'desk' :
            walk.touring ? 'tour' : walk.onPodium ? 'podium' : walk.onFloor ? 'club' : walk.downstairs ? 'stairs' : 'explore'
        if (mode === previous) return
        previous = mode
        root.hidden = mode === 'off'
        shell.hidden = !mobile || mode !== 'terminal' || state.isEmergencyStopped
        rotateHint.hidden = mode !== 'model'
        controls.hidden = focus
        const dance = mode === 'podium' && !walk.motion.matches
        instructions.hidden = !state.clubReady || (mode !== 'desk' && !dance)
        instructions.textContent = dance ? (mobile ? 'tap to raise your hands' : 'click or press space to raise your hands') : entryHint
        stick.hidden = !mobile || state.isIntro || focus || !state.clubReady
        if (stick.hidden || root.hidden) holder.cancel()
        home.hidden = walk.atDesk
        floor.hidden = (mode !== 'desk' && mode !== 'explore') || !state.clubReady
        podium.hidden = mode !== 'club' || !walk.onFloor
    }
}

// One gesture owns the view. A second thumb can use the stick simultaneously.
// Keep actual taps as native clicks to allow new tabs and the iOS keyboard.
export function gestures(canvas: HTMLCanvasElement, walk: Walk, state: AppState, terminal: Terminal,
    tap: (x: number, y: number) => void, hover: (x: number, y: number) => void, close: () => void) {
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
        const prop = state.isFocusingOnBike ? state.bikePivot : state.isFocusingOnCar ? state.carPivot : null
        if (prop) prop.rotation.y += dx * 6 / Math.min(innerWidth, innerHeight)
        else if (state.isFocusingOnScreen) terminal.scroll(-dy)
        else walk.look(dx, dy, e.pointerType === 'touch')
        if (walk.enabled || prop) canvas.style.cursor = 'grabbing'
    }
    const drag = trackPointer(canvas, up => {
        // A fast flick may reach pointerup before the last move is delivered.
        if (up) move(up)
        canvas.style.cursor = ''
        tapped = !!up && !moved
        if (!up || !moved || !inspecting(state)) return
        // Pull down to leave a close-up. Reserve the rest of the CRT for scrolling.
        const rect = canvas.getBoundingClientRect()
        if (state.isFocusingOnScreen && startY - rect.top > Math.max(44, rect.height * .15)) return
        const dy = up.clientY - startY
        if (dy > Math.min(85, rect.height * .28) && dy > Math.abs(up.clientX - startX) * 1.6) close()
    }, () => moved)
    canvas.onpointerdown = e => {
        if (!drag.begin(e)) return
        startX = x = e.clientX
        startY = y = e.clientY
        moved = tapped = false
    }
    canvas.onpointermove = e => {
        if (drag.active) {
            if (drag.owns(e)) move(e)
        } else if (e.pointerType === 'mouse') {
            mx = e.clientX
            my = e.clientY
            if (!pending) requestAnimationFrame(() => {
                if (!drag.active) hover(mx, my)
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
