// The original record starts two minutes in, exactly on beat 256.
// Am Wriezener Bahnhof's "Sphinx" excerpt is 32 bars with a short lead-in.
export const secondsPerBeat = 60 / 128
export const sphinx = { period: 60 / 142, lead: .102, beats: 128 }
export const periodOf = (record?: HTMLAudioElement) =>
    record?.dataset?.record === 'sphinx' ? sphinx.period : secondsPerBeat

export function beatClock(record: HTMLAudioElement | undefined, now: number) {
    if (!record || record.paused || record.readyState < 2) return (now % 3600) / secondsPerBeat
    const lead = record.dataset?.record === 'sphinx' ? sphinx.lead : 0
    return Math.max(0, record.currentTime-lead) / periodOf(record)
}
