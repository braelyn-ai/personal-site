import { interact } from '../easterEggs'
import { did } from '../club/analytics'
import * as T from 'three'
import type { AppState } from '../types'
import { templeTitle } from '../club/templeQuest'
import { seatedPitch } from '../club/path'
import { actions as labels, type ActionId } from '../club/places'
import { across, bay, depth, driver, enduros, entrance, fridgeHinge, motorcycles, rebuild } from './plan'
import { bySofa, seatEllie, website } from './ellie'

type Action = { label: string, run(): void }
type Inspection = {
    offset: T.Vector3, view: T.Vector3, width: number, height: number,
    upright?: T.Quaternion, aimY?: number, onShelf?: boolean,
}

// Mesh prefix, analytics ID and width of the inspection frame in metres.
export const shelfCameras = [
    ['FujiXT5','xt5',.206], ['OlympusMju','mju',.168], ['MinoltaA7','a7',.222],
    ['RicohGR3','gr3',.156], ['NikonFE','fe',.216],
] as const

// Orbit the parked bike instead of rotating it on its side stand. Each
// has a clear arc between the other bike, the rear wall and the bench.
export function bikeView(bike: typeof motorcycles[number] | typeof enduros[number]) {
    const { units, floor } = entrance
    const trail = 'start' in bike
    const axleLine = new T.Vector3(entrance.x+units*bike.z,floor,entrance.z-units*bike.x)
    let angle = trail ? bike.start : bike.yaw + (bike.x > 0 ? .863 : -.613)
    const view = {
        kind: 'bike' as const, center: new T.Vector3(), eye: new T.Vector3(), width: 0, height: 0,
        fixedOrbit: trail,
        turn(delta: number) {
            angle = T.MathUtils.clamp(angle-delta,bike.left,bike.right)
            const cs = Math.cos(angle), sn = Math.sin(angle)
            const front = Math.cos(angle-bike.yaw), side = Math.sin(angle-bike.yaw)
            // The tall forks lean on the stand, and the nearest tyre is
            // a metre closer head-on. Pan down and across as it comes near.
            const pan = trail ? front*(.092-.42*side) : 0
            const aim = trail ? .675-.288*front*front-.034*side : .624
            const height = trail ? .915+.286*front*front : .781
            view.center.set(-pan*sn,aim,-pan*cs).multiplyScalar(units).add(axleLine)
            view.eye.set(2.12*cs,height,-2.12*sn).multiplyScalar(units).add(axleLine)
            view.width = units*(trail ? 1.44+1.22*Math.abs(side) : 1.39+1.18*Math.abs(side))
            view.height = units*(trail ? 1.81+.59*front*front : 1.64+.72*front*front)
        },
    }
    view.turn(0)
    return view
}

// The lens stays where the driver's eyes would be. A look only changes
// direction, even in portrait and while the carriage is travelling.
export function cabinView(lift: number) {
    const { x, z, floor, units } = entrance
    const cs = Math.cos(bay.yaw), sn = Math.sin(bay.yaw)
    const eye = new T.Vector3(
        x+units*(bay.z-driver.x*sn+driver.eyeZ*cs), 0,
        z-units*(bay.x+driver.x*cs+driver.eyeZ*sn))
    const center = new T.Vector3()
    let pan = .21, pitch = -.341, fov = 85
    const view = {
        kind: 'cabin' as const, eye, center,
        lens(aspect: number) {
            const next = aspect < 1 ? 102 : 85
            if (next !== fov) {
                fov = next
                view.turn(0)
            }
            return fov
        },
        turn(dx: number, dy = 0) {
            pan = T.MathUtils.clamp(pan+dx,-1.51,1.51)
            const lower = Math.max(-1.082,seatedPitch(pan,fov,1.34,.88))
            pitch = T.MathUtils.clamp(pitch-dy,lower,.297)
            const yaw = bay.yaw-pan
            center.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.sin(yaw)*Math.cos(pitch)).add(eye)
        },
        follow(height: number) {
            eye.y = floor + (height+driver.eyeY)*units
            center.y = eye.y + Math.sin(pitch)
        },
    }
    view.follow(lift)
    view.turn(0)
    return view
}

// Pivot and mounting points are baked in metres in scripts/club/home.
// Reparent before applying the building transform so that these offsets
// work for both the print surfaces and the solid geometry.
export function mechanisms(state: AppState, listener: T.AudioListener) {
    const carriage = new T.Group()
    carriage.position.y = .91
    // Both pop-ups share one transverse hinge, even when reversing mid-lift.
    function pivot(y: number, z: number, angle = 0) {
        const group = new T.Group()
        group.position.set(bay.x+z*Math.sin(bay.yaw),y,bay.z+z*Math.cos(bay.yaw))
        group.rotation.set(angle,bay.yaw,0,'YXZ')
        return group
    }
    const hinge = pivot(.698,1.683)
    const hood = pivot(.837,.617), dashboard = pivot(0,0)
    const motor = new T.Group(), leads = new T.Group()
    // Both gas springs share this axis. The socket at the top follows
    // the bracket on the rotating lid (see enginebay.strut).
    const springs = pivot(.666,1.397,Math.atan2(-.459,.125))
    const pistons = new T.Group(), retracted = Math.hypot(.125,.459)
    springs.add(pistons)
    motor.add(leads,springs)
    motor.visible = false
    let popped = false, stroke = 0
    const lever = new T.Group()
    lever.position.set(-7.872,4.631,-12.673)
    const platter = new T.Group()
    platter.position.set(-8.884,.833,-2.931)
    const door = new T.Group()
    door.position.set(fridgeHinge.x,0,fridgeHinge.z)

    // Match the 15 mm eccentricity, initial rotor phase and scale in
    // rebuild.py. Dragging turns the shaft. Its offset journal carries
    // the rotor round the bore while the gear turns it back on the pin.
    const shaft = new T.Group(), rotor = new T.Group()
    shaft.position.set(rebuild.x, rebuild.y, rebuild.z)
    const phase = 3*.217 - rebuild.yaw
    rotor.position.set(.0165*Math.cos(phase), 0, .0165*Math.sin(phase))
    shaft.add(rotor)
    let lastTurn = 0

    let lift = carriage.position.y, raised = true, lock = 0, opened = false, swing = 0
    const targets: T.Mesh[] = [], underHood: T.Mesh[] = []
    const printArea = new T.Box3()
    const actions = new Map<T.Object3D,Action>()
    let guest: ReturnType<typeof seatEllie> | undefined
    const relaxHair = new T.Matrix4()
    let contextTime = 0
    function click(hz: number,seconds: number,delay = 0) {
        const ctx = listener.context
        const start = ctx.currentTime+delay
        if (ctx.state !== 'running' || start < contextTime) return
        contextTime = start+.04
        const osc = ctx.createOscillator(), envelope = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(hz,start)
        osc.frequency.exponentialRampToValueAtTime(hz*.31,start+seconds)
        envelope.gain.setValueAtTime(.0001,start)
        envelope.gain.exponentialRampToValueAtTime(.083,start+.003)
        envelope.gain.exponentialRampToValueAtTime(.0001,start+seconds)
        osc.connect(envelope).connect(listener.getInput())
        osc.start(start)
        osc.stop(start+seconds)
    }
    const raise = {
        label: 'raise or lower the lift',
        run() {
            interact('lift')
            lift = lift > .45 ? .052 : 1.24
            click(190,.16)
        },
    }
    const headlights = {
        label: 'cycle RX-7 pop-up headlights',
        run() {
            interact('lights')
            raised = !raised
            click(337,.12)
        },
    }
    const cabin = {
        label: 'look inside the RX-7',
        run() {
            popped = false
            state.vehicle = cabinView(carriage.position.y)
            // Count a visit to the seat even when there's no ignition.
            if (!state.quest.installed) return did('cabin')
            state.quest.enterCar()
            did('start_rx7')
            interact('cabin')
        },
    }
    const bonnet = {
        get label() { return popped ? 'close RX-7 hood' : 'open RX-7 hood' },
        run() {
            popped = !popped
            if (popped) {
                lift = .052
                did('hood')
            }
        },
    }
    const fitPlugs = {
        label: 'install spark plugs',
        run() {
            if (popped && stroke >= .85 && state.quest.progress === 'install') {
                state.quest.install()
                did('install')
            }
        },
    }
    const bedroom = {
        label: 'try bedroom door · locked',
        run() {
            interact('bedroom')
            lock = .47
            click(769,.118)
            click(452,.09,.16)
        },
    }
    const fridge = {
        get label() { return opened ? 'close fridge' : 'open fridge' },
        run() {
            opened = !opened
            if (opened) interact('fridge')
            click(opened ? 278 : 132,.137)
        },
    }
    const jacket: T.Mesh[] = []
    let removedSleeve = false
    const sleeve = {
        label: 'pick up '+templeTitle,
        run() {
            if (!state.temple.pickUp()) return
            for (const mesh of jacket) mesh.visible = false
            removedSleeve = true
            interact('temple')
        },
    }
    const crate = {
        label: 'play a local file',
        run() { state.vinyl?.browse() },
    }
    const coldEarth = {
        label: 'Spiralled · Mohican Sun',
        run() { interact('cold_earth'); state.vinyl?.coldEarth() },
    }
    const player = {
        get label() { return 'play or pause vinyl · '+(state.vinyl?.title ?? 'Spiralled · Mohican Sun') },
        run() { interact('vinyl'); state.vinyl?.toggle() },
    }
    const identity = new T.Quaternion()
    const bikes = [...motorcycles,...enduros].map(bike => ({
        mesh: bike.mesh,
        action: {
            label: 'inspect '+bike.name,
            run() {
                state.vehicle = bikeView(bike)
                interact(bike.mesh === 'MT10' ? 'mt10' : bike.mesh === 'SuperDuke' ? 'duke' : bike.mesh === 'EXC500' ? 'exc500' : 'fe501')
            },
        },
    }))
    // Keep the solid and its lettering together. The pivot stays in
    // warehouse space, even when the user turns an object several times.
    function pickup(name: string, id: ActionId, framing: Inspection) {
        const { offset, view, width, height, upright = identity, aimY = 0, onShelf = false } = framing
        const pivot = new T.Group(), inner = new T.Group(), base = new T.Vector3()
        const title = onShelf ? labels[id] : undefined
        const action = {
            label: 'inspect '+(title ?? id+' Shoei'),
            run() {
                const center = base.clone().add(offset)
                center.y += aimY
                pivot.parent!.localToWorld(center)
                const eye = view.clone().multiplyScalar(entrance.units).add(center)
                interact(id)
                state.heldItem = { pivot, title, center, eye, width: width*entrance.units, height: height*entrance.units }
            },
        }
        return { name, pivot, inner, base, offset, upright, onShelf, action, amount:0, previous:0 }
    }
    const helmets = ['Blue','Orange'].map(color => {
        // Reverse the pitch of the neck opening and the lean of the bike
        // for inspection. Turning the helmet should turn around its own axis.
        const bike = motorcycles[color === 'Blue' ? 0 : 1].yaw
        const seat = color === 'Blue' ? -.21 : -.39
        const rest = new T.Quaternion().setFromEuler(new T.Euler(0,bike,-.067,'YZX'))
            .multiply(new T.Quaternion().setFromEuler(new T.Euler(-.334,seat,0,'YXZ')))
        const upright = new T.Quaternion().setFromEuler(new T.Euler(0,bike+seat,0)).multiply(rest.invert())
        return pickup('Shoei'+color,color === 'Blue' ? 'blue' : 'orange',{
            offset:new T.Vector3(0,.207,0), view:new T.Vector3(.65,.097,-.024),
            width:.472, height:.438, upright, aimY:-.016,
        })
    })
    // Pull each camera forward over the shelf lip before turning it.
    const shelfGap = new T.Vector2()
    const collection = shelfCameras.map(([name,id,width]) => pickup(name,id,{
        offset:new T.Vector3(0,.192,-.134), view:new T.Vector3(-.34,.111,.038),
        width, height:width*.82, onShelf:true,
    }))
    const items = [...helmets,...collection]
    const shelf = collection.map(item => item.action)
    const bayActions = [headlights,raise,cabin,bonnet]
    const engine = {
        label: 'inspect '+labels.rebuild,
        run() {
            const { units } = entrance
            const center = shaft.getWorldPosition(new T.Vector3())
            const eye = new T.Vector3(.36*Math.cos(rebuild.yaw), .54, -.36*Math.sin(rebuild.yaw))
                .multiplyScalar(units).add(center)
            center.y -= .012*units
            state.heldItem = { pivot: shaft, title: labels.rebuild, center, eye, width: .46*units, height: .41*units }
            interact('rebuild')
        },
    }
    const engineOnly = [engine], bench = [...bayActions,engine]
    const road = bikes.slice(0,motorcycles.length)
    const trail = bikes.slice(motorcycles.length).map(bike => bike.action)
    const bikesOnly = [...helmets.map(h => h.action),...road.map(bike => bike.action)]
    const both = [...bikesOnly,...bayActions]
    const corner = [...trail,...bayActions]

    function mount(scene: T.Group) {
        scene.add(shaft)
        for (const item of items) {
            const bounds = new T.Box3()
            for (const child of scene.children) if (child.name.startsWith(item.name+'_')) bounds.expandByObject(child)
            bounds.getCenter(item.base)
            item.pivot.position.copy(item.base)
            item.pivot.add(item.inner)
            scene.add(item.pivot)
        }
        for (const child of [...scene.children]) {
            if (!(child instanceof T.Mesh)) continue
            const name = child.name.split('_')[0]
            if (name === 'LiftArms' || name === 'FC') carriage.add(child)
            if (name === 'LeftEye' || name === 'RightEye') hinge.attach(child)
            if (name === 'Hood') hood.attach(child)
            if (name === 'Struts') springs.attach(child)
            if (name === 'Pistons') pistons.attach(child)
            if (name === 'Engine') motor.add(child)
            if (name === 'Leads') leads.add(child)
            if (name === 'LockLever') lever.attach(child)
            if (name === 'Platter') platter.attach(child)
            if (name === 'Temple') {
                jacket.push(child)
                child.visible = state.temple.available
            }
            if (name === 'FridgeDoor') door.attach(child)
            if (name === 'Shaft13B') shaft.attach(child)
            if (name === 'Rotor13B') rotor.attach(child)
            const item = items.find(h => name===h.name)
            if (item) item.inner.attach(child)
            const action = name.startsWith('Ellie') ? website :
                ['Rebuild','Rotor13B','Shaft13B'].includes(name) ? engine :
                ['LiftPanel','Posts','LiftArms'].includes(name) ? raise :
                name === 'Hood' ? bonnet : name === 'Engine' ? fitPlugs :
                child.name === 'FC_Glass' || child.name === 'FC_Detail' ? cabin :
                ['LeftEye','RightEye','FC'].includes(name) ? headlights :
                ['BedroomDoor','LockLever','LockLight'].includes(name) ? bedroom :
                ['Turntable','Platter'].includes(name) ? player :
                name === 'ColdEarth' ? coldEarth :
                ['ColdStore','FridgeDoor','Cheese'].includes(name) ? fridge :
                name === 'Temple' ? sleeve : name === 'Crate' ? crate : item?.action ?? bikes.find(bike => name === bike.mesh)?.action
            if (action) actions.set(child,action)
            const print = name === 'DriverPrint' || name === 'HoodPrint'
            if (print) printArea.expandByObject(child)
            if (name === 'Engine') underHood.push(child)
            else if (action || child.name === 'Lounge_Solid' || name === 'CameraShelf' || print) targets.push(child)
        }
        // Include the few millimetres between the prints and their mounting face.
        printArea.expandByScalar(.012)
        hinge.rotation.x = -.637
        carriage.add(hinge,hood,motor,dashboard)
        scene.add(carriage,lever,platter,door)
        if (scene.getObjectByName('Ellie_Solid')) guest = seatEllie(scene,relaxHair)
    }

    function inReach(position: T.Vector3): Action[] {
        if (state.heldItem || state.vehicle) return []
        const x = across(position.z), z = depth(position.x)
        if (z < -13.46 && x > -5.25 && position.y < entrance.floor + 3*entrance.units) return [fridge]
        if (position.y > entrance.floor + 3*entrance.units && z < -9.86 && x < -7.52) return [bedroom]
        const nearBay = Math.hypot(x-bay.x,z-bay.z) < 5.7
        if (Math.hypot(x-rebuild.x,z-rebuild.z)<2.6) return nearBay ? bench : engineOnly
        if (x > 3.65 && z > -6.48) return nearBay ? corner : trail
        if (z < -8.13 && z > -12.98 && x > -3.27 && x < 4.42) return nearBay ? both : bikesOnly
        const visiting = guest && bySofa(position)
        const byCameras = Math.abs(x+4.505)<1.36 && z> -2.35 && position.y<entrance.floor+2.6*entrance.units
        if (x < -5.15 && z > -5.4) {
            const selection = state.temple.available ? sleeve : crate
            const hiFi = visiting ? [player,coldEarth,selection,website] : [player,coldEarth,selection]
            return byCameras ? [...shelf,...hiFi] : hiFi
        }
        if (byCameras) return visiting ? [...shelf,website] : shelf
        if (visiting) return nearBay ? [...bayActions,website] : [website]
        if (nearBay) return bayActions
        return []
    }
    function nearby(position: T.Vector3) {
        const options = inReach(position)
        return popped && stroke >= .85 && state.quest.progress === 'install' && options.includes(bonnet) ?
            [...options,fitPlugs] : options
    }
    // The driver's window is rolled down. A ray through the opening can
    // otherwise hit the passenger door, or miss the car altogether.
    const windowPlane = new T.Plane(new T.Vector3(1,0,0),-.819)
    const localRay = new T.Ray(), inverse = new T.Matrix4(), windowHit = new T.Vector3()
    function throughWindow(ray: T.Ray, limit: number) {
        localRay.copy(ray).applyMatrix4(inverse.copy(dashboard.matrixWorld).invert())
        if (localRay.direction.x >= 0 || !localRay.intersectPlane(windowPlane,windowHit)) return false
        const {y,z} = windowHit
        return y>.68 && y<1.09 && z>-.74 && z<.54-(y-.68)*.85 &&
            localRay.origin.distanceTo(windowHit)*entrance.units <= limit
    }
    function hit(ray: T.Raycaster) {
        const available = nearby(ray.ray.origin)
        if (!available.length) return
        // Raycaster visits hidden children too. The whole engine is culled
        // until the panel lifts, including when aiming through the grille.
        const hits = ray.intersectObjects(targets,false)
        if (motor.visible && available.includes(bonnet)) ray.intersectObjects(underHood,false,hits)
        const match = hits.find(hit => hit.object.visible)
        if (available.includes(cabin) && throughWindow(ray.ray,Math.min(4.8*entrance.units,match?.distance ?? Infinity))) return cabin
        if (!match || match.distance>4.8*entrance.units) return
        const action = actions.get(match.object)
        // Keep the narrow gap between the photos inert too. Aiming at
        // both together should never offer the lift or move the car.
        if (match.object.name.startsWith('Posts_') && match.object.parent &&
            printArea.containsPoint(match.object.parent.worldToLocal(match.point))) return
        if (action === headlights && match.object.name.startsWith('FC_') && available.includes(cabin)) {
            const pt = dashboard.worldToLocal(match.point.clone())
            const u = pt.x, v = pt.z
            // From the aisle the mirror occludes the forward edge of
            // the door, particularly after the car has been lowered.
            if (u>.701 && v>-.795 && v<.58 && pt.y>=.199 && pt.y<1.005) return cabin
            if (Math.abs(u)<.754 && v>-.852 && v<.524 && pt.y>.34 && pt.y<1.17) return cabin
            // From below the lift, only the rolled-over lip or the
            // narrow shoulder of a wing may be visible at eye level.
            if (!popped && (Math.abs(u)<.423 && v>1.91 && pt.y>.504 ||
                Math.abs(u)<.825 && v>.76 && v<1.7 && pt.y>.649)) return bonnet
            if (available.includes(fitPlugs) && Math.abs(u)<.686 &&
                v>.774 && v<1.64 && pt.y>.36) return fitPlugs
        }
        if (action && available.includes(action)) return action
    }

    function step(dt: number, eye?: T.Vector3) {
        let moving = lastTurn !== shaft.rotation.y
        if (moving) {
            lastTurn = shaft.rotation.y
            // The net rotation relative to the housing is one third of the shaft's.
            rotor.rotation.y = -2 * lastTurn / 3
        }
        if (eye && guest) guest(eye,dt,state.softLights)
        const ease = (value: number, target: number, speed: number) => {
            if (value === target) return value
            moving = true
            if (state.softLights || Math.abs(target-value) <= dt*speed) return target
            return value + Math.sign(target-value)*dt*speed
        }
        carriage.position.y = ease(carriage.position.y,lift,.478)
        const next = ease(stroke,popped ? 1 : 0,1.22)
        if (next !== stroke) {
            stroke = next
            hood.rotation.x = -1.083*T.MathUtils.smoothstep(stroke,0,1)
            motor.visible = stroke>0
            const c = Math.cos(hood.rotation.x), s = Math.sin(hood.rotation.x)
            const dy = .837-.666-.046*c-.321*s
            const dz = .617-1.397-.046*s+.321*c
            springs.rotation.x = Math.atan2(dz,dy)
            pistons.position.y = Math.hypot(dy,dz)-retracted
        }
        if (leads.visible !== state.quest.installed) {
            leads.visible = state.quest.installed
            moving = true
        }
        if (state.vehicle?.kind === 'cabin') state.vehicle.follow(carriage.position.y)
        swing = ease(swing,opened ? 1 : 0,1.52)
        door.rotation.y = 1.5 * T.MathUtils.smoothstep(swing,0,1)
        shelfGap.y = 0
        for (const item of items) {
            const turn = item.pivot.rotation
            const held = state.heldItem?.pivot === item.pivot
            if (!held && turn.y !== 0) {
                turn.y = ease(Math.atan2(Math.sin(turn.y),Math.cos(turn.y)),0,6.65)
            }
            if (held || item.amount > 0) {
                item.amount = ease(item.amount,held ? 1 : 0,2.1)
                const t = T.MathUtils.smoothstep(item.amount,0,1)
                item.inner.quaternion.slerpQuaternions(identity,item.upright,t)
                item.pivot.position.copy(item.base).addScaledVector(item.offset,t)
                if (item.onShelf && t>shelfGap.y) shelfGap.set(item.base.x,t)
            }
            moving ||= item.previous !== turn.y
            item.previous = turn.y
        }
        hinge.rotation.x = ease(hinge.rotation.x,raised ? -.637 : 0,1.93)
        lock = Math.max(0,lock-dt)
        lever.rotation.z = state.softLights ? 0 : .228*Math.sin(lock*Math.PI/.47)**2
        // Keep the physical rotation continuous at 33⅓ rpm. Only the shader
        // needs a bounded angle so its fine strobe marks retain precision.
        const turn = 2*Math.PI
        if (state.vinyl?.spinning && !state.softLights) platter.rotation.y -= dt*turn/1.8
        const spin = platter.rotation.y % turn
        // Refresh the sun shadow once the top sleeve has been lifted.
        moving ||= removedSleeve
        removedSleeve = false
        return { moving, spin, lock: lock > 0 ? 1 : 0, height: carriage.position.y,
            headlights: T.MathUtils.smoothstep(-hinge.rotation.x,.441,.625),
            fridgeLight: T.MathUtils.smoothstep(swing,.04,.32) }
    }
    return { mount, nearby, hit, step, relaxHair, shelfGap, dashboard, hoodOpen: () => popped }
}
