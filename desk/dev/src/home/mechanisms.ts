import * as T from 'three'
import type { AppState } from '../types'
import { across, bay, depth, entrance, fridgeHinge, motorcycles } from './plan'

type Action = { label: string, run(): void }

// Orbit the parked bike instead of rotating it on its side stand. Each
// has a clear arc between the other bike, the rear wall and the bench.
export function bikeView(bike: typeof motorcycles[number]) {
    const { units, floor } = entrance
    const center = new T.Vector3(entrance.x+units*bike.z,floor+units*.624,entrance.z-units*bike.x)
    let angle = bike.yaw + (bike.x > 0 ? .863 : -.613)
    const view = {
        center, eye: new T.Vector3(), width: 0, height: 0,
        turn(delta: number) {
            angle = T.MathUtils.clamp(angle-delta,bike.left,bike.right)
            view.eye.set(2.12*Math.cos(angle),.157,-2.12*Math.sin(angle)).multiplyScalar(units).add(center)
            view.width = units*(1.39 + 1.18*Math.abs(Math.sin(angle-bike.yaw)))
            // The nearest tyre is nearly a metre closer head-on.
            view.height = units*(1.64 + .72*Math.cos(angle-bike.yaw)**2)
        },
    }
    view.turn(0)
    return view
}

// Pivot and mounting points are baked in metres in scripts/club/home.
// Reparent before applying the building transform so that these offsets
// work for both the print surfaces and the solid geometry.
export function mechanisms(state: AppState, listener: T.AudioListener) {
    const carriage = new T.Group()
    carriage.position.y = .91
    const lids = [-.706,-.412].map(pitch => {
        const pivot = new T.Group()
        pivot.position.set(bay.x+1.704*Math.sin(bay.yaw),.701,bay.z+1.704*Math.cos(bay.yaw))
        pivot.rotation.set(0,bay.yaw,0,'YXZ')
        return { pivot, pitch }
    })
    const lever = new T.Group()
    lever.position.set(-7.872,4.631,-12.673)
    const platter = new T.Group()
    platter.position.set(-8.884,.833,-2.931)
    const door = new T.Group()
    door.position.set(fridgeHinge.x,0,fridgeHinge.z)

    let lift = carriage.position.y, wink = 0, lock = 0, opened = false, swing = 0
    const targets: T.Mesh[] = []
    const actions = new Map<T.Object3D,Action>()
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
            lift = lift > .45 ? .052 : 1.24
            click(190,.16)
        },
    }
    const headlights = {
        label: 'cycle RX-7 pop-up headlights',
        run() {
            wink = (wink+1)%3
            click(337,.12)
        },
    }
    const bedroom = {
        label: 'try bedroom door · locked',
        run() {
            lock = .47
            click(769,.118)
            click(452,.09,.16)
        },
    }
    const fridge = {
        get label() { return opened ? 'close fridge' : 'open fridge' },
        run() {
            opened = !opened
            click(opened ? 278 : 132,.137)
        },
    }
    const sleeve = {
        label: 'Moon Palace · TeeBee & Noisia',
        run: () => state.vinyl?.moonPalace(),
    }
    const player = {
        label: 'play or pause vinyl',
        run: () => state.vinyl?.toggle(),
    }
    const identity = new T.Quaternion()
    const bikes = motorcycles.map(bike => ({
        mesh: bike.mesh,
        action: {
            label: 'inspect '+bike.name,
            run() { state.motorcycle = bikeView(bike) },
        },
    }))
    const helmets = ['Blue','Orange'].map(color => {
        const pivot = new T.Group()
        const inner = new T.Group()
        // Reverse the pitch of the neck opening and the lean of the bike
        // for inspection. Turning the helmet should turn around its own axis.
        const bike = motorcycles[color === 'Blue' ? 0 : 1].yaw
        const seat = color === 'Blue' ? -.21 : -.39
        const rest = new T.Quaternion().setFromEuler(new T.Euler(0,bike,-.067,'YZX'))
            .multiply(new T.Quaternion().setFromEuler(new T.Euler(-.334,seat,0,'YXZ')))
        const upright = new T.Quaternion().setFromEuler(new T.Euler(0,bike+seat,0)).multiply(rest.invert())
        const rise = .207
        const action = {
            label: 'inspect '+color.toLowerCase()+' Shoei',
            run() {
                const center = pivot.parent!.localToWorld(pivot.position.clone().setY(helmet.base+rise-.016))
                const eye = center.clone().add(new T.Vector3(.65,.097,-.024).multiplyScalar(entrance.units))
                state.helmet = { pivot, center, eye, width: .472*entrance.units, height: .438*entrance.units }
            },
        }
        const helmet = { name:'Shoei'+color, pivot, inner, upright, rise, action, base:0, amount:0, previous:0 }
        return helmet
    })
    const bayActions = [headlights,raise]
    const bikesOnly = [...helmets.map(h => h.action),...bikes.map(bike => bike.action)]
    const both = [...bikesOnly,...bayActions]

    function mount(scene: T.Group) {
        for (const h of helmets) {
            const bounds = new T.Box3()
            for (const child of scene.children) if (child.name.startsWith(h.name+'_')) bounds.expandByObject(child)
            bounds.getCenter(h.pivot.position)
            h.base = h.pivot.position.y
            h.pivot.add(h.inner)
            scene.add(h.pivot)
        }
        for (const child of [...scene.children]) {
            if (!(child instanceof T.Mesh)) continue
            const name = child.name.split('_')[0]
            if (name === 'LiftArms' || name === 'FC') carriage.add(child)
            if (name === 'LeftEye') lids[0].pivot.attach(child)
            if (name === 'RightEye') lids[1].pivot.attach(child)
            if (name === 'LockLever') lever.attach(child)
            if (name === 'Platter') platter.attach(child)
            if (name === 'FridgeDoor') door.attach(child)
            const helmet = helmets.find(h => name===h.name)
            if (helmet) helmet.inner.attach(child)
            const action = ['LiftPanel','Posts','LiftArms'].includes(name) ? raise :
                ['LeftEye','RightEye','FC'].includes(name) ? headlights :
                ['BedroomDoor','LockLever','LockLight'].includes(name) ? bedroom :
                ['Turntable','Platter'].includes(name) ? player :
                ['ColdStore','FridgeDoor','Cheese'].includes(name) ? fridge :
                name === 'MoonPalace' ? sleeve : helmet?.action ?? bikes.find(bike => name === bike.mesh)?.action
            if (action) {
                actions.set(child,action)
                targets.push(child)
            }
        }
        for (const { pivot, pitch } of lids) {
            pivot.rotation.x = pitch
            carriage.add(pivot)
        }
        scene.add(carriage,lever,platter,door)
    }

    function nearby(position: T.Vector3): Action[] {
        if (state.helmet || state.motorcycle) return []
        const x = across(position.z), z = depth(position.x)
        if (z < -13.46 && x > -5.25 && position.y < entrance.floor + 3*entrance.units) return [fridge]
        if (position.y > entrance.floor + 3*entrance.units && z < -9.86 && x < -7.52) return [bedroom]
        const nearBay = Math.hypot(x-bay.x,z-bay.z) < 5.7
        if (z < -8.13 && z > -12.98 && x > -3.27 && x < 4.42) return nearBay ? both : bikesOnly
        if (x < -5.15 && z > -5.4) return [player,sleeve]
        if (nearBay) return bayActions
        return []
    }
    function hit(ray: T.Raycaster) {
        const available = nearby(ray.ray.origin)
        if (!available.length) return
        const match = ray.intersectObjects(targets,false)[0]
        if (!match || match.distance>4.8*entrance.units) return
        const action = actions.get(match.object)
        if (action && available.includes(action)) return action
    }

    function step(dt: number) {
        let moving = false
        const ease = (value: number, target: number, speed: number) => {
            if (value === target) return value
            moving = true
            if (state.softLights || Math.abs(target-value) <= dt*speed) return target
            return value + Math.sign(target-value)*dt*speed
        }
        carriage.position.y = ease(carriage.position.y,lift,.478)
        swing = ease(swing,opened ? 1 : 0,1.52)
        door.rotation.y = 1.5 * T.MathUtils.smoothstep(swing,0,1)
        for (const h of helmets) {
            const turn = h.pivot.rotation
            const held = state.helmet?.pivot === h.pivot
            if (!held && turn.y !== 0) {
                turn.y = ease(Math.atan2(Math.sin(turn.y),Math.cos(turn.y)),0,6.65)
            }
            if (held || h.amount > 0) {
                h.amount = ease(h.amount,held ? 1 : 0,2.1)
                const t = T.MathUtils.smoothstep(h.amount,0,1)
                h.inner.quaternion.slerpQuaternions(identity,h.upright,t)
                h.pivot.position.y = h.base + h.rise*t
            }
            moving ||= h.previous !== turn.y
            h.previous = turn.y
        }
        for (const { pivot, pitch } of lids) {
            const target = wink === 0 ? pitch : wink === 1 ? -.706 : 0
            pivot.rotation.x = ease(pivot.rotation.x,target,1.93)
        }
        lock = Math.max(0,lock-dt)
        lever.rotation.z = state.softLights ? 0 : .228*Math.sin(lock*Math.PI/.47)**2
        if (state.vinyl?.spinning && !state.softLights) {
            platter.rotation.y = (platter.rotation.y - dt*Math.PI/ .9) % (2*Math.PI)
        }
        return { moving, spin: platter.rotation.y, lock: lock > 0 ? 1 : 0, height: carriage.position.y,
            fridgeLight: T.MathUtils.smoothstep(swing,.04,.32) }
    }
    return { mount, nearby, hit, step }
}
