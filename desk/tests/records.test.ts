import { expect, test } from 'bun:test'
import { records } from '../dev/src/club/records'

// Model the media events independently of the animation clock. A real
// element also starts at zero whenever its source changes.
function fixture(first = 0) {
    const starts: [string,number][] = []
    let src = ''
    const player = {
        dataset: {} as DOMStringMap, paused: true, currentTime: 0,
        set src(value: string) { src = value; this.currentTime = 0 },
        get src() { return src },
        onended() {}, onplaying() {}, onerror() {},
        async play() {
            this.paused = false
            starts.push([this.dataset.record!, this.currentTime])
            this.onplaying()
        },
        pause() { this.paused = true },
        finish() { this.pause(); this.onended() },
    }
    const playlist = records(player as unknown as HTMLAudioElement, () => {}, first)
    return { player, playlist, starts }
}

test('the mix and the excerpt finish before the next record starts at zero', () => {
    const { player, playlist, starts } = fixture()
    expect(player.src.endsWith('/berghain.mp3')).toBeTrue()
    playlist.play()
    for (const t of [60,120,180,240,480,525.75]) {
        player.currentTime = t
        playlist.play()
        expect(player.currentTime).toBe(t)
        expect(player.dataset.record).toBe('club')
    }
    player.finish()
    expect(player.src.endsWith('/sphinx.mp3')).toBeTrue()
    player.currentTime = 54.2
    expect(starts).toEqual([['club',0],['sphinx',0]])
    player.finish()
    expect(starts).toEqual([['club',0],['sphinx',0],['club',0]])
})

test('resuming a tab continues the current song, including when Sphinx opens', () => {
    const { player, playlist, starts } = fixture(1)
    playlist.play()
    player.currentTime = 29
    playlist.pause()
    playlist.play()
    expect(starts).toEqual([['sphinx',0],['sphinx',29]])
    playlist.pause()
    player.finish()
    expect(player.paused).toBeTrue()
    playlist.play()
    expect(starts.at(-1)).toEqual(['club',0])
})

test('unavailable media can fall through once without a retry loop', () => {
    const { player, playlist } = fixture()
    player.onerror()
    expect(playlist.index).toBe(1)
    player.onerror()
    expect(playlist.index).toBe(1)
})
