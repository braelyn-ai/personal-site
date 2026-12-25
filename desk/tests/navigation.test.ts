import { expect, test } from 'bun:test'
import { Box3, Frustum, Matrix4, PerspectiveCamera, Vector2, Vector3 } from 'three'
import { deskView, doorZ, entryProgress, eyeHeight, move, podiumHeight, routeToFloor, routeToPodium, walkable } from '../dev/src/club/path'
import { arrival, doorOpenDuration, entranceEnd } from '../dev/src/club/arrival'
import { terminalBand, visibleArea } from '../dev/src/mobile'
import { roomMix } from '../dev/src/club/acoustics'
import { sightlines } from '../dev/src/club/sightlines'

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

test('desktop keeps a 75° lens, seated above the chair and aimed at the desktop', () => {
    const camera = deskView(16 / 9)
    expect(camera.x).toBe(.5)
    expect(camera.z).toBeWithin(5,8.5)
    expect(camera.y).toBeWithin(2,3.3)
    expect(camera.fov).toBe(75)
    expect(Math.abs(camera.x+Math.tan(camera.yaw)*camera.z)).toBeLessThan(1)
    expect(Math.abs(camera.y+Math.tan(camera.pitch)*camera.z/Math.cos(camera.yaw))).toBeLessThan(1)
})

test('seated framing keeps the desk controls inside the curved screen from phone to ultrawide', () => {
    const controls = [[-5.4,1.69,.6],[-4.78,.52,1.8],[-4.39,2.59,-.43],[3,.14,1.6],
        [4.98,.2,1.48],[5.17,.5,.4],[1.5,.05,1.55],[0,1.06,-2]]
    for (const aspect of [.39,.462,.65,.82,1,1.27,1.5,1.78,2.4]) {
        const { x, y, z, yaw, pitch, fov } = deskView(aspect)
        const lens = new PerspectiveCamera(fov,aspect,.03,300)
        lens.position.set(x,y,z)
        lens.rotation.set(pitch,-yaw,0,'YXZ')
        lens.updateMatrixWorld()
        expect(y).toBeWithin(2.98,3.2)
        expect(z).toBeWithin(5.5,6.12)
        for (const control of controls) {
            const point = new Vector3(...control).project(lens)
            expect(Math.max(Math.abs(point.x),Math.abs(point.y))).toBeLessThan(.93)
            expect(point.z).toBeWithin(-1,1)
        }
    }
})

test('entry crosses the threshold after the swing and stops at the desk at every aspect', () => {
    for (const aspect of [.39, .46, .65, .8, 1, 1.18, 2.4]) {
        const { x, z, fov } = deskView(aspect)
        expect(walkable(x, z)).toBeTrue()
        expect(eyeHeight(x, z)).toBe(4)
        expect(x).toBeWithin(-3.19, 4.19)
        expect(z).toBeWithin(2.28, 9.72)
        expect(doorZ - 9.1).toBeGreaterThan(9.72)
        const entry = (ms: number) => doorZ+8 - (doorZ+8-z)*entryProgress(ms)
        expect(entry(1650)).toBeGreaterThan(doorZ+1)
        expect(entry(3800)).toBeCloseTo(z)
        if (aspect < .5) expect(fov).toBeGreaterThan(100)
    }
})

test('the empty seat turns toward the door before the visitor slides in and settles exactly at the desk', () => {
    for (const aspect of [.39,.46,.74,1,1.4,16/9,2.4]) {
        const d = deskView(aspect)
        const start = new Vector3(d.x,d.y,d.z)
        const aim = new Vector3(Math.sin(d.yaw)*Math.cos(d.pitch),Math.sin(d.pitch),-Math.cos(d.yaw)*Math.cos(d.pitch))
        const desk = start.clone().addScaledVector(aim,9)
        const pose = (ms: number, reduced = false) => {
            const eye = start.clone(), target = desk.clone()
            return { eye, target, ...arrival(ms,aspect,eye,target,d.fov,reduced) }
        }
        expect(pose(0).swivel).toBeCloseTo(0)
        expect(pose(1650).eye.z).toBeGreaterThan(doorZ+1)
        const empty = pose(2170)
        expect(Math.cos(empty.swivel)).toBeLessThan(-.98)
        expect(empty.boarding).toBeFalse()
        // The rig starts outside the lens even on the tallest screen.
        const first = pose(2210)
        expect(first.boarding).toBeTrue()
        expect(first.hipZ).toBeGreaterThan(first.eye.z+5)
        let previous = first
        for (let ms=2220;ms<=entranceEnd;ms+=10) {
            const next = pose(ms)
            expect(next.sit).toBeGreaterThanOrEqual(previous.sit)
            expect(next.swivel).toBeGreaterThanOrEqual(previous.swivel)
            expect(next.eye.distanceTo(previous.eye)).toBeLessThan(.215)
            expect(next.target.distanceTo(previous.target)).toBeLessThan(.39)
            expect(Math.abs(next.fov-previous.fov)).toBeLessThan(1.63)
            previous = next
        }
        const end = pose(entranceEnd)
        expect(end.sit).toBe(1)
        expect(end.boarding).toBeFalse()
        expect(end.done).toBeTrue()
        expect(pose(doorOpenDuration-1,true)).toEqual(pose(0))
        expect(pose(doorOpenDuration,true)).toEqual(end)
        expect(end.swivel).toBeCloseTo(0)
        expect(end.hipX).toBeCloseTo(d.x,7)
        expect(end.hipZ).toBeCloseTo(d.z+1.14,7)
        expect(end.eye.distanceTo(start)).toBeLessThan(1e-7)
        expect(end.target.distanceTo(desk)).toBeLessThan(1e-7)
        expect(end.fov).toBeCloseTo(d.fov)
        expect(pose(9999)).toEqual(end)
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
    const front = new Vector2(0,66)
    move(front,0,40)
    expect(front.y).toBeCloseTo(92)
    expect(eyeHeight(0,front.y)).toBe(-14)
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
            for (const sign of [-1, 1]) {
                routes++
                let start = new Vector2(x, z)
                for (const end of routeToFloor(x, z, sign)) {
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

test('both side aisles lead backstage, around a privacy screen and back to the floor', () => {
    for (const sign of [-1,1]) {
        const p = new Vector2(sign*41,90)
        for (const [x,z] of [[41,125],[23,125],[23,143],[0,143],[23,143],[23,125],[41,125],[41,85]]) {
            move(p, x*sign-p.x, z-p.y)
            expect(p.x).toBeCloseTo(x*sign)
            expect(p.y).toBeCloseTo(z)
            expect(eyeHeight(p.x,p.y)).toBe(-14)
        }
        expect(walkable(sign*40,132)).toBeFalse()
        expect(walkable(sign*8,124)).toBeFalse()
        expect(walkable(sign*12,102)).toBeFalse()
    }
    expect(walkable(5,155)).toBeFalse()
    expect(walkable(-5,155)).toBeTrue()
})

test('the entrance directly above the podium keeps the muffled door mix', () => {
    for (const x of [0,1]) {
        const z = doorZ + 8
        expect(roomMix(x,z,4)).toEqual({ direct: 0, hall: 1, throughWall: 0 })
        expect(roomMix(x,z,eyeHeight(x,z))).toEqual({ direct: 1, hall: 0, throughWall: 0 })
    }
})

test('the club stays visible through either WC door until the screen hides it', () => {
    const view = sightlines()
    const camera = new PerspectiveCamera(76,1.3,.01,400)
    const look = (x: number, z: number, target: number) => {
        camera.position.set(x,-14,z)
        camera.lookAt(x,-14,target)
        camera.updateMatrixWorld()
        const matrix = new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
        view.update(camera.position,new Frustum().setFromProjectionMatrix(matrix))
    }
    const bounds = (x: number, z: number) =>
        new Box3().setFromCenterAndSize(new Vector3(x,-14,z),new Vector3(3,8,2))
    for (const sign of [-1,1]) {
        const aisle = bounds(41*sign,90)
        look(41*sign,125,90)
        expect(view.visible(aisle)).toBeTrue()
        expect(view.visible(bounds(0,100))).toBeFalse()
        look(41*sign,125,144)
        expect(view.visible(aisle)).toBeFalse()
        look(41*sign,144,90)
        expect(view.visible(aisle)).toBeFalse()
        expect(view.visible(bounds(0,123))).toBeTrue()
        look(41*sign,103,90)
        expect(view.visible(bounds(0,100))).toBeTrue()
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
