import { expect, test } from 'bun:test'
import { guestMix } from '../dev/src/club/guestMix'
import { records } from '../dev/src/club/records'
import { secondsPerBeat, temple } from '../dev/src/club/rhythm'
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

function decks(direct = false) {
    const [old,other,cut] = [new Deck(),new Deck(),new Deck()]
    const playlist = records([old,other] as unknown as [HTMLAudioElement,HTMLAudioElement],()=>{},0)
    const node = () => ({
        frequency:{value:0}, gain:{value:0,setTargetAtTime(v:number){ this.value=v }},
        connect:(to: unknown) => to,
    })
    const context = { createGain:node, createBiquadFilter:node, createMediaElementSource:node, currentTime:0 }
    const quest = new TempleQuest()
    const mix = guestMix(context as unknown as AudioContext,node() as unknown as GainNode,
        node() as unknown as GainNode,quest,()=>playlist,()=>direct)
    const tick = (elapsed: number,beat = 0) => {
        quest.elapsed = elapsed
        if (beat) cut.currentTime = temple.lead + temple.period*beat
        return mix.update(.5)
    }
    return { old,other,cut,quest,mix,playlist,tick }
}

// Advance the media elements and rendering clock independently. No song
// data or actual timers are needed to exercise a pause, stall or early end.
function run(check: (room: ReturnType<typeof decks>) => void, direct=false, lead=0) {
    const room = decks(direct)
    const { old,cut,playlist,quest,tick } = room
    let time = 0
    const mocks = {
        Audio: class { constructor() { return cut } },
        document: { hidden:false }, performance: { now:()=>time },
    }
    const saved = Object.keys(mocks).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)] as const)
    try {
        for (const [key,value] of Object.entries(mocks)) Object.defineProperty(globalThis,key,{configurable:true,value})
        playlist.play()
        old.currentTime = 12
        expect(cut.src).toBe('')
        quest.pickUp()
        expect(cut.src).toContain('temple')
        expect(cut.paused).toBeTrue()
        quest.give()
        expect(cut.paused).toBeFalse()
        if (direct) expect(cut.muted).toBeTrue()
        time = 400
        old.currentTime += .4
        cut.currentTime = temple.lead+(.4+lead)*cut.playbackRate
        tick(.4)
        expect(cut.currentTime).toBe(0)
        expect(cut.paused).toBeTrue()
        tick(needleDown-.01)
        expect(cut.paused).toBeTrue()
        check(room)
    } finally {
        for (const [key,value] of saved) {
            if (value) Object.defineProperty(globalThis,key,value)
            else Reflect.deleteProperty(globalThis,key)
        }
    }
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
