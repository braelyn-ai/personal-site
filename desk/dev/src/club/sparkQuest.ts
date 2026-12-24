export const noteTitle = ['find spark', 'plugs']
export const noteLines = ['i put them down', 'when i was washing', 'my hands']
export const todo = noteTitle.join(' ') + '. ' + noteLines.join(' ')
// Dry ledge to the right of the unoccupied middle tap in washroom.py.
export const plugSpot = { x: 2.64, y: -19.71, z: 121.335 }
export function withinReachOfPlugs(x: number, z: number) {
    // Approach from the stalls, never through the wall behind the DJ.
    return z >= 128 && Math.abs(x) < 6.1 && Math.hypot(x-plugSpot.x,z-plugSpot.z) < 14
}
type Stage = 'idle' | 'find' | 'install' | 'start' | 'done'

export const objectives = {
    find: [noteTitle.join(' '), 'bathroom · behind the DJ'],
    install: ['install the spark plugs', 'RX-7 · open the hood'],
    start: ['start the car', 'RX-7 · driver’s door'],
}

// Both pieces of paper are shortcuts to the same job. The ignition
// interlock and what the player sees always derive from this one stage.
export class SparkQuest {
    private stage: Stage = 'idle'
    notify?: (message: string) => void

    get progress() { return this.stage }
    get installed() { return this.stage === 'start' || this.stage === 'done' }
    get available() { return this.stage === 'idle' || this.stage === 'find' }

    private advance(stage: Stage, message: string) {
        this.stage = stage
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
