export const todo = 'TODO: find the spark plugs i lost while dancing'
// On the last tread, just behind the landing for the guided climb.
export const plugSpot = { x: -1.85, y: -21.923, z: 33.08 }
const key = 'club_rx7_plugs'
type Stage = 'idle' | 'find' | 'install' | 'start' | 'done'

export const objectives = {
    find: ['find spark plugs', 'dance floor · podium'],
    install: ['install the spark plugs', 'RX-7 · open the hood'],
    start: ['start the car', 'RX-7 · driver’s door'],
}

// Both pieces of paper are shortcuts to the same job. The ignition
// interlock and what the player sees always derive from this one stage.
export class SparkQuest {
    private stage: Stage = 'idle'
    notify?: (message: string) => void

    constructor(private storage?: Pick<Storage,'getItem' | 'setItem'>) {
        try {
            const saved = storage?.getItem(key)
            if (saved === 'find' || saved === 'install' || saved === 'start' || saved === 'done') this.stage = saved
        } catch { /* The quest also works in a single visit without storage. */ }
    }

    get progress() { return this.stage }
    get installed() { return this.stage === 'start' || this.stage === 'done' }
    get available() { return this.stage === 'idle' || this.stage === 'find' }

    private advance(stage: Stage, message: string) {
        this.stage = stage
        try { this.storage?.setItem(key,stage) } catch { /* Storage is optional. */ }
        this.notify?.(message)
    }

    read() {
        if (this.stage === 'idle') this.advance('find','new quest! find spark plugs')
        else if (this.stage === 'find') this.notify?.('find spark plugs')
        else if (this.stage === 'install') this.notify?.('open the hood to install the spark plugs')
    }

    // Picking up the set before reading the note counts, too.
    collect() {
        if (this.available) this.advance('install','found all four spark plugs')
    }

    install() {
        if (this.stage === 'install') this.advance('start','spark plugs installed')
    }

    enterCar() {
        if (this.stage === 'start') this.advance('done','quest complete! RX-7 started')
    }
}

export function savedQuest() {
    try { return new SparkQuest(window.localStorage) }
    catch { return new SparkQuest() }
}
