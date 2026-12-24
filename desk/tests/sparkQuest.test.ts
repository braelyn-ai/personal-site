import { expect, test } from 'bun:test'
import { SparkQuest, todo, plugSpot, withinReachOfPlugs } from '../dev/src/club/sparkQuest'
import { walkable } from '../dev/src/club/path'

test('both notes give one job, and entering the car cannot skip the repair', () => {
    const quest = new SparkQuest()
    const messages: string[] = []
    quest.notify = message => messages.push(message)
    expect(todo).toBe('i put them down when i was washing my hands')
    quest.enterCar()
    quest.install()
    expect(quest.progress).toBe('idle')
    expect(quest.installed).toBeFalse()
    quest.read()
    expect(messages).toEqual(['new quest! find spark plugs'])
    quest.read()
    quest.install()
    quest.enterCar()
    expect(quest.progress).toBe('find')
    expect(quest.available).toBeTrue()
    quest.collect()
    quest.collect()
    quest.read()
    quest.enterCar()
    expect(quest.progress).toBe('install')
    expect(quest.available).toBeFalse()
    expect(quest.installed).toBeFalse()
    quest.install()
    expect(quest.progress).toBe('start')
    expect(quest.installed).toBeTrue()
    quest.enterCar()
    quest.read()
    quest.collect()
    quest.install()
    quest.enterCar()
    expect(quest.progress).toBe('done')
    expect(quest.installed).toBeTrue()
    expect(messages.filter(m => m.startsWith('new quest'))).toHaveLength(1)
    expect(messages.filter(m => m.startsWith('quest complete'))).toHaveLength(1)
})

test('the plugs are in reach at the middle tap and out of reach from behind the wall', () => {
    for (const z of [128.3,130,133]) {
        expect(walkable(plugSpot.x,z)).toBeTrue()
        expect(withinReachOfPlugs(plugSpot.x,z)).toBeTrue()
    }
    for (const [x,z] of [[0,31],[0,119],[7.9,129],[0,139]]) {
        expect(withinReachOfPlugs(x,z)).toBeFalse()
    }
})

test('the sink can be discovered first, even with storage disabled', () => {
    const blocked = () => { throw new Error('private browsing') }
    const quest = new SparkQuest({ getItem:blocked, setItem:blocked })
    quest.collect()
    expect(quest.progress).toBe('install')
    quest.install()
    quest.enterCar()
    expect(quest.progress).toBe('done')
})

test('a reload keeps the current objective and only a valid installation enables ignition', () => {
    const values = new Map<string,string>()
    const resume = () => new SparkQuest({
        getItem(key) { return values.get(key) ?? 'invalid' },
        setItem(key, value) { values.set(key,value) },
    })
    expect(resume().progress).toBe('idle')
    resume().read()
    expect(resume().progress).toBe('find')
    resume().collect()
    expect(resume().progress).toBe('install')
    expect(resume().installed).toBeFalse()
    resume().install()
    expect(resume().progress).toBe('start')
    expect(resume().installed).toBeTrue()
    resume().enterCar()
    expect(resume().progress).toBe('done')
    expect(resume().installed).toBeTrue()
})
