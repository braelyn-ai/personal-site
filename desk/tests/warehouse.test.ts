import { expect, test } from 'bun:test'
import { Box3, BoxGeometry, DoubleSide, Group, Mesh, PerspectiveCamera, Raycaster, Vector2, Vector3, type AudioListener } from 'three'
import type { AppState } from '../dev/src/types'
import { TempleQuest } from '../dev/src/club/templeQuest'
import { SparkQuest } from '../dev/src/club/sparkQuest'
import { eyeHeight, move, walkable } from '../dev/src/club/path'
import { across, bay, depth, driver, enduros, entrance, fridgeHinge, motorcycles, passage, rebuild, warehouseFloor } from '../dev/src/home/plan'
import { bikeView, cabinView, mechanisms } from '../dev/src/home/mechanisms'
import { contactSheet } from '../dev/src/home/photos'
import { crossfade } from '../dev/src/home/record'
import { updateInstruments } from '../dev/src/home/instruments'
import { playhead, RevCounter, tach } from '../dev/src/home/rotary'

const at = (u: number,v: number) => new Vector2(entrance.x+entrance.units*v,entrance.z-entrance.units*u)

test('the RX-7 builds pressure after cranking and charges at idle, with both needles parked when off', () => {
    const dials = new Vector2()
    const step = (rpm: number, seconds: number) => updateInstruments(dials, rpm, seconds)
    step(0, .5)
    expect(dials.length()).toBe(0)
    step(250, .2)
    expect(dials.y).toBeWithin(.2,.3)
    expect(dials.x).toBeLessThan(.05)
    step(1250, .2)
    expect(dials.y).toBeGreaterThan(.6)
    expect(dials.x).toBeLessThan(.26)
    step(1250, 2)
    expect(dials.x).toBeWithin(.43,.48)
    expect(dials.y).toBeWithin(.74,.77)
    const other = dials.clone()
    step(8900, 1)
    for (let i=0;i<60;i++) updateInstruments(other,8900,1/60)
    expect(dials.distanceTo(other)).toBeLessThan(1e-6)
    expect(dials.x).toBeWithin(.76,.84)
    expect(dials.y).toBeWithin(.76,.81)
    step(0, .45)
    expect(dials.x).toBeGreaterThan(dials.y)
    step(0, 4)
    expect(dials.length()).toBeLessThan(.0001)
})

test('the starter fires once and the tach tracks the same idle across the audio seam', () => {
    expect(tach(0)).toEqual(0)
    expect(tach(.55)).toBeWithin(1900,2450)
    expect(tach(1.7)).toBeWithin(1000,1570)
    const idle = Array.from({length: 1200},(_,i) => tach(2.4+i/100))
    expect(Math.max(...idle)-Math.min(...idle)).toBeGreaterThan(180)
    expect(Math.min(...idle)).toBeGreaterThan(980)
    expect(Math.max(...idle)).toBeLessThan(1550)
    for (const lap of [1,2,12,100]) {
        expect(playhead(12*lap+2.42)).toBeCloseTo(2.42,6)
        expect(tach(12*lap+3.1)).toBeCloseTo(tach(3.1),5)
        const seam = 12*lap+2.4
        expect(Math.abs(tach(seam-.001)-tach(seam+.001))).toBeLessThan(12)
    }
})

test('the starter catches before the throttle opens and a held pedal bounces off 9000', () => {
    const engine = new RevCounter()
    engine.press(true,.14)
    expect(engine.rpm(.47)).toBe(tach(.47))
    expect(engine.rpm(.98)).toBeGreaterThan(4500)
    const limit = Array.from({length: 360},(_,i) => 2+i/180)
    const samples = limit.map(t => engine.rpm(t))
    expect(Math.max(...samples)).toBe(9000)
    expect(Math.min(...samples)).toBeWithin(8760,8770)
    expect(limit.some(t => engine.cutting(t))).toBeTrue()
    expect(limit.every(t => engine.cutting(t))).toBeFalse()
    expect(engine.rpm(608)).toBeWithin(8760,9001)
    expect(engine.press(false,608)).toBeTrue()
    expect(engine.cutting(608.01)).toBeFalse()
    expect(engine.rpm(609.2)).toBe(tach(609.2))
})

test('a lift triggers one backfire burst from 8000, even between frames', () => {
    for (const rpm of [4800,7999,8000,8001,9000]) {
        const engine = new RevCounter()
        const down = 1.2
        engine.press(true,down)
        const up = down+(rpm-tach(down))/6650
        expect(engine.rpm(up)).toBeCloseTo(rpm,5)
        expect(engine.press(true,up-.01)).toBeFalse()
        expect(engine.press(false,up)).toBe(rpm>=8000)
        expect(engine.press(false,up+.01)).toBeFalse()
        const falling = engine.rpm(up+.14)
        expect(falling).toBeLessThan(rpm)
        engine.press(true,up+.14)
        expect(engine.rpm(up+.14)).toBeCloseTo(falling,0)
        expect(engine.rpm(up+.33)).toBeGreaterThan(falling)
    }
})

test('looking down in the RX-7 clears the collar through a shoulder check and a resize', () => {
    const view = cabinView(.91)
    const start = view.eye.clone()
    let pan = .21
    for (const aspect of [16/9,390/844,1]) {
        const fov = view.lens(aspect)
        const angles = [-1.51,-1,-.4,0,.4,1,1.51]
        for (const yaw of angles) {
            view.turn(yaw-pan,3)
            pan = yaw
            const pitch = Math.asin(view.center.y-view.eye.y)
            const bottom = pitch - fov*Math.PI/360
            expect(-1.34/Math.tan(bottom)).toBeGreaterThan(.5-.88*Math.cos(yaw))
            expect(pitch).toBeLessThan(yaw ? -.29 : -.89)
            expect(view.eye.distanceTo(start)).toBe(0)
        }
    }
})

test('the west doorway opens to the right of a visitor facing the DJ', () => {
    const p = new Vector2(0,90)
    move(p,-66,0)
    expect(p.x).toBeGreaterThan(-45)
    move(p,0,-11)
    move(p,-80,0,false)
    expect(p.x).toBeWithin(-69.61,-69)
    expect(passage(p.x,false).loft).toBe(0)
    move(p,-12,0,true)
    expect(depth(p.x)).toBeLessThan(0)
    expect(across(p.y)).toBe(0)
    expect(eyeHeight(p.x,p.y)).toBe(-14)
    move(p,-p.x,0)
    expect(p.x).toBeCloseTo(0)
})

test('the sound lock isolates the two scenes and blends the records at the threshold', () => {
    for (let x = -44; x >= -75; x -= .25) {
        const { club,loft } = passage(x,true)
        expect(club*loft).toBe(0)
        expect(passage(x,false).loft).toBe(0)
        const { house,hall } = crossfade(x)
        expect(house+hall).toBeGreaterThan(.1)
        if (x >= -51) expect([house,hall]).toEqual([0,1])
        if (x <= -74) expect([house,hall]).toEqual([1,0])
    }
})

test('the entire sound lock can be walked in both directions without using a door control', () => {
    for (let z=76;z<=82;z+=.25) {
        const p = new Vector2(-40,z)
        move(p,-43,0)
        expect(p.x).toBeCloseTo(-83)
        move(p,43,0)
        expect(p.x).toBeCloseTo(-40)
        expect(p.y).toBe(z)
    }
})

test('walking at either visible edge slides past the jamb without pulling in passers-by', () => {
    for (const sign of [-1, 1]) for (const side of [-1, 1]) {
        const x = sign < 0 ? -40 : -81
        const p = new Vector2(x, entrance.z + side * 4.5)
        for (let i = 0; i < 180; i++) {
            const prev = p.clone()
            move(p, sign * .25, 0)
            expect(p.distanceTo(prev)).toBeLessThanOrEqual(.25)
            expect(walkable(p.x, p.y)).toBeTrue()
        }
        expect(sign * (p.x - x)).toBeGreaterThan(42)
        expect(Math.abs(p.y - entrance.z)).toBeLessThan(3.08)

        const wall = new Vector2(x, entrance.z + side * 5)
        move(wall, sign * 12, 0)
        expect(Math.abs(wall.x - x)).toBeLessThan(5)
        expect(wall.y).toBe(entrance.z + side * 5)
        const along = wall.clone()
        move(along, 0, -side * 10)
        expect(along.x).toBe(wall.x)
        expect(along.y).toBe(entrance.z - side * 5)
    }
})

test('an angled approach can reverse while loading and resume when the inner door opens', () => {
    const p = new Vector2(0, 62)
    move(p, -88, 33, false)
    expect(p.x).toBeWithin(-69.61, -69)
    move(p, 31, 0, false)
    expect(p.x).toBeGreaterThan(-44.8)
    move(p, -41, 0, true)
    expect(p.x).toBeLessThan(entrance.x)
})

test('the floating steps rise continuously to a locked door and an upstairs gallery', () => {
    const p = at(-7.3,-5.22)
    let upper = move(p,0,1.16*8)
    expect(across(p.y)).toBeCloseTo(-8.46)
    for (let sign of [-1,1]) {
        for (let k=0;k<110;k++) {
            const previous = eyeHeight(p.x,p.y,upper)
            upper = move(p,sign*.5,0,true,upper)
            expect(Math.abs(eyeHeight(p.x,p.y,upper)-previous)).toBeLessThan(.301)
        }
        if (sign === -1) {
            expect(upper).toBeTrue()
            expect(warehouseFloor(p.x,p.y,upper)).toBeCloseTo(3.52)
            const door = p.clone()
            move(door,-34,0,true,upper)
            expect(depth(door.x)).toBeWithin(-12.641,-12.56)
            const view = p.clone()
            upper = move(view,0,-42,true,upper)
            expect(across(view.y)).toBeWithin(-4.501,-4.42)
            expect(warehouseFloor(view.x,view.y,upper)).toBeCloseTo(3.52)
            move(view,80,0,true,upper)
            expect(depth(view.x)).toBeLessThan(-11.6)
            expect(warehouseFloor(view.x,view.y)).toBe(0)
        }
    }
    expect(upper).toBeFalse()
    expect(eyeHeight(p.x,p.y)).toBe(-14)
})

test('the aisle past the boots under the bridge stays open both ways', () => {
    const p = at(0,0)
    for (const q of [at(0,-1.34),at(5.87,-1.34),at(0,-1.34),at(0,0)]) {
        expect(move(p,q.x-p.x,q.y-p.y)).toBeFalse()
        expect(p.distanceTo(q)).toBeLessThan(.001)
    }
})

test('walk under the gallery, through the shutter and all the way around the island', () => {
    const p = at(-4.8,-9.6)
    for (const [u,v] of [[-4.8,-13.7],[-7.16,-13.7],[-7.16,-16.73],[-8.23,-16.73],
            [-2.24,-16.73],[-2.24,-13.81],[-4.8,-13.81],[-4.8,-9.6]]) {
        const q = at(u,v)
        const upper = move(p,q.x-p.x,q.y-p.y)
        expect(upper).toBeFalse()
        expect(p.distanceTo(q)).toBeLessThan(.001)
        expect(eyeHeight(p.x,p.y,upper)).toBe(-14)
    }
})

test('the fridge can open, reverse, and close without swinging into the visitor or moving its shelves', () => {
    const state = { softLights:false, quest: new SparkQuest(), temple: new TempleQuest() } as AppState
    const home = mechanisms(state,{ context: { currentTime:0, state:'suspended' } } as AudioListener)
    const scene = new Group()
    const parts = ['ShoeiBlue_Solid','ShoeiOrange_Solid','ColdStore_Solid','Cheese_Solid',
        'FridgeDoor_Solid','FridgeDoor_Detail','FridgeDoor_Glass'].map(name => {
        const part = new Mesh(new BoxGeometry())
        part.name = name
        scene.add(part)
        return part
    })
    home.mount(scene)
    const [frame,shelves,door,labels,racks] = parts.slice(2)
    expect(shelves.parent).toBe(frame.parent)
    expect(labels.parent).toBe(door.parent)
    expect(racks.parent).toBe(door.parent)
    const hinge = door.parent!
    const p = at(-1.85,-15.86)
    const view = new Vector3(p.x,-14,p.y)
    expect(walkable(p.x,p.y)).toBeTrue()
    expect(home.nearby(view.clone().setY(15))).toHaveLength(0)
    const [open] = home.nearby(view)
    expect(open.label).toBe('open fridge')
    open.run()
    expect(home.step(.12).fridgeLight).toBeGreaterThan(0)
    const midSwing = hinge.rotation.y
    expect(midSwing).toBeWithin(.01,1.4)
    open.run()
    expect(home.step(.12).fridgeLight).toBe(0)
    expect(hinge.rotation.y).toBe(0)
    open.run()
    for (let i=0;i<42;i++) {
        home.step(.02)
        const u = fridgeHinge.x - .871*Math.cos(hinge.rotation.y)
        const v = fridgeHinge.z + .871*Math.sin(hinge.rotation.y)
        const q = at(u,v)
        expect(walkable(q.x,q.y)).toBeFalse()
    }
    expect(hinge.rotation.y).toBeCloseTo(1.5)
    expect(home.nearby(view)[0].label).toBe('close fridge')
    expect(home.step(.02).moving).toBeFalse()
    state.softLights = true
    open.run()
    expect(home.step(.01).fridgeLight).toBe(0)
    expect(hinge.rotation.y).toBe(0)
})

test('inspection stays on the clear side of each bike and returns each helmet to its seat', () => {
    const state = { quest: new SparkQuest(), temple: new TempleQuest() } as AppState
    const home = mechanisms(state,{} as AudioListener)
    const scene = new Group()
    const shells = ['ShoeiBlue','ShoeiOrange'].map((name,i) => {
        const part = new Mesh(new BoxGeometry(.3,.3,.3))
        part.name = name + '_Solid'
        part.position.set(i*2,1.1,-12)
        scene.add(part)
        return part
    })
    home.mount(scene)
    const near = at(.32,-9.6)
    const actions = home.nearby(new Vector3(near.x,-14,near.y))
    expect(actions).toHaveLength(8)
    expect(actions.at(-1)?.label).toBe('open RX-7 hood')
    for (const [i,bike] of motorcycles.entries()) {
        const part = shells[i]
        const world = () => part.getWorldPosition(new Vector3())
        const rest = world()
        actions[i].run()
        for (let k=0;k<36;k++) home.step(.02)
        expect(world().y-rest.y).toBeCloseTo(.207)
        state.heldItem!.pivot.rotation.y += 15
        state.heldItem = undefined
        for (let k=0;k<36;k++) home.step(.02)
        expect(world().distanceTo(rest)).toBeLessThan(1e-5)
        expect(part.getWorldQuaternion(part.quaternion.clone()).w).toBeCloseTo(1)
        const view = bikeView(bike)
        view.turn(10)
        const start = view.eye.clone()
        for (let j=0;j<320;j++) {
            const x = across(view.eye.z), z = depth(view.eye.x)
            expect(z).toBeGreaterThan(-12.72)
            expect(Math.hypot(x-bike.x,z-bike.z)).toBeCloseTo(2.12)
            const other = motorcycles[1-i]
            expect(Math.hypot(x-other.x,z-other.z)).toBeGreaterThan(1.12)
            view.turn(-.01)
        }
        expect(view.eye.distanceTo(start)).toBeGreaterThan(2*entrance.units)
        view.turn(10)
        expect(view.eye.distanceTo(start)).toBeLessThan(1e-5)
    }
})

async function mountedWarehouse() {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
    const { MeshoptDecoder } = await import('meshoptimizer')
    const file = new URL('../dev/src/club/assets/warehouse.glb', import.meta.url)
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const { scene } = await loader.parseAsync(await Bun.file(file).arrayBuffer(), '')
    scene.traverse(part => {
        if (part instanceof Mesh) part.material.side = DoubleSide
    })
    const state = { quest: new SparkQuest(), temple: new TempleQuest() } as AppState
    const home = mechanisms(state,{ context: { currentTime:0, state:'suspended' } } as AudioListener)
    home.mount(scene)
    scene.position.set(entrance.x, entrance.floor, entrance.z)
    scene.rotation.y = Math.PI / 2
    scene.scale.setScalar(entrance.units)
    scene.updateMatrixWorld()
    return { scene, state, home }
}

test('a ray from the console aisle picks up only the top sleeve, revealing the record stack', async () => {
    const { scene, state, home } = await mountedWarehouse()
    const print = scene.getObjectByName('Temple_Print')!
    const jacket = scene.getObjectByName('Temple_Solid')!
    const target = new Box3().setFromObject(print).getCenter(new Vector3())
    const p = at(-7.75,-3.95)
    expect(walkable(p.x,p.y,true)).toBeTrue()
    const eye = new Vector3(p.x,-14,p.y)
    const ray = new Raycaster(eye,target.sub(eye).normalize())
    const take = home.hit(ray)!
    expect(take.label).toContain('Temple')
    take.run()
    expect(state.temple.carrying).toBeTrue()
    expect(jacket.visible || print.visible).toBeFalse()
    expect(home.step(1/60).moving).toBeTrue()
    expect(home.hit(ray)?.label).toBe('play a local file')
    expect(state.quest.progress).toBe('idle')
})

test('warehouse vinyl and its printed label turn continuously through the shader seam', async () => {
    const { scene, state, home } = await mountedWarehouse()
    const disk = scene.getObjectByName('Platter_Solid')!
    const label = scene.getObjectByName('Platter_Print')!
    const arm = scene.getObjectByName('Turntable_Solid')!
    const pivot = disk.parent!
    expect(label.parent).toBe(pivot)
    const stationary = arm.matrixWorld.clone()
    const center = new Box3().setFromObject(label).getCenter(new Vector3())
    const vinyl = { spinning:true }
    state.vinyl = vinyl as AppState['vinyl']
    const cadence = [1/60,1/30,1/75]
    let elapsed = 0
    for (let frame=0; elapsed<4*1.8; frame++) {
        const dt = cadence[frame%cadence.length]
        elapsed += dt
        const { spin } = home.step(dt)
        const angle = -2*Math.PI*elapsed/1.8
        expect(pivot.rotation.y).toBeCloseTo(angle,9)
        expect(Math.abs(spin)).toBeLessThan(2*Math.PI)
        expect(Math.cos(spin)).toBeCloseTo(Math.cos(angle),9)
        expect(Math.sin(spin)).toBeCloseTo(Math.sin(angle),9)
    }
    const previous = pivot.rotation.y
    vinyl.spinning = false
    home.step(.1)
    vinyl.spinning = true
    state.softLights = true
    home.step(.1)
    expect(pivot.rotation.y).toBe(previous)
    state.softLights = false
    home.step(.01)
    expect(pivot.rotation.y).toBeCloseTo(previous-.01*2*Math.PI/1.8,9)
    scene.updateMatrixWorld()
    expect(arm.matrixWorld.equals(stationary)).toBeTrue()
    const final = new Box3().setFromObject(label).getCenter(new Vector3())
    expect(final.distanceTo(center)).toBeLessThan(1e-5)
})

test('both notes lead to the same physical hood, repair and ignition on the exported RX-7', async () => {
    const { scene, state, home } = await mountedWarehouse()
    const { quest } = state
    const c = Math.cos(bay.yaw), s = Math.sin(bay.yaw)
    const car = (x: number,y: number,z: number) => scene.localToWorld(new Vector3(
        bay.x+x*c+z*s,y,bay.z-x*s+z*c))
    const front = car(.06,1.625,2.88)
    const side = car(1.41,1.625,.63)
    const aim = (spot: Vector3,x: number,y: number,z: number) =>
        home.hit(new Raycaster(spot,car(x,y,z).sub(spot).normalize()))
    const step = (dt: number) => {
        const {height} = home.step(dt)
        scene.updateMatrixWorld()
        return height
    }
    for (const spot of [front,side]) expect(walkable(spot.x,spot.z)).toBeTrue()
    const engine = scene.getObjectByName('Engine_Solid')!.parent!
    const leads = scene.getObjectByName('Leads_Solid')!.parent!
    const lid = scene.getObjectByName('Hood_Solid')!.parent!
    const springs = scene.getObjectByName('Struts_Solid')!.parent!
    const rods = scene.getObjectByName('Pistons_Solid')!.parent!
    expect(scene.getObjectByName('Hood_Print')!.parent).toBe(lid)
    expect(scene.getObjectByName('HoodPrint_Print')!.parent).not.toBe(lid)
    const high = step(0)
    expect(engine.visible).toBeFalse()
    expect(leads.visible).toBeFalse()
    const door = aim(side,.833,high+.45,-.4)!
    expect(door.label).toBe('look inside the RX-7')
    door.run()
    expect(state.vehicle?.kind).toBe('cabin')
    expect(quest.installed).toBeFalse()
    expect(quest.progress).toBe('idle')
    quest.read()
    state.vehicle = undefined
    const bonnet = aim(front,0,high+.68,1.62)!
    expect(bonnet.label).toBe('open RX-7 hood')
    bonnet.run()
    step(.34)
    expect(lid.rotation.x).toBeWithin(-1.08,-.05)
    expect(engine.visible).toBeTrue()
    expect(rods.parent).toBe(springs)
    expect(rods.position.y).toBeGreaterThan(0)
    bonnet.run()
    step(.51)
    expect(engine.visible).toBeFalse()
    expect(rods.position.y).toBeCloseTo(0)
    bonnet.run()
    const low = step(3)
    expect(low).toBeCloseTo(.052)
    expect(home.hoodOpen()).toBeTrue()
    expect(rods.position.y).toBeWithin(.22,.31)
    expect(aim(front,0,low+.62,1.27)).toBeUndefined()
    quest.collect()
    const fit = aim(front,0,low+.62,1.27)!
    expect(fit.label).toBe('install spark plugs')
    expect(home.nearby(front)).toContain(fit)
    bonnet.run()
    fit.run()
    expect(quest.progress).toBe('install')
    step(1)
    expect(aim(front,0,low+.62,1.27)?.label).toBe('open RX-7 hood')
    state.softLights = true
    bonnet.run()
    step(.02)
    fit.run()
    step(.02)
    expect(leads.visible).toBeTrue()
    expect(quest.progress).toBe('start')
    expect(home.nearby(front)).not.toContain(fit)
    // Sample the lower front corner, the door card, mirror and rear edge.
    for (const z of [-.68,-.36,0,.24,.49]) {
        for (const y of [.29,.46,.66,.82]) {
            expect(aim(side,.833,low+y,z)?.label).toBe(door.label)
        }
    }
    aim(side,.836,low+.553,.25)!.run()
    step(.02)
    expect(state.vehicle?.kind).toBe('cabin')
    expect(quest.progress).toBe('done')
    expect(home.hoodOpen()).toBeFalse()
    expect(engine.visible).toBeFalse()
})

test('all five cameras can be picked up from the sofa aisle, turned and put back with their labels', async () => {
    const { scene, state, home } = await mountedWarehouse()
    // Approach from the doorway and round the ficus at the end of the sofa.
    const spot = at(0,0)
    for (const point of [at(0,-1.78),at(-3.4,-1.78),at(-4.505,-.89)]) {
        move(spot,point.x-spot.x,point.y-spot.y)
        expect(spot.distanceTo(point)).toBeLessThan(1e-5)
    }
    const eye = new Vector3(spot.x,eyeHeight(spot.x,spot.y,false),spot.y)
    const far = at(-4.505,-5.24)
    const remote = new Vector3(far.x,eye.y,far.y)
    const row = [
        ['FujiXT5','Fujifilm X-T5'], ['OlympusMju','Olympus Stylus Epic'], ['MinoltaA7','Minolta α-7'],
        ['RicohGR3','Ricoh GR III ING Edition'], ['NikonFE','Nikon FE'],
    ]
    const board = new Box3().setFromObject(scene.getObjectByName('CameraShelf_Solid')!)
    expect(depth(board.min.x)).toBeGreaterThan(-.29)
    for (const [prefix,name] of row) {
        const body = scene.getObjectByName(prefix+'_Solid')!
        const detail = scene.getObjectByName(prefix+'_Detail')!
        expect(detail.parent).toBe(body.parent)
        const rest = body.matrixWorld.clone(), lettering = detail.matrixWorld.clone()
        const bounds = new Box3().setFromObject(body)
        expect(bounds.min.y).toBeCloseTo(entrance.floor+1.411*entrance.units,2)
        const center = bounds.getCenter(new Vector3())
        expect(walkable(spot.x,center.z)).toBeTrue()
        const aim = (origin: Vector3) => new Raycaster(origin,center.clone().sub(origin).normalize())
        expect(home.hit(aim(remote))).toBeUndefined()
        const action = home.hit(aim(eye))!
        expect(action.label).toBe('inspect '+name)
        expect(home.nearby(eye)).toContain(action)
        action.run()
        const item = state.heldItem!
        expect(item.title).toBe(name)
        expect(home.nearby(eye)).toHaveLength(0)
        for (let i=0;i<32;i++) home.step(.02)
        item.pivot.rotation.y = Math.PI*5.25
        home.step(.02)
        scene.updateMatrixWorld()
        const held = new Box3().setFromObject(body)
        expect(held.min.y).toBeGreaterThan(board.max.y)
        expect(item.pivot.getWorldPosition(new Vector3()).distanceTo(item.center)).toBeLessThan(1e-5)
        expect(home.shelfGap.y).toBe(1)
        state.heldItem = undefined
        for (let i=0;i<32;i++) home.step(.02)
        scene.updateMatrixWorld()
        expect(body.matrixWorld.equals(rest)).toBeTrue()
        expect(detail.matrixWorld.equals(lettering)).toBeTrue()
        expect(home.shelfGap.y).toBe(0)
    }
})

test('the lift controls are accessible from the aisle and both prints block lift hits', async () => {
    const { home, scene } = await mountedWarehouse()
    const c = Math.cos(bay.yaw), s = Math.sin(bay.yaw)
    const controls = (side: number) => at(bay.x+side*c-.12*s,bay.z-side*s-.12*c)
    const aisle = at(5.2,-4.14), panel = controls(1.79), visitor = controls(2.44)
    const p = aisle.clone()
    move(p,visitor.x-p.x,visitor.y-p.y,true)
    expect(p.distanceTo(visitor)).toBeLessThan(.001)
    const origin = new Vector3(p.x,-14,p.y)
    const button = new Vector3(panel.x,entrance.floor+1.367*entrance.units,panel.y)
    expect(home.hit(new Raycaster(origin,button.sub(origin).normalize()))?.label).toBe('raise or lower the lift')
    move(p,aisle.x-p.x,aisle.y-p.y,true)
    expect(p.distanceTo(aisle)).toBeLessThan(.001)

    const post = (along: number) => at(bay.x-1.547*c+along*s, bay.z+1.547*s+along*c)
    const spot = post(1.1)
    expect(walkable(spot.x,spot.y)).toBeTrue()
    const eye = new Vector3(spot.x,-14,spot.y)
    expect(home.nearby(eye).map(a => a.label)).toEqual([
        'cycle RX-7 pop-up headlights', 'raise or lower the lift', 'look inside the RX-7', 'open RX-7 hood',
    ])
    const face = post(.0444)
    const aim = (y: number) => new Vector3(face.x, entrance.floor+y*entrance.units, face.y)
    const hit = (y: number) => home.hit(new Raycaster(eye, aim(y).sub(eye).normalize()))
    for (const y of [1.731,1.425,1.607,1.288,1.58]) expect(hit(y)).toBeUndefined()
    expect(hit(2.02)?.label).toBe('raise or lower the lift')

    const framed = contactSheet(scene)!
    for (const aspect of [390/844,16/9]) {
        const camera = new PerspectiveCamera(75,aspect)
        const back = post(-1.1)
        camera.position.set(back.x,-14,back.y)
        camera.lookAt(aim(1.58))
        expect(framed(camera,1)).toBeFalse()
        camera.position.copy(eye)
        expect(framed(camera,1)).toBeFalse()
        camera.lookAt(aim(1.58))
        expect(framed(camera,.4)).toBeFalse()
        expect(framed(camera,.5)).toBeTrue()
    }
})

test('the tyre rack aisle leads to both supermotos and all the way around the lift', () => {
    const state = { quest: new SparkQuest(), temple: new TempleQuest() } as AppState
    const home = mechanisms(state,{} as AudioListener)
    const p = at(0,-1.7)
    const aisle = at(5.2,-1.7)
    move(p,aisle.x-p.x,aisle.y-p.y,true)
    expect(p.distanceTo(aisle)).toBeLessThan(.001)
    const eye = new Vector3(p.x,-14,p.y)
    const actions = home.nearby(eye)
    for (const bike of enduros) {
        for (const along of [-.744,0,.32,.744]) {
            const point = at(bike.x+along*bike.sin,bike.z+along*bike.cos)
            expect(walkable(point.x,point.y)).toBeFalse()
        }
        actions.find(a => a.label === 'inspect '+bike.name)!.run()
        expect(state.vehicle?.kind).toBe('bike')
        expect(home.nearby(eye)).toHaveLength(0)
        state.vehicle = undefined
    }
    expect(actions.some(a => a.label.includes('MT-10'))).toBeFalse()
    // Reach both sides of the bay and retrace the tyre aisle on a long step.
    for (const [u,v] of [[5.2,-4.14],[5.2,-9.3],[1.16,-9.3],[1.16,-8.1],
        [1.16,-9.3],[7.4,-9.3],[7.4,-4.5],[5.2,-4.5],[5.2,-1.7],[0,-1.7]]) {
        const next = at(u,v)
        move(p,next.x-p.x,next.y-p.y,true)
        expect(p.distanceTo(next)).toBeLessThan(.001)
    }
    for (const [u,v] of [[3.88,-11.53],[5.2,-11.54],[4.84,-4.14],[1.16,-8.24]]) {
        const old = at(u,v)
        expect(walkable(old.x,old.y)).toBeTrue()
    }
    const toolbox = at(8.09,-9.6)
    expect(walkable(toolbox.x,toolbox.y)).toBeFalse()
})

test('reach the open 13B from the tyre aisle and hand-turn the shaft without moving the stand', async () => {
    const { scene, state, home } = await mountedWarehouse()
    const spot = at(7.4,-5.7)
    for (const next of [at(7.4,-9.3), at(6.6,-9.77)]) {
        move(spot,next.x-spot.x,next.y-spot.y)
        expect(spot.distanceTo(next)).toBeLessThan(.001)
    }
    const base = at(rebuild.x,rebuild.z)
    const blocked = spot.clone()
    move(blocked,base.x-spot.x,base.y-spot.y)
    expect(blocked.distanceTo(base)/entrance.units).toBeWithin(.45,.58)
    const eye = new Vector3(spot.x,eyeHeight(spot.x,spot.y),spot.y)
    const top = new Vector3(base.x,entrance.floor+rebuild.y*entrance.units,base.y)
    const ray = new Raycaster(eye,top.clone().sub(eye).normalize())
    const action = home.hit(ray)
    expect(action?.label).toBe('inspect Mazda 13B')
    action!.run()
    const item = state.heldItem!
    expect(home.nearby(eye)).toEqual([])
    expect(item.pivot.getWorldPosition(new Vector3()).distanceTo(top)).toBeLessThan(.001)
    const stand = scene.getObjectByName('Rebuild_Solid')!
    const rotor = scene.getObjectByName('Rotor13B_Solid')!
    const shaft = scene.getObjectByName('Shaft13B_Solid')!
    const fixed = stand.matrixWorld.clone()
    const axis = new Vector3(1,0,0)
    const direction = (obj: typeof rotor) => axis.clone().transformDirection(obj.matrixWorld)
    const gearStart = direction(rotor), shaftStart = direction(shaft)
    for (const turn of [Math.PI/2, -Math.PI/3, Math.PI*2, 0]) {
        item.pivot.rotation.y = turn
        expect(home.step(1/60).moving).toBeTrue()
        scene.updateMatrixWorld()
        expect(direction(rotor).angleTo(gearStart)).toBeCloseTo(Math.abs(turn)/3,5)
        expect(direction(shaft).angleTo(shaftStart)).toBeCloseTo(Math.acos(Math.cos(turn)),5)
        const journal = rotor.parent!.getWorldPosition(new Vector3())
        expect(journal.distanceTo(top)/entrance.units).toBeCloseTo(.0165,5)
        expect(stand.matrixWorld.equals(fixed)).toBeTrue()
    }
    state.heldItem = undefined
    expect(home.hit(ray)).toBe(action)
})

test('taking Temple exposes the local crate and keeps Spiralled playing', () => {
    const hits: string[] = []
    const temple = new TempleQuest()
    temple.prepare = () => hits.push('Temple')
    const state = { temple, vinyl: {
        toggle: () => hits.push('player'),
        coldEarth: () => hits.push('Spiralled'),
        browse: () => hits.push('crate'),
    } } as unknown as AppState
    const home = mechanisms(state,{} as AudioListener)
    const p = at(-7.74,-3.18)
    const eye = new Vector3(p.x,-14,p.y)
    const actions = home.nearby(eye)
    for (const a of actions) a.run()
    actions[2].run()
    expect(temple.carrying).toBeTrue()
    home.nearby(eye)[2].run()
    expect(hits).toEqual(['player','Spiralled','Temple','crate'])
})

test('both RX-7 pop-ups use one hinge, even with a reversal mid-stroke', () => {
    const home = mechanisms({ softLights:false, quest: new SparkQuest(), temple: new TempleQuest() } as AppState,
        { context:{ currentTime:0, state:'suspended' } } as AudioListener)
    const scene = new Group()
    const lamps = ['LeftEye_Solid','RightEye_Solid'].map(name => {
        const lamp = new Mesh(new BoxGeometry())
        lamp.name = name
        scene.add(lamp)
        return lamp
    })
    home.mount(scene)
    const p = at(0,-3)
    const [pop] = home.nearby(new Vector3(p.x,-14,p.y))
    const [left,right] = lamps
    expect(left.parent).toBe(right.parent)
    const hinge = left.parent!
    expect(hinge.rotation.x).toBeCloseTo(-.637)
    expect(home.step(0).headlights).toBe(1)
    pop.run()
    expect(home.step(.06).headlights).toBeWithin(.3,.6)
    expect(home.step(.10).headlights).toBe(0)
    expect(hinge.rotation.x).toBeWithin(-.48,-.25)
    pop.run()
    expect(home.step(.61).headlights).toBe(1)
    expect(hinge.rotation.x).toBeCloseTo(-.637)
    pop.run()
    expect(home.step(.61).headlights).toBe(0)
    expect(hinge.rotation.x).toBe(0)
})

test('looking around the RX-7 keeps the lens fixed to the seat as the lift travels', () => {
    const state = { softLights: false, quest: new SparkQuest(), temple: new TempleQuest() } as AppState
    const home = mechanisms(state,{ context: { currentTime: 0, state: 'suspended' } } as AudioListener)
    home.mount(new Group())
    const p = at(0,-3)
    const [,lift,inside] = home.nearby(new Vector3(p.x,-14,p.y))
    lift.run()
    inside.run()
    const view = state.vehicle
    if (view?.kind !== 'cabin') throw new Error('Missing driver view')

    const start = view.eye.clone()
    for (let i=0; i<140; i++) {
        const {height} = home.step(.017)
        const direction = i%2 ? 1 : -1
        view.turn(direction*4,direction*3)
        expect(view.eye.x).toBe(start.x)
        expect(view.eye.z).toBe(start.z)
        expect(view.eye.y).toBeCloseTo(entrance.floor+(height+driver.eyeY)*entrance.units,6)
        expect(view.center.distanceTo(view.eye)).toBeCloseTo(1,6)
        expect(Math.sign(view.center.y-view.eye.y)).toBe(-direction)
    }
    expect(view.eye.y-start.y).toBeCloseTo((.052-.91)*entrance.units,6)
})

test('solid furniture, lift bay, bikes and server cabinet all block the camera', () => {
    for (const [u,v] of [[bay.x,bay.z],[-.17,-11.58],[1.65,-11.34],[-8.54,-.73],
            [-4.8,-3.1],[-8.88,-3.17],[-4.495,-15.35],[6.26,-12.5],[-5.66,-17.8]]) {
        const p = at(u,v)
        expect(walkable(p.x,p.y)).toBeFalse()
    }
})
