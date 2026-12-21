import { expect, test } from 'bun:test'
import { exposure } from '../dev/src/animations/exposure'
import { Walk } from '../dev/src/club/walk'
import type { AppState } from '../dev/src/types'

test('look and stride slow together, steering both glimpses and returning to the same spot', () => {
    const screen = {
        innerWidth: 390, innerHeight: 844,
        window: { addEventListener() {}, matchMedia: () => ({ matches: false }) },
    }
    const saved = Object.keys(screen).map(key => [key, Object.getOwnPropertyDescriptor(globalThis,key)] as const)
    try {
        Object.assign(globalThis, screen)
        const state = { isCameraLocked:true, clubReady:true, beat:0, dance:0 } as AppState
        const walk = new Walk(state)
        const step = (frames: number) => {
            for (let i=0; i<frames; ++i) {
                walk.update(.02,390/844)
                walk.cut = false
            }
        }
        walk.pitch = walk.yaw = 0
        walk.look(100,50,true)
        const turn = walk.yaw, tilt = walk.pitch
        expect(turn).toBeGreaterThan(0)
        expect(tilt).toBeLessThan(0)
        state.pixelationAnimationStartTime = 1234
        state.trip = exposure(1,false)
        walk.pitch = walk.yaw = 0
        walk.look(100,50,true)
        expect(walk.yaw/turn).toBeCloseTo(.34)
        expect(walk.pitch/tilt).toBeCloseTo(.34)
        walk.position.set(0,12)
        walk.yaw = 0
        walk.stick.set(-1,0)
        step(50)
        expect(walk.position.x).toBeWithin(-5.3,-4.9)
        expect(walk.gait.weight).toBeGreaterThan(.5)
        const origin = walk.position.clone()
        const pitch = walk.pitch

        state.trip = exposure(19,false)
        walk.look(60,-50,true)
        step(4)
        expect(walk.drift.length()).toBeGreaterThan(0)
        expect(walk.position.equals(origin)).toBeTrue()
        walk.stick.set(0,0)
        walk.pressed.add('KeyW')
        state.trip = exposure(24,false)
        step(10)
        expect(walk.position.y).toBeGreaterThan(68)
        walk.look(-70,4,false)
        expect(walk.yaw).toBeLessThan(Math.PI)

        state.trip = exposure(29,false)
        step(4)
        expect(walk.position.equals(origin)).toBeTrue()
        expect(walk.pitch).toBe(pitch)
        expect(walk.drift.z).toBeGreaterThan(0)
        state.trip = exposure(33,false)
        step(10)
        expect(walk.onPodium).toBeTrue()
        expect(walk.position.y).toBeGreaterThan(31)

        walk.pressed.clear()
        state.pixelationAnimationStartTime = state.trip = undefined
        step(1)
        expect(walk.position.equals(origin)).toBeTrue()
        expect(walk.pitch).toBe(pitch)
        expect(walk.drift.length()).toBe(0)
    } finally {
        for (const [key,descriptor] of saved) {
            if (descriptor) Object.defineProperty(globalThis,key,descriptor)
            else Reflect.deleteProperty(globalThis,key)
        }
    }
})
