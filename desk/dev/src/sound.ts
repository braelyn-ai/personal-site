import * as THREE from 'three'
import type { AppState } from './types'
import { periodOf, secondsPerBeat } from './club/rhythm'
import { boothMeters } from './club/meters'
import { guestMix } from './club/guestMix'
import { interact } from './easterEggs'
import { records } from './club/records'
import { acoustics, hallLevel, roomMix } from './club/acoustics'
import { crossfade, record } from './home/record'
import { rotary } from './home/rotary'
import { assetUrl } from '../../src/utils/assetUrl'

// Put music, the entrance and the hidden effects on one master volume.
export const listener = new THREE.AudioListener()

export function setupAudio(camera: THREE.Camera, scene: THREE.Scene, state: AppState) {
    camera.add(listener)

    // Anchor the music to the sound system, so its direction changes on the stairs.
    const sound = new THREE.PositionalAudio(listener)
    sound.setRefDistance(43)
    sound.setRolloffFactor(.48)
    sound.position.set(0, -16, 97)
    scene.add(sound)
    state.technoMusic = sound

    // Create muffled effect (low-pass filter) - starts very muffled, opens up when door opens
    const filter = listener.context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 400 // Start very muffled, will increase when door opens
    state.musicFilter = filter

    // Add Reverb to the filtered signal
    const convolver = listener.context.createConvolver()
    const reverbGain = listener.context.createGain()
    reverbGain.gain.value = 0.3

    // Generate impulse response for reverb
    const rate = listener.context.sampleRate
    const length = rate * 1.5 // 1.5 seconds tail
    const impulse = listener.context.createBuffer(2, length, rate)
    const leftChannel = impulse.getChannelData(0)
    const rightChannel = impulse.getChannelData(1)

    for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.0)
        // Add some noise to each channel
        leftChannel[i] = (Math.random() * 2 - 1) * decay
        rightChannel[i] = (Math.random() * 2 - 1) * decay
    }
    convolver.buffer = impulse

    // Connect wet path: Filter -> Convolver -> ReverbGain -> MasterGain
    filter.connect(convolver)
    convolver.connect(reverbGain)
    reverbGain.connect(sound.gain)

    // Let a dotted eighth and a quarter note hang in the room as the
    // image breaks up. Both taps come from the playing record. No extra
    // samples, autoplay requests or changes to the playhead are needed.
    const echo = listener.context.createGain()
    echo.gain.value = 0
    const taps: DelayNode[] = []
    for (const fraction of [.75,1]) {
        const delay = listener.context.createDelay(1)
        taps.push(delay)
        delay.delayTime.value = fraction*secondsPerBeat
        filter.connect(delay).connect(echo)
    }
    echo.connect(sound.gain)
    let effect = 0
    state.afterimageMix = amount => {
        effect = THREE.MathUtils.smoothstep(amount,0,.65)
        const now = listener.context.currentTime
        const dry = 2500
        filter.frequency.value = dry * Math.pow(380/dry,amount)
        reverbGain.gain.setTargetAtTime(.3+.59*amount,now,.095)
        echo.gain.setTargetAtTime(.135*amount,now,.083)
    }

    const audioLoader = new THREE.AudioLoader()

    // --- MUSIC ---
    // The entry sequence waits for playback, with a timeout for muted browsers.
    let musicWanted = false
    let musicStart: Promise<void> | null = null
    const bus = listener.context.createGain()
    const level = listener.context.createGain()
    const streams: [HTMLAudioElement, HTMLAudioElement] = [new Audio(), new Audio()]
    for (const stream of streams) {
        stream.crossOrigin = 'anonymous'
        listener.context.createMediaElementSource(stream).connect(level)
    }
    let playlist = records(streams, (active, trim) => {
        state.track = active
        level.gain.value = trim
    })
    // Keep the room graph connected between songs.
    sound.hasPlaybackControl = false
    bus.connect(filter).connect(sound.getOutput())
    sound.setVolume(hallLevel)
    const mix = acoustics(bus,sound.gain,listener.getInput())
    state.temple.onRetry = () => { state.isFocusingOnBooth = false }
    const request = guestMix(listener.context,level,bus,state.temple,() => playlist,() => !!fallbackMusic)
    const vinyl = state.vinyl = record(listener,camera)
    const engine = rotary(listener.context, listener.getInput())
    state.throttle = engine.throttle
    state.analyser = new THREE.AudioAnalyser(sound,256)
    state.readMeters = boothMeters(bus)
    let period = secondsPerBeat
    let last = 1
    state.updateMusic = feet => {
        if (!musicWanted) return
        const x = feet?.x ?? camera.position.x
        const z = feet?.y ?? camera.position.z
        const height = camera.position.y
        const { hall,house } = crossfade(x)
        const driving = state.vehicle?.kind === 'cabin'
        state.engineRpm = engine.update(driving && state.quest.installed,house>0)
        vinyl.update(x,z,house,driving)
        if (last !== hall) {
            bus.gain.setTargetAtTime(hall,listener.context.currentTime,.045)
            last = hall
        }
        let volume = 0
        if (fallbackMusic) {
            const levels = roomMix(x,z,height,effect)
            volume = (.47*levels.direct + .32*levels.hall + .12*levels.throughWall)*hall
        }
        const mixing = state.temple.performing
        state.track = request.update(volume)
        if (mixing && state.temple.progress === 'done') interact('mix_temple')
        if (fallbackMusic) {
            fallbackMusic.volume = volume*fallbackTrim*request.residentLevel
            return
        }
        mix(x,z,height,effect)
        if (period !== periodOf(state.track)) {
            period = periodOf(state.track)
            taps.forEach((tap,i) => tap.delayTime.setTargetAtTime(period*(i ? 1 : .75),listener.context.currentTime,.12))
        }
    }

    // Must run synchronously inside a user gesture for browsers to allow it
    function resumeAudio(): void {
        const ctx = listener.context
        if (ctx.state !== 'running') {
            ctx.resume().catch((err: unknown) => console.warn('[audio] resume() rejected:', err))
        }
    }

    // Backup player. Some browsers keep Web Audio suspended even after a click; a plain
    // <audio> element goes through a different autoplay path and usually still plays.
    // The backup bypasses the filters and only downloads media if the primary
    // route fails. A later gesture can unlock it on restrictive browsers.
    let fallbackMusic: HTMLAudioElement | undefined
    let fallbackTrim = 1

    function stopMusic(): void {
        musicWanted = false
        state.isAudioPlaying = false
        playlist.pause()
        request.pause()
        vinyl.pause()
        state.engineRpm = engine.update(false,false)
    }

    // Give a suspended context 1.5s or a buffering stream 3.5s, then try the
    // backup. Let the visitor in after 8s even if playback remains blocked.
    function waitUntilAudible(): Promise<void> {
        const waitStart = performance.now()
        return new Promise(resolve => {
            const check = () => {
                const elapsed = performance.now() - waitStart
                const player = playlist.current
                if ((fallbackMusic || listener.context.state === 'running') &&
                    !player.paused && player.readyState >= 3 && player.currentTime > 0) {
                    resolve()
                    return
                }
                if (!fallbackMusic && (elapsed > 3500 || (elapsed > 1500 && listener.context.state !== 'running'))) {
                    console.warn('[audio] Switching to the browser audio player')
                    playlist.dispose()
                    playlist = records([new Audio(), new Audio()], (active, trim) => {
                        fallbackMusic = active
                        state.track = active
                        fallbackTrim = trim
                        fallbackMusic.volume = .5 * fallbackTrim
                    }, playlist.index)
                    if (musicWanted && !document.hidden) playlist.play()
                }
                if (elapsed > 8000) {
                    console.warn('[audio] Could not confirm music playback, opening the door anyway')
                    resolve()
                    return
                }
                setTimeout(check, 50)
            }
            check()
        })
    }

    // Call from a user gesture. Safe to call repeatedly.
    function startMusic(): Promise<void> {
        musicWanted = true
        resumeAudio()
        if (!musicStart) {
            playlist.play()
            musicStart = waitUntilAudible().then(() => {
                state.isAudioPlaying = true
                state.introMusicReady = true
            })
        }
        return musicStart
    }

    // Any later gesture retries a blocked or interrupted context (e.g. iOS after a call)
    function resumeMusic() {
        if (!musicWanted || document.hidden) return
        resumeAudio()
        request.resume()
    }
    for (const type of ['click', 'touchend', 'keydown']) {
        window.addEventListener(type, resumeMusic, { capture: true })
    }
    window.addEventListener('online', resumeMusic)
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            playlist.pause()
            request.pause()
            engine.suspend()
        }
        else resumeMusic()
    })

    // Emergency switch sound
    const emergencySwitchSound = new THREE.Audio(listener)
    audioLoader.load(assetUrl('loud-switch.mp3'), function (buffer) {
        emergencySwitchSound.setBuffer(buffer)
        emergencySwitchSound.setLoop(false)
        emergencySwitchSound.setVolume(1.0)
    }, undefined, function (error) {
        console.warn('Failed to load loud-switch.mp3:', error)
    })
    state.emergencySwitchSound = emergencySwitchSound

    // Lamp buzz sound for backrooms (with reverb) - positioned above camera
    const buzzPosition = new THREE.Object3D()
    buzzPosition.position.set(0, 4, 0) // Above the camera
    camera.add(buzzPosition)

    const lampBuzzSound = new THREE.PositionalAudio(listener)
    lampBuzzSound.setRefDistance(3)
    lampBuzzSound.setRolloffFactor(0.3)
    buzzPosition.add(lampBuzzSound)

    // Create reverb for lamp buzz
    const buzzConvolver = listener.context.createConvolver()
    const buzzReverbGain = listener.context.createGain()
    buzzReverbGain.gain.value = 0.15 // Subtle reverb

    // Generate impulse response for reverb (shorter tail for ambient hum)
    const buzzLength = rate * 0.8 // 0.8 seconds tail
    const buzzImpulse = listener.context.createBuffer(2, buzzLength, rate)
    const buzzLeft = buzzImpulse.getChannelData(0)
    const buzzRight = buzzImpulse.getChannelData(1)

    for (let i = 0; i < buzzLength; i++) {
        const decay = Math.pow(1 - i / buzzLength, 2.5)
        buzzLeft[i] = (Math.random() * 2 - 1) * decay
        buzzRight[i] = (Math.random() * 2 - 1) * decay
    }
    buzzConvolver.buffer = buzzImpulse

    audioLoader.load(assetUrl('lamp-buzz.mp3'), function (buffer) {
        lampBuzzSound.setBuffer(buffer)
        lampBuzzSound.setLoop(true)

        // Connect reverb: source -> convolver -> reverbGain -> output
        lampBuzzSound.gain.connect(buzzConvolver)
        buzzConvolver.connect(buzzReverbGain)
        buzzReverbGain.connect(listener.getInput())
    }, undefined, function (error) {
        console.warn('Failed to load lamp-buzz.mp3:', error)
    })
    state.lampBuzzSound = lampBuzzSound

    return { startMusic, stopMusic }
}
