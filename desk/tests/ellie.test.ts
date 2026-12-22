import { expect, test } from 'bun:test'
import { BoxGeometry, Group, Matrix4, Mesh, Raycaster, Vector3, type AudioListener } from 'three'
import { bySofa, seatEllie, website } from '../dev/src/home/ellie'
import { mechanisms } from '../dev/src/home/mechanisms'
import { entrance } from '../dev/src/home/plan'
import type { AppState } from '../dev/src/types'

function visitor(x: number, z = -3.14, y = 1.625) {
    return new Vector3(entrance.x+z*entrance.units,entrance.floor+y*entrance.units,entrance.z-x*entrance.units)
}

function scene() {
    const room = new Group()
    for (const name of ['Ellie','EllieHead','EllieLids','TypeLeft','TypeRight']) {
        const part = new Mesh(new BoxGeometry(.1,.1,.1))
        part.name = name+'_Solid'
        part.position.set(-5.021,name==='Ellie' ? .92 : 1.28,-3.14)
        room.add(part)
    }
    return room
}

test('Ellie follows a visitor on either side, leaving the longest locks at rest', () => {
    const room = scene(), hair = new Matrix4()
    const update = seatEllie(room,hair)
    const head = room.getObjectByName('Gaze')!
    const finger = room.getObjectByName('TypeLeft_Solid')!.parent!
    const pivot = head.position.clone()
    const tip = new Vector3(.088,-.176,.126)
    const rest = tip.clone().applyMatrix4(head.matrix)
    for (const side of [-1,1]) {
        const eye = visitor(-5.72,-3.14+side*.8)
        for(let i=0;i<120;i++) update(eye,1/60,false)
        expect(head.rotation.y+Math.PI/2).toBeCloseTo(side*Math.atan2(.8,.699),4)
        expect(head.rotation.x).toBeLessThan(-.2)
        expect(head.position).toEqual(pivot)
        expect(finger.rotation.x).toBeCloseTo(0,5)
        const relaxed = tip.clone().applyMatrix4(head.matrix).applyMatrix4(hair)
        expect(relaxed.distanceTo(rest)).toBeLessThan(1e-6)
    }
})

test('the gaze has a return threshold and ignores the gallery and the back of the sofa', () => {
    const room = scene()
    const update = seatEllie(room,new Matrix4())
    const head = room.getObjectByName('Gaze')!
    const look = (eye: Vector3) => {
        update(eye,.01,true)
        return head.rotation.x
    }
    expect(look(visitor(-8))).toBeCloseTo(.54)
    expect(look(visitor(-7.35))).toBeLessThan(0)
    expect(look(visitor(-8))).toBeLessThan(0)
    expect(look(visitor(-8.27))).toBeCloseTo(.54)
    expect(look(visitor(-5.76))).toBeLessThan(0)
    expect(look(visitor(-3.6))).toBeCloseTo(.54)
    const upper = visitor(-7.32,-3.14,5.145)
    expect(look(upper)).toBeCloseTo(.54)
    expect(bySofa(upper)).toBe(false)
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
    const home = mechanisms({ softLights:true } as AppState,{} as AudioListener)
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
