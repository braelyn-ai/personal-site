import type { records } from './records'
import { beatClock, periodOf, temple } from './rhythm'
import { mixBeats, needleDown, type TempleQuest } from './templeQuest'
import { MathUtils } from 'three'
import templeUrl from './assets/temple.mp3?url'

const duration = 336.5
// Measured at -6.9 LUFS with true peaks above 0 dBFS. Pad the incoming
// master before the handoff so the kick has space on the shared room bus.
const trim = .56

export function faders(t: number) {
    const x = MathUtils.smoothstep(t,0,1)
    // Equal-power travel with a small dip in the middle. Swap the low
    // shelves over two beats so the two bass drums don't sum at full gain.
    const pad = 1-.105*Math.sin(Math.PI*x)
    return {
        out: pad*Math.cos(x*Math.PI/2),
        incoming: trim*pad*Math.sin(x*Math.PI/2),
        oldBass: -24*MathUtils.smoothstep(t,.375,.5),
        newBass: -24*(1-MathUtils.smoothstep(t,.5,.625)),
    }
}

// Cue from the next bar. The requested record has its own decoder and
// never participates in the automatic two-side rotation.
export function guestMix(ctx: AudioContext, level: GainNode, bus: GainNode, quest: TempleQuest,
    resident: () => ReturnType<typeof records>, fallback: () => boolean) {
    function channel() {
        const low = ctx.createBiquadFilter(), gain = ctx.createGain()
        low.type = 'lowshelf'
        low.frequency.value = 158
        low.connect(gain).connect(bus)
        return { low, gain: gain.gain }
    }
    const a = channel()
    level.connect(a.low)
    let b: ReturnType<typeof channel> | undefined
    let guest: HTMLAudioElement | undefined
    let phase: 'idle' | 'prime' | 'armed' | 'running' | 'live' | 'retired' = 'idle'
    let outgoing = 1, incoming = 0, speed = 1, bar = -1
    let position = 0, retryAt = -1, offset = 0, primeTime = 0
    let beatCount = mixBeats, reported = 0, lastProgress = 0, lastFrame = 0
    let primeHead = 0
    function set(t: number) {
        const mix = faders(t)
        outgoing = mix.out
        incoming = mix.incoming
        const now = ctx.currentTime
        for (const [deck, gain, bass] of [[a,outgoing,mix.oldBass],[b,incoming,mix.newBass]] as const) {
            if (!deck) continue
            deck.gain.setTargetAtTime(gain,now,.022)
            deck.low.gain.setTargetAtTime(bass,now,.026)
        }
    }

    function fail() {
        if (!guest) return
        // Leave the resident audible if the requested file was unavailable.
        // After the handoff, never jump to another side on a network error.
        if (!quest.performing) return
        phase = 'idle'
        guest.onloadedmetadata = null
        guest.pause()
        if (!guest.error && guest.readyState) guest.currentTime = 0
        if (fallback()) guest.volume = 0
        set(0)
        resident().holdNext(false)
        quest.retry()
    }
    function play() {
        if (!guest || document.hidden || !guest.paused) return
        void guest.play().catch(error => {
            if (error.name !== 'AbortError' && !document.hidden) fail()
        })
    }
    function recover() {
        const deck = guest!
        if (phase !== 'running' && phase !== 'live') return
        if (!position) return fail()
        // Once per interruption. A new gesture can retry a longer outage.
        if (position <= retryAt+.1) return
        retryAt = position
        deck.pause()
        deck.onloadedmetadata = () => {
            deck.onloadedmetadata = null
            deck.currentTime = position
            play()
        }
        deck.load()
    }

    quest.prepare = () => {
        if (guest) return
        const deck = guest = new Audio()
        deck.dataset.record = 'temple'
        deck.preload = 'auto'
        if (!fallback()) {
            b = channel()
            b.gain.value = 0
            ctx.createMediaElementSource(deck).connect(b.low)
        } else deck.volume = 0
        deck.ontimeupdate = () => {
            if ((phase === 'running' || phase === 'live') && !deck.error && !deck.seeking) position = Math.max(position,deck.currentTime)
        }
        deck.onerror = recover
        deck.onended = () => {
            if (!deck.ended || deck.seeking || phase !== 'live' && phase !== 'running') return
            if (deck.currentTime < duration-.25) {
                position = Math.max(position,deck.currentTime)
                return recover()
            }
            quest.mix(1)
            quest.groove = 1
            quest.platterRate = 0
            phase = 'retired'
            set(0)
            resident().next()
        }
        deck.src = templeUrl
    }
    quest.cue = () => {
        if (!guest) return
        if (guest.error) guest.load()
        guest.preservesPitch = false
        guest.playbackRate = temple.period/periodOf(resident().current)
        if (fallback()) guest.muted = true
        primeTime = lastFrame = performance.now()*.001
        primeHead = resident().current.currentTime
        phase = 'prime'
        retryAt = bar = -1
        position = reported = offset = 0
        play()
    }
    function update(roomVolume: number) {
        const current = resident().current
        if (!guest || phase === 'idle' || phase === 'retired') return current
        if (document.hidden) return quest.blend >= .5 ? guest : current
        const now = performance.now()*.001
        const halfFrame = MathUtils.clamp((now-lastFrame)*.5,0,.045)
        lastFrame = now
        if (phase === 'prime') {
            // The first play is silent, inside the visitor's gesture. Some
            // decoders report buffered samples as part of the playhead.
            // Measure that lead here, then rewind before lowering the arm.
            const elapsed = now-primeTime
            if (elapsed < .35) return current
            if (guest.currentTime > 0 && elapsed < 1.5) {
                // Match to the other decoder if it has been running for a
                // while. Its clock and the rendering clock can drift apart.
                const media = current.currentTime-primeHead
                const reference = primeHead > 1 && media > 0 && Math.abs(media-elapsed) < .15 ? media : elapsed
                offset = MathUtils.clamp((guest.currentTime-temple.lead)/guest.playbackRate-reference,-.12,1.3)
            }
            guest.pause()
            // Long-buffer WebKit decoders can advance the media clock at
            // the new tempo while sending 1× samples to the audio graph.
            // Keep their time-stretcher on. A short-buffer deck can run
            // like a turntable without the extra lookahead.
            if (offset > .45) guest.preservesPitch = true
            guest.currentTime = 0
            phase = 'armed'
        }
        if (phase === 'armed') {
            if (quest.elapsed < needleDown) return current
            if (bar < 0) resident().holdNext(true)
            // A stalled outgoing stream must not strand the handoff while
            // waiting for its next downbeat. Allow a full bar plus slack.
            const playing = !current.paused && current.readyState >= 2 && quest.elapsed < needleDown+4
            const period = periodOf(current)
            const beat = beatClock(current,0) - (offset-halfFrame)/period
            if (bar < 0 || beat < bar-4.1) bar = 4*Math.ceil(beat/4)
            if (playing && beat < bar) return current
            speed = playing ? temple.period/period : 1
            if (guest.playbackRate !== speed) guest.playbackRate = speed
            // Shorten the blend if the outgoing side is already ending.
            const remaining = (current.duration-current.currentTime)/period
            beatCount = Number.isFinite(remaining) ? MathUtils.clamp(Math.floor(remaining),1,mixBeats) : mixBeats
            if (!playing) beatCount = 1
            phase = 'running'
            lastProgress = quest.elapsed
            if (fallback()) guest.muted = false
            play()
        }
        const beat = beatClock(guest,0)
        if (phase === 'running') {
            if (beat > reported && !guest.seeking) {
                lastProgress = quest.elapsed
                reported = beat
                quest.mix(beat/beatCount)
                set(quest.blend)
                if (quest.progress === 'done') {
                    phase = 'live'
                    resident().pause()
                }
            } else if (quest.elapsed-lastProgress > 14) {
                fail()
                return current
            }
        }
        if (phase === 'live' && guest.playbackRate !== 1 && beat >= beatCount) {
            const rate = MathUtils.lerp(speed,1,MathUtils.smoothstep(beat,beatCount,beatCount+16))
            // Long-buffer decoders flush their queue with every pitch
            // change. Make one adjustment on the downbeat on those devices.
            if (offset > .45) guest.playbackRate = 1
            else if (rate === 1 || Math.abs(rate-guest.playbackRate) > .005) guest.playbackRate = rate
        }
        // A reconnect may temporarily report 0:00. Never drag the
        // stylus backwards across a record that's already playing.
        if (!guest.seeking && !guest.error) {
            quest.groove = MathUtils.clamp(guest.currentTime/duration,quest.groove,1)
            quest.platterRate = guest.playbackRate
        }
        if (fallback()) guest.volume = roomVolume*incoming
        return quest.blend >= .5 ? guest : current
    }
    return {
        update,
        get residentLevel() { return outgoing },
        pause() { guest?.pause() },
        resume() {
            if (phase !== 'live') resident().play()
            if (guest && (phase === 'running' || phase === 'live')) {
                if (guest.error) { retryAt = -1; recover() }
                else play()
            }
        },
    }
}
