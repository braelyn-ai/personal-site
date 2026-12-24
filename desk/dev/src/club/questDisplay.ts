import type { AppState } from '../types'
import { objectives } from './sparkQuest'
import rotor from './rotor.svg?raw'

export function questDisplay(state: AppState, hoodOpen: () => boolean) {
    const { quest } = state
    const objective = document.createElement('aside')
    objective.className = 'quest-objective'
    objective.setAttribute('aria-label','Current quest')
    objective.setAttribute('aria-live','polite')
    const row = document.createElement('div')
    row.className = 'quest-row'
    row.innerHTML = rotor + '<div><strong></strong><span></span></div><i aria-hidden="true"></i>'
    const action = row.querySelector('strong')!
    const hint = row.querySelector('span')!
    objective.append(row)
    const toast = document.createElement('div')
    toast.className = 'quest-toast'
    toast.setAttribute('role','status')
    objective.hidden = toast.hidden = true
    document.body.append(objective,toast)
    let dismiss: ReturnType<typeof setTimeout>
    quest.notify = message => {
        clearTimeout(dismiss)
        const notice = document.createElement('div')
        notice.textContent = message
        toast.replaceChildren(notice)
        toast.hidden = false
        dismiss = setTimeout(() => { toast.hidden = true },2700)
    }
    let previous = ''
    return () => {
        const stage = quest.progress
        if (state.isEmergencyStopped || state.isIntro) toast.hidden = true
        const current = state.isIntro || state.isEmergencyStopped ? 'idle' : stage
        const atEngine = current === 'install' && hoodOpen()
        const key = atEngine ? 'engine' : current
        if (previous === key) return
        previous = key
        objective.hidden = current === 'idle' || current === 'done'
        document.body.classList.toggle('quest-active',!objective.hidden)
        if (current === 'idle' || current === 'done') return
        const [title,where] = objectives[current]
        // Mount on a new objective only. Moving the hood merely updates
        // the location hint, without playing the entrance a second time.
        if (row.dataset.stage !== current) {
            row.dataset.stage = current
            objective.replaceChildren(row)
        }
        action.textContent = title
        hint.textContent = atEngine ? 'RX-7 · select the engine' : where
    }
}
