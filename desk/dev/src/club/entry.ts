import * as THREE from 'three'
import type { AppState } from '../types'

const status = document.getElementById('app')!

export function unavailable(reason: string) {
    status.className = 'unavailable'
    status.hidden = false
    status.innerHTML = `
      <main>
        <h1>braelyn.ai</h1>
        <p></p>
        <nav><button>retry</button><a href="https://blog.braelyn.ai/">blog</a>
        <a href="https://blog.braelyn.ai/posts/the-making-of-braelyn-ai.html">making of</a>
        <a href="https://github.com/braelyn-ai">github</a></nav>
      </main>`
    status.querySelector('p')!.textContent = reason
    status.querySelector('button')!.onclick = () => location.reload()
}

// Leave the door and entrance unobstructed when the assets arrive on time.
export function loading(state: AppState) {
    status.className = 'loading'
    status.setAttribute('role', 'status')
    status.textContent = 'loading…'
    status.hidden = false
    return (warehouseMessage = '') => {
        if (status.className !== 'loading') return
        if (!state.isIntro) {
            if (warehouseMessage && status.textContent !== warehouseMessage) status.textContent = warehouseMessage
            status.hidden = !warehouseMessage
            return
        }
        if (!state.doorUI) return
        const elapsed = state.introGlitchStartTime && Date.now() - state.introGlitchStartTime
        const waiting = !!elapsed && elapsed > 2700 && !state.introDoorOpenStartTime
        if (waiting && status.hidden) {
            status.textContent = !state.introSceneReady ? 'loading the room…' : 'starting the music…'
        }
        status.hidden = !waiting
    }
}

export function createRenderer() {
    try {
        const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
        const canvas = renderer.domElement
        canvas.addEventListener('webglcontextlost', () => {
            if (status.className === 'unavailable') return
            unavailable('The room lost its graphics connection.')
            const notice = status.firstElementChild
            // Three restores the renderer in place. Give the loading loop
            // back its status element unless a separate load error took over.
            canvas.addEventListener('webglcontextrestored', () => {
                if (status.firstElementChild !== notice) return
                status.hidden = true
                status.className = 'loading'
                status.textContent = ''
            }, { once: true })
        })
        return renderer
    } catch {
        unavailable('The 3D room needs WebGL 2. You can still read my blog and the story behind the site.')
    }
}
