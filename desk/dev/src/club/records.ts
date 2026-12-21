import { assetUrl } from '../../../src/utils/assetUrl'
import sphinxUrl from './assets/sphinx.mp3?url'

const key = 'club.nextRecord'
const sides = [
    { name: 'club', src: assetUrl('berghain.mp3'), trim: 1 },
    { name: 'sphinx', src: sphinxUrl, trim: .84 },
]

function openingSide() {
    try { return localStorage.getItem(key) === 'sphinx' ? 1 : 0 }
    catch { return 0 }
}

// Keep a decoder per record. Replacing a mono 24 kHz media source with
// a 48 kHz stereo stream on a live Web Audio node crashes some WebKit
// builds. Only an ended event advances a healthy player.
export function records(players: [HTMLAudioElement, HTMLAudioElement],
    select: (player: HTMLAudioElement, trim: number) => void, index = openingSide()) {
    let running = false
    let failures = 0
    let player = players[index]

    function load() {
        player = players[index]
        const { name, src, trim } = sides[index]
        player.dataset.record = name
        select(player, trim)
        // play() restarts an ended element at zero. Do not assign src or
        // seek it again at a normal handoff or on a visibility change.
        if (!player.src || player.error) player.src = src
    }

    function start() {
        // A later click or touch can retry a blocked play().
        if (running && player.paused) void player.play().catch(() => {})
    }

    function advance() {
        index = 1-index
        load()
        start()
    }

    for (const deck of players) {
        deck.preload = 'metadata'
        deck.onended = () => { if (deck === player) advance() }
        deck.onplaying = () => {
            if (deck !== player) return
            failures = 0
            try { localStorage.setItem(key, sides[1-index].name) } catch { /* private browsing */ }
        }
        deck.onerror = () => {
            // Stale notifications from the other element must never skip
            // the playing song. Stop after two failed downloads.
            if (deck === player && ++failures < sides.length) advance()
        }
    }
    load()
    return {
        get index() { return index },
        get current() { return player },
        play() {
            running = true
            if (player.error) {
                failures = 0
                load()
            }
            start()
        },
        pause() {
            running = false
            player.pause()
        },
    }
}
