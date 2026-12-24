import { expect, test } from 'bun:test'
import { Matrix4, Vector2, Vector3 } from 'three'
import { gallery } from '../dev/src/club/guests'
import { clubRig } from '../dev/src/club/rig'
import { crowdShadows } from '../dev/src/club/shadows'
import { choreographer, crowdLayout, joints, phrase, wardrobeSize } from '../dev/src/club/choreography'
import { crowdCue, Move } from '../dev/src/club/steps'
import { passingCrowd } from '../dev/src/club/sidestep'
import { beatClock, secondsPerBeat, sphinx } from '../dev/src/club/rhythm'
import { buildup, exposure, tripDuration } from '../dev/src/animations/exposure'
import { roomMix } from '../dev/src/club/acoustics'
import { frontDance, stepDistance, walkable } from '../dev/src/club/path'
import { driver, entrance } from '../dev/src/home/plan'

test('the floor keeps a route to the decks and enough space for each dancer', () => {
    const people = crowdLayout()
    const crowd = people.filter(p => p.role==='floor')
    expect(crowd.length).toBeGreaterThanOrEqual(80)
    expect(people.filter(p => p.role==='dj')).toHaveLength(1)
    expect(people.filter(p => p.role==='visitor')).toHaveLength(1)
    expect(new Set(crowd.map(p => p.outfit)).size).toBe(wardrobeSize)
    expect(new Set(crowd.map(p => p.style)).size).toBe(7)
    for (const [i,p] of crowd.entries()) {
        expect(p.z).toBeWithin(42,90)
        expect(Math.abs(p.x)).toBeLessThan(28)
        if (p.z>58) expect(Math.abs(p.x)).toBeGreaterThanOrEqual(3.4)
        for (const q of crowd.slice(0,i)) {
            expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThanOrEqual(4.65)
        }
    }
    expect(crowdLayout()).toEqual(people)
})

test('all sixteen looks are distributed across the room, with no neighbouring repeats', () => {
    const people = crowdLayout()
    const floor = people.filter(p => p.role==='floor' || p.role==='edge' || p.role==='pillar')
    expect(wardrobeSize).toBe(16)
    for (const p of people) expect(p.outfit).toBeWithin(0,wardrobeSize)
    for (let i=0;i<wardrobeSize;i++) {
        const group = floor.filter(p => p.outfit===i)
        expect(group.length).toBeWithin(5,8)
        for (const [j,p] of group.entries()) for (const q of group.slice(0,j)) {
            expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(16)
        }
    }
})

function point(data: Float32Array, row: number, name: string, x: number, y: number, z: number) {
    const start = (row*joints.length+joints.indexOf(name))*12
    const transform = (i: number) => x*data[i]+y*data[i+1]+z*data[i+2]+data[i+3]
    return new Vector3(transform(start),transform(start+4),transform(start+8))
}

test('a brief sideways glance leads the sidestep without locking onto the visitor', () => {
    const person = {...crowdLayout()[0],yaw:1.04,x:0,z:58,phase:0}
    const { music, data, dancePose } = choreographer(1)
    const { update, states, pace } = passingCrowd([person],music)
    const dancer = states[0]!
    const position = new Vector2(.35,69), direction = new Vector2(0,-1)
    const dt = 1/60
    let noticed=0, moved=0, cleared=0, peak=0
    let slowest=1
    for (let frame=0;frame<180;frame++) {
        const now = frame*dt
        const speed = pace(position,direction,16*dt)
        if (position.y>58) position.y=Math.max(58,position.y-speed*16*dt)
        else direction.set(0,0)
        update(position.x,position.y,now,0,secondsPerBeat,true,direction)
        if (!dancer.active && dancer.glance>.1 && !noticed) noticed=frame
        peak=Math.max(peak,dancer.glance)
        if (dancer.offset.length()>.05 && !moved) moved=frame
        if (!cleared && Math.abs(position.x-dancer.offset.x)>3.45) cleared=frame
        if (position.y===58) expect(cleared).toBeGreaterThan(0)
        if (dancer.glance>.36) {
            dancePose(0,person,0,1-dancer.tuck,dancer)
            const forward = point(data,0,'head',0,12.7,1).sub(point(data,0,'head',0,12.7,0))
            const target = Math.atan2(position.x-dancer.offset.x,position.y-person.z-dancer.offset.y)
            const gaze = person.yaw+Math.atan2(forward.x,forward.z)
            expect(Math.abs(gaze-target)).toBeGreaterThan(.22)
        }
        slowest=Math.min(slowest,speed)
    }
    expect(noticed).toBeGreaterThan(0)
    expect(peak).toBeWithin(.37,.46)
    expect(dancer.glance).toBe(0)
    expect(moved-noticed).toBeGreaterThan(2)
    expect(cleared).toBeGreaterThan(moved)
    expect(slowest).toBeLessThan(.82)
    expect(position.y).toBe(58)
    expect(dancer.active).toBeTrue()
    update(position.x,position.y,3,0,secondsPerBeat,false)
    expect(dancer.active).toBeFalse()
})

test('only one person in a pair glances and nobody looks back over a shoulder', () => {
    const watchers = [-1.8,1.8].map(x=>({...crowdLayout()[0],x,z:62,phase:0,yaw:0}))
    const crowd = passingCrowd([...watchers,{...watchers[0],x:0,z:65,yaw:Math.PI}],{ease:0,lift:0})
    const approach = new Vector2(0,-1)
    let seen = false
    for (let frame=0;frame<100;frame++) {
        crowd.update(0,68,frame/60,0,secondsPerBeat,true,approach)
        const looks = crowd.states.filter(s=>s?.glance)
        expect(looks.length).toBeLessThanOrEqual(1)
        expect(crowd.states[2]!.glance).toBe(0)
        if (looks.length) seen = true
        if (frame>41) expect(looks.length).toBe(0)
    }
    expect(seen).toBeTrue()
})

test('a tight turn through a new gap stays passable with long and short frames', () => {
    for (const dt of [1/60,.12]) {
        const { update, states, pace }=passingCrowd(crowdLayout(),{ease:0,lift:0})
        const position=new Vector2(-14,38), direction=new Vector2(), velocity=new Vector2()
        let time=0, gap=Infinity
        update(position.x,position.y,time,0,secondsPerBeat,true)
        for (const goal of [new Vector2(11.5,86.75),new Vector2(-1.5,55),new Vector2(-1.3,71),new Vector2(8,93)]) {
            while (position.distanceTo(goal)>.6 && time<24) {
                direction.subVectors(goal,position).normalize()
                velocity.lerp(direction,1-Math.exp(-14*dt))
                position.addScaledVector(velocity,16*dt*pace(position,velocity,16*dt*velocity.length()))
                time+=dt
                update(position.x,position.y,time,time/secondsPerBeat,secondsPerBeat,true,direction)
                for (const s of states) if (s) {
                    gap=Math.min(gap,Math.hypot(s.person.x+s.offset.x-position.x,s.person.z+s.offset.y-position.y))
                }
            }
            expect(position.distanceTo(goal)).toBeLessThanOrEqual(.6)
        }
        expect(gap).toBeGreaterThan(2.1)
    }
})

test('passing a dancer plants one boot at a time, holds the gap and rejoins the current beat', () => {
    for (const [yaw, speed, period] of [[.67,16,secondsPerBeat],[-1.38,6,sphinx.period],[2.5,26,secondsPerBeat]]) {
        const dancer = {...crowdLayout()[0],yaw,x:0,z:60}
        const { dancePose, pose, data, music } = choreographer(1)
        const { update, states } = passingCrowd([dancer],music)
        const step = states[0]!
        const yAxis = new Vector3(0,1,0)
        const foot = (s: number) => point(data,0,s===1 ? 'bootR' : 'bootL',s*1.04,.85,0)
            .multiplyScalar(dancer.breadth).applyAxisAngle(yAxis,yaw)
            .add(new Vector3(step.offset.x,0,step.offset.y))
        let last: Vector3[] = []
        let planted=0, moving=0
        let still=0
        for(let i=0;i<60*(38/speed+3);i++) {
            const time=i/60
            const beats=40+time/period
            const z=40+Math.min(20,time*speed)+Math.max(0,(time-20/speed-1)*speed)
            update(.28,z,time,beats,period,true)
            if (!step.active) {
                if (last.length) {
                    pose(0,dancer,beats)
                    for (const [j,s] of [-1,1].entries()) expect(foot(s).distanceTo(last[j])).toBeLessThan(.02)
                }
                last=[]
                continue
            }
            dancePose(0,dancer,beats,1-step.tuck,step)
            const feet=[foot(-1),foot(1)]
            if (last.length && step.progress<1) {
                const travel = feet.map((p,j)=>Math.hypot(p.x-last[j].x,p.z-last[j].z))
                if (Math.max(...travel)>.01) moving++
                if (Math.min(...travel)<.00001) planted++
                expect(Math.min(...travel)).toBeLessThan(.001)
            }
            if (z===60) {
                expect(step.offset.x).toBeLessThan(-3.5)
                expect(step.offset.y).toBe(0)
                if (still) expect(step.offset.x).toBe(still)
                still=step.offset.x
            }
            last=feet
        }
        expect(still).toBeLessThan(0)
        expect(planted).toBeGreaterThan(45)
        expect(moving).toBeGreaterThan(30)
        expect(step.active).toBeFalse()
        expect(step.offset.length()).toBe(0)
    }
})

test('only the dancers in the path step aside, including by a blocked column with the beat paused', () => {
    const roster=crowdLayout()
    const people = [{...roster[0],x:-27.5,z:48},...roster.filter(p=>p.x>-21)]
    const { states,update } = passingCrowd(people,{ease:0,lift:0})
    for (const [i,p] of people.entries()) expect(!!states[i]).toBe(p.role==='floor' || p.role==='edge')
    const near=states[0]!
    for(let i=0;i<=80;i++) {
        const z=39+16*i/60
        update(-27,z,i/60,0,secondsPerBeat,true)
        if (Math.abs(z-near.person.z)<1) {
            expect(near.offset.x).toBeGreaterThan(2.9)
            expect(walkable(near.person.x+near.offset.x,near.person.z+near.offset.y)).toBeTrue()
        }
        expect(states.slice(1).some(s=>s?.active)).toBeFalse()
    }
    update(-27,52,1.35,0,secondsPerBeat,false)
    expect(states.some(s=>s?.active)).toBeFalse()
})

test('turning through the crowd keeps a gap, including an immediate reversal across the same row', () => {
    const { states,update } = passingCrowd(crowdLayout(),{ease:0,lift:0})
    const visitor=new Vector2(21,76), course=new Vector2(), velocity=new Vector2()
    const dt=1/60
    let time=0, nearest=Infinity
    for (const [x,z] of [[11,84],[18,86],[27,68],[18,76]]) {
        course.set(x,z).sub(visitor)
        const frames=Math.ceil(course.length()/(16*dt))
        course.normalize()
        for(let i=0;i<frames;i++) {
            velocity.lerp(course,1-Math.exp(-14*dt))
            visitor.addScaledVector(velocity,16*dt)
            update(visitor.x,visitor.y,time,time/secondsPerBeat,secondsPerBeat,true,course)
            for (const s of states) if (s) {
                nearest=Math.min(nearest,Math.hypot(s.person.x+s.offset.x-visitor.x,s.person.z+s.offset.y-visitor.y))
            }
            time+=dt
        }
    }
    expect(nearest).toBeGreaterThan(1.9)
})

test('both balconies have dancers moving to the beat behind the people on the rail', () => {
    const dancers = crowdLayout().filter(person=>person.role==='balcony')
    const { pose, data } = choreographer(1)
    for (const sign of [-1,1]) {
        const group=dancers.filter(person=>sign*person.x>0)
        expect(group.length).toBeGreaterThanOrEqual(4)
        for (const dancer of group) {
            const hands=[],head=[]
            for(let beat=0;beat<16;beat+=.25) {
                pose(0,dancer,beat)
                hands.push(point(data,0,'handR',2,6.52,.38).y)
                head.push(point(data,0,'head',0,12.7,.45).y)
            }
            expect(Math.max(...hands)-Math.min(...hands)).toBeGreaterThan(.56)
            expect(Math.max(...head)-Math.min(...head)).toBeGreaterThan(.31)
            expect(Math.abs(dancer.x)).toBeGreaterThan(36)
        }
    }
})

test('fixed guests stay planted and lean on the actual rail or pillar', () => {
    const guests = crowdLayout().filter(person=>'activity' in person)
    expect(guests.filter(p=>p.role==='gallery')).toHaveLength(9)
    expect(guests.filter(p=>p.role==='pillar')).toHaveLength(4)
    expect(guests.filter(p=>p.role==='washroom')).toHaveLength(6)
    const { pose, data } = choreographer(1)
    for (const p of guests) {
        if (p.role!=='gallery') expect(walkable(p.x,p.z)).toBeFalse()
        for (let beat=0;beat<48;beat+=.375) {
            pose(0,p,beat)
            for (const [s,tag] of [[-1,'L'],[1,'R']] as const) {
                const foot = point(data,0,'boot'+tag,s*1.04,.85,0)
                expect(foot.y).toBeCloseTo(.85,4)
                if (p.role==='gallery') {
                    const elbow = point(data,0,'forearm'+tag,s*1.88,8.61,.12)
                    expect(elbow.z).toBeCloseTo(gallery.setback,4)
                    expect(elbow.y*p.size-gallery.height-gallery.radius).toBeWithin(.14,.59)
                    expect(point(data,0,'head',0,12.7,.45).z).toBeGreaterThan(2.04)
                }
            }
            if (p.role==='pillar') {
                const back = point(data,0,'spine',0,10.8,-1)
                expect(back.z).toBeWithin(-2.24,-1.69)
            }
        }
    }
})

test('front rows move harder and keep some quiet dancers between them', () => {
    const floor = crowdLayout().filter(p => p.role==='floor')
    const back = floor.filter(p => p.z<55)
    const front = floor.filter(p => p.z>76)
    const { pose, data } = choreographer(1)
    const motion = (people: typeof floor) => people.map(person => {
        let travel=0
        let bob=0
        for(let frame=0;frame<16*8;frame++) {
            pose(0,person,frame/8)
            travel+=point(data,0,'bootL',-1.04,.85,0).y-.85
            bob+=7.36-point(data,0,'hips',0,7.36,0).y
        }
        return { travel,bob }
    })
    const rear = motion(back)
    const rail = motion(front)
    const mean = (moves: typeof rail) => moves.reduce((n,m)=>n+m.bob+m.travel,0)/moves.length
    expect(mean(rail)).toBeGreaterThan(mean(rear)*1.3)
    expect(rear.some(m=>m.travel<.01)).toBeTrue()
    expect(rail.filter(m=>m.travel>5).length).toBeGreaterThan(rail.length/2)
    expect(crowdLayout().filter(p=>p.role==='corner')).toHaveLength(2)
})

test('the outside dancers have open space, large steps and clearance under the gallery lamps', () => {
    const dancers = crowdLayout().filter(p => p.role==='floor' || p.role==='edge')
    const outside = dancers.filter(p => p.role==='edge')
    expect(outside.length).toBeGreaterThanOrEqual(8)
    const { pose,data } = choreographer(1)
    for (const actor of outside) {
        expect(walkable(actor.x,actor.z)).toBeTrue()
        for (const other of dancers) if (other!==actor) {
            expect(Math.hypot(actor.x-other.x,actor.z-other.z)).toBeGreaterThanOrEqual(8)
        }
        let low=Infinity, high=-Infinity, hands=0, step=0
        const moves = new Set<number>()
        for (let frame=0; frame<144*12; frame++) {
            const beat = frame/12
            pose(0,actor,beat)
            moves.add(phrase(actor,beat).from)
            const hip=point(data,0,'hips',0,7.36,0)
            low=Math.min(low,hip.x)
            high=Math.max(high,hip.x)
            for (const [s,tag] of [[-1,'L'],[1,'R']] as const) {
                hands=Math.max(hands,point(data,0,'hand'+tag,s*2,5.25,.4).y*actor.size)
                const foot=point(data,0,'boot'+tag,s*1.04,.85,0)
                step=Math.max(step,foot.y-.85)
                if (frame%12===0) expect(foot.y).toBeCloseTo(.85,4)
            }
        }
        expect(high-low).toBeGreaterThan(2)
        expect(step).toBeGreaterThan(1.42)
        expect(hands).toBeLessThan(15.35)
        expect(moves.size).toBeGreaterThanOrEqual(4)
    }
})

test('every clubgoer changes steps, including the back row, on staggered phrases', () => {
    const floor = crowdLayout().filter(p => p.role==='floor')
    const signs = new Set<number>()
    const { pose, data } = choreographer(1)
    for (const dancer of floor) {
        const moves = new Set<number>()
        let travel=0, min=Infinity, max=-Infinity
        let first = 0
        for(let beat=-4;beat<116;beat++) {
            const { from, to, mix } = phrase(dancer,beat)
            moves.add(from)
            if (mix>0 && !first && beat>0) first=beat
            if (mix>0) expect(phrase(dancer,beat+1).from).toBe(to)
            for (let frame=0;frame<8;frame++) {
                pose(0,dancer,beat+frame/8)
                const y = point(data,0,'hips',0,7.36,0).y
                min=Math.min(min,y)
                max=Math.max(max,y)
                if (beat<36) travel+=point(data,0,'bootR',1.04,.85,0).y-.85
            }
        }
        signs.add(first)
        expect(moves.size).toBeGreaterThanOrEqual(4)
        expect(travel).toBeGreaterThan(.1)
        expect(max-min).toBeGreaterThan(.2)
    }
    expect(signs.size).toBeGreaterThan(4)
})

test('slow weight shifts and travelling steps keep their supporting boot planted through changes', () => {
    const dancers=crowdLayout().filter(p=>p.role==='floor' || p.role==='edge' || p.role==='balcony')
    const { pose,data }=choreographer(1)
    let sliding=0, swaying=0
    for (const dancer of dancers) {
        const previous=[new Vector3(),new Vector3()]
        let left=Infinity, right=-Infinity
        for (let frame=0;frame<32*8;frame++) {
            const beat=frame/8
            pose(0,dancer,beat)
            const hip=point(data,0,'hips',0,7.36,0)
            if (phrase(dancer,beat).from===Move.Sway) {
                left=Math.min(left,hip.x)
                right=Math.max(right,hip.x)
            }
            for(let i=0;i<2;i++) {
                // Sample the toe as well as the height. Spinning around
                // a stationary ankle should count as a slipping sole.
                const toe=point(data,0,i ? 'bootR' : 'bootL',i ? 1.04 : -1.04,.85,1.1)
                if (frame && Math.abs(previous[i].y-.85)<1e-5 && Math.abs(toe.y-.85)<1e-5) {
                    sliding=Math.max(sliding,previous[i].distanceTo(toe))
                }
                previous[i].copy(toe)
            }
        }
        if (right-left>1) swaying++
    }
    expect(swaying).toBeGreaterThan(6)
    expect(sliding).toBeLessThan(.001)
})

test('the outside dancers frame the head over a side step, cut across the body and drop onto a bent knee', () => {
    const { pose,data,gestures }=choreographer(1)
    const dancers=crowdLayout().filter(p=>p.role==='edge')
    for(const dancer of dancers) {
        let knee=Infinity, overhead=0, cross=0, open=1, closed=0
        for(let frame=0;frame<72*8;frame++) {
            const beat=frame/8, { from }=phrase(dancer,beat)
            pose(0,dancer,beat)
            const hip=point(data,0,'hips',0,7.36,0)
            for (const [s,tag,opposite] of [[-1,'L','R'],[1,'R','L']] as const) {
                const wrist=point(data,0,'hand'+tag,s*2,6.52,.38)
                if (from===Move.Drop) knee=Math.min(knee,point(data,0,'shin'+tag,s*.94,4,.2).y)
                if (from===Move.Halo && point(data,0,'boot'+opposite,-s*1.04,.85,0).y>1.57) {
                    overhead=Math.max(overhead,wrist.y)
                }
                if (from===Move.Scissors) cross=Math.max(cross,s*(hip.x-wrist.x))
            }
            open=Math.min(open,gestures[0],gestures[1])
            closed=Math.max(closed,gestures[0],gestures[1])
        }
        expect(knee).toBeLessThan(1.7)
        expect(overhead).toBeGreaterThan(13.5)
        expect(cross).toBeGreaterThan(.7)
        expect(closed-open).toBeGreaterThan(.6)
    }
})

test('the front rows respond to the bass returning on each record, including after a seek', () => {
    const { pose,data,music }=choreographer(1)
    const front=crowdLayout().filter(p=>p.role==='floor' && p.z>76)
    function count(beat: number, track: string) {
        crowdCue(music,beat,track)
        let hands=0
        for(const dancer of front) {
            pose(0,dancer,beat)
            for (const [s,tag] of [[-1,'L'],[1,'R']] as const) {
                if(point(data,0,'hand'+tag,s*1.89,5.63,.43).y>13) hands++
            }
        }
        return hands
    }
    for (const [name,beat] of [['club',192],['club',704],['sphinx',544]] as const) {
        const up=count(beat,name)
        expect(count(beat-6,name)).toBeLessThan(up/2)
        expect(count(beat,name)).toBe(up)
        crowdCue(music,beat,name==='club' ? 'sphinx' : 'club')
        expect(music).toEqual({ ease:0,lift:0 })
    }
})

test('elbows and wrists stay continuous across dance phrases', () => {
    const people = crowdLayout()
    const { pose,data } = choreographer(people.length)
    const previous = new Float32Array(data.length)
    const arms = joints.flatMap((name,i)=>/^(arm|forearm|hand)/.test(name) ? [i*12] : [])
    let minTrace = 3
    for (let frame=0;frame<=144*24;frame++) {
        for (let person=0;person<people.length;person++) {
            pose(person,people[person],frame/24)
            if (!frame) continue
            for (const arm of arms) {
                const start=person*joints.length*12+arm
                // trace(R2 * transpose(R1)) = 1 + 2*cos(angle)
                let trace=0
                for (let j=start;j<start+12;j+=4) {
                    trace+=data[j]*previous[j]+data[j+1]*previous[j+1]+data[j+2]*previous[j+2]
                }
                minTrace=Math.min(minTrace,trace)
            }
        }
        previous.set(data)
    }
    expect(Math.acos((minTrace-1)/2)).toBeLessThan(.45)
}, 15000)

test('the hands go up several rows before reaching the front stereo feed', () => {
    for (const z of [72,77,82,85,90,92.4]) expect(frontDance(0,z)).toBeTrue()
    expect(frontDance(4,77)).toBeTrue()
    expect(frontDance(7,77)).toBeFalse()
    expect(frontDance(0,68)).toBeFalse()
    expect(roomMix(0,77).direct).toBeGreaterThan(.94)
    expect(roomMix(0,90).direct).toBe(1)
})

test('steps land and knees compress together on the kick, with different lead legs', () => {
    const { pose, data } = choreographer(1)
    for (const actor of crowdLayout().filter(p => p.role==='floor' || p.role==='visitor')) {
        for (const beat of [0,5,11,16,27,42]) {
            const hip = (offset: number) => {
                pose(0,actor,beat+offset)
                return point(data,0,'hips',0,7.36,0).y
            }
            const dip = hip(0)
            for (const [s,tag] of [[-1,'L'],[1,'R']] as const) {
                expect(point(data,0,'boot'+tag,s*1.04,.85,0).y).toBeCloseTo(.85,4)
            }
            expect(dip).toBeLessThan(hip(-.17))
            expect(dip).toBeLessThan(hip(.17))
        }
    }
})

test('standing still relaxes the first-person rig and walking swings opposite arms and legs', () => {
    const visitor = crowdLayout().find(p => p.role==='visitor')!
    const { pose, data } = choreographer(1)
    pose(0,visitor,0,1,0)
    const resting=data.slice()
    pose(0,visitor,5.25,1,0)
    // The head is omitted from the first-person model.
    for (let i=0;i<data.length;i++) if (i<24 || i>=36) expect(data[i]).toBeCloseTo(resting[i],5)
    for(const phase of [0,Math.PI]) {
        pose(0,visitor,0,1,0,0,{phase,weight:1,run:0,forward:1,lateral:0,slope:0,breath:0})
        const left=point(data,0,'handL',-2,6.52,.38)
        const right=point(data,0,'handR',2,6.52,.38)
        const leg=point(data,0,'bootR',1.04,.85,0).z-point(data,0,'bootL',-1.04,.85,0).z
        expect((left.z-right.z)*leg).toBeGreaterThan(3)
    }
})

test('the driver rests the left elbow on the door pad, holding the lower rim and the shifter', () => {
    const visitor = crowdLayout().find(p => p.role==='visitor')!
    const { pose, data } = choreographer(1)
    const offset = new Vector3(driver.x,driver.baseY,driver.baseZ)
    const local = (bone: string,x: number,y: number,z: number) =>
        point(data,0,bone,x,y,z).divideScalar(entrance.units).add(offset)
    // The exported rig names sides by the +X/-X axis. The FC faces +Z.
    const wheel = new Vector3(.369,.836,-.072)
    const knob = new Vector3(-.046,.655,.008)
    for (const beat of [0,1.5,4,16.75]) {
        pose(0,visitor,beat,1,0,0,undefined,1,true)
        const elbow = local('forearmR',1.88,8.61,.12)
        const palm = local('handR',1.817,5.57,.344)
        const right = local('handL',-2,6.52,.38)
        expect(wheel.z-local('spine',0,10.4,1.37).z).toBeGreaterThan(.28)
        // The pad reaches 559 mm above ground. Allow 44 mm between the
        // joint centre and the underside of the resting forearm.
        expect(elbow.y-.044).toBeCloseTo(.559,3)
        expect(elbow.x).toBeWithin(.64,.7)
        expect(elbow.z).toBeWithin(-.51,-.39)
        const { x, y, z } = palm.sub(wheel)
        const radius = Math.hypot(x,y*Math.cos(.52)+z*Math.sin(.52))
        const depth = z*Math.cos(.52)-y*Math.sin(.52)
        expect(Math.hypot(radius-.164,depth)).toBeWithin(.017,.027)
        expect(y).toBeLessThan(-.06)
        expect(x).toBeGreaterThan(.1)
        expect(right.distanceTo(knob)).toBeWithin(.09,.14)
        expect(right.y).toBeGreaterThan(knob.y)
        for(const s of [-1,1]) {
            const ankle = local(s>0?'bootR':'bootL',s*1.04,.85,0)
            expect(ankle.y).toBeWithin(.398,.413)
            expect(ankle.z).toBeWithin(.195,.22)
        }
    }
})

test('the palms clear both raised knee panels throughout a seated breath', () => {
    const visitor = crowdLayout().find(p => p.role==='visitor')!
    const { pose, data } = choreographer(1)
    for (const breath of [-1,0,1]) {
        pose(0,visitor,0,1,0,0,{phase:0,weight:0,run:0,forward:0,lateral:0,slope:0,breath},1)
        for (const s of [-1,1]) {
            const side = s < 0 ? 'L' : 'R'
            // Nearest opposing surfaces on the mesh. The back hand rests
            // on the next quilted rib due to the offset of the two boots.
            const palm = s<0 ? point(data,0,'handL',-1.726,6.253,.585)
                : point(data,0,'handR',1.716,6.224,.617)
            const panel = s<0 ? point(data,0,'thighL',-.882,5.126,.894)
                : point(data,0,'thighR',.888,5.5,.949)
            expect(Math.hypot(palm.x-panel.x,palm.z-panel.z)).toBeLessThan(.02)
            expect(palm.y-panel.y).toBeWithin(.01,.055)
        }
    }
})

test('the walking elbows open behind the shoulders and the heels roll over the tread', () => {
    const visitor = crowdLayout().find(p => p.role==='visitor')!
    const { pose, data } = choreographer(1)
    for (const phase of [0,Math.PI]) {
        pose(0,visitor,0,1,0,0,{phase,weight:1,run:0,forward:1,lateral:0,slope:0,breath:0})
        const side = phase ? 'L' : 'R'
        const s = phase ? -1 : 1
        const shoulder = point(data,0,'arm'+side,s*1.55,11.03,0)
        const wrist = point(data,0,'hand'+side,s*2,6.52,.38)
        expect(wrist.z).toBeLessThan(shoulder.z-1)
        expect(wrist.distanceTo(shoulder)).toBeWithin(4.35,4.57)
        const heel = point(data,0,'boot'+side,s*1.04,0,-.7)
        const toe = point(data,0,'boot'+side,s*1.04,0,1.3)
        expect(heel.y).toBeWithin(-.01,.035)
        expect(toe.y).toBeGreaterThan(heel.y+.1)
    }
})

test('flat forward, backward and sideways steps have a stationary support foot', () => {
    const visitor = crowdLayout().find(p => p.role==='visitor')!
    const { pose, data } = choreographer(1)
    for (const [forward,lateral] of [[1,0],[-1,0],[0,1],[0,-1],[.6,.8]]) {
        const length = stepDistance(lateral,0)
        let anchor: Vector3 | undefined
        for (let f=0; f<100; f++) {
            const t=f/100
            pose(0,visitor,0,1,0,0,{phase:t*2*Math.PI,weight:1,run:0,forward,lateral,slope:0,breath:0})
            const a = point(data,0,'bootR',1.04,.85,0)
            const b = point(data,0,'bootL',-1.04,.85,0)
            expect(a.x-b.x).toBeGreaterThan(.87)
            const support = t<.5 ? a : b
            support.z+=forward*2*t*length
            support.x+=lateral*2*t*length
            if (f%50===0) anchor=support
            expect(Math.hypot(support.x-anchor!.x,support.z-anchor!.z)).toBeLessThan(.005)
        }
    }
})

test('a running stride has a planted push-off, a flight phase and a longer reach', () => {
    const visitor = crowdLayout().find(p => p.role==='visitor')!
    const { pose, data } = choreographer(1)
    const length=stepDistance(0,0,1)
    expect(length).toBeGreaterThan(stepDistance(0,0))
    let flight=0, anchor=0
    for(let i=0;i<100;i++) {
        const phase=i*Math.PI/50
        pose(0,visitor,0,1,0,0,{phase,weight:1,run:1,forward:1,lateral:0,slope:0,breath:0})
        const ankle = point(data,0,'bootR',1.04,.85,0)
        if (i===0) anchor=ankle.z
        if (i<38) expect(ankle.z+i*length/50).toBeCloseTo(anchor,4)
        // A raised heel during push-off still has the toe on the ground.
        const sole = (s: number) => Math.min(...[-.7,1.18].map(z=>
            point(data,0,s===1 ? 'bootR' : 'bootL',s*1.04,0,z).y))
        if (sole(1)>.04 && sole(-1)>.04) flight++
    }
    expect(flight).toBeWithin(2,30)
})

test('the podium hears the unfiltered feed and both bathroom entrances lose treble', () => {
    for (const x of [-9,0,9]) for (const z of [25,31,35]) {
        expect(roomMix(x,z)).toEqual({ direct:1, throughWall:0, hall:0 })
    }
    for(const x of [-41,41]) {
        let last=0
        for(let z=96;z<137;z+=.125) {
            const { throughWall,direct,hall } = roomMix(x,z)
            expect(direct).toBeCloseTo((1-throughWall)*roomMix(x,96).direct,1)
            expect(hall+direct+throughWall).toBeCloseTo(1)
            expect(throughWall).toBeGreaterThanOrEqual(last)
            expect(throughWall-last).toBeLessThan(.012)
            last=throughWall
        }
        expect(last).toBe(1)
    }
})

test('the record stays wide from either end of the floor to both sides of the gallery', () => {
    let quietest = 1
    for (let x=-44; x<=44; x+=2) for (let z=0; z<=104; z+=2) {
        const height = z<23 ? 4 : -14
        const { direct, hall, throughWall } = roomMix(x,z,height)
        expect(direct+hall).toBeCloseTo(1)
        expect(throughWall).toBe(0)
        expect(direct).toBeGreaterThan(height===4 ? .83 : .87)
        quietest = Math.min(quietest,direct)
    }
    expect(quietest).toBeLessThan(.88)
    expect(roomMix(0,54,-14,1).direct).toBe(0)
})

test('the front centre and booth get the full mix and more room sound towards the stacks', () => {
    for (const z of [85,90,92.25,95]) {
        expect(roomMix(0,z,-14)).toEqual({ direct:1, throughWall:0, hall:0 })
    }
    for (const sign of [-1,1]) {
        let last = 1
        for (let x=0; x<8; x+=.0625) {
            const { direct, hall } = roomMix(x*sign,92.25,-14)
            expect(direct+hall).toBeCloseTo(1)
            expect(direct).toBeLessThanOrEqual(last)
            expect(last-direct).toBeLessThan(.05)
            last=direct
        }
        expect(last).toBeGreaterThan(.95)
        expect(last).toBeLessThan(.99)
    }
    expect(roomMix(0,94.2,-4.5).direct).toBe(1)
    expect(roomMix(0,78,-14).direct).toBeGreaterThan(roomMix(0,51,-14).direct)
})

test('the DJ keeps the cupped palm on the ear pad through a moving cue', () => {
    const dj = crowdLayout().find(p => p.role==='dj')!
    const { pose, data } = choreographer(1)
    let samples = 0
    for (let frame=0; frame<128*12; frame++) {
        const beat=frame/12
        if (Math.sin((beat+dj.phase)*Math.PI*.09)<.64) continue
        pose(0,dj,beat)
        const pad=point(data,0,'head',1.074,12.58,.033)
        const palm=point(data,0,'handR',1.84,5.84,.38)
        const wrist=point(data,0,'handR',2,6.52,.38)
        const arm=wrist.clone().sub(point(data,0,'forearmR',1.88,8.61,.12)).normalize()
        const fingers=point(data,0,'handR',2,5.52,.38).sub(wrist)
        expect(palm.distanceTo(pad)).toBeLessThan(.05)
        expect(arm.dot(fingers)).toBeGreaterThan(.45)
        samples++
    }
    expect(samples).toBeGreaterThan(300)
})

test('the pose atlas keeps knees joined, one boot down and the DJ above the deck', () => {
    const people = crowdLayout()
    const { pose, data } = choreographer(people.length)
    for (let frame=0; frame<144; frame++) {
        const beat = frame/8
        people.forEach((person,i) => {
            pose(i,person,beat)
            if (i%10 && person.role==='floor') return
            let foot = Infinity
            for (const [s,tag] of [[-1,'L'],[1,'R']] as const) {
                const shin = point(data,i,'shin'+tag,s*.94,4,.2)
                const knee = point(data,i,'thigh'+tag,s*.94,4,.2)
                const ankle = point(data,i,'boot'+tag,s*1.04,.85,0)
                expect(shin.distanceTo(knee)).toBeLessThan(.0001)
                foot = Math.min(ankle.y,foot)
                if (person.role==='dj') {
                    const wrist = point(data,i,'hand'+tag,s*2,6.52,.38)
                    // Lowest fingertips in the DJ's curved hand, relative
                    // to the Xone faceplate and its raised controls.
                    const tips = [[1.7095,5.446,.0701],[1.4818,5.3298,.333],[1.64,5.0737,.6431],
                        [1.6362,5.1693,.8753],[1.6125,5.1772,.9036]]
                    expect(wrist.y*person.size-23.66).toBeGreaterThan(-14.67)
                    for (const [x,y,z] of tips) {
                        const finger = point(data,i,'hand'+tag,s*x,y,z)
                        expect(finger.y*person.size-23.66).toBeGreaterThan(-15.08)
                        if (s<0 && z===.9036) expect(finger.y*person.size-23.66).toBeLessThan(-14.9)
                    }
                }
            }
            expect(foot).toBeCloseTo(.85,4)
        })
        expect(data.every(Number.isFinite)).toBeTrue()
    }
})

test('a moving head can cast a dancer silhouette on its own channel and clear it', () => {
    const rig = clubRig()
    rig.update(18,.4,'lightShow2',0)
    const mask = crowdShadows(rig.heads)
    const { pose,data } = choreographer(1)
    pose(0,crowdLayout()[0],3.2)
    const pixels = mask.texture.image.data
    for (let i=0; i<4; i++) {
        expect(mask.begin(i)).toBeTrue()
        const { aim, source } = rig.heads[i]
        const at = new Vector3(source.x,source.y,source.z).addScaledVector(aim,(-18-source.y)/aim.y)
        expect(mask.affects(at.x,at.z)&(1<<i)).toBe(1<<i)
        mask.cast(1<<i,new Matrix4().makeTranslation(at.x,-27,at.z),data,0)
        mask.end()
        expect(pixels.some(value => value<255)).toBeTrue()
        expect(pixels.every((value,j) => value===255 || j%4===i)).toBeTrue()
    }
    mask.begin(5)
    mask.end()
    expect(pixels.every(value => value===255)).toBeTrue()
    mask.texture.dispose()
})

test('the dance follows the playing record from its first beat', () => {
    const record = { currentTime: 0, paused:false, readyState: 3 } as HTMLAudioElement
    expect(beatClock(record,3)).toBe(0)
    record.currentTime = 120
    expect(beatClock(record,3)).toBe(256)
    record.currentTime += 2*secondsPerBeat
    expect(beatClock(record,90)).toBe(258)
    expect(beatClock(undefined,3600+secondsPerBeat)).toBe(1)
    const second = { ...record, dataset: { record: 'sphinx' }, currentTime: sphinx.lead+64*sphinx.period }
    expect(beatClock(second as HTMLAudioElement, 0)).toBeCloseTo(64)
    expect(exposure(47*sphinx.period,false,0,sphinx.period).live).toBe(1)
})

test('the sequence starts and ends on the unmodified room and honours reduced motion', () => {
    expect(buildup).toBe(28*secondsPerBeat)
    expect(exposure(0,false).amount).toBe(0)
    for (let t=0; t<=buildup; t+=.25) {
        expect(exposure(t,false).portal).toBe(0)
        expect(exposure(t,false).amount).toBe(0)
        expect(exposure(t,false).onset).toBeGreaterThanOrEqual(exposure(t-.25,false).onset)
    }
    expect(exposure(buildup,false).onset).toBe(1)
    expect(exposure(buildup+6,false).portal).toBe(1)
    expect(exposure(buildup+18,false).portal).toBe(1)
    expect(exposure(tripDuration-1,false).portal).toBeLessThan(1)
    for (const [beat,shot] of [[16,1],[36,2]]) {
        const start = buildup+beat*secondsPerBeat+.2
        const frame = exposure(start+3*secondsPerBeat,false,.2)
        expect(frame.shot).toBe(shot)
        expect(frame.live).toBe(1)
        expect(exposure(start+7*secondsPerBeat,false,.2).time).toBeGreaterThan(frame.time+1)
        expect(exposure(start+9*secondsPerBeat,false,.2).live).toBe(0)
        expect(exposure(start+3*secondsPerBeat,true).live).toBe(0)
    }
    for (const still of [false,true]) {
        const end = still ? 5.4 : tripDuration
        expect(exposure(end,still).done).toBeTrue()
        expect(exposure(end,still).amount).toBe(0)
        expect(exposure(end,still).portal).toBe(0)
        if (still) expect(exposure(1,still).time).toBe(exposure(4,still).time)
    }
})

test('eyelids cover all camera cuts and the visual clock advances across both returns', () => {
    for (const p of [secondsPerBeat,sphinx.period]) {
        for (const delay of [0,.126,.98*p]) {
            const frame = (t: number) => exposure(t,false,delay,p)
            for(const beat of [44,52,64,72]) {
                const cut = beat*p+delay
                expect(frame(cut-.47).lid).toBe(0)
                expect(frame(cut-.019).lid).toBe(1)
                expect(frame(cut+.019).lid).toBe(1)
                expect(frame(cut+.56).lid).toBe(0)
                expect(frame(cut+.019).shot).not.toBe(frame(cut-.019).shot)
                for(let i=-43;i<55;i++){
                    const time = cut+i/60
                    expect(frame(time+1/60).time-frame(time).time).toBeWithin(.009,.017)
                }
                expect(exposure(cut,true,delay,p).lid).toBe(0)
            }
        }
    }
})
