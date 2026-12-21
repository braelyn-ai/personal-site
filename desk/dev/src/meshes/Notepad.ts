import { blogRow, page } from './pageLayout'
import { isMobileDevice } from '../mobile'
import * as THREE from 'three'
import recent from './recentPosts.json'

type Post = (typeof recent)[number]

function rows(posts: Post[]) {
    return posts.slice(0, page.count).map(({ title, slug, date }, index) => ({
        title, slug, date,
        y: page.first + index * page.spacing,
        isHovered: false,
    }))
}

export class Notepad {
    paper?: THREE.Mesh
    canvas: HTMLCanvasElement
    ctx: CanvasRenderingContext2D
    texture: THREE.CanvasTexture
    blogPosts = rows(recent)
    isBackrooms: boolean

    constructor() {
        this.canvas = document.createElement('canvas')
        this.canvas.width = page.width
        this.canvas.height = page.height
        const ctx = this.canvas.getContext('2d')
        if (!ctx) throw new Error('Could not get 2d context')
        this.ctx = ctx

        this.texture = new THREE.CanvasTexture(this.canvas)
        this.texture.flipY = false
        this.texture.colorSpace = THREE.SRGBColorSpace

        this.isBackrooms = false

        this.draw()
        this.fetchBlogPosts()
    }

    setBackroomsMode(enabled: boolean): void {
        this.isBackrooms = enabled
        this.draw()
    }

    async fetchBlogPosts(): Promise<void> {
        try {
            const origin = import.meta.env.DEV ? '/api/blog' :
                import.meta.env.VITE_BLOG_API_URL || 'https://blog.braelyn.ai'
            const response = await fetch(origin + '/posts.json')
            if (!response.ok) return
            const posts: Post[] = await response.json()
            if (!Array.isArray(posts) || !posts.length || !posts.slice(0, page.count).every(post =>
                typeof post?.title === 'string' && typeof post.slug === 'string' && typeof post.date === 'string')) return
            this.blogPosts = rows(posts)
            this.draw()
        } catch {
            // Keep the bundled sheet and its working links on a failed request.
        }
    }

    getPostUrl(slug: string): string {
        return `https://blog.braelyn.ai/posts/${slug}.html`
    }

    wrapText(text: string, maxChars: number): string[] {
        const words = text.split(' ')
        const lines: string[] = []
        let currentLine = ''

        for (const word of words) {
            if ((currentLine + ' ' + word).trim().length <= maxChars) {
                currentLine = (currentLine + ' ' + word).trim()
            } else {
                if (currentLine) lines.push(currentLine)
                currentLine = word
            }
        }
        if (currentLine) lines.push(currentLine)
        return lines
    }

    // Use the material's actual UV transform, matching the pixels drawn below.
    // The title and its date form a single touch row, even across wrapped lines.
    hit(uv?: THREE.Vector2): number {
        if (!uv || this.isBackrooms) return -1
        return blogRow(this.texture, this.blogPosts.length, uv)
    }

    private archiveHovered = false

    setHovered(index: number): void {
        const archive = index === this.blogPosts.length
        let needsUpdate = archive !== this.archiveHovered
        this.archiveHovered = archive
        this.blogPosts.forEach((post, i) => {
            const wasHovered = post.isHovered
            post.isHovered = (i === index)
            if (wasHovered !== post.isHovered) needsUpdate = true
        })

        if (needsUpdate) {
            this.draw()
        }
    }

    draw(): void {
        const ctx = this.ctx
        const width = this.canvas.width
        const height = this.canvas.height

        if (this.isBackrooms) {
            this.drawBackrooms()
            return
        }

        // Clear background (white paper)
        ctx.fillStyle = '#fdfdfd'
        ctx.fillRect(0, 0, width, height)

        // Draw ruled lines (more granular)
        ctx.beginPath()
        ctx.strokeStyle = '#cdd5ec'
        ctx.lineWidth = 2
        for (let y = 248; y < height; y += 48) {
            ctx.moveTo(0, y)
            ctx.lineTo(width, y)
        }
        ctx.stroke()

        // Draw vertical margin line
        ctx.beginPath()
        ctx.strokeStyle = '#ffcccc'
        ctx.lineWidth = 3
        ctx.moveTo(254, 0)
        ctx.lineTo(254, height)
        ctx.stroke()

        // Draw "Blog" title
        ctx.font = 'bold 100px "Brush Script MT", cursive'
        ctx.fillStyle = '#333333'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        // Add a slight rotation for handwritten feel
        ctx.save()
        ctx.translate(width / 2, 160)
        ctx.rotate(-0.05)
        ctx.fillText('Braelyn\'s Blog', 0, 0)
        ctx.restore()

        // Keep the rule spacing and the UV hit rows fixed. On a narrow
        // display, give up three characters per line to get larger ink.
        const mobile = isMobileDevice()
        ctx.textAlign = 'left'
        for (const post of this.blogPosts) {
            const date = new Date(post.date + 'T00:00:00Z')
            ctx.font = mobile ? 'bold 41px monospace' : 'bold 36px monospace'
            ctx.fillStyle = '#4d4749'
            ctx.fillText(date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }), 125, post.y)
            ctx.fillText(String(date.getUTCFullYear()), 125, post.y + 48)
            ctx.fillStyle = post.isHovered ? '#194dab' : '#171625'
            ctx.font = `bold ${mobile ? 45 : 40}px "Courier New", monospace`
            const lines = this.wrapText(post.title, mobile ? 24 : 27)
            const leading = lines.length >= 4 ? 42 : 48
            lines.slice(0, 4).forEach((line, i) => {
                const text = i === 3 && lines.length > 4 ? line + '…' : line
                ctx.fillText(text, 283, post.y + leading * i, 652)
                if (post.isHovered) {
                    ctx.fillRect(283, post.y + leading * i + 20, Math.min(652, ctx.measureText(text).width), 3)
                }
            })
        }
        ctx.fillStyle = this.archiveHovered ? '#194dab' : '#343055'
        ctx.font = mobile ? 'bold 48px monospace' : 'bold 42px monospace'
        ctx.fillText('all posts →', 285, page.archive)
        this.texture.needsUpdate = true
    }

    private drawBackrooms(): void {
        const ctx = this.ctx
        const width = this.canvas.width
        const height = this.canvas.height

        // Seeded random for consistent stains
        const seededRandom = (seed: number): number => {
            const x = Math.sin(seed * 9999) * 10000
            return x - Math.floor(x)
        }

        // Creepy yellowed/stained paper background
        ctx.fillStyle = '#e8dcc8'
        ctx.fillRect(0, 0, width, height)

        // Add some stains/noise (constant positions using seeded random)
        for (let i = 0; i < 50; i++) {
            const x = seededRandom(i * 3) * width
            const y = seededRandom(i * 3 + 1) * height
            const radius = seededRandom(i * 3 + 2) * 30 + 5
            ctx.beginPath()
            ctx.arc(x, y, radius, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(139, 90, 43, ${seededRandom(i * 3 + 3) * 0.15})`
            ctx.fill()
        }

        // Blood-stained ruled lines (constant)
        ctx.beginPath()
        ctx.strokeStyle = 'rgba(139, 0, 0, 0.4)'
        ctx.lineWidth = 2
        for (let y = 248; y < height; y += 48) {
            const lineIndex = (y - 250) / 32
            ctx.moveTo(0, y + (seededRandom(lineIndex * 2) * 4 - 2))
            ctx.lineTo(width, y + (seededRandom(lineIndex * 2 + 1) * 4 - 2))
        }
        ctx.stroke()

        // Blood margin line (constant)
        ctx.beginPath()
        ctx.strokeStyle = '#8b0000'
        ctx.lineWidth = 4
        ctx.moveTo(182, 0)
        ctx.lineTo(178, height)
        ctx.stroke()

        // Zalgo-style text corruption helper
        const zalgoChars = [
            '\u0300', '\u0301', '\u0302', '\u0303', '\u0304', '\u0305', '\u0306', '\u0307',
            '\u0308', '\u0309', '\u030a', '\u030b', '\u030c', '\u030d', '\u030e', '\u030f',
            '\u0310', '\u0311', '\u0312', '\u0313', '\u0314', '\u0315', '\u031a', '\u031b',
            '\u033d', '\u033e', '\u033f', '\u0340', '\u0341', '\u0342', '\u0343', '\u0344',
            '\u0346', '\u034a', '\u034b', '\u034c', '\u0350', '\u0351', '\u0352', '\u0357',
            '\u0358', '\u035b', '\u035d', '\u035e', '\u0360', '\u0361'
        ]

        // Seeded zalgo for consistent corruption
        const zalgoifySeeded = (text: string, intensity: number, baseSeed: number): string => {
            return text.split('').map((char, idx) => {
                let result = char
                const numChars = Math.floor(seededRandom(baseSeed + idx) * intensity) + 1
                for (let i = 0; i < numChars; i++) {
                    result += zalgoChars[Math.floor(seededRandom(baseSeed + idx * 10 + i) * zalgoChars.length)]
                }
                return result
            }).join('')
        }

        // Scary messages to display
        const scaryMessages = [
            'he watches',
            'no exit',
            'turn back',
            'behind you',
            'help me',
            'level ∞'
        ]

        // Demonic title (constant position, handwritten font)
        ctx.save()
        ctx.translate(width / 2, 160)
        ctx.rotate(-0.05)

        // Red shadow/ghost text
        ctx.font = 'bold 100px "Brush Script MT", cursive'
        ctx.fillStyle = 'rgba(139, 0, 0, 0.5)'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(zalgoifySeeded('escape', 4, 42), 4, 4)

        // Main text
        ctx.fillStyle = '#1a0000'
        ctx.fillText(zalgoifySeeded('escape', 3, 99), 0, 0)
        ctx.restore()

        // Draw scary messages with handwritten font
        ctx.textAlign = 'left'

        const lineHeight = 90
        let y = 320

        scaryMessages.forEach((message, idx) => {
            const xOffset = seededRandom(idx * 5) * 40 - 20
            const yOffset = seededRandom(idx * 5 + 1) * 10 - 5
            const rotation = (seededRandom(idx * 5 + 2) - 0.5) * 0.12

            ctx.save()
            ctx.translate(200 + xOffset, y + yOffset)
            ctx.rotate(rotation)

            // Vary font size slightly using seeded random
            const fontSize = 36 + Math.floor(seededRandom(idx * 5 + 3) * 16)
            ctx.font = `${fontSize}px "Brush Script MT", cursive`

            // Alternate colors
            if (seededRandom(idx * 5 + 4) > 0.6) {
                ctx.fillStyle = '#6b0000'
            } else {
                ctx.fillStyle = '#1a0000'
            }

            // Draw zalgo text
            ctx.fillText(zalgoifySeeded(message, 3, idx * 100), 0, 0)

            ctx.restore()
            y += lineHeight
        })

        this.texture.needsUpdate = true
    }
}
