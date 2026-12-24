import { expect, test } from 'bun:test'
import { exposure } from '../dev/src/animations/exposure'
import { Walk } from '../dev/src/club/walk'
import { SparkQuest, plugSpot } from '../dev/src/club/sparkQuest'
import { crowdLayout } from '../dev/src/club/choreography'
import { passingCrowd } from '../dev/src/club/sidestep'
import { secondsPerBeat } from '../dev/src/club/rhythm'
import { chair, deskView, nearChair } from '../dev/src/club/path'
import type { AppState } from '../dev/src/types'

function inRoom(run: (walk: Walk, state: AppState, step: (frames: number) => void) => void) {
    const screen = {
        innerWidth: 390, innerHeight: 844,
        window: { addEventListener() {}, matchMedia: () => ({ matches: false }) },
    }
    const saved = Object.keys(screen).map(key => [key, Object.getOwnPropertyDescriptor(globalThis,key)] as const)
    try {
        Object.assign(globalThis, screen)
        const state = { isCameraLocked:true, clubReady:true, beat:0, dance:0, quest:new SparkQuest() } as AppState
        const walk = new Walk(state)
        const step = (frames: number) => {
            for (let i=0; i<frames; ++i) {
                walk.update(.02,390/844)
                walk.cut = false
            }
        }
        run(walk,state,step)
    } finally {
        for (const [key,descriptor] of saved) {
            if (descriptor) Object.defineProperty(globalThis,key,descriptor)
            else Reflect.deleteProperty(globalThis,key)
        }
    }
}

test('guided arrivals frame the four plugs through a full dance cycle only during the search', () => {
    for (const reduced of [false,true]) for (const hunting of [false,true]) inRoom((walk,state,step) => {
        walk.atDesk = false
        walk.seat = 0
        walk.position.set(0,67)
        Object.defineProperty(walk.motion,'matches',{value:reduced})
        if (hunting) state.quest.read()
        walk.toPodium()
        step(350)
        expect(walk.touring).toBeFalse()
        expect(walk.onPodium).toBeTrue()
        if (!hunting) {
            expect(walk.pitch).toBeCloseTo(-.12)
            return
        }
        for (let i=0; i<80; i++) {
            state.beat = i/20
            step(1)
            const aim = walk.eye.clone().addScaledVector(walk.direction,
                (plugSpot.y+.5-walk.eye.y)/walk.direction.y)
            expect(Math.abs(aim.x-plugSpot.x)).toBeLessThan(1.35)
            expect(Math.abs(aim.z-plugSpot.z)).toBeLessThan(.99)
        }
    })
})

test('either Shift key runs outside the crowd, with no speed bonus for diagonals or visual sequences', () => {
    for (const shift of ['ShiftLeft','ShiftRight']) inRoom((walk,state,step) => {
        walk.atDesk=false
        walk.position.set(-16,14)
        walk.yaw=0
        walk.pressed.add('KeyD')
        walk.pressed.add(shift)
        step(50)
        expect(walk.position.x+16).toBeWithin(24,25)
        expect(walk.gait.run).toBeGreaterThan(.99)
        walk.pressed.delete(shift)
        step(22)
        expect(walk.gait.run).toBeLessThan(.01)
        walk.stop()
        walk.position.set(-11,11)
        walk.pressed.add('KeyD')
        walk.pressed.add('KeyS')
        walk.pressed.add(shift)
        step(25)
        expect(Math.hypot(walk.position.x+11,walk.position.y-11)).toBeWithin(11,12)
        walk.stop()
        state.pixelationAnimationStartTime=1234
        walk.position.set(0,12)
        walk.pressed.add(shift)
        walk.pressed.add('KeyA')
        step(50)
        expect(walk.position.x).toBeWithin(-5.3,-4.9)
        expect(walk.gait.run).toBe(0)
    })
})

test('holding Shift down the stairs and through the sound lock restores walking on the floor', () => {
    for (const stairs of [true,false]) inRoom((walk,state,step)=>{
        state.warehouseReady=true
        walk.atDesk=false
        walk.position.set(stairs ? 38 : -68,stairs ? 22 : 79)
        walk.yaw=stairs ? Math.PI : 0
        walk.pressed.add('ShiftLeft')
        walk.pressed.add(stairs ? 'KeyW' : 'KeyD')
        step(26)
        expect(walk.onFloor).toBeFalse()
        expect(walk.gait.run).toBeGreaterThan(.95)
        step(30)
        expect(walk.onFloor).toBeTrue()
        const at=walk.position.clone()
        step(20)
        expect(walk.position.distanceTo(at)).toBeCloseTo(6.4,4)
        expect(walk.gait.run).toBeLessThan(.01)
        walk.stop()
        step(50)
        expect(state.dance).toBeGreaterThan(.95)
    })
})

test('keys and touch both slow among people and walk normally in the open aisle', () => {
    for (const stick of [false,true]) inRoom((walk,state,step)=>{
        const crowd=passingCrowd(crowdLayout(),{ease:0,lift:0})
        walk.crowdPace=crowd.pace
        walk.atDesk=false
        walk.position.set(13,54)
        walk.yaw=Math.PI
        if (stick) walk.stick.y=-1
        else walk.pressed.add('KeyW')
        walk.pressed.add('ShiftLeft')
        const advance=(t:number)=>{
            step(1)
            crowd.update(walk.position.x,walk.position.y,t,t/secondsPerBeat,secondsPerBeat,true,walk.course)
        }
        for(let i=0;i<100;i++) advance(i*.02)
        expect(walk.position.y-54).toBeWithin(11,21)
        expect(walk.gait.run).toBe(0)
        expect(state.dance).toBe(0)
        walk.position.set(43,68)
        for(let i=100;i<150;i++) advance(i*.02)
        expect(walk.position.y-68).toBeCloseTo(16,3)
    })
})

test('look and stride slow together, steering both glimpses and returning to the same spot', () => {
    inRoom((walk,state,step) => {
        walk.pitch = walk.yaw = 0
        walk.look(100,50,true)
        const turn = walk.yaw, tilt = walk.pitch
        expect(turn).toBeGreaterThan(0)
        expect(tilt).toBeLessThan(0)
        state.pixelationAnimationStartTime = 1234
        state.trip = exposure(1,false)
        walk.pitch = walk.yaw = 0
        walk.look(100,50,true)
        expect(walk.yaw/turn).toBeCloseTo(.34)
        expect(walk.pitch/tilt).toBeCloseTo(.34)
        walk.atDesk = false
        walk.position.set(0,12)
        walk.yaw = 0
        walk.stick.set(-1,0)
        step(50)
        expect(walk.position.x).toBeWithin(-5.3,-4.9)
        expect(walk.gait.weight).toBeGreaterThan(.5)
        const origin = walk.position.clone()
        const pitch = walk.pitch

        state.trip = exposure(19,false)
        walk.look(60,-50,true)
        step(4)
        expect(walk.drift.length()).toBeGreaterThan(0)
        expect(walk.position.equals(origin)).toBeTrue()
        walk.stick.set(0,0)
        walk.pressed.add('KeyW')
        state.trip = exposure(22,false)
        step(10)
        expect(walk.position.y).toBeGreaterThan(68)
        walk.look(-70,4,false)
        expect(walk.yaw).toBeLessThan(Math.PI)

        state.trip = exposure(29,false)
        step(4)
        expect(walk.position.equals(origin)).toBeTrue()
        expect(walk.pitch).toBe(pitch)
        expect(walk.drift.z).toBeGreaterThan(0)
        state.trip = exposure(31,false)
        step(10)
        expect(walk.onPodium).toBeTrue()
        expect(walk.position.y).toBeGreaterThan(31)

        walk.pressed.clear()
        state.pixelationAnimationStartTime = state.trip = undefined
        step(1)
        expect(walk.position.equals(origin)).toBeTrue()
        expect(walk.pitch).toBe(pitch)
        expect(walk.drift.length()).toBe(0)
    })
})

test('looking around while seated changes only the view direction, including on phones', () => {
    inRoom(walk => {
        for (const aspect of [390/844,1,16/9]) {
            const view = deskView(aspect)
            walk.yaw = view.yaw
            walk.pitch = view.pitch
            walk.update(.02, aspect)
            const eye = walk.eye.clone()
            for (const yaw of [-chair.arc, 0, chair.arc]) {
                for (const pitch of [-1.52,-.72,0,1.4]) {
                    walk.yaw = yaw
                    walk.pitch = pitch
                    expect(walk.update(.02, aspect)).toBeCloseTo(view.fov, 7)
                    expect(walk.eye.distanceTo(eye)).toBeLessThan(1e-7)
                    expect(walk.target.clone().sub(eye).normalize().y).toBeCloseTo(Math.sin(walk.pitch), 7)
                    expect(walk.yaw).toBe(yaw)
                    // The lap remains in view. Even the bottom ray can't
                    // cross the top of the neck while looking sideways.
                    const bottom = walk.pitch - view.fov*Math.PI/360
                    if (bottom < 0) expect(-1.79/Math.tan(bottom)).toBeGreaterThan(.5-1.55*Math.cos(yaw))
                    if (pitch >= 0 || !yaw && pitch >= -.72) expect(walk.pitch).toBe(pitch)
                    if (!yaw && pitch < -1.5) expect(walk.pitch).toBeLessThan(-.88)
                }
            }
        }
    })
})

test('sit from either side or behind, pan 160 degrees, then stand clear of the chair', () => {
    inRoom((walk,state,step) => {
        const view = deskView(390/844)
        for (const [x,z,yaw] of [[11,7,-Math.PI/2],[-11,8,Math.PI/2],[.5,17,Math.PI*4]]) {
            walk.atDesk = false
            walk.position.set(x,z)
            walk.yaw = yaw
            walk.pressed.add('KeyW')
            step(84)
            expect(walk.atDesk).toBeTrue()
            expect(walk.eye.y).toBeCloseTo(view.y)
            const seated = walk.position.clone()
            expect(seated.x).toBeCloseTo(view.x)
            expect(seated.y).toBeCloseTo(view.z)
            walk.look(-5000,135,true)
            expect(walk.yaw).toBeCloseTo(-chair.arc)
            walk.look(5000,0,false)
            expect(walk.yaw).toBeCloseTo(chair.arc)
            walk.pressed.add('ArrowLeft')
            walk.pressed.add('KeyS')
            walk.stick.set(1,1)
            step(97)
            expect(walk.yaw).toBeCloseTo(-80*Math.PI/180)
            expect(walk.position.equals(seated)).toBeTrue()
            expect(walk.gait.weight).toBe(0)
            state.isFocusingOnScreen = true
            step(5)
            expect(walk.stand()).toBeFalse()
            state.isFocusingOnScreen = false
            expect(walk.stand()).toBeTrue()
            step(80)
            expect(walk.seat).toBe(0)
            expect(walk.atDesk).toBeFalse()
            expect(nearChair(walk.position.x,walk.position.y)).toBeFalse()
            expect(walk.eye.y).toBeCloseTo(4)
        }
    })
})

test('the balcony stays open for passers-by and reduced motion snaps into the seat', () => {
    inRoom((walk,_,step) => {
        Object.defineProperty(walk.motion,'matches',{value:true})
        walk.stand()
        step(1)
        expect(walk.seat).toBe(0)
        walk.position.set(-12,13)
        walk.yaw=Math.PI/2
        walk.stick.set(0,-1)
        step(75)
        expect(walk.position.x).toBeGreaterThan(10)
        expect(walk.atDesk).toBeFalse()
        walk.position.set(.5,11.4)
        walk.yaw=0
        step(3)
        expect(walk.seat).toBe(1)
        expect(walk.atDesk).toBeTrue()
        expect(walk.stick.length()).toBe(0)
    })
})

test('stopping anywhere on the dance floor finds the beat without changing the hands-up zones', () => {
    inRoom((walk,state,step) => {
        walk.atDesk = false
        for (const [x,z] of [[0,43],[-28,55],[39,42],[-41,83],[13,91],[0,62]]) {
            walk.position.set(x,z)
            step(75)
            expect(state.dance).toBeGreaterThan(.99)
            expect(walk.armLift).toBeLessThan(.01)
            expect(walk.raiseHands()).toBeFalse()
        }
        walk.pressed.add('KeyD')
        step(45)
        expect(state.dance).toBeLessThan(.03)
        walk.pressed.clear()
        step(75)
        expect(state.dance).toBeGreaterThan(.99)
        for (const z of [77,31]) {
            walk.position.set(0,z)
            step(70)
            expect(walk.armLift).toBeGreaterThan(.99)
            expect(walk.raiseHands()).toBeTrue()
        }
        for (const [x,z] of [[36,24],[41,113],[-14,140],[-61,79],[-124,93],[0,17]]) {
            walk.position.set(x,z)
            step(75)
            expect(state.dance).toBeLessThan(.01)
        }
        walk.position.set(8,61)
        Object.assign(walk.motion,{ matches:true })
        step(70)
        expect(state.dance).toBeLessThan(.01)
    })
})
