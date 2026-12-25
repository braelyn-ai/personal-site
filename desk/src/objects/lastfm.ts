export interface IpodText {
    header: string
    track: string
    artist: string
}

const unavailable = { header: 'Last.fm', track: 'Feed unavailable', artist: 'Retrying…' }
const empty = { header: 'Last.fm', track: 'No recent tracks', artist: '' }

// Warm the small screen once, then only refresh while someone is reading it.
// The scene's clock is in seconds. A slow response must never queue a second
// request or let an old title overwrite a newer one.
export class LastFm {
    private next = 0
    private last?: IpodText
    private lastAt = 0

    constructor(private readonly endpoint: string) {}

    refresh(time: number, focused: boolean): Promise<IpodText> | undefined {
        if (time < this.next || (!focused && this.next > 0)) return
        this.next = Infinity
        return this.read(time)
    }

    private async read(time: number): Promise<IpodText> {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 8000)
        let interval = 20
        try {
            const response = await fetch(this.endpoint, { signal: controller.signal, cache: 'no-store' })
            if (response.status === 404 || response.status === 403) {
                this.last = undefined
                return response.status === 404 ? empty : unavailable
            }
            if (!response.ok) throw new Error('Last.fm unavailable')
            const data = await response.json()
            const track = typeof data?.track === 'string' && data.track.trim()
            const artist = typeof data?.artist === 'string' && data.artist.trim()
            if (!track || !artist) throw new Error('Missing Last.fm track')
            this.lastAt = time
            this.last = {
                header: data.now_playing === true ? 'braelyn is listening to' : 'braelyn last played',
                track, artist,
            }
            return this.last
        } catch {
            // A dropped connection says nothing about what is playing now.
            interval = 10
            if (this.last && time - this.lastAt < 300) return { ...this.last, header: 'last known track' }
            return unavailable
        } finally {
            clearTimeout(timeout)
            this.next = time + interval
        }
    }
}
