import type { AppState } from '../types'
import { objectives } from './sparkQuest'

export function questDisplay(state: AppState, hoodOpen: () => boolean) {
    const { quest } = state
    const objective = document.createElement('aside')
    objective.className = 'quest-objective'
    objective.setAttribute('aria-label','Current quest')
    objective.setAttribute('aria-live','polite')
    const action = document.createElement('strong')
    const hint = document.createElement('span')
    objective.append(action,hint)
    const toast = document.createElement('div')
    toast.className = 'quest-toast'
    toast.setAttribute('role','status')
    objective.hidden = toast.hidden = true
    document.body.append(objective,toast)
    let dismiss: ReturnType<typeof setTimeout>
    quest.notify = message => {
        clearTimeout(dismiss)
        toast.textContent = message
        toast.hidden = false
        dismiss = setTimeout(() => { toast.hidden = true },2700)
    }
    let previous = ''
    return () => {
        const stage = quest.progress
        const current = state.isIntro || state.isEmergencyStopped ? 'idle' : stage
        const atEngine = current === 'install' && hoodOpen()
        const key = atEngine ? 'engine' : current
        if (previous === key) return
        previous = key
        objective.hidden = current === 'idle' || current === 'done'
        document.body.classList.toggle('quest-active',!objective.hidden)
        if (current === 'idle' || current === 'done') return
        const [title,where] = objectives[current]
        action.textContent = title
        hint.textContent = atEngine ? 'RX-7 · select the engine' : where
    }
}
