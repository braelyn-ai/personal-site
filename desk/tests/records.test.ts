import { expect, test } from 'bun:test'
import { records } from '../dev/src/club/records'

// ended is delivered after the last sample. An ended HTML element
// rewinds automatically on play(), without needing a new src.
function fixture(first = 0) {
    const starts: [string,number][] = []
    function element() {
        let src = ''
        return {
            dataset: {} as DOMStringMap, paused: true, ended: false, currentTime: 0, loads: 0,
            set src(value: string) { src = value; this.currentTime = 0; this.loads++ },
            get src() { return src },
            onended() {}, onplaying() {}, onerror() {},
            async play() {
                if (this.ended) this.currentTime = 0
                this.ended = this.paused = false
                starts.push([this.dataset.record!, this.currentTime])
                this.onplaying()
            },
            pause() { this.paused = true },
            finish() { this.pause(); this.ended = true; this.onended() },
        }
    }
    const a = element(), b = element()
    const playlist = records([a,b] as unknown as [HTMLAudioElement,HTMLAudioElement], () => {}, first)
    return { a,b,playlist,starts }
}

test('the mix and excerpt finish before each handoff and keep their own decoders', () => {
    const { a,b,playlist,starts } = fixture()
    expect(a.src.endsWith('/berghain.mp3')).toBeTrue()
    expect(b.src).toBe('')
    playlist.play()
    for (const t of [60,120,180,240,480,525.75]) {
        a.currentTime = t
        playlist.play()
        expect(a.currentTime).toBe(t)
        expect(a.dataset.record).toBe('club')
    }
    a.finish()
    expect(b.src.endsWith('/sphinx.mp3')).toBeTrue()
    b.currentTime = 54.2
    a.onerror()
    a.onended()
    expect(starts).toEqual([['club',0],['sphinx',0]])
    b.finish()
    expect(starts).toEqual([['club',0],['sphinx',0],['club',0]])
    expect(a.loads).toBe(1)
    expect(b.loads).toBe(1)
})

test('resuming a tab continues the current song, including when Sphinx opens', () => {
    const { a,b,playlist,starts } = fixture(1)
    playlist.play()
    b.currentTime = 29
    playlist.pause()
    playlist.play()
    expect(starts).toEqual([['sphinx',0],['sphinx',29]])
    playlist.pause()
    b.finish()
    expect(a.paused).toBeTrue()
    playlist.play()
    expect(starts.at(-1)).toEqual(['club',0])
})

test('unavailable media can fall through once without a retry loop', () => {
    const { a,b,playlist } = fixture()
    a.onerror()
    expect(playlist.index).toBe(1)
    b.onerror()
    expect(playlist.index).toBe(1)
})
