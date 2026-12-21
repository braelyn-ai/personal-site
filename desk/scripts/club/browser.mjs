// Optional touch regression, run with bun run test:browser. Use the actual
// meshes and shader pipeline. Keep this check independent of a paid sandbox.
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
    server: { host: '127.0.0.1', port: 0, open: false, hmr: false },
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify('http://127.0.0.1:8000') },
})
let browser
try {
    await server.listen()
    const headed = process.argv.includes('--headed')
    browser = process.argv.includes('--webkit')
        ? await webkit.launch({ headless: !headed })
        : await chromium.launch({ headless: !headed, args: ['--enable-unsafe-swiftshader'] })
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(60_000)
    const errors = []
    const models = []
    page.on('request', request => {
        const path = decodeURIComponent(new URL(request.url()).pathname)
        if (path.endsWith('.glb')) models.push(path)
    })
    const messages = []
    const posts = Array.from({ length: 5 }, (_, i) => ({
        slug: 'post-' + i, title: 'Notebook test number ' + (i + 1), date: '2026-01-01',
    }))
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
        if (/VALIDATE_STATUS|GL_INVALID|shader error|performers unavailable/i.test(message.text())) errors.push(message.text())
    })
    await page.route('**/api/blog/posts.json', route => route.fulfill({ json: posts }))
    await page.route('**/slurp', route => route.fulfill({ json: {} }))
    await page.route('**/api/lastfm/now-playing', route =>
        route.fulfill({ json: { track: 'Test', artist: 'Offline' } }))
    await page.route('**/api/terminal/session/start', route => route.fulfill({
        json: { session_token: 'fixture', expires_at: new Date(Date.now() + 3_600_000).toISOString() },
    }))
    await page.routeWebSocket('**/api/terminal/ws/*', socket => {
        socket.onMessage(data => {
            const message = JSON.parse(data)
            messages.push(message)
            if (message.type === 'input') socket.send(JSON.stringify({ type: 'output', data: message.data }))
        })
    })
    await page.addInitScript(() => {
        window.links = []
        window.open = url => window.links.push(url)
    })

    const tap = (x, y) => page.touchscreen.tap(x, y)
    const sizes = () => messages.filter(message => message.type === 'resize')
    async function waitForRows(predicate) {
        // The socket handshake is asynchronous even when the textarea already
        // has focus. Confirm the PTY received each size before rotating again.
        const deadline = Date.now() + 15_000
        while (Date.now() < deadline) {
            const size = sizes().at(-1)
            if (size && predicate(size.rows)) return size
            await delay(50)
        }
        assert.fail('Unexpected terminal sizes ' + JSON.stringify(sizes()))
    }
    const controls = page.locator('.controls')
    const floor = page.locator('.floor'), podium = page.locator('.podium')
    const leave = async () => {
        await controls.waitFor({ state: 'hidden' })
        await tap(24, 46)
        await controls.waitFor()
    }
    await page.goto(new URL('/dev', server.resolvedUrls.local[0]).href)
    await page.locator('.keyboard-actions').getByText('enter', { exact: true }).waitFor({ state: 'attached' })
    assert.equal(await page.locator('.audio, .lights, .back').count(), 0)
    await tap(195, 527)
    await floor.waitFor()
    assert.ok(models.some(path => path.endsWith('/crowd.glb')))
    assert.ok(models.some(path => path.endsWith('/mobile/metal_desk/scene.glb')))
    assert.ok(!models.some(path => path.endsWith('/metal_desk/scene.glb') && !path.includes('/mobile/')))
    console.log('Entered the room with the mobile desk.')

    // Fixed screen coordinates check what a visitor actually sees, including
    // curvature, UV transforms and camera framing. Never call a handler directly.
    await tap(315, 449)
    await controls.waitFor({ state: 'hidden' })
    for (const y of [324, 374, 426, 480, 535, 591]) await tap(195, y)
    const archive = 'https://blog.braelyn.ai/posts/'
    assert.deepEqual(await page.evaluate(() => window.links),
        [...posts.map(post => archive + post.slug + '.html'), archive])
    console.log('Opened all six links on the paper.')
    await leave()

    await tap(70, 356)
    await page.locator('.shell-keys').waitFor()
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'TEXTAREA')
    const portrait = await waitForRows(rows => rows > 0)
    await page.keyboard.type('echo 140')
    await page.keyboard.press('Enter')
    await page.setViewportSize({ width: 844, height: 177 })
    await page.locator('.shell-keys.compact').waitFor()
    await waitForRows(rows => rows < portrait.rows)
    await page.locator('.shell-keys').getByText('ctrl+c').tap()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.locator('.shell-keys.compact').waitFor({ state: 'hidden' })
    assert.deepEqual(await waitForRows(rows => rows === portrait.rows), portrait)
    await leave()
    const inputs = messages.filter(message => message.type === 'input').map(message => message.data)
    assert.equal(inputs.join(''), 'echo 140\r\x03')
    console.log('Typed and resized the terminal.', sizes())

    await tap(30, 438)
    await page.locator('.walk').waitFor({ state: 'hidden' })
    await tap(195, 421)
    await floor.waitFor()
    console.log('Entered and skipped the reduced-motion sequence.')
    await floor.tap()
    await podium.waitFor()
    await tap(195, 522)
    await controls.waitFor({ state: 'hidden' })
    const decks = page.locator('.keyboard-actions')
    await decks.locator('[aria-pressed=false]').waitFor({ state: 'attached' })
    await tap(86, 421)
    await decks.locator('[aria-pressed=true]').waitFor({ state: 'attached' })
    await tap(304, 421)
    await decks.getByText('next light show · currently 3').waitFor({ state: 'attached' })
    await leave()
    await podium.tap()
    await podium.waitFor({ state: 'hidden' })
    await page.locator('.home').tap()
    await floor.waitFor()
    assert.deepEqual(errors, [])
    console.log('Passed the mobile entrance, paper links, terminal, rotation, powder, booth, podium and return to desk.')
} finally {
    await browser?.close()
    await server.close()
}
