import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { AppState } from '../types'
import { assetUrl } from '../utils/assetUrl'
import { LastFm, type IpodText } from './lastfm'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const typeface = '"Chicago", "Geneva", Arial, sans-serif'
const maxWidth = 236
const gap = 60

// Give a long song name two balanced lines if it fits. The original
// scrolling line is still useful for very long remixes and unbroken words.
function layoutTitle(ctx: CanvasRenderingContext2D, title: string) {
    const single = { lines: [title], font: 'bold 26px ' + typeface }
    ctx.font = single.font
    const width = ctx.measureText(title).width
    if (width <= maxWidth || width > 2.7 * maxWidth) return single

    let best = Infinity
    let lines = [title]
    for (const word of title.matchAll(/\s+/g)) {
        const first = title.slice(0, word.index)
        const second = title.slice(word.index! + word[0].length)
        const longest = Math.max(ctx.measureText(first).width, ctx.measureText(second).width)
        if (longest < best) {
            best = longest
            lines = [first, second]
        }
    }
    const size = Math.min(23, Math.floor(26 * maxWidth / best))
    return size >= 20 ? { lines, font: 'bold ' + size + 'px ' + typeface } : single
}

class IpodScreen {
    readonly texture: THREE.CanvasTexture
    private readonly ctx: CanvasRenderingContext2D
    private readonly feed = new LastFm(`${API_BASE}/api/lastfm/now-playing`)
    private text: IpodText = { header: 'Last.fm', track: 'loading...', artist: '' }
    private title: ReturnType<typeof layoutTitle>
    private focused = false
    private scrolling = false
    private scrollStart = 0
    private lastDraw = 0

    constructor() {
        const canvas = document.createElement('canvas')
        canvas.width = 512
        canvas.height = 384
        this.ctx = canvas.getContext('2d')!
        this.ctx.scale(2, 2)
        this.title = layoutTitle(this.ctx, this.text.track)
        this.texture = new THREE.CanvasTexture(canvas)
        this.texture.colorSpace = THREE.SRGBColorSpace
        this.draw(0)
    }

    private line(text: string, y: number, distance: number) {
        const ctx = this.ctx
        const width = ctx.measureText(text).width
        if (width <= maxWidth) {
            ctx.textAlign = 'center'
            ctx.fillText(text, 128, y)
            return
        }
        this.scrolling = true
        const cycle = width + gap
        const x = 10 - distance % cycle
        ctx.save()
        ctx.beginPath()
        ctx.rect(10, y - 4, maxWidth, 36)
        ctx.clip()
        ctx.textAlign = 'left'
        ctx.fillText(text, x, y)
        ctx.fillText(text, x + cycle, y)
        ctx.restore()
    }

    private draw(distance: number) {
        const ctx = this.ctx
        const gradient = ctx.createLinearGradient(0, 0, 0, 192)
        gradient.addColorStop(0, '#c6e1f4')
        gradient.addColorStop(1, '#91b5d4')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, 256, 192)
        ctx.font = 'bold 22px ' + typeface
        ctx.fillStyle = '#192734'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.fillText(this.text.header, 128, 24, maxWidth)
        ctx.fillStyle = 'rgba(25,39,52,.35)'
        ctx.fillRect(10, 52, maxWidth, 1)
        this.scrolling = false
        const wrap = this.title.lines.length === 2
        ctx.font = this.title.font
        ctx.fillStyle = '#080f16'
        this.line(this.title.lines[0], wrap ? 65 : 75, distance)
        if (wrap) this.line(this.title.lines[1], 94, distance)
        ctx.font = '22px ' + typeface
        ctx.fillStyle = '#192734'
        this.line(this.text.artist, wrap ? 133 : 115, distance)
        this.texture.needsUpdate = true
    }

    update(time: number, focused: boolean) {
        if (document.hidden) return
        this.feed.refresh(time, focused)?.then(text => {
            if (text.header === this.text.header && text.track === this.text.track &&
                text.artist === this.text.artist) return
            this.text = text
            this.title = layoutTitle(this.ctx, text.track)
            this.scrollStart = 0
            this.draw(0)
        })

        // Hold the first character briefly on each close-up. Repeated polls
        // of a playing track should leave the marquee alone, even mid-scroll.
        const opening = focused && !this.focused
        this.focused = focused
        if (!focused || !this.scrolling) return
        if (opening || !this.scrollStart) this.scrollStart = time
        if (!opening && time - this.lastDraw < 1 / 20) return
        this.lastDraw = time
        this.draw(Math.max(0, time - this.scrollStart - 1) * 40)
    }
}

let screenState: IpodScreen | undefined

export function updateIpodScreen(time: number, focused: boolean) {
    screenState?.update(time, focused)
}

export function loadIpodClassic(loader: GLTFLoader, scene: THREE.Scene, state: AppState): Promise<void> {
    return new Promise((resolve, reject) => {
    loader.load(assetUrl('ipod_classic.glb'), (gltf) => {
        const model = gltf.scene
        const box = new THREE.Box3().setFromObject(model)
        const size = box.getSize(new THREE.Vector3())
        const center = box.getCenter(new THREE.Vector3())

        const pivot = new THREE.Group()
        scene.add(pivot)

        model.position.copy(center).negate()
        pivot.add(model)

        // Scale the iPod to a realistic desk size
        const targetHeight = 0.8
        const maxDim = Math.max(size.x, size.y, size.z)
        const scale = targetHeight / maxDim
        pivot.scale.set(scale, scale, scale)

        // Position to the left of the notepad (notepad is at x=3, z=1.6)
        // Desk surface is around y=0.5
        pivot.position.set(1.5, 0.05, 1.55)

        // Rotate to lay flat, face up
        pivot.rotation.x = -Math.PI / 2

        model.traverse(child => {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true
                child.receiveShadow = true

                // Reduce screen glow by lowering emissive intensity
                if (child.material) {
                    const materials = Array.isArray(child.material) ? child.material : [child.material]
                    materials.forEach(mat => {
                        if (mat instanceof THREE.MeshStandardMaterial && mat.emissive) {
                            mat.emissiveIntensity = 0.2
                        }
                    })
                }
            }
        })

        // Initialize screen state with loading text
        screenState = new IpodScreen()

        const screenMaterial = new THREE.MeshBasicMaterial({
            map: screenState.texture,
            side: THREE.DoubleSide
        })

        // Create a plane for the screen - use world coordinates for now
        const screenGeometry = new THREE.PlaneGeometry(0.38, 0.28)
        const screenMesh = new THREE.Mesh(screenGeometry, screenMaterial)

        // Position directly in world space, at iPod location, facing up
        screenMesh.position.set(1.5, 0.09, 1.34)  // On iPod screen area
        screenMesh.rotation.x = -Math.PI / 2  // Face up

        // Add directly to scene
        scene.add(screenMesh)
        state.ipodScreenMesh = screenMesh

        updateIpodScreen(Date.now() * .001, false)
        state.ipodPivot = pivot
        resolve()
    }, undefined, (error) => {
        console.error('Failed to load ipod_classic.glb. File may not be served correctly by the server:', error)
        reject(error)
    })
    })
}
