// The kick in berghain.mp3 repeats every 468.75 ms. The two-minute
// chapter start lands exactly on beat 256.
export const secondsPerBeat = 60 / 128

export function beatClock(record: HTMLAudioElement | undefined, now: number) {
    const playing = record && !record.paused && record.readyState >= 2
    return (playing ? record.currentTime : now % 3600) / secondsPerBeat
}
