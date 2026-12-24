// The beat clock drives the room. Track lengths come from the media player.
export const secondsPerBeat = 60 / 128
export const sphinx = { period: 60 / 142, lead: .002 }
export const temple = { period: 60 / 139, lead: .004 }
export const periodOf = (record?: HTMLAudioElement) =>
    record?.dataset?.record === 'temple' ? temple.period : record?.dataset?.record === 'sphinx' ? sphinx.period : secondsPerBeat

export function beatClock(record: HTMLAudioElement | undefined, now: number) {
    if (!record || record.paused || record.readyState < 2) return (now % 3600) / secondsPerBeat
    const lead = record.dataset?.record === 'temple' ? temple.lead : record.dataset?.record === 'sphinx' ? sphinx.lead : 0
    return Math.max(0, record.currentTime-lead) / periodOf(record)
}

// Only the room uses this clock. The crossfader and stylus must always
// follow decoded audio. A media element can report "playing" indefinitely
// with a frozen playhead, even at HAVE_CURRENT_DATA.
export function danceClock() {
    let source: HTMLAudioElement | undefined
    let time = -1, sample = -1, beat = 0
    return (record: HTMLAudioElement | undefined, now: number) => {
        const delta = now-time
        const playing = record && !record.paused && !record.seeking && record.readyState >= 2 &&
            Number.isFinite(record.currentTime)
        const current = playing ? beatClock(record,now) : -1
        if (record !== source || time < 0 || delta < 0 || delta > 2) {
            source = record
            beat = playing ? current : (now%3600)/periodOf(record)
        } else {
            const step = delta*(record?.playbackRate || 1)/periodOf(record)
            beat += step
            if (playing && current !== sample) {
                // Glide back onto the kick after a short hitch. Re-anchor
                // on a large seek so the dance phrases match the track.
                const error = current-beat
                beat = Math.abs(error) > 4 ? current :
                    beat + Math.max(-step*.35,Math.min(step*.35,error))
            }
        }
        time = now
        sample = current
        return beat
    }
}
