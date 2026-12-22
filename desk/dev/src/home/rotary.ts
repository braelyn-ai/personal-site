import track from '../club/assets/rotary.mp3?url'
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

export function rotary(context: AudioContext, output: AudioNode) {
    let buffer: AudioBuffer | undefined
    let pending = false, retry = 0, offset = 0
    let voice: { source: AudioBufferSourceNode, level: GainNode, start: number } | undefined

    async function prepare() {
        pending = true
        try {
            const response = await fetch(track)
            if (!response.ok) throw new Error('HTTP '+response.status)
            buffer = await context.decodeAudioData(await response.arrayBuffer())
        } catch (error) {
            retry = performance.now()+15000
            console.warn('RX-7 idle unavailable', error)
        } finally {
            pending = false
        }
    }

    function stop(temporarily: boolean) {
        const now = context.currentTime
        if (!temporarily) offset = 0
        if (!voice) return
        const { level,source,start } = voice
        voice = undefined
        if (temporarily) offset = playhead(now-start)
        const release = temporarily ? .025 : .175
        level.gain.cancelScheduledValues(now)
        level.gain.setValueAtTime(level.gain.value,now)
        level.gain.linearRampToValueAtTime(0,now+release)
        source.stop(now+release)
    }

    function update(seated: boolean,nearby: boolean) {
        if (!seated && (voice || offset)) stop(false)
        if (document.hidden) return 0
        if (!buffer) {
            if ((seated || nearby) && !pending && performance.now()>=retry) void prepare()
            return 0
        }
        if (!seated || context.state !== 'running') return 0
        const now = context.currentTime
        if (!voice) {
            const source = context.createBufferSource(), level = context.createGain()
            source.buffer = buffer
            source.loopStart = meter.start
            source.loopEnd = meter.end
            source.loop = true
            level.gain.setValueAtTime(0,now)
            level.gain.linearRampToValueAtTime(.57,now+.017)
            source.connect(level).connect(output)
            source.onended = () => {
                source.disconnect()
                level.disconnect()
            }
            source.start(now,offset)
            voice = { source,level,start: now-offset }
        }
        return tach(now-voice.start)
    }
    return { update, suspend: () => stop(true) }
}
