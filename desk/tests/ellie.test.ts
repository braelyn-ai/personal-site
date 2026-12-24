import { TempleQuest } from '../dev/src/club/templeQuest'
import { expect, test } from 'bun:test'
import { BoxGeometry, Group, Matrix4, Mesh, Raycaster, Vector2, Vector3, type AudioListener } from 'three'
import { move } from '../dev/src/club/path'
import { bySofa, seatEllie, website } from '../dev/src/home/ellie'
import { mechanisms } from '../dev/src/home/mechanisms'
import { entrance } from '../dev/src/home/plan'
import type { AppState } from '../dev/src/types'

function visitor(x: number, z = -3.14, y = 1.625) {
    return new Vector3(entrance.x+z*entrance.units,entrance.floor+y*entrance.units,entrance.z-x*entrance.units)
}

function scene() {
    const room = new Group()
    for (const name of ['Ellie','EllieHead','EllieLids','EllieEyes','EllieLeftIndex','EllieLeftMiddle','EllieRightIndex','EllieRightMiddle']) {
        const part = new Mesh(new BoxGeometry(.1,.1,.1))
        part.name = name+'_Solid'
        part.position.set(-5.021,name==='Ellie' ? .92 : 1.28,-3.14)
        room.add(part)
    }
    return room
}

test('Ellie glances to either side, leaving the longest locks at rest', () => {
    const room = scene(), hair = new Matrix4()
    const update = seatEllie(room,hair)
    const head = room.getObjectByName('Gaze')!
    const finger = room.getObjectByName('EllieLeftIndex_Solid')!.parent!
    const pivot = head.position.clone()
    const tip = new Vector3(.088,-.176,.126)
    const rest = tip.clone().applyMatrix4(head.matrix)
    for (const side of [-1,1]) {
        const eye = visitor(-5.72,-3.14+side*.8)
        for(let i=0;i<50;i++) update(eye,1/60,false)
        expect(head.rotation.y+Math.PI/2).toBeCloseTo(side*Math.atan2(.8,.699),2)
        expect(head.rotation.x).toBeLessThan(-.2)
        expect(head.position).toEqual(pivot)
        expect(finger.rotation.x).toBeCloseTo(0,4)
        const relaxed = tip.clone().applyMatrix4(head.matrix).applyMatrix4(hair)
        expect(relaxed.distanceTo(rest)).toBeLessThan(1e-6)
        for (let i=0;i<90;i++) update(visitor(-8),1/60,false)
    }
})

test('walking up to the coffee table gets one glance, passing on the turntable side gets none', () => {
    for (const z of [-3.96,-3.14,-2.36]) {
        const room = scene(), update = seatEllie(room,new Matrix4())
        const head = room.getObjectByName('Gaze')!
        const eye = visitor(-7.65,z)
        const feet = new Vector2(eye.x,eye.z)
        for (let i=0;i<60;i++) {
            update(visitor(-7.65,z-1.5+i*.025),1/60,false)
            expect(head.rotation.x).toBeGreaterThan(.6)
        }
        // Walk from the aisle until the table stops us.
        for (let i=0;i<60;i++) {
            move(feet,0,-16/60)
            eye.z = feet.y
            update(eye,1/60,false)
        }
        expect(head.rotation.x).toBeLessThan(-.1)
        for (let i=0;i<150;i++) update(eye,1/60,false)
        expect(head.rotation.x).toBeGreaterThan(.6)
    }
})

test('one greeting per approach, then back to typing even if the visitor stays', () => {
    for (const quiet of [false,true]) {
        const room = scene(), update = seatEllie(room,new Matrix4())
        const head = room.getObjectByName('Gaze')!
        const fingers = room.getObjectByName('EllieLeftIndex_Solid')!.parent!
        function visit(eye: Vector3,seconds: number) {
            let movement = 0
            for(let i=0;i<seconds*50;i++) {
                update(eye,.02,quiet)
                movement = Math.max(movement,Math.abs(fingers.rotation.x))
            }
            return movement
        }
        const upper = visitor(-6.31,-4.13,5.145)
        visit(upper,.8)
        expect(bySofa(upper)).toBeFalse()
        expect(head.rotation.x).toBeGreaterThan(.6)
        visit(visitor(-4),.9) // behind the couch
        expect(head.rotation.x).toBeGreaterThan(.6)
        visit(visitor(-6.3,-2.36),.6)
        expect(head.rotation.y+Math.PI/2).toBeGreaterThan(.39)
        expect(head.rotation.x).toBeLessThan(-.14)
        visit(visitor(-6.3,-2.36),1.5)
        expect(head.rotation.x).toBeGreaterThan(.6)
        visit(visitor(-7.3),1)
        const movement = visit(visitor(-6.31,-4.13),1)
        expect(head.rotation.x).toBeGreaterThan(.6)
        expect(movement>.02).toBe(!quiet)
        visit(visitor(-8.1),.8)
        visit(visitor(-6.31,-4.13),.7)
        expect(head.rotation.y+Math.PI/2).toBeLessThan(-.45)
        visit(visitor(-3.6),1)
        expect(head.rotation.x).toBeGreaterThan(.6)
    }
})

test('the laptop and Ellie lead to the same site, and upholstery stops the ray', () => {
    const room = scene()
    const couch = new Mesh(new BoxGeometry(.32,1.04,2.7))
    couch.name = 'Lounge_Solid'
    couch.position.set(-4.51,.524,-3.14)
    const lid = new Mesh(new BoxGeometry(.02,.2,.35))
    lid.position.set(-5.436,.81,-3.14)
    lid.name = 'Ellie_Detail'
    room.add(couch,lid)
    const home = mechanisms({ softLights:true, temple: new TempleQuest() } as AppState,{} as AudioListener)
    home.mount(room)
    room.position.set(entrance.x,entrance.floor,entrance.z)
    room.rotation.y = Math.PI/2
    room.scale.setScalar(entrance.units)
    room.updateMatrixWorld(true)
    const seat = visitor(-7.14)
    expect(home.nearby(seat)).toContain(website)
    expect(home.nearby(visitor(.5))).not.toContain(website)
    expect(home.hit(new Raycaster(seat,lid.getWorldPosition(new Vector3()).sub(seat).normalize()))).toBe(website)
    const back = visitor(-3.4,-3.14,.92)
    const ray = new Raycaster(back,new Vector3(0,0,1))
    expect(home.hit(ray)).toBeUndefined()
    couch.position.y = -1
    room.updateMatrixWorld(true)
    expect(home.hit(ray)).toBe(website)
})
