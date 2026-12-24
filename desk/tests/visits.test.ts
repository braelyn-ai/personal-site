import { expect, test } from 'bun:test'
import { locate, cellId, eggs, deskEggs } from '../dev/src/club/places'
import { Visit, type Frame } from '../dev/src/club/visit'
import { foundEggs, interact, markFound } from '../dev/src/easterEggs'
import { frameAt } from '../dev/src/club/analytics'
import type { AppState } from '../dev/src/types'
import type { Walk } from '../dev/src/club/walk'

const floor: Frame = { x: 0, z: 62, ...locate(0, 62, false, false, false) }
const near: Frame = { x: 0, z: 60, ...locate(0, 60, false, false, false) }
const side: Frame = { x: -1, z: 58, ...locate(-1, 58, false, false, false) }

test('floor plans separate the gallery and kitchen even at identical X, Z', () => {
    const landing = locate(-170, 119, true, false, false)
    const kitchen = locate(-170, 119, false, false, false)
    expect(landing.cell - kitchen.cell).toBe(2000)
    expect(landing.zone).toBe('landing')
    expect(locate(-186, 119, false, false, false).zone).toBe('kitchen')
    expect(locate(-99, 141, false, false, false).zone).toBe('hi_fi')
    expect(locate(-99, 106, false, false, false).zone).toBe('lounge')
    expect(locate(-150, 76, false, false, false).zone).toBe('bikes')
    expect(locate(-94, 37, false, false, false).zone).toBe('supermotos')
    expect(locate(-140, 27, false, false, false).zone).toBe('workshop')
    expect(locate(-61, 79, false, false, false).zone).toBe('passage')
    expect(locate(0, 31, false, false, true).zone).toBe('podium')
    expect(locate(0, 6, false, true, false).zone).toBe('desk')
    expect(locate(38, 29, false, false, false).zone).toBe('stairs')
    expect(cellId('floor', 37.99, 36.99)).toBe(3405)
    expect(cellId('club', -1, 1)).toBe(-1)
    expect(cellId('club', 43, 1)).toBe(-1)
})

test('camera moves and synthetic trips do not draw a route through props', () => {
    const walk = { position: { x: 0, y: 62 } } as Walk
    const state = { isIntro: true } as AppState
    expect(frameAt(state, walk).cell).toBe(-1)
    state.isIntro = false
    state.isFocusingOnBooth = true
    expect(frameAt(state, walk)).toEqual({ ...floor, zone: 'booth' })
    state.pixelationAnimationStartTime = 5000
    expect(frameAt(state, walk).cell).toBe(-1)
    state.isEmergencyStopped = true
    expect(frameAt(state, walk).zone).toBe('backrooms')
})

test('one visit records passes, duration and actions without storing an ordered trail', () => {
    const visit = new Visit('test', 'touch', 0)
    visit.start(0, floor)
    visit.sample(125, near)
    visit.sample(250, side)
    visit.sample(375, near)
    visit.sample(500, floor)
    visit.action('lift')
    visit.action('lift')
    visit.found('cabin')
    visit.found('cabin')
    const one = visit.snapshot()
    expect(one.sequence).toBe(1)
    expect(one.zones).toEqual({ floor: 500 })
    expect(one.actions).toEqual({ lift: 2 })
    expect(one.eggs).toEqual(['cabin'])
    expect(one.cells).toEqual([[side.cell, 125, 1], [floor.cell, 375, 2]])
    expect(one.walk_cm).toBe(106)
    visit.sample(625, { ...floor, zone: 'desk', z: 6, cell: 103 })
    const two = visit.snapshot()
    expect(two.walk_cm).toBe(one.walk_cm)
    expect(two.sequence).toBe(2)
    expect(two.moves).toEqual({ 'floor>desk': 1 })
    expect(one.cells[1][1]).toBe(375)
})

test('activity pauses after one minute, hidden time never counts, visits survive a pageshow', () => {
    const visit = new Visit('tab', 'desktop', 0)
    visit.start(0, floor)
    visit.sample(61_000, floor)
    visit.sample(80_000, floor, true)
    visit.sample(81_000, floor)
    const paused = visit.snapshot()
    expect(paused.active_ms).toBe(61_000)
    expect(paused.visible_ms).toBe(81_000)
    visit.start(801_000, side)
    visit.sample(806_000, side)
    const resumed = visit.snapshot()
    expect(resumed.active_ms).toBe(66_000)
    expect(resumed.visible_ms).toBe(86_000)
    expect(resumed.cells.reduce((sum, bin) => sum + bin[1], 0)).toBe(66_000)
    expect(resumed.walk_cm).toBe(0)
    expect(resumed.visit).toBe(paused.visit)
    expect(resumed.sequence).toBe(2)
})

test('time after standing starts once between samples and excludes idle time and hidden tabs', () => {
    const visit = new Visit('walker', 'desktop', 0)
    const seated: Frame = { x: 0, z: 6, ...locate(0,6,false,true,false) }
    visit.start(0,seated)
    visit.sample(10_000,seated)
    expect(visit.snapshot().after_stand_ms).toBeUndefined()
    visit.action('stand',10_080)
    expect(visit.snapshot().after_stand_ms).toBe(0)
    visit.sample(10_125,floor,true)
    visit.sample(20_000,seated,true)
    visit.action('sit',20_000)
    visit.sample(21_000,seated)
    visit.action('stand',21_000)
    visit.sample(90_000,floor)
    // The last input was at 20s, so the active clock stopped at 80s.
    expect(visit.snapshot().after_stand_ms).toBe(69_920)
    visit.start(190_000, floor)
    visit.sample(195_000, floor)
    const end = visit.snapshot()
    expect(end.active_ms).toBe(85_000)
    expect(end.after_stand_ms).toBe(74_920)
    expect(end.actions.stand).toBe(2)
})

test('classic and club eggs coexist with separate storage and order-independent combinations', () => {
    const records = new Map<string, string>([['easter_eggs_found', '["powder","rx7","typo"]']])
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: (key: string) => records.get(key),
        setItem: (key: string, value: string) => records.set(key, value),
    } })
    try {
        expect(Object.keys(deskEggs)).toHaveLength(12)
        expect(Object.keys(eggs)).toHaveLength(19)
        for (const id of ['dance_podium', 'cabin', 'ellie', 'ellie', 'fridge', 'cold_earth', 'booth',
            'mt10', 'fe501', 'exc500'] as const) interact(id)
        expect(foundEggs()).not.toContain('collection')
        expect(foundEggs()).not.toContain('contact_sheet')
        interact('duke')
        markFound('contact_sheet')
        markFound('zork')
        expect(JSON.parse(records.get('easter_eggs_found')!)).toEqual(['powder', 'rx7', 'zork'])
        expect(JSON.parse(records.get('club_eggs_found')!).sort()).toEqual(
            ['cabin', 'ellie', 'podium', 'mix', 'cheese', 'collection', 'contact_sheet'].sort())
        expect(foundEggs()).toHaveLength(10)
    } finally {
        if (original) Object.defineProperty(globalThis, 'localStorage', original)
        else Reflect.deleteProperty(globalThis, 'localStorage')
    }
})
