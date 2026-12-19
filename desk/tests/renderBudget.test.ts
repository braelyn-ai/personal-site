import { expect, test } from 'bun:test'
import { FrameBudget } from '../src/utils/renderBudget'

function clock() {
    const budget = new FrameBudget()
    let time = 0
    return (count: number, ms: number, active = true) => {
        for (let i = 0; i < count; i++) budget.sample(time += ms, active)
        return budget.scale
    }
}

test('sustained slow rendering steps down gradually and has a floor', () => {
    const frames = clock()
    expect(frames(35, 50)).toBe(1)
    expect(frames(1, 50)).toBe(0.82)
    expect(frames(36, 50)).toBe(0.67)
    expect(frames(360, 50)).toBe(0.52)
})

test('steady 30 Hz, isolated stalls and inactive frames preserve quality', () => {
    const frames = clock()
    expect(frames(180, 1000 / 30)).toBe(1)
    expect(frames(1, 6000)).toBe(1)
    expect(frames(50, 100, false)).toBe(1)
    expect(frames(120, 16)).toBe(1)
})

test('quality recovers after five fast windows, without switching every second', () => {
    const frames = clock()
    expect(frames(36, 50)).toBe(0.82)
    expect(frames(4 * 113, 16)).toBe(0.82)
    expect(frames(113, 16)).toBe(1)
})

test('one long shader compile does not reduce a stable 60 Hz session', () => {
    const frames = clock()
    frames(50, 16)
    frames(1, 2000)
    expect(frames(100, 16)).toBe(1)
})
