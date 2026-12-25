import { expect, test } from 'bun:test'
import { Vector4 } from 'three'
import { Handoff, leadIn, locked, park } from '../dev/src/club/handoff'
import { boothMeters, LevelMeter } from '../dev/src/club/meters'
import { TempleQuest } from '../dev/src/club/templeQuest'
import { Transport } from '../dev/src/club/transport'

function press(record: string) {
    return { dataset: { record }, currentTime: 0, duration: 400, playbackRate: 1,
        readyState: 4, paused: false, seeking: false } as unknown as HTMLAudioElement
}

function setup() {
    const booth = new Transport()
    const q = new TempleQuest()
    const action = new Handoff()
    function step(track: HTMLAudioElement, seconds = 1/60, still = false) {
        for (let i=0;i<Math.round(60*seconds);i++) {
            action.update(q,1/60,still)
            booth.update(track,q,action,1/60,still)
        }
    }
    return { booth, q, action, step }
}

test('the idle deck stays parked and a recovering decoder never drags the needle backwards', () => {
    const { booth, q, step } = setup()
    const [left,right] = booth.decks
    const a = press('sphinx')
    a.currentTime = 200
    step(a,1)
    expect(left.title).toBe('sphinx')
    expect(left.yaw).toBeCloseTo((leadIn+locked)/2,6)
    expect(right.yaw).toBe(park)
    expect(left.angle).toBeGreaterThan(3)
    expect(right.angle).toBe(0)
    const start = left.angle
    q.request()
    q.pickUp()
    step(a)
    expect(left.angle-start).toBeCloseTo(Math.PI/54,6)
    expect(right.title).toBeUndefined()
    a.currentTime = 0
    a.duration = NaN
    a.paused = true
    step(a,1)
    const stopped = left.angle
    step(a,1)
    expect(left.angle).toBe(stopped)
    expect(left.yaw).toBeCloseTo((leadIn+locked)/2,6)
    a.duration = 400
    a.currentTime = 215
    a.paused = false
    step(a)
    expect(left.angle-stopped).toBeWithin(0,.01)
    expect(left.yaw).toBeLessThan((leadIn+locked)/2)
    expect(booth.fader).toBeCloseTo(-.46,6)
})

for (const name of ['sphinx','club']) {
    test('Temple takes the free side against '+name+' and brakes before that side is reused', () => {
        const { booth, q, action, step } = setup()
        const side = Number(name==='sphinx')
        const deck = booth.decks[side], other = booth.decks[1-side]
        const a = press(name), b = press(name==='club' ? 'sphinx' : 'club'), temple = press('temple')
        step(a,1)
        q.pickUp()
        step(a,.1)
        expect(other.title).toBe(name)
        expect(deck.title).toBeUndefined()
        expect(other.yaw).toBeCloseTo(leadIn,6)
        q.give(a.dataset.record)
        q.elapsed = 2.8
        step(a,1)
        expect(deck.side).toBe(q.side)
        expect(deck.title).toBe('temple')
        expect(deck.yaw).toBe(park)
        expect(deck.angle).toBe(0)
        q.elapsed = 5.6
        step(a)
        expect(deck.lift).toBeGreaterThan(.05)
        expect(deck.angle).toBeGreaterThan(0)
        q.elapsed = 9
        q.mix(.5)
        step(temple)
        expect(booth.fader).toBeCloseTo(0)
        expect(other.title).toBe(name)
        q.mix(1)
        q.groove = .6
        a.paused = true
        step(temple,2)
        expect(deck.angle).toBe(action.spin)
        expect(booth.fader).toBe(.46*q.side)
        expect(other.yaw).toBe(park)
        const stopped = other.angle
        step(temple,.5)
        expect(other.angle).toBe(stopped)
        q.groove = .999
        step(temple,1.3)
        expect(other.title).toBe(b.dataset.record)
        expect(other.yaw).toBeCloseTo(leadIn,6)
        q.platterRate = 0
        q.groove = 1
        step(b,2)
        expect(deck.title).toBe('temple')
        expect(deck.yaw).toBe(park)
        const angle = deck.angle
        step(b,.5)
        expect(deck.angle).toBe(angle)
        expect(booth.fader).toBeCloseTo(-.46*q.side,6)
        expect(other.title).toBe(b.dataset.record)
        b.currentTime = 399
        step(b,1.2)
        expect(deck.title).toBe(name)
        expect(deck.yaw).toBeCloseTo(leadIn,6)
        a.paused = false
        step(a,1.3)
        expect(booth.fader).toBeCloseTo(.46*q.side,5)
        expect(other.yaw).toBe(park)
    })
}

test('changing sides, reduced motion and a guest retry keep disc and controls together', () => {
    const { booth, q, step } = setup()
    const [left,right] = booth.decks
    const a = press('sphinx'), b = press('club')
    a.currentTime = 399
    step(a,1.3)
    expect(left.yaw).toBeCloseTo(locked,2)
    expect(right.yaw).toBeCloseTo(leadIn,6)
    const sideB = right.angle
    step(b,1,true)
    expect(left.yaw).toBe(park)
    expect(right.angle).toBe(sideB)
    q.pickUp()
    q.give(b.dataset.record)
    q.elapsed = 8
    q.mix(.2)
    step(b,.2,true)
    expect(left.title).toBe('temple')
    expect(left.angle).toBe(0)
    q.retry()
    step(b,.6)
    expect(left.title).toBeUndefined()
    expect(left.yaw).toBe(park)
    expect(right.title).toBe('club')
    expect(right.angle).not.toBe(sideB)
})

test('Xone meters have independent channels, decay on silence and do not route audio to the output', () => {
    const input = [.5,.08]
    const reads: number[] = []
    const split = { connect(node: { channel: number }, i: number) { node.channel = i } }
    const bus = {
        connect(node: unknown) { expect(node).toBe(split) },
        context: {
            createChannelSplitter(count: number) { expect(count).toBe(2); return split },
            createAnalyser: () => ({ channel: -1, getFloatTimeDomainData(data: Float32Array) {
                reads.push(this.channel)
                data.fill(input[this.channel])
            } }),
        },
    }
    const read = boothMeters(bus as unknown as GainNode)
    const m = new Vector4()
    read(m,.1)
    expect(reads).toEqual([0,1])
    expect(m.x).toBeGreaterThan(m.y)
    expect(m.y).toBeGreaterThan(0)
    const peak = m.z
    input.fill(0)
    read(m,.1)
    expect(m.z).toBe(peak)
    expect(m.x).toBeLessThan(peak)
    for (let i=0;i<16;i++) read(m,.1)
    expect(m.length()).toBeLessThan(.001)
})

test('short peak hold has the same duration across refresh rates', () => {
    const samples = new Float32Array(512)
    const peak = (hz: number) => {
        const meter = new LevelMeter()
        meter.update(samples.fill(.4),.15)
        samples.fill(0)
        for(let i=0;i<hz/2;i++) meter.update(samples,1/hz)
        return meter.peak
    }
    expect(peak(144)).toBeCloseTo(peak(30),5)
})
