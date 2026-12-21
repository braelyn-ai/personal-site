import type { AppState } from '../types'
import { assetUrl } from '../../../src/utils/assetUrl'
import sphinxUrl from './assets/sphinx.mp3?url'
import { secondsPerBeat, sphinx } from './rhythm'

const key = 'club.nextRecord'
const phrase = sphinx.beats * secondsPerBeat

// Keep both sources on the same graph so the room, filter and delays
// survive the handoff. Stream the long track instead of decoding it to RAM.
export function records(state: AppState, ctx: AudioContext, bus: GainNode) {
    let index = 0
    try { if (localStorage.getItem(key) === 'sphinx') index = 1 } catch { /* private browsing */ }
    const decks = [assetUrl('berghain.mp3')+'#t=120', sphinxUrl].map((src,i) => {
        const player = new Audio()
        player.crossOrigin = 'anonymous'
        player.preload = 'metadata'
        player.dataset.record = i ? 'sphinx' : 'club'
        player.src = src
        const level = ctx.createGain()
        // The small mono cut is mastered a little hotter than the stereo record.
        const trim = i ? .84 : 1
        level.gain.value = index===i ? trim : 0
        ctx.createMediaElementSource(player).connect(level).connect(bus)
        return { player, trim, level, cue: i ? 0 : 120 }
    })
    let mixing = false, running = false, primed = false, preparing = false
    let retryAt = 0
    const active = () => decks[index]
    const other = () => decks[1-index]
    const selected = () => {
        state.track = active().player
        try { localStorage.setItem(key, other().player.dataset.record!) } catch { /* storage disabled */ }
    }
    function cue() {
        const { player } = other()
        if (!player.error) player.currentTime = other().cue
    }

    function change() {
        const a = active(), b = other()
        preparing = false
        retryAt = 0
        mixing = true
        const t = ctx.currentTime
        a.level.gain.setTargetAtTime(0,t,.022)
        b.level.gain.setTargetAtTime(b.trim,t,.022)
        // Continue with the next phrase of the long record each time.
        if (index===0) a.cue = a.cue+2*phrase <= a.player.duration ? a.cue+phrase : 0
        index = 1-index
        selected()
        setTimeout(() => {
            a.player.pause()
            a.level.gain.setValueAtTime(0,ctx.currentTime)
            cue()
            mixing = false
        },185)
    }
    function update() {
        if (!running || mixing || document.hidden) return
        const next = other().player
        if (preparing) {
            // WebKit can leave play() pending after a seek on an ended
            // element, even while decoded audio is already playing.
            if (next.error) preparing = false
            else if (!next.paused && !next.seeking && next.readyState >= 2) change()
            return
        }
        const { player, cue } = active()
        const end = index ? sphinx.lead + sphinx.beats*sphinx.period : cue+phrase
        if (next.error || ctx.currentTime < retryAt) {
            if (player.ended) {
                player.currentTime = 0
                void player.play().catch(() => {})
            }
        } else if (player.ended || player.error || player.currentTime >= Math.min(end,player.duration)-.104) {
            preparing = true
            void next.play().catch(() => {
                if (!running || other().player!==next) return
                // A browser can grant playback to one element and reject
                // the other. Keep the audible deck going and avoid retrying
                // every animation frame while waiting for another gesture.
                preparing = false
                retryAt = ctx.currentTime+3
            })
        }
    }
    function pause() {
        const pending = preparing
        running = preparing = false
        for (const { player } of decks) player.pause()
        if (pending) cue()
    }
    function play() {
        retryAt = 0
        if (!primed) {
            // Unlock both elements on the same user gesture. Only the
            // active channel is audible. Park the second on its downbeat.
            primed = true
            const standby = other()
            void standby.player.play().then(() => {
                if (standby===other() && !mixing && !preparing) {
                    standby.player.pause()
                    cue()
                }
            }).catch(() => {})
        }
        running = true
        if (active().player.paused) void active().player.play().then(selected).catch(() => {})
        update()
    }
    for (const { player } of decks) {
        player.onended = update
        player.onerror = update
    }
    state.track = active().player
    return { play, pause, active, update, decks }
}
