import type { AppState } from '../types'
import type { Walk } from './walk'
import { isMobileDevice } from '../mobile'

// The desk and close-ups use the browser cursor. Out on foot the view
// follows relative motion, including in browsers that deny pointer lock.
export function mouseLook(canvas: HTMLCanvasElement, walk: Walk, state: AppState,
    target: () => (() => void) | undefined, close: () => void) {
    if (isMobileDevice()) return { walking: () => false, capture() {}, update() {} }

    const dot = document.createElement('div')
    dot.hidden = true
    dot.className = 'reticle'
    dot.innerHTML = '<span hidden><kbd>e</kbd> - interact</span>'
    const prompt = dot.querySelector('span')!
    const resume = document.createElement('span')
    resume.className = 'resume-look'
    resume.hidden = true
    resume.textContent = 'click to look around'
    document.body.append(dot,resume)
    const locked = () => document.pointerLockElement === canvas
    const walking = () => walk.enabled && !walk.atDesk
    let paused = false
    let pending = false
    let visible = false
    let lastPick = -Infinity
    let panelOpen = false
    const aiming = () => walking() && !paused
    const canPick = () => aiming() && !walk.touring && !walk.changingSeat && !state.pixelationAnimationStartTime

    function capture() {
        if (!aiming() || locked() || pending || !canvas.requestPointerLock) return
        pending = true
        // Safari returns void. A declined request still leaves mouse look
        // available within the canvas. Retry on the next explicit click.
        try {
            canvas.requestPointerLock()?.catch(() => { pending = false })
        } catch { pending = false }
    }
    function release() {
        if (locked()) document.exitPointerLock()
    }
    document.addEventListener('pointerlockchange', () => {
        pending = false
        if (locked()) {
            if (!aiming()) release()
        } else if (walking()) {
            // Esc and switching applications can both relinquish the mouse.
            paused = true
            walk.stop()
        }
    })
    document.addEventListener('pointerlockerror', () => { pending = false })
    window.addEventListener('blur', () => {
        if (walking()) paused = true
        release()
    })

    let x = 0, y = 0, inside = false
    canvas.addEventListener('mouseleave', () => { inside = false })
    canvas.addEventListener('mousemove', e => {
        // A locked pointer normally keeps clientX/Y constant. Some WebKit
        // devices only report the absolute coordinates, even after capture.
        const relative = e.movementX || e.movementY
        const dx = relative ? e.movementX : inside ? e.clientX - x : 0
        const dy = relative ? e.movementY : inside ? e.clientY - y : 0
        x = e.clientX
        y = e.clientY
        inside = true
        if (!aiming() || (!dx && !dy)) return
        walk.look(dx,dy,false)
    })
    canvas.addEventListener('click', e => {
        if (!walking() || e.button !== 0 || !e.detail) return
        if (paused) {
            paused = false
        } else if (state.pixelationAnimationStartTime) {
            close()
        } else if (canPick()) {
            const action = target()
            if (action) action()
            else walk.raiseHands()
        }
        if (!state.vinyl?.panelOpen) capture()
    })
    // Walk processes Space first. Request capture synchronously, while the
    // activation that stood us up is still valid, even on slower machines.
    window.addEventListener('keydown', e => {
        if (e.isComposing || e.repeat || e.altKey || e.ctrlKey || e.metaKey || !walking()) return
        if (e.code === 'Space' && !paused) capture()
        if (e.code !== 'KeyE' || !canPick() ||
            (e.target instanceof Element && e.target.closest('input, textarea, [contenteditable], .sleeve'))) return
        const action = target()
        if (!action) return
        e.preventDefault()
        action()
    })
    window.addEventListener('keydown', e => {
        if (!aiming()) return
        if (e.key === 'Tab' || (e.key === 'Escape' && !state.pixelationAnimationStartTime)) {
            paused = true
            release()
            if (e.key === 'Escape') {
                e.preventDefault()
                e.stopImmediatePropagation()
            }
        }
    }, true)

    function update() {
        if (!walking()) paused = false
        const panel = !!state.vinyl?.panelOpen
        if (panel && !panelOpen) paused = true
        panelOpen = panel
        const active = aiming()
        const resumeHint = walking() && paused && !panel && !state.pixelationAnimationStartTime
        if (resume.hidden === resumeHint) resume.hidden = !resumeHint
        if (!active) release()
        if (active !== visible) {
            visible = active
            canvas.classList.toggle('aiming',active)
            document.body.classList.toggle('mouse-look',active)
            if (!active) document.body.style.cursor = ''
            lastPick = -Infinity
        }
        const show = active && !state.pixelationAnimationStartTime
        if (dot.hidden === show) dot.hidden = !show
        if (!show) return
        // Moving through the scene changes the hit even with a still mouse.
        // Throttle mesh queries for the hint, but pick afresh for every action.
        const now = performance.now()
        if (now - lastPick < 60) return
        lastPick = now
        const hit = canPick() && !!target()
        if (prompt.hidden === hit) prompt.hidden = !hit
    }
    return { walking, capture, update }
}
