import { interact } from '../easterEggs'
import type { Object3D } from 'three'
import type { AppState } from '../types'
import type { Notepad } from '../meshes/Notepad'
import { inspecting, type Walk } from './walk'
import type { Warehouse } from '../home/room'
import { atBooth } from './templeQuest'
import { todo, withinReachOfPlugs } from './sparkQuest'

interface Actions {
    home: Warehouse
    enter: () => void
    openDoorLink: (link: Object3D) => void
    openPost: (row: number) => void
    collect: () => void
    handOver: () => void
    activate: (object: 'screen' | 'paper' | 'ipod' | 'powder' | 'car' | 'bike' | 'scope' | 'bagel' | 'octocat' | 'todo') => void
}

// Canvas text has no native tab stops. Expose the same actions to a keyboard
// or screen reader, leaving the meshes as the only labels until Tab is used.
export function keyboardActions(state: AppState, walk: Walk, paper: Notepad, actions: Actions) {
    const group = document.createElement('nav')
    group.className = 'keyboard-actions'
    group.setAttribute('aria-label', 'Objects in view')
    document.body.append(group)
    function add(label: string, action: () => void) {
        const button = document.createElement('button')
        button.textContent = label
        button.onclick = action
        group.append(button)
        return button
    }
    let previous = ''
    let posts = paper.blogPosts
    return () => {
        const nearby = walk.inPassage ? actions.home.nearby() : []
        const mode = state.pixelationAnimationStartTime || !state.isCameraLocked || state.isEmergencyStopped ? 'off' :
            state.isIntro ? (state.doorUI && !state.introGlitchStartTime ? 'door' : 'off') :
            state.isFocusingOnNotepad ? 'posts' :
            state.vehicle?.kind === 'cabin' && !state.quest.installed ? 'dashboard' :
            inspecting(state) ? 'off' :
            walk.atDesk ? 'desk' : walk.touring ? 'off' :
            state.quest.available && withinReachOfPlugs(walk.position.x,walk.position.y) ? 'sink' :
            walk.inPassage ? (nearby.length ? nearby.map(a=>a.label).join('/') : 'off') :
            state.temple.carrying && atBooth(walk.position.x,walk.position.y) ? 'delivery' :
            walk.onPodium ? 'dance' : walk.handsSpot ? 'front' :
            !walk.downstairs && Math.abs(walk.direction.x) > .67 ? 'stairs' :
            walk.onFloor && walk.direction.z < -.5 && walk.position.y < 76 ? 'platform' :
            walk.onFloor && walk.position.y >= 58 && Math.abs(walk.position.x) < 20 && walk.direction.z > .5 ? 'floor' : 'off'
        const page = mode + state.quest.progress
        if (page === previous && (mode !== 'posts' || posts === paper.blogPosts)) return
        posts = paper.blogPosts
        previous = page
        group.replaceChildren()
        group.hidden = mode === 'off'
        if (mode === 'dashboard') {
            add(todo, () => actions.activate('todo'))
        } else if (walk.inPassage && mode !== 'off') {
            for (const action of nearby) add(action.label,action.run)
        } else if (mode === 'door') {
            add('enter', actions.enter)
            for (const link of state.doorUI!.children) {
                if (link.userData.url) add(link.userData.label, () => actions.openDoorLink(link))
            }
        } else if (mode === 'desk') {
            if (state.computerPivot) add('terminal', () => actions.activate('screen'))
            if (state.notepadPivot) add('notebook', () => actions.activate('paper'))
            if (!state.quest.installed) add(todo, () => actions.activate('todo'))
            if (state.ipodPivot) add('iPod', () => actions.activate('ipod'))
            if (state.scopePivot) add('oscilloscope · next light show', () => actions.activate('scope'))
            if (state.bikePivot) add('Yamaha R1', () => actions.activate('bike'))
            if (state.carPivot) add('Mazda RX-7', () => actions.activate('car'))
            if (state.octocatPivot) add('GitHub', () => actions.activate('octocat'))
            if (state.powerPilePivot) add('powder', () => actions.activate('powder'))
            if (state.bagelPivot) add('bagel ratings', () => actions.activate('bagel'))
        } else if (mode === 'posts') {
            paper.blogPosts.forEach((post, index) => add(post.title, () => actions.openPost(index)))
            add('all posts', () => actions.openPost(paper.blogPosts.length))
        } else if (mode === 'stairs') {
            add('stairs', () => walk.descend(Math.sign(walk.direction.x)))
        } else if (mode === 'platform') {
            add('rear steps', () => walk.toPodium())
        } else if (mode === 'sink') {
            add('pick up spark plugs',actions.collect)
        } else if (mode === 'delivery') {
            add('give Temple to the DJ',actions.handOver)
            if (walk.handsSpot && !walk.motion.matches) add('raise hands', () => walk.raiseHands())
        } else if (mode === 'dance' || mode === 'front' || mode === 'floor') {
            if (mode !== 'floor' && !walk.motion.matches) add('raise hands', () => walk.raiseHands())
            if (mode !== 'dance') add('DJ booth', () => { state.isFocusingOnBooth = true; interact('booth') })
        }
    }
}
