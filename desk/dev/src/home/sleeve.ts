import './sleeve.css'

const recording = 'cBD_3YC8v6U'
interface Player {
    pauseVideo(): void
    destroy(): void
}
interface VideoAPI {
    Player: new(frame: HTMLIFrameElement, config: {
        events: { onStateChange(e: { data: number }): void, onError(): void, onAutoplayBlocked(): void }
    }) => Player
}

let api: Promise<VideoAPI> | undefined
function youtube() {
    // Defer all third-party requests until the visitor picks this sleeve.
    const host = window as Window & { YT?: VideoAPI, onYouTubeIframeAPIReady?: () => void }
    if (!api) api = new Promise((resolve,reject) => {
        if (host.YT?.Player) return resolve(host.YT)
        const script = document.createElement('script')
        host.onYouTubeIframeAPIReady = () => resolve(host.YT!)
        script.src = 'https://www.youtube.com/iframe_api'
        script.onerror = () => { api = undefined; reject(new Error('Player API unavailable')) }
        document.head.append(script)
    })
    return api
}

// Keep the official player visible and usable while the visitor walks.
// A local file selected instead never leaves the browser.
export function sleeve(duck: (on: boolean) => void, load: (file: File) => void) {
    let box: HTMLElement | undefined, player: Player | undefined, timer = 0
    function detach() {
        clearTimeout(timer)
        const old = player
        player = undefined
        old?.destroy()
    }
    function close() {
        if (!box) return false
        const panel = box
        box = undefined
        detach()
        panel.remove()
        duck(false)
        return true
    }
    function open() {
        if (box) return
        const panel = document.createElement('aside')
        box = panel
        panel.className = 'sleeve'
        panel.setAttribute('aria-label','Moon Palace by TeeBee and Noisia')
        panel.innerHTML = `
            <header><span>Moon Palace <small>TeeBee &amp; Noisia · Subtitles Music</small></span>
            <button type="button" aria-label="Close record player">×</button></header>
            <iframe title="Moon Palace (Original Mix) · TeeBee &amp; Noisia"
                referrerpolicy="strict-origin-when-cross-origin"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
            <footer>
                <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${recording}">YouTube ↗</a>
                <button type="button">Play a local file</button>
                <input type="file" accept="audio/*,.flac,.wav,.m4a,.mp3" hidden>
            </footer>`
        const frame = panel.querySelector('iframe')!
        frame.src = 'https://www.youtube-nocookie.com/embed/'+recording+
            '?autoplay=1&playsinline=1&enablejsapi=1&rel=0&origin='+encodeURIComponent(location.origin)
        const input = panel.querySelector('input')!
        panel.querySelector('header button')!.addEventListener('click',close)
        panel.querySelector('footer button')!.addEventListener('click',() => input.click())
        input.onchange = () => {
            const file = input.files?.[0]
            if (!file) return
            close()
            load(file)
        }
        document.body.append(panel)
        duck(true)
        const credit = panel.querySelector('small')!
        const fallback = () => {
            if (box !== panel || !frame.isConnected) return
            frame.remove()
            detach()
            credit.textContent = 'TeeBee & Noisia · Player unavailable'
            duck(false)
        }
        // A blocked frame can stay black without dispatching an error.
        // Keep the link and file picker available and let the vinyl resume.
        timer = window.setTimeout(fallback, 12000)
        youtube().then(yt => {
            if (box !== panel || !frame.isConnected) return
            player = new yt.Player(frame, {
                events: {
                    onStateChange({ data }) {
                        if (box !== panel || !frame.isConnected) return
                        if (data === 1) {
                            clearTimeout(timer)
                            credit.textContent = 'TeeBee & Noisia · Subtitles Music'
                            duck(true)
                        }
                        if (data === 0) close()
                    },
                    onAutoplayBlocked() {
                        if (box !== panel || !frame.isConnected) return
                        clearTimeout(timer)
                        credit.textContent = 'TeeBee & Noisia · Press play'
                        duck(false)
                    },
                    onError: fallback,
                },
            })
        }).catch(fallback)
    }
    return { open, close, get visible() { return !!box }, pause: () => player?.pauseVideo?.() }
}
