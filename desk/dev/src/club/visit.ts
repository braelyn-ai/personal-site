import type { ActionId, EggId, Spot } from './places'

export type Device = 'desktop' | 'touch'
export interface Frame extends Spot { x: number, z: number }

const idleAfter = 60_000
const maxVisit = 86_400_000

function count(map: Record<string, number>, key: string, value = 1) {
    map[key] = Math.min(100_000, (map[key] ?? 0) + value)
}

// One object per loaded page, never per browser. The cell map stores totals,
// not a replay. Time and distance use the feet before dance sway and head bob.
export class Visit {
    private last: number
    private awake: number
    private previous?: Frame
    private visible = 0
    private active = 0
    private activeAtStand?: number
    private distance = 0
    private sequence = 0
    private zones: Record<string, number> = {}
    private actions: Record<string, number> = {}
    private moves: Record<string, number> = {}
    private eggs = new Set<EggId>()
    private cells = new Map<number, [number, number, number]>()

    constructor(private id: string, private device: Device, now: number) {
        this.last = now
        this.awake = now + idleAfter
    }

    get full() { return this.visible >= maxVisit }
    get activeTime() { return this.active }
    get visibleTime() { return this.visible }

    start(now: number, frame: Frame) {
        this.last = now
        this.previous = undefined
        this.awake = now + idleAfter
        this.sample(now, frame)
    }

    private activeInterval(elapsed: number) {
        return this.previous ? Math.max(0, Math.min(elapsed, this.awake - this.last)) : 0
    }

    // Charge elapsed time to the last observed position. Resume an idle
    // session only from the moment of input, never charging the idle gap.
    sample(now: number, frame: Frame, input = false) {
        if (this.full) return
        const elapsed = Math.min(maxVisit - this.visible, Math.max(0, now - this.last))
        this.visible += elapsed
        const time = this.activeInterval(elapsed)
        const prev = this.previous
        if (prev) {
            this.active += time
            this.zones[prev.zone] = (this.zones[prev.zone] ?? 0) + time
            const bin = this.cells.get(prev.cell)
            if (bin) bin[1] += time
        }
        let moving = false
        if (prev && prev.cell >= 0 && frame.cell >= 0) {
            const step = Math.hypot(frame.x - prev.x, frame.z - prev.z)
            // Exclude instant camera cuts and reduced-motion teleports.
            moving = step > .01 && step <= Math.min(8, .026 * elapsed + .5)
            if (moving) this.distance += Math.min(step * 12.5, time * .45)
        }
        if (input || moving) this.awake = now + idleAfter
        if (now < this.awake) {
            if (prev && prev.zone !== frame.zone) count(this.moves, prev.zone + '>' + frame.zone)
            if (frame.cell >= 0 && prev?.cell !== frame.cell) {
                const bin = this.cells.get(frame.cell)
                if (bin) bin[2] = Math.min(100_000, bin[2] + 1)
                else if (this.cells.size < 2400) this.cells.set(frame.cell, [frame.cell, 0, 1])
            }
            this.previous = frame
        } else {
            this.previous = undefined
        }
        this.last = now
    }

    action(id: ActionId, now = this.last) {
        // Stand can occur between samples. Store the active time at that
        // instant once, so sitting back down never restarts the timer.
        if (id === 'stand' && this.activeAtStand === undefined) {
            this.activeAtStand = this.active + this.activeInterval(now - this.last)
        }
        count(this.actions, id)
    }
    found(id: EggId) { this.eggs.add(id) }

    snapshot() {
        return {
            visit: this.id, device: this.device, sequence: ++this.sequence,
            visible_ms: this.visible, active_ms: this.active, walk_cm: Math.round(this.distance),
            after_stand_ms: this.activeAtStand === undefined ? undefined : Math.max(0, this.active - this.activeAtStand),
            zones: { ...this.zones }, actions: { ...this.actions }, moves: { ...this.moves },
            eggs: Array.from(this.eggs).sort(),
            cells: Array.from(this.cells.values(), bin => [...bin]).sort((a, b) => a[0] - b[0]),
        }
    }
}
