import { deskEggs, eggs, type EggId, type ActionId } from './club/places'
import { did, discovered } from './club/analytics'

const STORAGE_KEY = 'easter_eggs_found'
const CLUB_KEY = 'club_eggs_found'
const TOTAL_EGGS = Object.keys(eggs).length
const ACHIEVEMENT_KEY = 'club_achievement_' + TOTAL_EGGS
const memory = new Set<EggId>()

// Twelve discoveries are shared with the original desk. Keep club-only
// IDs out of its progress denominator, even after a return to the homepage.
function shared(id: EggId) {
    return Object.prototype.hasOwnProperty.call(deskEggs, id)
}

export function foundEggs() {
    for (const key of [STORAGE_KEY, CLUB_KEY]) {
        try {
            const values: unknown = JSON.parse(localStorage.getItem(key) || '[]')
            if (Array.isArray(values)) {
                for (const id of values) {
                    if (typeof id === 'string' && Object.prototype.hasOwnProperty.call(eggs, id)) memory.add(id as EggId)
                }
            }
        } catch { /* Continue with this page's discoveries. */ }
    }
    return [...memory]
}

function saveFound(id: EggId) {
    memory.add(id)
    const classic = shared(id)
    const values = [...memory].filter(egg => shared(egg) === classic)
    try {
        localStorage.setItem(classic ? STORAGE_KEY : CLUB_KEY, JSON.stringify(values))
    } catch { /* Storage is optional. */ }
}

function showNotification(name: string, count: number): void {
    document.querySelector('.easter-egg-notification')?.remove()

    const el = document.createElement('div')
    el.className = 'easter-egg-notification'
    el.setAttribute('role', 'status')
    el.textContent = name
    const tally = document.createElement('span')
    tally.textContent = `${count}/${TOTAL_EGGS} eggs`
    el.appendChild(tally)
    document.body.appendChild(el)

    // Trigger reflow then add visible class for animation
    void el.offsetWidth
    el.classList.add('visible')

    setTimeout(() => {
        el.classList.remove('visible')
        el.addEventListener('transitionend', () => el.remove(), { once: true })
        // Fallback removal
        setTimeout(() => el.remove(), 1000)
    }, 3000)
}

function showAchievement(): void {
    try {
        if (localStorage.getItem(ACHIEVEMENT_KEY)) return
        localStorage.setItem(ACHIEVEMENT_KEY, '1')
    } catch { /* Storage is optional. */ }

    const overlay = document.createElement('div')
    overlay.className = 'easter-egg-achievement'
    overlay.innerHTML = `
        <div class="easter-egg-achievement-inner">
            <div class="achievement-title">Achievement Unlocked!</div>
            <div class="achievement-subtitle">All ${TOTAL_EGGS} Easter Eggs Found</div>
        </div>
    `
    document.body.appendChild(overlay)

    void overlay.offsetWidth
    overlay.classList.add('visible')

    overlay.addEventListener('click', () => {
        overlay.classList.remove('visible')
        overlay.addEventListener('transitionend', () => overlay.remove(), { once: true })
        setTimeout(() => overlay.remove(), 1000)
    })

    setTimeout(() => {
        overlay.classList.remove('visible')
        overlay.addEventListener('transitionend', () => overlay.remove(), { once: true })
        setTimeout(() => overlay.remove(), 1000)
    }, 8000)
}

export function markFound(id: EggId) {
    if (foundEggs().includes(id)) return
    saveFound(id)
    discovered(id)
    if (typeof document === 'undefined') return
    const celebrate = () => {
        showNotification(eggs[id], memory.size)
        if (memory.size === TOTAL_EGGS) setTimeout(showAchievement, 500)
    }
    // A native dialog would hide the notification until it timed out.
    const modal = document.querySelector('dialog[open]')
    if (modal) modal.addEventListener('close', celebrate, { once: true })
    else celebrate()
}

const awards: Partial<Record<ActionId, EggId>> = {
    terminal: 'terminal', notebook: 'notepad', ipod: 'ipod', github: 'octocat', powder: 'powder',
    bagel: 'bagel', r1: 'r1', rx7: 'rx7', emergency: 'backrooms',
    cabin: 'cabin', ellie: 'ellie', dance_podium: 'podium', fridge: 'cheese',
}
const tried = new Set<ActionId>()

// Combinations work in any order within a visit, including when analytics
// are blocked. Only completed discoveries persist between visits.
export function interact(id: ActionId) {
    did(id)
    const award = awards[id]
    if (award) markFound(award)
    if (tried.has(id)) return
    tried.add(id)
    if (tried.has('booth') && (tried.has('vinyl') || tried.has('cold_earth'))) markFound('mix')
    if (tried.has('photo_driver') && tried.has('photo_hood')) markFound('contact_sheet')
    if (tried.has('mt10') && tried.has('duke') && tried.has('exc500') && tried.has('fe501')) markFound('collection')
}
