import { expect, test } from 'bun:test'
import { Vector2 } from 'three'
import { deskView, eyeHeight, move, podiumHeight, routeToFloor, routeToPodium, walkable } from '../dev/src/club/path'
import { terminalBand, visibleArea } from '../dev/src/mobile'

test('a stale WebKit viewport cannot strand the landscape keyboard below the screen', () => {
    const portrait = { width: 390, height: 844, offsetLeft: 0, offsetTop: 44, scale: 1 }
    expect(visibleArea(844, 177, portrait)).toEqual({ width: 844, height: 177, top: 0, left: 0 })
    expect(visibleArea(390, 844, { ...portrait, width: 844, height: 177 })).toEqual({
        width: 390, height: 844, top: 0, left: 0,
    })
    expect(visibleArea(390, 844, { ...portrait, height: 414 })).toEqual({
        width: 390, height: 414, top: 44, left: 0,
    })
    expect(visibleArea(390, 844, { ...portrait, width: 195, height: 422, scale: 2 })).toEqual({
        width: 195, height: 422, top: 44, left: 0,
    })
})

test('desktop opens at the original 75° desk camera looking at the origin', () => {
    const camera = deskView(16 / 9)
    expect(camera.x).toBe(1)
    expect(camera.z).toBe(8)
    expect(camera.fov).toBe(75)
    expect(Math.tan(camera.yaw) * camera.z).toBeCloseTo(-camera.x)
    expect(Math.tan(camera.pitch) * Math.hypot(camera.x, camera.z)).toBeCloseTo(-4)
})

test('portrait framing backs up on the same platform, clear of the chair and rail', () => {
    for (const aspect of [.39, .46, .65, .8, 1, 1.18, 2.4]) {
        const { x, z, fov } = deskView(aspect)
        expect(walkable(x, z)).toBeTrue()
        expect(eyeHeight(x, z)).toBe(4)
        if (aspect < .5) {
            expect(z).toBeGreaterThan(12)
            expect(fov).toBeGreaterThan(80)
        }
    }
})

test('long steps cannot tunnel across the upper rail, stair sides, desk or pillars', () => {
    const desk = new Vector2(1, 8)
    move(desk, 0, -16)
    expect(desk.y).toBeGreaterThanOrEqual(5.2)
    move(desk, 0, 70)
    expect(desk.y).toBeLessThan(22.3)
    move(desk, 60, 0)
    expect(desk.x).toBeLessThan(28.5)
    const stairs = new Vector2(-37, 28)
    move(stairs, 50, 0)
    expect(stairs.x).toBeLessThan(-31.4)
    const floor = new Vector2(-8, 72)
    move(floor, -50, 0)
    expect(floor.x).toBeGreaterThan(-30)
    move(floor, 0, 50)
    expect(floor.y).toBe(95)
})

test('a visitor can get back up either flight on foot without a height jump', () => {
    for (const sign of [-1, 1]) {
        const p = new Vector2(0, 43)
        move(p, sign * 37, 0)
        expect(p.x).toBe(sign * 37)
        let eye = -14
        for (let step = 0; step < 72; step++) {
            move(p, 0, -.5)
            const next = eyeHeight(p.x, p.y)
            expect(next).toBeGreaterThanOrEqual(eye)
            expect(next - eye).toBeLessThan(.33)
            eye = next
        }
        expect(eye).toBe(4)
        move(p, -sign * 37, 0)
        expect(p.x).toBe(0)
        expect(p.y).toBe(7)
    }
})

test('all guided route segments stay inside the walkable footprint', () => {
    let routes = 0
    for (let x = -43; x <= 43; x += 2) {
        for (let z = -2; z < 25; z += 1.5) {
            if (!walkable(x, z)) continue
            routes++
            let start = new Vector2(x, z)
            for (const end of routeToFloor(x, z)) {
                const steps = Math.ceil(start.distanceTo(end) / .25)
                for (let i = 1; i <= steps; i++) {
                    const p = start.clone().lerp(end, i / steps)
                    if (!walkable(p.x, p.y)) throw Error(`Blocked en route from ${x},${z} at ${p.x},${p.y}`)
                }
                start = end
            }
            expect(start.toArray()).toEqual([0, 62])
        }
    }
    expect(routes).toBeGreaterThan(400)
})

test('the podium is accessible up both sides and all five front steps', () => {
    for (const sign of [-1,1]) {
        expect(podiumHeight(sign*9,35)).toBe(5)
        const p = new Vector2(sign*18,32)
        for (let i=0; i<36; i++) {
            const previous = eyeHeight(p.x,p.y)
            move(p,-sign*.5,0)
            expect(eyeHeight(p.x,p.y) - previous).toBeWithin(0,.44)
        }
        expect(eyeHeight(p.x,p.y)).toBe(-9)
        move(p,0,-12)
        expect(p.y).toBeGreaterThan(25.5)
        move(p,0,20)
        expect(eyeHeight(p.x,p.y)).toBe(-14)
    }
    for (let i=0; i<=5; i++) expect(podiumHeight(0,35+i*1.15)).toBeCloseTo(5-i)
})

test('the podium route clears pillars, stair rails and their boundaries', () => {
    for (let x=-44.5; x<=44.5; x+=1.25) {
        const cuts = [44.3,51.7,68.3,75.7,92.3]
        for (let z=26; z<=95; z+=1) cuts.push(z)
        for (const z of cuts) {
            if (!walkable(x,z) || (z<39 && Math.abs(x)>=30)) continue
            let p = new Vector2(x,z)
            for (const end of routeToPodium(x,z)) {
                const steps = Math.ceil(p.distanceTo(end)/.2)
                for (let i=1; i<=steps; i++) {
                    const q = p.clone().lerp(end,i/steps)
                    if (!walkable(q.x,q.y)) throw Error(`Blocked en route from ${x},${z} at ${q.x},${q.y}`)
                }
                p = end
            }
            expect(p.toArray()).toEqual([0,31])
        }
    }
})

test('the terminal letterboxes only for very short landscape viewports', () => {
    expect(terminalBand(390, 844)).toBe(1)
    expect(terminalBand(320, 280)).toBe(1)
    expect(terminalBand(844, 390)).toBe(1)
    expect(terminalBand(2560, 720)).toBe(1)
    expect(terminalBand(844, 177)).toBe(.5)
    expect(terminalBand(800, 240)).toBeCloseTo(.675)
})
