import { assetUrl } from '../../../src/utils/assetUrl'
import sphinxUrl from './assets/sphinx.mp3?url'

const key = 'club.nextRecord'
// Actual decoded lengths. A truncated HTTP response can shorten the
// browser's duration as well as fire ended. Never use a timer to advance.
const sides = [
    { name: 'club', src: assetUrl('berghain.mp3'), trim: 1, seconds: 525.769 },
    { name: 'sphinx', src: sphinxUrl, trim: .78, seconds: 398.764 },
]

function openingSide() {
    try { return localStorage.getItem(key) === 'sphinx' ? 1 : 0 }
    catch { return 0 }
}

// Keep a decoder per record. Changing sample rates on a live Web Audio
// media node is unreliable on some WebKit builds.
export function records(players: [HTMLAudioElement, HTMLAudioElement],
    select: (player: HTMLAudioElement, trim: number) => void, index = openingSide()) {
    let running = false, reserved = false
    let failures = 0
    let player = players[index]
    let started = false, interrupted = false
    let position = 0, lastRetry = -Infinity

    function selectSide() {
        player = players[index]
        started = interrupted = false
        position = 0
        lastRetry = -Infinity
        const { name, src, trim } = sides[index]
        player.dataset.record = name
        select(player, trim)
        if (!player.src || player.error) player.src = src
        // On a second lap WebKit can fire ended again or stay at 0:00
        // if play() is left to rewind a spent decoder. Reload only an
        // exhausted side, never a paused or interrupted one.
        else if (player.ended) player.load()
    }

    function start() {
        if (!running || reserved && player.ended) return
        if (interrupted) {
            // Recover on the same decoder, even when the browser has
            // already reset currentTime in response to a network error.
            interrupted = false
            lastRetry = position
            player.pause()
            const deck = player, resume = position
            // Seeking before WebKit has parsed the new file can leave
            // its playhead stuck at the requested time.
            deck.onloadedmetadata = () => {
                deck.onloadedmetadata = null
                if (deck === player && resume) deck.currentTime = resume
            }
            player.src = sides[index].src
        }
        // A later click or touch can retry a blocked play().
        if (player.paused) void player.play().catch(() => {})
    }

    function advance() {
        index = 1-index
        selectSide()
        start()
    }

    function recover() {
        interrupted = true
        // Make one automatic retry per interruption. On a persistent
        // failure wait for a gesture or connectivity, without skipping.
        if (position >= lastRetry + 1) start()
    }

    for (const deck of players) {
        deck.preload = 'metadata'
        deck.ontimeupdate = () => {
            if (deck === player && started && !interrupted && !deck.seeking && !deck.error) {
                position = Math.max(position,deck.currentTime)
            }
        }
        deck.onended = () => {
            if (deck !== player || !deck.ended || deck.seeking) return
            // Different decoders include slightly different MP3 padding.
            if (deck.currentTime >= sides[index].seconds - .25) {
                if (!reserved) advance()
            } else {
                position = Math.max(position,deck.currentTime)
                recover()
            }
        }
        deck.onplaying = () => {
            if (deck !== player) return
            started = true
            failures = 0
            try { localStorage.setItem(key, sides[1-index].name) } catch { /* private browsing */ }
        }
        deck.onerror = () => {
            if (deck !== player) return
            // Fall through only if the file was unavailable from the start.
            if (started || position > 0) {
                position = Math.max(position,deck.currentTime)
                recover()
            } else if (++failures < sides.length) advance()
        }
    }
    selectSide()
    return {
        // Don't start an unrelated side in the last bars of a mix.
        holdNext(hold: boolean) {
            if (reserved && !hold && player.ended) advance()
            reserved = hold
        },
        // After the guest cut finishes, give the next resident side
        // its full run. Don't resume halfway through the outgoing track.
        next() {
            reserved = false
            if (player.readyState >= 1) player.currentTime = 0
            running = true
            advance()
        },
        get index() { return index },
        get current() { return player },
        play() {
            running = true
            if (player.error && !interrupted) {
                failures = 0
                selectSide()
            }
            start()
        },
        pause() {
            running = false
            player.pause()
        },
        dispose() {
            running = false
            for (const deck of players) {
                deck.onplaying = deck.onended = deck.onerror = deck.ontimeupdate = deck.onloadedmetadata = null
                deck.pause()
            }
        },
    }
}
