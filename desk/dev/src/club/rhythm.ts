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
