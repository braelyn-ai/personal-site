import type { AppState } from '../types'
import { interact } from '../easterEggs'
import driver from '../club/assets/lift-driver.webp?url'
import hood from '../club/assets/lift-hood.webp?url'
import driverPrint from '../club/assets/lift-driver-print.webp?url'
import hoodPrint from '../club/assets/lift-hood-print.webp?url'

const prints = {
    driver: { src: driver, preview: driverPrint, alt: 'In the driver’s seat of the RX-7 at night' },
    hood: { src: hood, preview: hoodPrint, alt: 'Sitting on the hood of the RX-7 with the headlights up' },
}

// Keep the full-size files off the entry path. The previews already in
// the workshop atlas stay on screen until the full photo is decoded.
export function photoViewer(state: AppState, close: () => void) {
    const viewer = document.createElement('dialog')
    viewer.className = 'lift-photo'
    viewer.setAttribute('aria-label','Photograph from the lift')
    let picture = document.createElement('img')
    picture.draggable = false
    const dismiss = document.createElement('button')
    dismiss.type = 'button'
    dismiss.setAttribute('aria-label','Close photo')
    dismiss.textContent = '×'
    viewer.append(picture,dismiss)
    document.body.append(viewer)
    viewer.onclick = close
    viewer.oncancel = e => {
        e.preventDefault()
        close()
    }
    let showing: AppState['photo']
    return () => {
        const id = state.photo
        if (showing === id) return
        showing = id
        if (!id) {
            viewer.close()
            picture.removeAttribute('src')
            return
        }
        const { src, preview, alt } = prints[id]
        picture.alt = alt
        picture.src = preview
        viewer.showModal()
        interact(id === 'driver' ? 'photo_driver' : 'photo_hood')
        const full = new Image()
        full.draggable = false
        full.alt = alt
        full.src = src
        void full.decode().then(() => {
            if (state.photo !== id) return
            picture.replaceWith(full)
            picture = full
        }).catch(() => { /* Keep the print if the full file is unavailable. */ })
    }
}
