import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { records } from '../dev/src/club/records'

test('the bundled Sphinx is the complete stereo recording', () => {
    const mp3 = readFileSync(new URL('../dev/src/club/assets/sphinx.mp3', import.meta.url))
    // This 44.1 kHz MPEG-1 file carries a frame count and byte count in its Info header.
    expect(mp3.toString('ascii',36,40)).toBe('Info')
    expect(mp3.readUInt32BE(48)).toBe(mp3.length)
    expect(mp3.readUInt32BE(44) * 1152 / 44100).toBeWithin(398,399)
})

// Model WebKit's failure to rewind a spent decoder on play().
function fixture(first?: number) {
    const starts: [string,number][] = []
    function element() {
        let src = ''
        return {
            dataset: {} as DOMStringMap, paused: true, ended: false, currentTime: 0, loads: 0, rewinds: 0,
            set src(value: string) {
                src = value
                this.ended = false
                this.currentTime = 0
                this.loads++
            },
            get src() { return src },
            load() {
                this.ended = false
                this.currentTime = 0
                this.rewinds++
            },
            onloadedmetadata: null as null | (() => void),
            ontimeupdate() {},
            onended() {}, onplaying() {}, onerror() {},
            async play() {
                this.onloadedmetadata?.()
                this.ended = this.paused = false
                starts.push([this.dataset.record!, this.currentTime])
                this.onplaying()
            },
            pause() { this.paused = true },
            finish(t = this.dataset.record === 'sphinx' ? 398.764 : 525.769) {
                this.pause()
                this.currentTime = t
                this.ended = true
                this.onended()
            },
        }
    }
    const a = element(), b = element()
    const playlist = records([a,b] as unknown as [HTMLAudioElement,HTMLAudioElement], () => {}, first)
    return { a,b,playlist,starts }
}

test('each fresh visit opens with Sphinx, then rotates through the resident set', () => {
    for (let i=0;i<2;i++) {
        const { a,b,playlist,starts } = fixture()
        expect(a.src).toBe('')
        expect(b.src.endsWith('/sphinx.mp3')).toBeTrue()
        playlist.play()
        b.finish()
        a.finish()
        expect(starts).toEqual([['sphinx',0],['club',0],['sphinx',0]])
    }
})

test('both full tracks finish before each handoff and keep their own decoders', () => {
    const { a,b,playlist,starts } = fixture(0)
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
    for (const t of [54.336,162,216,360,398.5]) {
        b.currentTime = t
        playlist.play()
        expect(playlist.current).toBe(b as unknown as HTMLAudioElement)
        expect(b.currentTime).toBe(t)
    }
    a.onerror()
    a.onended()
    expect(starts).toEqual([['club',0],['sphinx',0]])
    b.finish()
    expect(starts).toEqual([['club',0],['sphinx',0],['club',0]])
    expect(a.loads).toBe(1)
    expect(b.loads).toBe(1)
    expect([a.rewinds,b.rewinds]).toEqual([1,0])
    a.finish()
    expect(starts.at(-1)).toEqual(['sphinx',0])
    expect([a.rewinds,b.rewinds]).toEqual([1,1])
})

test('a stream that ends at the old 54-second cut resumes Sphinx, without skipping', () => {
    const { a,b,playlist,starts } = fixture(1)
    playlist.play()
    b.finish(54.336)
    expect(starts).toEqual([['sphinx',0],['sphinx',54.336]])
    expect(a.loads).toBe(0)
    b.finish()
    expect(starts.at(-1)).toEqual(['club',0])
})

test('a media error after playback resumes the same deck even if the decoder resets its clock', () => {
    for (const side of [0,1]) {
        const { a,b,playlist,starts } = fixture(side)
        const deck = side ? b : a
        playlist.play()
        deck.currentTime = 70.25
        deck.ontimeupdate()
        deck.currentTime = 0
        deck.onerror()
        expect(playlist.index).toBe(side)
        expect(deck.currentTime).toBe(70.25)
        // A persistent failure cannot cause an automatic retry loop.
        deck.onerror()
        expect(starts).toHaveLength(2)
        playlist.play()
        expect(starts.at(-1)).toEqual([deck.dataset.record!,70.25])
        deck.currentTime = 84
        playlist.pause()
        deck.onerror()
        expect(deck.paused).toBeTrue()
        expect(playlist.index).toBe(side)
        playlist.play()
        expect(starts.at(-1)).toEqual([deck.dataset.record!,84])
    }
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
    const { a,b,playlist } = fixture(0)
    a.onerror()
    expect(playlist.index).toBe(1)
    b.onerror()
    expect(playlist.index).toBe(1)
})

test('a requested cut can take the last bars without a third deck coming up', () => {
    const { a,b,playlist,starts } = fixture(0)
    playlist.play()
    playlist.holdNext(true)
    a.finish()
    playlist.play()
    expect(b.loads).toBe(0)
    playlist.pause()
    playlist.next()
    expect(starts).toEqual([['club',0],['sphinx',0]])
    b.finish()
    expect(starts.at(-1)).toEqual(['club',0])
    // Losing the requested record releases a side waiting at its end.
    playlist.holdNext(true)
    a.finish()
    playlist.holdNext(false)
    expect(starts.at(-1)).toEqual(['sphinx',0])
})
