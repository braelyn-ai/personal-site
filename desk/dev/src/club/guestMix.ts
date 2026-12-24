import type { records } from './records'
import { beatClock, periodOf, temple } from './rhythm'
import { mixBeats, needleDown, type TempleQuest } from './templeQuest'
import { MathUtils } from 'three'
import { fetchTemple, templeSource } from './templeMedia'

const duration = 336.5
// A fully buffered decoder may stop reporting progress briefly under
// load. A seek or the first frame can take longer still.
function stallSeconds(deck: HTMLAudioElement, position: number) {
    if (!position || deck.seeking) return 3
    return !deck.paused && deck.readyState >= 3 ? 1.5 : .7
}

// Measured at -7.3 LUFS with true peaks above 0 dBFS. Pad the incoming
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

function preload(ready: (src: string) => void, fail: () => void) {
    void fetchTemple().then(templeSource).then(ready).catch(fail)
}

// Cue from the next bar. The requested record has its own decoder and
// never participates in the automatic two-side rotation.
export function guestMix(ctx: AudioContext, level: GainNode, bus: GainNode, quest: TempleQuest,
    resident: () => ReturnType<typeof records>, fallback: () => boolean, load = preload) {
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
    let beatCount = mixBeats, reported = 0, stalledAt = -1, lastFrame = 0
    let primeHead = 0, attempt = 0
    let suspended = false
    let src = ''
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
        if (!guest || (!quest.performing && phase !== 'live')) return
        const interrupted = phase === 'live'
        phase = 'idle'
        attempt++
        guest.onloadedmetadata = null
        guest.pause()
        if (fallback()) guest.volume = 0
        set(0)
        // The outgoing side was paused at the end of the fade. Continue
        // right there, unless it actually reached its last groove.
        resident().holdNext(false)
        if (!document.hidden && !suspended) resident().play()
        quest.retry(interrupted)
    }
    function play() {
        if (!guest || suspended || document.hidden || !guest.paused || guest.ended || guest.onloadedmetadata) return
        const id = ++attempt
        void guest.play().catch(error => {
            if (id === attempt && error.name !== 'AbortError' && !document.hidden) fail()
        })
    }
    function recover() {
        if (!guest || (phase !== 'running' && phase !== 'live')) return
        const deck = guest
        // Re-open the local copy once at the last good sample. If that
        // decoder also stalls, give the room back to the resident.
        if (!position || position <= retryAt+.1) return fail()
        retryAt = position
        stalledAt = -1
        attempt++
        deck.pause()
        deck.onloadedmetadata = () => {
            deck.onloadedmetadata = null
            stalledAt = -1
            deck.currentTime = position
            play()
        }
        deck.load()
    }

    function createDeck() {
        const deck = new Audio()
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
        deck.onerror = () => {
            if (phase === 'prime' || phase === 'armed') fail()
            else recover()
        }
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
            attempt++
            if (src.startsWith('blob:')) URL.revokeObjectURL(src)
            src = ''
            guest = undefined
            set(0)
            resident().next()
        }
        return deck
    }
    function prepare() {
        if (quest.loading || src) return
        const deck = guest ??= createDeck()
        quest.loading = true
        load(url => {
            quest.loading = false
            src = url
            deck.src = src
            if (quest.performing) cue()
        },() => {
            quest.loading = false
            fail()
        })
    }
    function cue() {
        if (!guest || !src) return prepare()
        if (guest.error || !guest.src) guest.src = src
        else if (guest.currentTime) guest.currentTime = 0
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
    quest.prepare = prepare
    quest.cue = cue

    function update(roomVolume: number) {
        const current = resident().current
        if (!guest || phase === 'idle' || phase === 'retired') return current
        if (document.hidden || suspended) return quest.blend >= .5 ? guest : current
        const now = performance.now()*.001
        const halfFrame = MathUtils.clamp((now-lastFrame)*.5,0,.045)
        lastFrame = now
        if (phase === 'prime') {
            // Prime silently on handoff, or once the file arrives. Some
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
            stalledAt = -1
            if (fallback()) guest.muted = false
            play()
        }
        const beat = beatClock(guest,0)
        // The quest clock stops after the mix. Watch actual playback for
        // the entire side, including browsers that never dispatch stalled.
        if (beat > reported && !guest.seeking && !guest.error) {
            stalledAt = -1
            reported = beat
            position = guest.currentTime
            if (phase === 'running') {
                quest.mix(beat/beatCount)
                set(quest.blend)
                if (quest.progress === 'done') {
                    phase = 'live'
                    resident().pause()
                }
            }
        } else if (stalledAt < 0) {
            // Start timing on the first *observed* flat sample. A long
            // render frame by itself says nothing about audio continuity.
            stalledAt = now
        } else if (now-stalledAt > stallSeconds(guest,position)) {
            recover()
            return quest.blend >= .5 ? guest : resident().current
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
        pause() {
            suspended = true
            attempt++
            guest?.pause()
        },
        resume() {
            if (suspended) {
                suspended = false
                stalledAt = -1
                // The download can complete while the page is hidden.
                if (phase === 'prime') cue()
            }
            if (phase !== 'live') resident().play()
            if (guest && (phase === 'running' || phase === 'live')) {
                if (guest.error) recover()
                else play()
            }
        },
    }
}
