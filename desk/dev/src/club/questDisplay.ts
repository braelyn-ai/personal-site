import type { AppState } from '../types'
import { inspecting } from './walk'
import { objectives } from './sparkQuest'
import rotor from './rotor.svg?raw'
import record from './disc.svg?raw'

const delivery = {
    search: ['find the Temple vinyl','warehouse · by the turntable'],
    deliver: ['give Temple to the DJ','club · front of the booth'],
    loading: ['loading Temple','the current record keeps playing'],
    cue: ['cueing Temple','Len Faki · Ø [Phase] Remix'],
    mix: ['mixing in Temple','Len Faki · Ø [Phase] Remix'],
}

export function questDisplay(state: AppState, hoodOpen: () => boolean) {
    const { quest, temple } = state
    const objective = document.createElement('aside')
    objective.className = 'quest-objective'
    objective.setAttribute('aria-label','Current quests')
    objective.setAttribute('aria-live','polite')
    function line(icon: string) {
        const row = document.createElement('div')
        row.className = 'quest-row'
        row.innerHTML = icon + '<div><strong></strong><span></span></div><i aria-hidden="true"></i>'
        const action = row.querySelector('strong')!
        const hint = row.querySelector('span')!
        return (stage?: string, text?: string[], detail?: string) => {
            if (!stage || !text) {
                row.remove()
                return
            }
            // Let the new objective enter once. Changes to a location
            // hint should leave the other job and its animation alone.
            if (!row.isConnected || row.dataset.stage !== stage) {
                row.dataset.stage = stage
                row.remove()
                objective.append(row)
                action.textContent = text[0]
            }
            const where = detail ?? text[1]
            if (hint.textContent !== where) hint.textContent = where
        }
    }
    const car = line(rotor), booth = line(record)
    const toast = document.createElement('div')
    toast.className = 'quest-toast'
    toast.setAttribute('role','status')
    objective.hidden = toast.hidden = true
    document.body.append(objective,toast)
    let dismiss: ReturnType<typeof setTimeout>
    quest.notify = temple.notify = message => {
        clearTimeout(dismiss)
        const notice = document.createElement('div')
        notice.textContent = message
        toast.replaceChildren(notice)
        toast.hidden = false
        dismiss = setTimeout(() => { toast.hidden = true },2700)
    }
    let previous = ''
    return () => {
        const hidden = state.isIntro || state.isEmergencyStopped
        if (hidden) toast.hidden = true
        const current = hidden ? 'idle' : quest.progress
        const side = hidden ? 'shelf' : temple.loading && temple.performing ? 'loading' : temple.progress
        const atEngine = current === 'install' && hoodOpen()
        const closeUp = inspecting(state)
        const key = (atEngine ? 'engine' : current) + side + closeUp
        if (previous === key) return
        previous = key
        objective.classList.toggle('compact',closeUp)
        if (current === 'idle' || current === 'done') car()
        else car(current,objectives[current],atEngine ? 'RX-7 · select the engine' : undefined)
        if (side === 'shelf' || side === 'done') booth()
        else booth(side,delivery[side])
        objective.hidden = !objective.childElementCount
        document.body.classList.toggle('quest-active',!objective.hidden)
    }
}
