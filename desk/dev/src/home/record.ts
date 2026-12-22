import { interact } from '../easterEggs'
import type { AudioListener, Camera } from 'three'
import { MathUtils, Vector3 } from 'three'
import vinylUrl from '../club/assets/spiralled.mp3?url'
import backupUrl from '../club/assets/daybreak.mp3?url'
import { across, depth, entrance } from './plan'
import { sleeve } from './sleeve'

// The two doors close at different distances. Let the sound from the
// opposite room bleed through much more quietly while passing between.
export function crossfade(x: number) {
    return {
        hall: 1 - MathUtils.smoothstep(-x,51,65),
        house: MathUtils.smoothstep(-x,56,74),
    }
}

export function record(listener: AudioListener, camera: Camera) {
    const ctx = listener.context
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = -.5
    const pan = ctx.createStereoPanner()
    const gain = ctx.createGain()
    gain.gain.value = 0
    const meter = ctx.createAnalyser()
    meter.fftSize = 128
    filter.connect(pan).connect(gain).connect(meter).connect(listener.getInput())
    // The full four-minute record is louder than the other sources.
    // Leave headroom for true peaks and the stereo swing near the cabinet.
    const trim = ctx.createGain()
    trim.gain.value = .6166
    trim.connect(filter)
    const values = new Uint8Array(meter.frequencyBinCount)
    const cabinet = new Vector3(entrance.x-3.18*entrance.units,-20,entrance.z+8.64*entrance.units)
    const offset = new Vector3()
    // Stream from disk first. This saves about 90 MB of decoded stereo
    // audio on phones. Some browsers require a fresh gesture for a new
    // media element, so keep an AudioContext route for those browsers.
    let disc: HTMLAudioElement | undefined
    let pickup: MediaElementAudioSourceNode | undefined
    let buffered = false, backup = false
    let buffer: AudioBuffer | undefined, pending = false, retry = 0
    let needle: AudioBufferSourceNode | undefined, started = 0, groove = 0
    let file: HTMLAudioElement | undefined
    let input: MediaElementAudioSourceNode | undefined
    let paused = false, streaming = false, range = 0, playing = false

    function unloadDisc() {
        if (!disc) return
        disc.onerror = null
        disc.pause()
        pickup?.disconnect()
        pickup = undefined
        disc.removeAttribute('src')
        disc.load()
        disc = undefined
        if (!file) playing = false
    }

    function prepare() {
        if (buffered) return void decode()
        if (disc) return
        const media = disc = new Audio()
        media.loop = true
        media.preload = 'auto'
        let lastTime = 0
        media.addEventListener('timeupdate', () => {
            if (!media.error && !media.seeking) lastTime = media.currentTime
        })
        media.onerror = () => {
            if (disc !== media) return
            // If Spiralled was already audible, keep the same record
            // and position when falling back to decoded playback.
            groove = media.currentTime || lastTime
            buffered = true
            backup = !groove
            unloadDisc()
            void decode()
        }
        pickup = ctx.createMediaElementSource(media)
        pickup.connect(trim)
        media.src = vinylUrl
    }

    async function decode() {
        if (buffer || pending || performance.now() < retry) return
        pending = true
        try {
            const response = await fetch(backup ? backupUrl : vinylUrl)
            if (!response.ok) throw new Error('HTTP '+response.status)
            buffer = await ctx.decodeAudioData(await response.arrayBuffer())
        } catch (error) {
            if (!backup && !groove) backup = true
            else {
                retry = performance.now() + 12000
                console.warn('Vinyl unavailable',error)
            }
        } finally {
            pending = false
        }
    }

    function cue() {
        const run = !!range && !paused && !streaming && !document.hidden
        const current = file ?? disc
        if (current) {
            if (run && !playing) {
                void current.play().catch(error => {
                    if (current !== (file ?? disc) || !playing || error.name === 'AbortError') return
                    if (file) stopFile()
                    else {
                        groove = current.currentTime
                        buffered = true
                        unloadDisc()
                        void decode()
                    }
                    cue()
                })
            }
            if (!run && playing) current.pause()
            playing = run
        } else if (run && !needle && buffer) {
            needle = ctx.createBufferSource()
            needle.buffer = buffer
            needle.loop = true
            needle.connect(backup ? filter : trim)
            started = ctx.currentTime
            needle.start(started,groove % buffer.duration)
            playing = true
        } else if (!run && needle) {
            groove = (groove+ctx.currentTime-started)%needle.buffer!.duration
            needle.stop()
            needle.disconnect()
            needle = undefined
            playing = false
        }
    }
    function stopFile() {
        if (!file) return
        file.onerror = null
        file.pause()
        input?.disconnect()
        input = undefined
        URL.revokeObjectURL(file.src)
        file.removeAttribute('src')
        file.load()
        file = undefined
        playing = false
    }
    const panel = sleeve(
        active => { streaming = active; cue() },
        source => {
            streaming = true
            cue()
            stopFile()
            const audio = new Audio(URL.createObjectURL(source))
            file = audio
            audio.addEventListener('playing', () => interact('local_record'), { once: true })
            audio.loop = true
            input = ctx.createMediaElementSource(audio)
            input.connect(filter)
            audio.onerror = () => {
                if (file !== audio) return
                stopFile()
                streaming = false
                cue()
            }
            paused = false
            streaming = false
            cue()
        },
    )
    document.addEventListener('visibilitychange', () => {
        cue()
        if (document.hidden) panel.pause()
    })
    let lastGain = -1, lastFilter = -1, lastPan = 2
    function update(x: number,z: number,level: number,cabin = false) {
        if (level || (x < -34 && z > 52 && z < 94)) prepare()
        if (!level && !range) return
        range = level
        if (!level) panel.close()
        cue()
        // Stereo listening position in front of the speakers. Further
        // away the highs roll off and the pair pulls toward the cabinet.
        const metres = Math.hypot(across(z)+8.64,depth(x)+3.18)
        const distance = MathUtils.smoothstep(metres,3.8,17)
        const now = ctx.currentTime
        // A little space for the exhaust without touching playback time.
        const levelHere = .57*level*(1-.46*distance)*(cabin ? .82 : 1)
        const frequency = 190+level**2*(20500-13800*distance)
        const right = offset.copy(cabinet).sub(camera.position).normalize().transformDirection(camera.matrixWorldInverse).x
        const balance = right*(.15+.41*distance)
        if (Math.abs(levelHere-lastGain)>.001 || (!level && lastGain)) {
            gain.gain.setTargetAtTime(levelHere,now,.057)
            lastGain = levelHere
        }
        if (Math.abs(lastFilter-frequency)>20) {
            filter.frequency.setTargetAtTime(frequency,now,.048)
            lastFilter = frequency
        }
        if (Math.abs(lastPan-balance)>.004) {
            pan.pan.setTargetAtTime(balance,now,.046)
            lastPan = balance
        }
    }
    return {
        update,
        get panelOpen() { return panel.visible },
        get spinning() { return playing || streaming },
        get title() {
            if (streaming) return 'Moon Palace · TeeBee & Noisia'
            if (file) return 'local file'
            return backup ? 'Daybreak' : 'Spiralled · Mohican Sun'
        },
        get bass() {
            if (!playing) return 0
            meter.getByteFrequencyData(values)
            return values[0]/255
        },
        pause() { update(0,0,0) },
        toggle() {
            if (panel.close()) return
            paused = !paused
            cue()
        },
        coldEarth() {
            // Return to the resident record after trying another source.
            const alternate = panel.close() || !!file
            stopFile()
            paused = !alternate && !paused
            cue()
        },
        moonPalace() {
            if (panel.close()) return
            stopFile()
            paused = false
            cue()
            panel.open()
        },
        close: panel.close,
    }
}
