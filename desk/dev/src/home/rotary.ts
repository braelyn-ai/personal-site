import track from '../club/assets/rotary.mp3?url'
import revs from '../club/assets/redline.wav?url'
import meter from '../club/assets/rotary.json'

// The starter plays once. The pressure wave and the tachometer repeat
// together from the same point in the settled idle (scripts/club/rotary.py).
export function playhead(seconds: number) {
    return seconds < meter.end ? Math.max(0,seconds) :
        meter.start+(seconds-meter.end)%(meter.end-meter.start)
}

export function tach(seconds: number) {
    const index = playhead(seconds)*meter.hz
    const i = Math.floor(index)
    const next = meter.rpm[i+1] ?? meter.rpm[meter.start*meter.hz]
    return meter.rpm[i]+(next-meter.rpm[i])*(index-i)
}

export const shiftRpm = 8000, limitRpm = 9000
const catchTime = .56, rise = 6650, cutPeriod = .116

// Time is measured on the audio clock, relative to the starter. Keeping
// a curve between pedal changes lets a tap work even between WebGL frames.
export class RevCounter {
    down = false
    private from = 0
    private changed = -Infinity

    press(down: boolean, t: number) {
        if (down === this.down) return false
        const at = Math.max(catchTime,t)
        this.from = this.rpm(at)
        this.changed = at
        this.down = down
        return !down && this.from >= shiftRpm
    }

    private cycle(t: number) {
        const over = t-this.changed-(limitRpm-this.from)/rise
        return over < 0 ? -1 : over%cutPeriod
    }

    cutting(t: number) {
        if (!this.down) return false
        const phase = this.cycle(t)
        return phase >= 0 && phase < .039
    }

    settled(t: number) {
        return !this.down && t-this.changed >= .29+this.from*.000092
    }

    rpm(t: number) {
        const elapsed = t-this.changed
        if (elapsed < 0 || this.settled(t)) return tach(t)
        if (!this.down) {
            const idle = tach(t)
            // Compression drags the needle down fastest at high rpm.
            const remaining = Math.max(0,1-elapsed/(.29+this.from*.000092))
            return idle + (this.from-idle)*remaining*remaining
        }
        const phase = this.cycle(t)
        if (phase < 0) return Math.round(this.from+elapsed*rise)
        // Cut ignition at 9k, then catch again 240 rpm below it.
        const drop = Math.min(1,Math.max(0,(phase-.012)/.027),(cutPeriod-phase)/.077)
        return limitRpm - 240*drop
    }
}

// One mono WAV packs two seamless loops (13B, piezo) and two separate
// exhaust reports. Each loop has 50 ms of guard audio for decoder resampling.
function revSound(ctx: AudioContext, bus: GainNode, idle: GainNode, buffer: AudioBuffer,
    counter: RevCounter, start: number) {
    function clip(offset: number, duration: number, loop: boolean, when: number, rate: number, gain: number) {
        const source = ctx.createBufferSource(), level = ctx.createGain()
        source.buffer = buffer
        source.playbackRate.value = rate
        level.gain.value = gain
        source.connect(level).connect(bus)
        source.onended = () => {
            source.disconnect()
            level.disconnect()
        }
        if (loop) {
            source.loopStart = offset
            source.loopEnd = offset+duration
            source.loop = true
            source.start(when,offset)
        } else source.start(when,offset,duration)
        return { source, gain: level.gain }
    }

    const exhaust = clip(.05,2.1,true,ctx.currentTime,1,0)
    const piezo = clip(2.25,.6,true,ctx.currentTime,1,0)
    const pitch = exhaust.source.playbackRate
    let through = 0
    function schedule(now: number, changed = false) {
        if (changed || through < now) {
            for (const param of [idle.gain,pitch,exhaust.gain,piezo.gain]) {
                const value = param.value
                param.cancelScheduledValues(now)
                param.setValueAtTime(value,now)
            }
            through = now
        }
        if (through > now+.18) return
        // Schedule through a missed frame. Only a pedal edge can change
        // the prediction. Releasing immediately supersedes the queued cut.
        while (through < now+.38) {
            through += .01
            const t = through-start, rpm = counter.rpm(t)
            const mix = Math.min(1,Math.max(0,(rpm-Math.max(1350,tach(t)))/1250))
            const load = counter.cutting(t) ? .26 : counter.down ? .79+rpm*.000022 : .56
            pitch.linearRampToValueAtTime(Math.max(.3,rpm/4220),through)
            exhaust.gain.linearRampToValueAtTime(load*Math.sin(mix*Math.PI/2),through)
            idle.gain.linearRampToValueAtTime(.57*Math.cos(mix*Math.PI/2),through)
            piezo.gain.linearRampToValueAtTime(rpm >= shiftRpm ? 1 : 0,through)
        }
    }

    function backfire(now: number) {
        // The transients have about 78 ms of lead-in after lift-off.
        clip(2.9,.5,false,now,.91+Math.random()*.15,.94)
        clip(3.4,.34,false,now+.103+Math.random()*.13,.87+Math.random()*.21,.65)
    }
    function stop(end: number) {
        exhaust.source.stop(end)
        piezo.source.stop(end)
    }
    return { schedule,backfire,stop }
}

function sample(context: AudioContext, url: string) {
    let buffer: AudioBuffer | undefined, pending = false, retry = 0
    async function prepare() {
        if (buffer || pending || performance.now()<retry) return
        pending = true
        try {
            const response = await fetch(url)
            if (!response.ok) throw new Error('HTTP '+response.status)
            buffer = await context.decodeAudioData(await response.arrayBuffer())
        } catch (error) {
            retry = performance.now()+15000
            console.warn('RX-7 audio unavailable',error)
        } finally {
            pending = false
        }
    }
    return { prepare, get buffer() { return buffer } }
}

export function rotary(context: AudioContext, output: AudioNode) {
    const idle = sample(context,track), effects = sample(context,revs)
    let offset = 0, held = false
    let voice: ReturnType<typeof start> | undefined

    function start(now: number, buffer: AudioBuffer) {
        const source = context.createBufferSource(), level = context.createGain(), bus = context.createGain()
        source.buffer = buffer
        source.loopStart = meter.start
        source.loopEnd = meter.end
        source.loop = true
        level.gain.value = .57
        bus.gain.setValueAtTime(0,now)
        bus.gain.linearRampToValueAtTime(1,now+.017)
        source.connect(level).connect(bus).connect(output)
        source.onended = () => {
            source.disconnect()
            level.disconnect()
            bus.disconnect()
        }
        source.start(now,offset)
        const since = now-offset, counter = new RevCounter()
        let sound: ReturnType<typeof revSound> | undefined

        function rpm(time: number, changed = false) {
            if (counter.down && !sound && effects.buffer) {
                sound = revSound(context,bus,level,effects.buffer,counter,since)
            }
            if (sound && counter.settled(time-since)) {
                sound.stop(time)
                sound = undefined
                level.gain.cancelScheduledValues(time)
                level.gain.setValueAtTime(.57,time)
            }
            sound?.schedule(time,changed)
            return counter.rpm(time-since)
        }
        function pedal(down: boolean, manual: boolean) {
            if (down === counter.down) return
            const time = context.currentTime
            if (counter.press(down,time-since) && manual) sound?.backfire(time)
            rpm(time,true)
        }
        function stop(temporarily: boolean) {
            const time = context.currentTime
            const end = time+(temporarily ? .025 : .175)
            offset = temporarily ? playhead(time-since) : 0
            const gain = bus.gain.value
            bus.gain.cancelScheduledValues(time)
            bus.gain.setValueAtTime(gain,time)
            bus.gain.linearRampToValueAtTime(0,end)
            source.stop(end)
            sound?.stop(end)
        }
        return { pedal,rpm,stop }
    }

    function stop(temporarily: boolean) {
        held = false
        if (!temporarily) offset = 0
        voice?.stop(temporarily)
        voice = undefined
    }

    function throttle(down: boolean, manual = true) {
        held = down
        voice?.pedal(down,manual)
    }

    function update(seated: boolean,nearby: boolean) {
        if (!seated && (voice || offset || held)) stop(false)
        if (document.hidden) return 0
        if (seated || nearby) {
            if (!idle.buffer) void idle.prepare()
            if (!effects.buffer) void effects.prepare()
        }
        if (!seated || !idle.buffer || context.state !== 'running') return 0
        if (!voice) {
            voice = start(context.currentTime,idle.buffer)
            if (held) voice.pedal(true,false)
        }
        return voice.rpm(context.currentTime)
    }
    return { update, throttle, suspend: () => stop(true) }
}
