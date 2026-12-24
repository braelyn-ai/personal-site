import { expect, test } from 'bun:test'
import { guestMix } from '../dev/src/club/guestMix'
import { records } from '../dev/src/club/records'
import { danceClock, secondsPerBeat, temple } from '../dev/src/club/rhythm'
import { needleDown, TempleQuest } from '../dev/src/club/templeQuest'

class Deck {
    src = ''
    dataset = {} as DOMStringMap
    paused = true
    muted = false
    ended = false
    volume = 1
    playbackRate = 1
    preservesPitch = true
    currentTime = 0
    readyState = 4
    seeking = false
    duration = 525.769
    loads = 0
    onloadedmetadata: null | (() => void) = null
    onplaying() {}
    ontimeupdate() {}
    onended() {}
    onerror() {}
    load() {
        this.loads++
        this.ended = false
        this.currentTime = 0
    }
    pause() { this.paused = true }
    async play() {
        this.paused = this.ended = false
        this.onplaying()
    }
    finish(at: number) {
        this.currentTime = at
        this.ended = this.paused = true
        this.onended()
    }
}

type Preload = NonNullable<Parameters<typeof guestMix>[6]>
function decks(direct = false, load: Preload = ready => ready('blob:temple')) {
    const [old,other,cut] = [new Deck(),new Deck(),new Deck()]
    const playlist = records([old,other] as unknown as [HTMLAudioElement,HTMLAudioElement],()=>{},0)
    const node = () => ({
        frequency:{value:0}, gain:{value:0,setTargetAtTime(v:number){ this.value=v }},
        connect:(to: unknown) => to,
    })
    const context = { createGain:node, createBiquadFilter:node, createMediaElementSource:node, currentTime:0 }
    const quest = new TempleQuest()
    const mix = guestMix(context as unknown as AudioContext,node() as unknown as GainNode,
        node() as unknown as GainNode,quest,()=>playlist,()=>direct,load)
    const tick = (elapsed: number,beat = 0) => {
        quest.elapsed = elapsed
        if (beat) cut.currentTime = temple.lead + temple.period*beat
        return mix.update(.5)
    }
    let time = 0
    return { old,other,cut,quest,mix,playlist,tick, now:()=>time, advance:(ms:number)=>{ time+=ms } }
}

// Advance the media elements and rendering clock independently. No song
// data or actual timers are needed to exercise a pause, stall or early end.
type Room = ReturnType<typeof decks>
function withDecks(check: (room: Room) => void, direct=false, load?: Preload) {
    const room = decks(direct,load)
    const { old,cut,playlist } = room
    const mocks = {
        Audio: class { constructor() { return cut } },
        document: { hidden:false }, performance: { now:room.now },
    }
    const saved = Object.keys(mocks).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)] as const)
    try {
        for (const [key,value] of Object.entries(mocks)) Object.defineProperty(globalThis,key,{configurable:true,value})
        playlist.play()
        old.currentTime = 12
        expect(cut.src).toBe('')
        check(room)
    } finally {
        for (const [key,value] of saved) {
            if (value) Object.defineProperty(globalThis,key,value)
            else Reflect.deleteProperty(globalThis,key)
        }
    }
}

function run(check: (room: Room) => void, direct=false, lead=0) {
    withDecks(room => {
        const {old,cut,quest,tick,advance} = room
        quest.pickUp()
        expect(cut.src).toContain('temple')
        expect(cut.paused).toBeTrue()
        quest.give()
        expect(cut.paused).toBeFalse()
        if (direct) expect(cut.muted).toBeTrue()
        advance(400)
        old.currentTime += .4
        cut.currentTime = temple.lead+(.4+lead)*cut.playbackRate
        tick(.4)
        expect(cut.currentTime).toBe(0)
        expect(cut.paused).toBeTrue()
        tick(needleDown-.01)
        expect(cut.paused).toBeTrue()
        check(room)
    },direct)
}

test('Temple waits for the bar, takes over, resumes after a tab switch and plays through the last second', () => {
    for (const direct of [false,true]) run(({old,other,cut,quest,mix,playlist,tick})=>{
        old.currentTime = 37*secondsPerBeat
        tick(needleDown)
        expect(cut.paused).toBeTrue()
        old.currentTime += 3*secondsPerBeat
        tick(needleDown+1.4)
        expect(cut.paused || cut.muted).toBeFalse()
        expect(cut.playbackRate).toBeCloseTo(128/139)
        expect(tick(9,4)).toBe(old as unknown as HTMLAudioElement)
        expect(tick(12,10)).toBe(cut as unknown as HTMLAudioElement)
        expect(quest.platterRate).toBeCloseTo(128/139)
        expect(quest.groove).toBeCloseTo(cut.currentTime/336.5,6)
        expect(quest.progress).toBe('mix')
        expect(old.paused).toBeFalse()
        tick(15,16.01)
        expect(old.paused).toBeTrue()
        expect(quest.progress).toBe('done')
        if (direct) expect(cut.volume).toBeCloseTo(.28)
        tick(22,33)
        expect(cut.playbackRate).toBe(1)
        playlist.pause()
        mix.pause()
        mix.resume()
        expect(old.paused).toBeTrue()
        expect(cut.paused).toBeFalse()
        cut.currentTime = 124
        tick(20)
        const before = quest.groove
        cut.finish(124)
        expect(cut.loads).toBe(1)
        tick(20)
        expect(quest.groove).toBe(before)
        expect(quest.platterRate).toBe(1)
        cut.onloadedmetadata!()
        expect(cut.currentTime).toBe(124)
        expect(other.paused).toBeTrue()
        cut.finish(336.48)
        expect(quest.platterRate).toBe(0)
        expect(quest.groove).toBe(1)
        expect(other.paused).toBeFalse()
        expect(other.currentTime).toBe(0)
        expect(mix.residentLevel).toBe(1)
    },direct)
})

test('the last resident bar stays reserved until the guest starts or the request fails', () => {
    run(({old,other,cut,tick,quest,mix})=>{
        old.currentTime = old.duration-.1
        tick(needleDown)
        old.finish(old.duration)
        expect(other.paused).toBeTrue()
        tick(needleDown+.12)
        expect(cut.paused).toBeFalse()
        expect(other.paused).toBeTrue()
        cut.onerror()
        expect(quest.carrying).toBeTrue()
        expect(mix.residentLevel).toBe(1)
        expect(other.paused).toBeFalse()
    })
})

test('slow decoders keep their stretcher and a frozen resident cannot strand the DJ',()=>{
    run(({old,cut,quest,tick})=>{
        expect(cut.preservesPitch).toBeTrue()
        old.currentTime = 37*secondsPerBeat
        tick(needleDown)
        expect(cut.paused).toBeTrue()
        tick(needleDown+4.1)
        expect(cut.paused).toBeFalse()
        tick(needleDown+4.6,1.1)
        expect(quest.progress).toBe('done')
    },false,1.04)
})

test('an early handoff leaves the resident playing until the whole file arrives, including on retry', () => {
    let finish!: (src: string) => void, reject!: () => void, requests = 0
    withDecks(({quest,cut,old,mix,other}) => {
        quest.pickUp()
        quest.give()
        expect(requests).toBe(1)
        quest.update(50,true,false)
        expect(quest.elapsed).toBe(0)
        expect(quest.loading).toBeTrue()
        expect(cut.src).toBe('')
        expect(cut.paused).toBeTrue()
        expect(mix.update(.5)).toBe(old as unknown as HTMLAudioElement)
        expect(mix.residentLevel).toBe(1)
        reject()
        expect(quest.carrying).toBeTrue()
        expect(old.paused).toBeFalse()
        expect(other.paused).toBeTrue()
        quest.give()
        expect(requests).toBe(2)
        finish('blob:complete')
        expect(quest.loading).toBeFalse()
        expect(cut.src).toBe('blob:complete')
        expect(cut.paused).toBeFalse()
    },false,(ready,fail) => { finish=ready; reject=fail; requests++ })
})

test('a decoder stuck mid-fade or after the quest ends cannot strand the room', () => {
    for (const direct of [false,true]) for (const beats of [10,72]) run(({old,other,cut,quest,mix,tick,advance})=>{
        old.currentTime = 40*secondsPerBeat
        tick(needleDown)
        tick(20,beats)
        const live = beats>16
        expect(old.paused).toBe(live)
        expect(quest.progress).toBe(live ? 'done' : 'mix')
        cut.readyState = 2
        tick(20)
        advance(850)
        tick(20)
        expect(cut.loads).toBe(1)
        // No metadata or errors arrive. An incidental click must not
        // keep extending the recovery deadline.
        mix.resume()
        tick(20)
        advance(850)
        expect(tick(20)).toBe(old as unknown as HTMLAudioElement)
        expect(cut.onloadedmetadata).toBeNull()
        expect(cut.paused).toBeTrue()
        expect(mix.residentLevel).toBe(1)
        expect(old.currentTime).toBe(40*secondsPerBeat)
        expect(old.paused || !other.paused).toBeFalse()
        expect(quest.carrying).toBeTrue()
        expect(quest.give()).toBeTrue()
        expect(cut.paused).toBeFalse()
    },direct)
})

test('a late frame during a seek and a brief pause on a buffered side do not rewind the DJ', () => {
    run(({old,other,cut,quest,tick,advance})=>{
        tick(needleDown+5)
        tick(20,170)
        advance(940)
        cut.currentTime = 335.65
        cut.seeking = true
        cut.readyState = 1
        tick(20)
        advance(1400)
        tick(20)
        expect(cut.loads).toBe(0)
        cut.seeking = false
        cut.readyState = 4
        tick(20)
        advance(80)
        tick(20)
        advance(1050)
        tick(20)
        expect(cut.loads).toBe(0)
        expect(quest.progress).toBe('done')
        expect(old.paused && other.paused).toBeTrue()
        cut.finish(336.5)
        expect(other.paused).toBeFalse()
    })
})

test('tab suspension is not a stall, and a recoverable live interruption resumes at the same sample', () => {
    run(({old,cut,quest,mix,playlist,tick,advance})=>{
        tick(needleDown+5)
        tick(20,170)
        const position = cut.currentTime
        playlist.pause()
        mix.pause()
        advance(120_000)
        tick(20)
        mix.resume()
        tick(20)
        expect(cut.loads).toBe(0)
        advance(1600)
        tick(20)
        expect(cut.loads).toBe(1)
        cut.onloadedmetadata!()
        expect(cut.currentTime).toBe(position)
        advance(200)
        tick(20,170.5)
        expect(quest.progress).toBe('done')
        expect(cut.paused).toBeFalse()
        expect(old.paused).toBeTrue()
    })
})

test('the room keeps tempo through a stuck media clock, then locks back onto the real beat', () => {
    const clock = danceClock()
    const cut = new Deck()
    const sample = (now: number) => clock(cut as unknown as HTMLAudioElement,now)
    cut.dataset.record = 'temple'
    cut.paused = false
    cut.playbackRate = 128/139
    cut.currentTime = temple.lead+42*temple.period
    let beat = sample(10)
    expect(beat).toBeCloseTo(42)
    for (let frame=1;frame<=240;frame++) {
        cut.readyState = frame<18 ? 2 : frame<36 ? 1 : 4
        if (frame>=36) cut.currentTime += cut.playbackRate/60
        const next = sample(10+frame/60)
        expect(next-beat).toBeWithin(.02,.05)
        if (frame===30) expect(next).toBeCloseTo(42+.5/secondsPerBeat)
        beat = next
    }
    expect(beat).toBeCloseTo((cut.currentTime-temple.lead)/temple.period)
})
