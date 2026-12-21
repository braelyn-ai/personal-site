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

// Reuse the element unlocked by the visitor. Only the media's own end
// event advances the music. Drawing a frame or resuming a tab never seeks.
export function records(player: HTMLAudioElement, setTrim: (trim: number) => void, index = openingSide()) {
    let running = false
    let failures = 0

    function load() {
        const { name, src, trim } = sides[index]
        player.dataset.record = name
        setTrim(trim)
        player.src = src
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

    player.onended = advance
    player.onplaying = () => {
        failures = 0
        try { localStorage.setItem(key, sides[1-index].name) } catch { /* private browsing */ }
    }
    player.onerror = () => {
        // Skip a failed download, but never spin between two missing files.
        if (++failures < sides.length) advance()
    }
    player.preload = 'metadata'
    load()
    return {
        get index() { return index },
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
