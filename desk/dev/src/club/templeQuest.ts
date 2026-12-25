import { MathUtils } from 'three'

export const templeTitle = 'Temple · Ø [Phase] Remix'
export const needleDown = 6.1
export const mixBeats = 16

export function atBooth(x: number, z: number) {
    // Stay on the floor side of the stacks, including the two ends of the booth.
    return z <= 95 && z >= 83 && Math.abs(x) < 14 && Math.hypot(x,100.3-z) < 18
}

type Stage = 'shelf' | 'search' | 'deliver' | 'cue' | 'mix' | 'done'

// The same clock drives his wrists, the disc and the tonearm. Once the
// needle is down, the *playing* media element drives the mix and fader.
export class TempleQuest {
    private stage: Stage = 'shelf'
    private since = -1
    elapsed = -1
    loading = false
    blend = 0
    // The objective ends at the crossfade. The stylus keeps tracking
    // the incoming record until the decoder reaches its actual end.
    groove = 0
    platterRate = 1
    // From behind the mixer. Sphinx opens on the left, the club cut
    // on the right. Latch the free deck for the whole handoff.
    side: -1 | 1 = 1
    notify?: (message: string) => void
    prepare?: () => void
    cue?: () => void
    onRetry?: () => void

    get progress() { return this.stage }
    get available() { return this.stage === 'shelf' || this.stage === 'search' }
    get carrying() { return this.stage === 'deliver' }
    get performing() { return this.stage === 'cue' || this.stage === 'mix' }

    // Visiting the DJ gives a lead. Leave the sleeve in the warehouse
    // and wait for an actual pickup before loading the guest record.
    request() {
        if (this.stage !== 'shelf') return false
        this.stage = 'search'
        this.notify?.('new quest! bring the DJ new vinyl')
        return true
    }

    pickUp() {
        if (!this.available) return false
        const requested = this.stage === 'search'
        this.stage = 'deliver'
        this.notify?.(requested ? 'Temple collected · back to the DJ' : 'new quest! give Temple to the DJ')
        this.prepare?.()
        return true
    }

    give(playing?: string) {
        if (!this.carrying) return false
        this.side = playing === 'club' ? -1 : 1
        this.stage = 'cue'
        this.elapsed = 0
        this.cue?.()
        return true
    }

    update(now: number, reduced: boolean, hidden: boolean) {
        if (this.loading || this.elapsed < 0 || !this.performing && this.elapsed >= 20) return
        if (!hidden && this.since >= 0) this.elapsed += MathUtils.clamp(now-this.since,0,.24)
        if (reduced) this.elapsed = Math.max(needleDown+1.4,this.elapsed)
        this.since = hidden ? -1 : now
    }

    mix(fraction: number) {
        if (!this.performing) return
        this.blend = MathUtils.clamp(fraction,this.blend,1)
        this.stage = this.blend < 1 ? 'mix' : 'done'
        if (this.stage === 'done') this.notify?.('now playing · Len Faki — '+templeTitle)
    }

    retry(interrupted = false) {
        if (!this.performing && !(interrupted && this.stage === 'done')) return
        this.elapsed = this.since = -1
        this.blend = this.groove = 0
        this.platterRate = 1
        this.stage = 'deliver'
        this.onRetry?.()
        this.notify?.('Temple interrupted · tap the DJ to retry')
    }
}
