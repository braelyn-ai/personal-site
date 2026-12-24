import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { Handoff, armPivot, deckX, radius } from '../dev/src/club/handoff'
import { choreographer, crowdLayout } from '../dev/src/club/choreography'
import { beatClock, periodOf, temple } from '../dev/src/club/rhythm'
import { atBooth, TempleQuest, needleDown } from '../dev/src/club/templeQuest'
import { faders } from '../dev/src/club/guestMix'

test('the 320 kbps Temple pressing is intact and the beat clock follows its own decoder', () => {
    const mp3 = readFileSync(new URL('../dev/src/club/assets/temple.mp3', import.meta.url))
    const info = mp3.indexOf('Info')
    expect(info).toBeGreaterThan(35)
    expect(mp3.readUInt32BE(info+12)).toBe(mp3.length-(info-36))
    const duration = mp3.readUInt32BE(info+8)*1152/44100
    expect(duration).toBeWithin(336.25,336.75)
    expect(mp3.length*.008/duration).toBeCloseTo(320,0)
    const deck = { dataset:{record:'temple'}, currentTime:temple.lead+64*60/139, readyState:4 } as HTMLAudioElement
    expect(periodOf(deck)).toBe(60/139)
    expect(beatClock(deck,0)).toBeCloseTo(64)
})

test('one request per visit, reachable across the booth but never from the WC or the balcony', () => {
    const q = new TempleQuest()
    const actions:string[] = []
    q.prepare = () => actions.push('preload')
    q.cue = () => actions.push('cue')
    expect(atBooth(-11,91)).toBeTrue()
    expect(atBooth(0,84)).toBeTrue()
    expect(atBooth(0,132)).toBeFalse()
    expect(atBooth(0,30)).toBeFalse()
    expect(atBooth(20,91)).toBeFalse()
    expect(q.give()).toBeFalse()
    expect(q.pickUp()).toBeTrue()
    expect(q.pickUp()).toBeFalse()
    q.mix(1)
    expect(q.carrying).toBeTrue()
    expect(q.give()).toBeTrue()
    expect(q.give()).toBeFalse()
    q.update(30,false,false)
    q.update(30.1,false,false)
    q.update(30.13,false,true)
    q.update(999,false,false)
    expect(q.elapsed).toBeCloseTo(.1)
    q.mix(.25)
    q.mix(.02)
    expect(q.blend).toBe(.25)
    q.retry()
    expect(q.carrying).toBeTrue()
    expect(q.elapsed).toBe(-1)
    expect(q.blend).toBe(0)
    q.give()
    q.update(1000,true,false)
    expect(q.elapsed).toBeGreaterThan(needleDown)
    q.mix(1)
    q.retry()
    expect(q.progress).toBe('done')
    expect(q.pickUp()).toBeFalse()
    expect(actions).toEqual(['preload','cue','cue'])
    expect(new TempleQuest().available).toBeTrue()
})

test('the fingers track the rim, the disc clears the console and the raised stylus lands in the lead-in', () => {
    const q = new TempleQuest()
    const action = new Handoff()
    const palette = choreographer(1,action)
    const dj = crowdLayout().find(p => p.role==='dj')!
    const finger = (s:number) => {
        const d = palette.data, k = (s===-1?8:14)*12
        const part = (at:number) => d[at]*s*1.79+d[at+1]*5.73+d[at+2]*.46+d[at+3]
        return new Vector3(action.slide-part(k),-23.66+part(k+4)*dj.size,dj.z-part(k+8))
    }
    const tip = () => new Vector3(-132.6,-25.2,182.6).multiplyScalar(.0155)
        .applyAxisAngle(new Vector3(1,0,0),-action.armLift)
        .applyAxisAngle(new Vector3(0,1,0),action.armYaw).add(armPivot)
    q.pickUp()
    action.update(q,0,false)
    expect(action.showing).toBeFalse()
    expect(Math.hypot(tip().x-deckX,tip().z-100.3)).toBeGreaterThan(radius)
    q.give()
    let maxMiss = 0, nearest = Infinity
    for (let frame=0;frame<=60*16;frame++) {
        const t = frame/60
        q.elapsed = t
        if (t>7.5) q.mix((t-7.5)/7)
        action.update(q,1/60,false)
        palette.pose(0,dj,2.13*t)
        const {center} = action
        if (t>1.45 && t<3.96) for (const s of [-1,1]) {
            const edge = center.clone()
            edge.x -= s*radius
            maxMiss = Math.max(maxMiss,finger(s).distanceTo(edge))
        }
        if (t>1 && t<3.2) nearest = Math.min(nearest,center.y-radius*Math.abs(Math.sin(action.tilt)))
        if (t>5.1 && t<5.8) expect(tip().y).toBeGreaterThan(center.y+.14)
        if (t>=3.29) {
            expect(center.x).toBeCloseTo(deckX,6)
            expect(center.z).toBeCloseTo(100.3,6)
        }
        if (t>=needleDown) {
            expect(tip().y).toBeCloseTo(center.y+.017,2)
            expect(Math.hypot(tip().x-deckX,tip().z-100.3)/.0155).toBeWithin(141,147)
        }
        if (t>=7.6 && t<13.4) {
            expect(finger(-1).x).toBeCloseTo(.279+action.fader,1)
        }
    }
    expect(maxMiss).toBeLessThan(.35)
    expect(nearest).toBeGreaterThan(-14.78)
    expect(action.slide).toBeCloseTo(0)
    expect(action.weight).toBe(0)
    expect(action.fader).toBe(.46)
    const end = action.spin
    action.update(q,.12,false)
    expect(action.spin).not.toBe(end)
    const still = action.spin
    action.update(q,.12,true)
    expect(action.spin).toBe(still)
})

test('the needle tracks the music and the platter brakes in place after the last groove', () => {
    const q = new TempleQuest()
    q.pickUp()
    q.give()
    q.elapsed = 20
    q.mix(1)
    const deck = new Handoff()
    let last = 150
    for (let frame=0;frame<=600;frame++) {
        q.groove = frame/600
        q.platterRate = frame < 60 ? 128/139 : 1
        const before = deck.spin
        deck.update(q,1/30,false)
        const delta = (deck.spin-before+2*Math.PI)%(2*Math.PI)
        expect(delta).toBeCloseTo(Math.PI*10/9*q.platterRate/30,6)
        const tip = new Vector3(-132.6,-25.2,182.6).multiplyScalar(.0155)
            .applyAxisAngle(new Vector3(0,1,0),deck.armYaw).add(armPivot)
        const distance = Math.hypot(tip.x-deckX,tip.z-100.3)/.0155
        expect(distance).toBeLessThan(last)
        last = distance
    }
    expect(last).toBeWithin(65.9,66.1)
    q.platterRate = 0
    let speed = .06
    for (let frame=0;frame<60;frame++) {
        const before = deck.spin
        deck.update(q,1/60,false)
        const delta = (deck.spin-before+2*Math.PI)%(2*Math.PI)
        expect(delta).toBeLessThanOrEqual(speed)
        speed = delta
    }
    expect(speed).toBe(0)
    expect(deck.spin).toBeGreaterThan(0)
    expect(deck.fader).toBe(-.46)
})

test('only one full bass line at a time, with a continuous fade in both channels', () => {
    let a=1,b=0
    for (let i=0;i<=160;i++) {
        const f = faders(i/160)
        expect(f.out).toBeLessThanOrEqual(a)
        expect(f.incoming).toBeGreaterThanOrEqual(b)
        expect(a-f.out).toBeLessThan(.02)
        expect(f.incoming-b).toBeLessThan(.02)
        expect(Math.min(f.oldBass,f.newBass)).toBe(-24)
        a=f.out
        b=f.incoming
    }
    expect(a).toBeCloseTo(0,6)
    expect(b).toBeCloseTo(.56)
})
