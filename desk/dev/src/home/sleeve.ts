import './sleeve.css'

// The stack underneath Temple retains the private local player.
export function sleeve(load: (file: File) => void) {
    let box: HTMLElement | undefined
    function close() {
        if (!box) return false
        box.remove()
        box = undefined
        return true
    }
    function open() {
        if (box) return
        const panel = box = document.createElement('aside')
        panel.className = 'sleeve'
        panel.setAttribute('aria-label','Warehouse record player')
        panel.innerHTML = `
            <header><span>Play your own record<small>The file stays on this device.</small></span>
            <button type="button" aria-label="Close record player">×</button></header>
            <footer>
                <button type="button">Choose audio file</button>
                <input type="file" accept="audio/*,.flac,.wav,.m4a,.mp3" hidden>
            </footer>`
        const input = panel.querySelector('input')!
        panel.querySelector('header button')!.addEventListener('click',close)
        const choose = panel.querySelector<HTMLButtonElement>('footer button')!
        choose.onclick = () => input.click()
        input.onchange = () => {
            const file = input.files?.[0]
            if (!file) return
            close()
            load(file)
        }
        document.body.append(panel)
        choose.focus({ preventScroll:true })
    }
    return { open, close, get visible() { return !!box } }
}
