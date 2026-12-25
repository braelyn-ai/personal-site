import { afterEach, expect, spyOn, test } from 'bun:test'
import { LastFm } from '../src/objects/lastfm'

const url = 'https://api.example.test/api/lastfm/now-playing'
const track = { track: 'First track', artist: 'The Artist', now_playing: true }
const mockFetch = () => spyOn(globalThis, 'fetch')
let request: ReturnType<typeof mockFetch>
afterEach(() => request.mockRestore())

test('load once, refresh in close-up only and distinguish last played from live', async () => {
    request = mockFetch()
        .mockResolvedValueOnce(Response.json(track))
        .mockResolvedValueOnce(Response.json({ ...track, now_playing: false }))
        .mockResolvedValueOnce(Response.json({ ...track, track: 'Second track' }))
    const ipod = new LastFm(url)
    const loading = ipod.refresh(0, false)
    expect(ipod.refresh(1, true)).toBeUndefined()
    expect(await loading).toEqual({ track: track.track, artist: track.artist, header: 'braelyn is listening to' })
    expect(ipod.refresh(19, true)).toBeUndefined()
    expect(ipod.refresh(101, false)).toBeUndefined()
    expect((await ipod.refresh(102, true))?.header).toBe('braelyn last played')
    expect((await ipod.refresh(122, true))?.track).toBe('Second track')
    expect(request).toHaveBeenCalledTimes(3)
    expect(request.mock.calls[0][0]).toBe(url)
})

test('temporary errors cannot freeze the display or keep a stale live label', async () => {
    request = mockFetch()
        .mockResolvedValueOnce(new Response(null, {status: 502}))
        .mockResolvedValueOnce(Response.json(track))
        .mockRejectedValueOnce(new TypeError('Network interrupted'))
        .mockResolvedValueOnce(Response.json({ artist: 'Missing title' }))
        .mockResolvedValueOnce(Response.json(track))
    const ipod = new LastFm(url)
    expect((await ipod.refresh(0, false))?.track).toBe('Feed unavailable')
    expect(ipod.refresh(9, true)).toBeUndefined()
    expect((await ipod.refresh(10, true))?.track).toBe(track.track)
    expect(await ipod.refresh(30, true)).toEqual({
        track: track.track, artist: track.artist, header: 'last known track',
    })
    expect((await ipod.refresh(311, true))?.track).toBe('Feed unavailable')
    expect((await ipod.refresh(321, true))?.header).toBe('braelyn is listening to')
})

test('empty listening history clears the previous track even across a later outage', async () => {
    request = mockFetch()
        .mockResolvedValueOnce(Response.json(track))
        .mockResolvedValueOnce(new Response(null, { status: 404 }))
        .mockResolvedValueOnce(new Response('invalid'))
    const ipod = new LastFm(url)
    await ipod.refresh(0, false)
    expect((await ipod.refresh(20, true))?.track).toBe('No recent tracks')
    expect((await ipod.refresh(40, true))?.track).toBe('Feed unavailable')
})
