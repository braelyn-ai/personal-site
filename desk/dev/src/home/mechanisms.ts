import * as T from 'three'
import type { AppState } from '../types'
import { across, bay, depth, entrance, fridgeHinge } from './plan'

type Action = { label: string, run(): void }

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
    const helmets = ['Blue','Orange'].map(color => {
        const pivot = new T.Group()
        const action = {
            label: 'inspect '+color.toLowerCase()+' Shoei',
            run() {
                const center = pivot.getWorldPosition(new T.Vector3())
                const eye = center.clone().add(new T.Vector3(.58,.095,-.024).multiplyScalar(entrance.units))
                state.helmet = { pivot, center, eye, width: .448*entrance.units, height: .39*entrance.units }
            },
        }
        return { name:'Shoei'+color, pivot, action, previous:0 }
    })

    function mount(scene: T.Group) {
        for (const { name,pivot } of helmets) {
            const body = scene.getObjectByName(name+'_Solid')!
            new T.Box3().setFromObject(body).getCenter(pivot.position)
            scene.add(pivot)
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
            if (helmet) helmet.pivot.attach(child)
            const action = ['LiftPanel','Posts','LiftArms'].includes(name) ? raise :
                ['LeftEye','RightEye','FC'].includes(name) ? headlights :
                ['BedroomDoor','LockLever','LockLight'].includes(name) ? bedroom :
                ['Turntable','Platter'].includes(name) ? player :
                ['ColdStore','FridgeDoor','Cheese'].includes(name) ? fridge :
                name === 'MoonPalace' ? sleeve : helmet?.action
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
        if (state.helmet) return []
        const x = across(position.z), z = depth(position.x)
        if (z < -13.46 && x > -5.25 && position.y < entrance.floor + 3*entrance.units) return [fridge]
        if (position.y > entrance.floor + 3*entrance.units && z < -9.86 && x < -7.52) return [bedroom]
        if (z < -9 && z > -12.98 && x > -2.35 && x < 4.42) return helmets.map(h => h.action)
        if (x < -5.15 && z > -5.4) return [player,sleeve]
        if (Math.hypot(x-bay.x,z-bay.z) < 5.7) return [headlights,raise]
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
            if (!state.helmet && turn.y !== 0) {
                turn.y = ease(Math.atan2(Math.sin(turn.y),Math.cos(turn.y)),0,3.8)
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
