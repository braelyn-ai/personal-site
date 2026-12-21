import { expect, test } from 'bun:test'
import { Matrix4, Vector3 } from 'three'
import { clubRig } from '../dev/src/club/rig'
import { crowdShadows } from '../dev/src/club/shadows'
import { choreographer, crowdLayout, joints } from '../dev/src/club/choreography'
import { beatClock, secondsPerBeat } from '../dev/src/club/rhythm'
import { exposure } from '../dev/src/animations/exposure'

test('the floor keeps a route to the decks and enough space for each dancer', () => {
    const people = crowdLayout()
    const crowd = people.filter(p => p.role==='floor')
    expect(crowd.length).toBeGreaterThanOrEqual(80)
    expect(people.filter(p => p.role==='dj')).toHaveLength(1)
    expect(people.filter(p => p.role==='visitor')).toHaveLength(1)
    expect(new Set(crowd.map(p => p.outfit)).size).toBe(8)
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

function point(data: Float32Array, row: number, name: string, x: number, y: number, z: number) {
    const start = (row*joints.length+joints.indexOf(name))*12
    const transform = (i: number) => x*data[i]+y*data[i+1]+z*data[i+2]+data[i+3]
    return new Vector3(transform(start),transform(start+4),transform(start+8))
}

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
                    const fingers = point(data,i,'hand'+tag,s*1.82,5.29,.55)
                    expect(wrist.y*1.025-23.66).toBeGreaterThan(-14.67)
                    expect(fingers.y*1.025-23.66).toBeGreaterThan(-15.27)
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

test('the playhead drives the dance, even when streaming starts at two minutes', () => {
    const record = { currentTime: 120, paused:false, readyState: 3 } as HTMLAudioElement
    expect(beatClock(record,3)).toBe(256)
    record.currentTime += 2*secondsPerBeat
    expect(beatClock(record,90)).toBe(258)
    expect(beatClock(undefined,3600+secondsPerBeat)).toBe(1)
})

test('the sequence starts and ends on the unmodified room and honours reduced motion', () => {
    expect(exposure(0,false).amount).toBe(0)
    expect(exposure(1,false).portal).toBeLessThan(1)
    expect(exposure(6,false).portal).toBe(1)
    expect(exposure(18,false).portal).toBe(1)
    expect(exposure(23,false).portal).toBeLessThan(1)
    for (const still of [false,true]) {
        const end = still ? 5.4 : 24
        expect(exposure(end,still).done).toBeTrue()
        expect(exposure(end,still).amount).toBe(0)
        expect(exposure(end,still).portal).toBe(0)
        if (still) expect(exposure(1,still).time).toBe(exposure(4,still).time)
    }
})
