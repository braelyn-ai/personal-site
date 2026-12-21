import type { AudioListener, Camera } from 'three'
import { MathUtils, Vector3 } from 'three'
import vinylUrl from '../club/assets/daybreak.mp3?url'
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
    const values = new Uint8Array(meter.frequencyBinCount)
    const cabinet = new Vector3(entrance.x-3.18*entrance.units,-20,entrance.z+8.64*entrance.units)
    const offset = new Vector3()
    let buffer: AudioBuffer | undefined, pending = false, retry = 0
    let needle: AudioBufferSourceNode | undefined, started = 0, groove = 0
    let file: HTMLAudioElement | undefined
    let input: MediaElementAudioSourceNode | undefined
    let paused = false, streaming = false, range = 0, playing = false

    async function prepare() {
        if (buffer || pending || performance.now() < retry) return
        pending = true
        try {
            const response = await fetch(vinylUrl)
            if (!response.ok) throw new Error('HTTP '+response.status)
            buffer = await ctx.decodeAudioData(await response.arrayBuffer())
        } catch (error) {
            retry = performance.now() + 12000
            console.warn('Vinyl unavailable',error)
        } finally {
            pending = false
        }
    }

    function cue() {
        const run = !!range && !paused && !streaming && !document.hidden
        if (file) {
            if (run && !playing) {
                const current = file
                void current.play().catch(error => {
                    if (current !== file || !playing || error.name === 'AbortError') return
                    stopFile()
                    cue()
                })
            }
            if (!run && playing) file.pause()
            playing = run
        } else if (run && !needle && buffer) {
            needle = ctx.createBufferSource()
            needle.buffer = buffer
            needle.loop = true
            needle.connect(filter)
            started = ctx.currentTime
            needle.start(started,groove)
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
    function update(x: number,z: number,level: number) {
        if (x < -34 && z > 52 && z < 94) void prepare()
        if (!level && !range) return
        range = level
        if (!level) panel.close()
        cue()
        // Stereo listening position in front of the speakers. Further
        // away the highs roll off and the pair pulls toward the cabinet.
        const metres = Math.hypot(across(z)+8.64,depth(x)+3.18)
        const distance = MathUtils.smoothstep(metres,3.8,17)
        const now = ctx.currentTime
        const levelHere = .57*level*(1-.46*distance)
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
        get spinning() { return playing || streaming },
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
