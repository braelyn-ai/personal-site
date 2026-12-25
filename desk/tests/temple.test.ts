import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { Handoff, armPivot, deckX, radius, separation } from '../dev/src/club/handoff'
import { choreographer, crowdLayout } from '../dev/src/club/choreography'
import { beatClock, periodOf, temple } from '../dev/src/club/rhythm'
import { atBooth, TempleQuest, needleDown } from '../dev/src/club/templeQuest'
import { fetchTemple, templeBytes } from '../dev/src/club/templeMedia'
import { faders } from '../dev/src/club/guestMix'

test('the 160 kbps Temple pressing is intact and the beat clock follows its own decoder', () => {
    const mp3 = readFileSync(new URL('../dev/src/club/assets/temple.mp3', import.meta.url))
    const info = mp3.indexOf('Info')
    expect(info).toBeGreaterThan(35)
    expect(mp3.readUInt32BE(info+12)).toBe(mp3.length-(info-36))
    const duration = mp3.readUInt32BE(info+8)*1152/44100
    expect(duration).toBeWithin(336.25,336.75)
    expect(mp3.length*.008/duration).toBeCloseTo(160,0)
    expect(mp3.length).toBe(templeBytes)
    const deck = { dataset:{record:'temple'}, currentTime:temple.lead+64*60/139, readyState:4 } as HTMLAudioElement
    expect(periodOf(deck)).toBe(60/139)
    expect(beatClock(deck,0)).toBeCloseTo(64)
})

test('a short response cannot reach the deck and is retried once without the cached copy', async () => {
    const attempts: (RequestCache|undefined)[] = []
    const media = readFileSync(new URL('../dev/src/club/assets/temple.mp3', import.meta.url))
    const cached = await fetchTemple(async (_,options) => {
        attempts.push(options?.cache)
        return new Response(attempts.length===1 ? media.subarray(0,512) : media)
    })
    expect(attempts).toEqual(['default','reload'])
    expect(cached.size).toBe(templeBytes)
    expect(cached.type).toBe('audio/mpeg')

    let count = 0
    await expect(fetchTemple(async () => {
        count++
        return new Response(null,{status:503})
    })).rejects.toThrow()
    expect(count).toBe(2)
})

test('viewing the DJ starts a search once and keeps Temple on the shelf until pickup', () => {
    const q = new TempleQuest()
    const messages: string[] = []
    let loads = 0
    q.notify = text => messages.push(text)
    q.prepare = () => loads++
    expect(q.request()).toBeTrue()
    expect(q.request()).toBeFalse()
    expect(q.progress).toBe('search')
    expect(q.available).toBeTrue()
    expect(q.carrying).toBeFalse()
    expect(q.give()).toBeFalse()
    expect(loads).toBe(0)
    expect(messages).toEqual(['new quest! bring the DJ new vinyl'])
    expect(q.pickUp()).toBeTrue()
    expect(q.available).toBeFalse()
    expect(q.request()).toBeFalse()
    expect(q.carrying).toBeTrue()
    expect(loads).toBe(1)
    expect(messages.filter(m=>m.startsWith('new quest!'))).toHaveLength(1)
    expect(q.give()).toBeTrue()
    expect(q.request()).toBeFalse()
    q.mix(1)
    expect(q.request()).toBeFalse()
    expect(q.progress).toBe('done')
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

for (const side of [-1,1]) test(`deck ${side}: the fingers track the rim, the disc clears the console and the raised stylus lands in the lead-in`, () => {
    const pin = deckX - (side<0 ? separation : 0)
    const pivot = armPivot.clone()
    pivot.x += pin-deckX
    const q = new TempleQuest()
    const action = new Handoff()
    const palette = choreographer(1,action)
    const dj = crowdLayout().find(p => p.role==='dj')!
    // Actual pads on the resident's mixer hand (scripts/club/hands.py).
    // Coordinates are measured across the palm, toward the thumb and
    // along the fingers from the wrist in the unposed mesh.
    const hand = (s:number,back:number,thumb:number,along:number) => {
        const d = palette.data, k = (s===-1?8:14)*12
        const part = (at:number) => d[at]*s*(2+back)+d[at+1]*(6.52-along)+d[at+2]*(.38+thumb)+d[at+3]
        return new Vector3(action.slide-part(k),-23.66+part(k+4)*dj.size,dj.z-part(k+8))
    }
    const index = (s:number) => hand(s,-.411,.519,1.301)
    const axis = new Vector3(1,0,0)
    const tip = () => new Vector3(-132.6,-25.2,182.6).multiplyScalar(.0155)
        .applyAxisAngle(new Vector3(1,0,0),-action.armLift)
        .applyAxisAngle(new Vector3(0,1,0),action.armYaw).add(pivot)
    q.pickUp()
    action.update(q,0,false)
    expect(action.showing).toBeFalse()
    expect(Math.hypot(tip().x-pin,tip().z-100.3)).toBeGreaterThan(radius)
    q.give(side < 0 ? 'club' : 'sphinx')
    let maxMiss = 0, nearest = Infinity
    for (let frame=0;frame<=60*16;frame++) {
        const t = frame/60
        q.elapsed = t
        if (t>7.5) q.mix((t-7.5)/7)
        action.update(q,1/60,false)
        palette.pose(0,dj,2.13*t)
        const {center} = action
        if (t>1.45 && t<3.96) for (const s of [-1,1]) {
            const local = (back:number,u:number,v:number) =>
                hand(s,back,u,v).sub(center).applyAxisAngle(axis,-action.tilt)
            const thumb = local(-.507,.498,.614)
            const middle = local(-.391,.301,1.396)
            const ring = local(-.545,-.006,1.16)
            const rim = (p:Vector3) => Math.hypot(Math.hypot(p.x,p.z)-radius,p.y)
            if (t<3.22) {
                // Both palms face in and up. The thumb and finger support
                // opposite sides of the vinyl, even when it is tilted.
                const inward = local(-1,0,0).sub(local(0,0,0))
                expect(inward.x*s).toBeGreaterThan(.6)
                expect(inward.y).toBeGreaterThan(.5)
                expect(thumb.y).toBeGreaterThan(0)
                expect(middle.y).toBeLessThan(0)
                expect(rim(thumb)).toBeLessThan(.04)
            }
            maxMiss = Math.max(maxMiss,Math.min(rim(thumb),rim(middle),rim(ring)))
        }
        if (t>1 && t<3.2) nearest = Math.min(nearest,center.y-radius*Math.abs(Math.sin(action.tilt)))
        if (t>5.1 && t<5.8) expect(tip().y).toBeGreaterThan(center.y+.14)
        if (t>=3.29) {
            expect(center.x).toBeCloseTo(pin,6)
            expect(center.z).toBeCloseTo(100.3,6)
        }
        if (t>=needleDown) {
            expect(tip().y).toBeCloseTo(center.y+.017,2)
            expect(Math.hypot(tip().x-pin,tip().z-100.3)/.0155).toBeWithin(141,147)
        }
        if (t>=7.6 && t<13.4) {
            expect(index(-1).x).toBeCloseTo(.279+action.fader,2)
            expect(index(-1).y).toBeCloseTo(-15.084,2)
            expect(index(-1).z).toBeCloseTo(102.935,2)
        }
    }
    expect(maxMiss).toBeLessThan(.15)
    expect(nearest).toBeGreaterThan(-14.78)
    expect(action.slide).toBeCloseTo(0)
    expect(action.weight).toBe(0)
    expect(action.fader).toBe(.46*side)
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
