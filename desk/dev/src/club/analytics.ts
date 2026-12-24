import type { AppState } from '../types'
import type { Walk } from './walk'
import { analyticsAllowed } from '../utils/privacy'
import { locate, type ActionId, type EggId } from './places'
import { Visit, type Frame } from './visit'

let current: Visit | undefined

export function did(id: ActionId) { current?.action(id, Math.floor(performance.now())) }
export function discovered(id: EggId) { current?.found(id) }

export function frameAt(state: AppState, walk: Walk): Frame {
    const { x, y: z } = walk.position
    if (state.isIntro) return { x, z, zone: 'entry', cell: -1 }
    if (state.isEmergencyStopped) return { x, z, zone: 'backrooms', cell: -1 }
    if (state.pixelationAnimationStartTime) return { x, z, zone: 'visuals', cell: -1 }
    const spot = locate(x, z, walk.upstairs, walk.atDesk, walk.onPodium)
    // Keep inspection time at the spot the person walked to. Never draw a
    // path through the mixer, the ceiling or the windshield.
    if (state.isFocusingOnBooth) spot.zone = 'booth'
    if (state.vehicle?.kind === 'cabin') spot.zone = 'cabin'
    return { x, z, ...spot }
}

export function startVisit(state: AppState, walk: Walk, mobile: boolean) {
    if (!analyticsAllowed() || !globalThis.crypto?.randomUUID) return
    const url = (import.meta.env.VITE_API_URL || 'http://localhost:8000') + '/api/club/visit'
    const now = () => Math.floor(performance.now())
    const make = () => new Visit(crypto.randomUUID(), mobile ? 'touch' : 'desktop', now())
    let visit = make()
    current = visit
    let visible = false, input = false
    let sent = 0, lastActive = -1
    const wake = () => { input = true }

    function send(final: boolean) {
        if (!analyticsAllowed()) return
        const data = JSON.stringify(visit.snapshot())
        lastActive = visit.activeTime
        sent = visit.visibleTime
        try {
            if (final && navigator.sendBeacon?.(url, data)) return
        } catch { /* Older WebKit can reject a beacon during a page transition. */ }
        // A later cumulative report also covers a missed update.
        void fetch(url, { method: 'POST', credentials: 'omit', body: data, keepalive: final }).catch(() => {})
    }

    function tick(final = false) {
        if (!visible) return
        visit.sample(now(), frameAt(state, walk), input)
        input = false
        const due = !sent ? 1200 : lastActive === visit.activeTime ? 60_000 : 15_000
        if (final || visit.full || visit.visibleTime - sent >= due) send(final)
        if (visit.full) {
            current = visit = make()
            sent = 0
            lastActive = -1
            visit.start(now(), frameAt(state, walk))
        }
    }

    function hide() {
        tick(true)
        visible = false
    }

    function show() {
        if (document.hidden || visible) return
        visible = true
        input = false
        visit.start(now(), frameAt(state, walk))
    }

    // Only the occurrence of input wakes the clock. Never read key values,
    // shell contents, pointer coordinates, URLs or file names.
    for (const event of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove']) {
        document.addEventListener(event, wake, { capture: true, passive: true })
    }
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    document.addEventListener('visibilitychange', () => document.hidden ? hide() : show())
    window.setInterval(tick, 125)
    show()
}
