// Optional browser regression, run with bun run test:browser. Use the actual
// meshes and shader pipeline. Keep this check independent of a paid sandbox.
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium, webkit } from 'playwright'
import sharp from 'sharp'
import { createServer } from 'vite'

async function observeVisit(page) {
    const reports = []
    await page.route('**/api/club/visit', route => {
        const payload = JSON.parse(route.request().postData())
        reports.push(payload)
        return route.fulfill({ status: 204 })
    })
    return async () => {
        const before = reports.length
        await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
        for (let i=0; i<100 && reports.length === before; i++) await delay(50)
        assert.ok(reports.length > before, 'a pagehide flushes the last visit interval')
        const latest = reports.sort((a,b) => b.sequence-a.sequence)[0]
        assert.ok(reports.every(r => r.visit === latest.visit))
        assert.ok(latest.visible_ms >= latest.active_ms && latest.active_ms > 0)
        assert.equal(latest.active_ms, Object.values(latest.zones).reduce((a,b) => a+b,0))
        assert.ok(latest.cells.some(([cell]) => cell < 2000))
        assert.ok(!JSON.stringify(latest).match(/echo 140|braelyn@|post-|^http|visitor_id|bb_sid|referrer/))
        assert.ok(latest.actions.enter && latest.actions.stand && latest.actions.stairs)
        return latest
    }
}

async function checkAcoustics(page) {
    const levels = await page.evaluate(async () => {
        const { acoustics } = await import('/dev/src/club/acoustics.ts')
        const render = async (x, z, fullLevel = false, height = -14) => {
            const rate = 48000
            const ctx = new OfflineAudioContext(2,rate*2,rate)
            const bus = ctx.createGain(), spatial = ctx.createGain()
            const pan = ctx.createStereoPanner()
            // Simulate a full turn while standing on the podium. A
            // positional leak would change one channel, even at unity EQ.
            pan.pan.setValueAtTime(-1,0).linearRampToValueAtTime(1,2)
            bus.connect(pan).connect(spatial).connect(ctx.destination)
            // A correlated return represents the peak of an early
            // reflection reaching the same channel as a hard-panned kick.
            const reflection = ctx.createGain()
            reflection.gain.value = .25
            bus.connect(reflection).connect(spatial)
            const mix = acoustics(bus,spatial,ctx.destination)
            mix(x,z,height)
            const audio = ctx.createBuffer(2,rate*2,rate)
            const left = audio.getChannelData(0), right = audio.getChannelData(1)
            for(let i=0;i<left.length;i++) {
                left[i]=Math.sin(2*Math.PI*60*i/rate)*(fullLevel ? 1 : .69)
                right[i]=fullLevel ? left[i] : Math.sin(2*Math.PI*8000*i/rate)*.52+Math.sin(2*Math.PI*16000*i/rate)*.19
            }
            const track = ctx.createBufferSource()
            track.buffer = audio
            track.connect(bus)
            track.start()
            const output = await ctx.startRendering()
            return [0,1].map(channel => {
                const ref = audio.getChannelData(channel), wave = output.getChannelData(channel)
                let error=0, energy=0, peak=0
                for(let i=rate;i<wave.length;i++) {
                    error=Math.max(error,Math.abs(wave[i]-.47*ref[i]))
                    peak=Math.max(peak,Math.abs(wave[i]))
                    energy+=wave[i]**2
                }
                return { error, peak, rms:Math.sqrt(energy/rate) }
            })
        }
        return { podium:await render(0,31), front:await render(0,90),
            centre:await render(0,62), edge:await render(27,45),
            gallery:await render(-27,16,false,4), aisle:await render(40,84),
            wc:await render(0,145), stack:await render(23,93,true) }
    })
    for (const {error} of [...levels.podium,...levels.front]) assert.ok(error<.0001, JSON.stringify(levels))
    assert.ok(levels.wc[0].rms>.1 && levels.wc[1].rms<.001,JSON.stringify(levels))
    for (const spot of [levels.centre,levels.edge,levels.gallery,levels.aisle]) {
        spot.forEach(({rms,error},i) => {
            assert.ok(Math.abs(20*Math.log10(rms/levels.front[i].rms)) < 1.65,JSON.stringify(spot))
            assert.ok(error>.002 && error<.088,JSON.stringify(spot))
        })
    }
    assert.ok(levels.stack[1].peak>.46 && levels.stack[1].peak<.54,JSON.stringify(levels))
    console.log('Verified stereo coverage across the hall, stack headroom and the bass-only washroom feed.',levels)
}

async function checkSwipes(page, isChromium) {
    const canvas = page.locator('body > canvas')
    const home = page.locator('.home')
    const stand = page.locator('.stand')
    const stick = page.locator('.stick')
    const rise = async () => {
        await stand.tap()
        await stick.waitFor()
        assert.ok(!await stand.isVisible())
    }
    const returnToDesk = async () => {
        await home.tap()
        await home.waitFor({ state: 'hidden' })
        await stand.waitFor()
        assert.ok(!await stick.isVisible())
    }

    // Drop the capture notification on purpose. The release alone must end
    // the drag and the next finger must be able to take over.
    await page.evaluate(() => {
        window.addEventListener('lostpointercapture', e => e.stopPropagation(), { capture: true, once: true })
    })
    await page.mouse.move(270, 451)
    await page.mouse.down()
    await page.mouse.move(93, 408)
    await page.mouse.up()
    // Swiping from the chair only turns the head.
    assert.ok(await stand.isVisible())
    assert.ok(!await home.isVisible())
    await rise()
    await home.waitFor()
    assert.equal(await canvas.evaluate(el => el.style.cursor), '')
    await returnToDesk()

    if (isChromium) {
        // The touch API in Playwright supports taps. Use CDP for two real
        // contacts, an OS cancellation and a fast swipe immediately afterward.
        const client = await page.context().newCDPSession(page)
        const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
        await rise()
        const { x, y, width, height } = await stick.boundingBox()
        const thumb = { x: x + width / 2, y: y + height / 2, id: 1 }
        const start = { x: 290, y: 430, id: 2 }
        const end = { x: 110, y: 435, id: 2 }
        await touch('touchStart', thumb)
        await touch('touchStart', thumb, start)
        await touch('touchMove', thumb, end)
        await home.waitFor()
        assert.match(await stick.locator('i').evaluate(el => el.style.transform), /translate/)
        await touch('touchCancel')
        await page.waitForFunction(() => document.querySelector('.stick i').style.transform === '')
        await returnToDesk()
        await rise()
        await touch('touchStart', start)
        await touch('touchMove', end)
        await touch('touchEnd')
        await returnToDesk()
        await client.detach()
    }
    console.log('Recovered from interrupted drags and returned to the desk on the first tap.')
}

async function desktop(browser, url) {
    const page = await browser.newPage({ viewport: { width: 1024, height: 540 }, reducedMotion: 'reduce' })
    page.setDefaultTimeout(60_000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const report = await observeVisit(page)
    await page.route('**/slurp', r => r.fulfill({ json: {} }))
    await page.route('**/api/blog/posts.json', r => r.fulfill({ json: [] }))
    await page.route('**/api/lastfm/now-playing', r => r.fulfill({ json: {} }))
    // Test the fallback for contexts that explicitly decline capture.
    await page.addInitScript(() => {
        HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('denied'))
    })
    // Drop the floor shadows and interrupt the first model request. Hold
    // the retry until the visitor has actually walked up to the inner door.
    let attempts = 0, shadows = 0, resume
    const paused = new Promise(resolve => { resume = resolve })
    await page.route('**/footprint.png', route => {
        shadows++
        return route.fulfill({ status: 404 })
    })
    await page.route('**/warehouse.glb', async route => {
        if (++attempts === 1) return route.fulfill({ status: 503 })
        await paused
        return route.continue()
    })
    await page.goto(url)
    await page.locator('.keyboard-actions').getByText('enter', { exact: true }).waitFor({ state: 'attached' })
    await page.keyboard.press('Enter')
    const stand = page.locator('.stand')
    const dot = page.locator('.reticle')
    const hand = page.locator('.reticle.can-interact')
    const canvas = page.locator('body > canvas').first()
    await stand.waitFor()
    assert.equal(await stand.textContent(), 'space to stand')
    assert.ok(!await dot.isVisible())
    await page.mouse.move(770, 246)
    await page.keyboard.press('Space')
    await dot.waitFor()
    assert.equal(await canvas.evaluate(c => getComputedStyle(c).cursor), 'none')
    // Turn left without dragging and aim down the mezzanine stairs.
    await page.mouse.move(254, 245)
    await hand.waitFor()
    assert.equal(await dot.textContent(), '')
    const { width, height } = page.viewportSize()
    const aim = await hand.boundingBox()
    assert.ok(aim.x <= width / 2 && aim.x + aim.width >= width / 2)
    assert.ok(aim.y <= height / 2 && aim.y + aim.height >= height / 2)
    assert.match(await hand.evaluate(el => getComputedStyle(el).backgroundImage), /click\.png/)
    await page.keyboard.press('e')
    await page.locator('.keyboard-actions').getByText('DJ booth').waitFor({ state: 'attached' })
    // Aim at the amber doorway from the floor. Neither input should take us through.
    await page.mouse.move(625, 269)
    await hand.waitFor({ state: 'hidden' })
    await page.keyboard.press('e')
    await page.mouse.down()
    await page.mouse.up()
    await page.mouse.move(254, 245)
    await page.locator('.keyboard-actions').getByText('DJ booth').waitFor({ state: 'attached' })
    await page.mouse.move(617, 269)
    await page.keyboard.down('w')
    try {
        await page.getByText('retrying warehouse…').waitFor()
        resume()
        await page.locator('.keyboard-actions').getByText('look inside the RX-7').waitFor({ state: 'attached' })
        assert.ok(!await page.locator('#app').isVisible())
        assert.equal(attempts, 2)
        assert.equal(shadows, 1)
    } finally {
        resume()
        await page.keyboard.up('w')
    }
    await page.keyboard.press('Escape')
    await page.locator('.resume-look').waitFor()
    await page.keyboard.press('Escape')
    await stand.waitFor()
    assert.ok(!await dot.isVisible())
    assert.match(await canvas.evaluate(c => getComputedStyle(c).cursor), /pointer\.png/)
    assert.deepEqual(errors, [])
    assert.equal((await report()).device, 'desktop')
    await page.close()
    console.log('Passed desktop Space, mouse look, E on the stairs, warehouse recovery and cursor restoration.')
}

// A WebKit blob URL can jump into the outro with no error or change in
// currentTime. Measure the actual output over a loud section while offline.
async function checkTemple(browser) {
    const page = await browser.newPage()
    const url = new URL('/temple-test',server.resolvedUrls.local[0]).href
    await page.route(url,r => r.fulfill({ contentType:'text/html', body:'<button>Play</button>' }))
    await page.goto(url)
    await page.evaluate(async () => {
        const { fetchTemple, templeSource } = await import('/dev/src/club/templeMedia.ts')
        const deck = new Audio(await templeSource(await fetchTemple()))
        const ctx = new AudioContext()
        const meter = ctx.createAnalyser(), mute = ctx.createGain()
        mute.gain.value = 0
        ctx.createMediaElementSource(deck).connect(meter).connect(mute).connect(ctx.destination)
        const peaks = Array(8).fill(0)
        const samples = new Float32Array(meter.fftSize)
        window.result = new Promise((resolve,reject) => {
            deck.onerror = () => reject(deck.error)
            document.querySelector('button').onclick = () => {
                ctx.resume()
                deck.currentTime = 216
                deck.play().catch(reject)
                const measure = () => {
                    const i = Math.floor(deck.currentTime)-224
                    if (i >= peaks.length) {
                        deck.pause()
                        resolve(peaks)
                        return
                    }
                    if (i >= 0 && !deck.seeking) {
                        meter.getFloatTimeDomainData(samples)
                        peaks[i] = Math.max(peaks[i],...samples)
                    }
                    requestAnimationFrame(measure)
                }
                measure()
            }
        })
    })
    await page.context().setOffline(true)
    await page.locator('button').click()
    await page.waitForFunction(() => window.result, null, { timeout:45_000 })
    const peaks = await page.evaluate(() => window.result)
    assert.ok(peaks.every(p => p > .05), `Missing Temple audio from 3:44 to 3:52. Peaks ${peaks}`)
    await page.close()
    console.log('Passed offline Temple playback across 3:46.')
}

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
    if (process.argv.includes('--temple')) {
        await checkTemple(browser)
    } else if (process.argv.includes('--desktop')) {
        await desktop(browser, new URL(process.argv.includes('--dev') ? '/dev' : '/', server.resolvedUrls.local[0]).href)
    } else {
        await touch(browser)
    }
} finally {
    await browser?.close()
    await server.close()
}

async function touch(browser) {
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
    const report = await observeVisit(page)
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
    const controls = page.locator('.controls:not([hidden])')
    const stick = page.locator('.stick')
    const stand = page.locator('.stand')
    const decks = page.locator('.keyboard-actions')
    const drag = async (dx, dy) => {
        await page.mouse.move(56, 416)
        await page.mouse.down()
        await page.mouse.move(56 + dx, 416 + dy)
        await page.mouse.up()
    }
    const leave = async () => {
        await controls.waitFor({ state: 'detached' })
        await tap(24, 46)
        await controls.waitFor({ state: 'attached' })
    }
    await page.goto(new URL(process.argv.includes('--dev') ? '/dev/' : '/', server.resolvedUrls.local[0]).href)
    await checkAcoustics(page)
    await page.locator('.keyboard-actions').getByText('enter', { exact: true }).waitFor({ state: 'attached' })
    assert.equal(await page.locator('.audio, .lights, .back, .floor, .podium').count(), 0)
    await tap(195, 527)
    await stand.waitFor()
    assert.ok(!await stick.isVisible())
    assert.ok(models.some(path => path.endsWith('/crowd.glb')))
    assert.ok(models.some(path => path.endsWith('/mobile/metal_desk/scene.glb')))
    assert.ok(!models.some(path => path.endsWith('/metal_desk/scene.glb') && !path.includes('/mobile/')))
    console.log('Entered the room with the mobile desk.')
    await checkSwipes(page, browser.browserType() === chromium)

    // Fixed screen coordinates check what a visitor actually sees, including
    // curvature, UV transforms and camera framing. Never call a handler directly.
    await tap(315, 449)
    await controls.waitFor({ state: 'detached' })
    await decks.getByText('all posts').waitFor({ state: 'attached' })
    // Sample the central rows after compositing, including the CRT and bloom.
    // Leave room for antialiasing and the different mobile colour buffers.
    const sheet = await page.screenshot({ scale: 'css', clip: { x: 70, y: 306, width: 250, height: 285 } })
    const pixels = (await sharp(sheet).greyscale().raw().toBuffer()).sort()
    const paper = pixels[Math.floor(pixels.length * .5)], ink = pixels[Math.floor(pixels.length * .01)]
    assert.ok(paper >= 110 && paper <= 170 && paper - ink > 70, `Paper ${paper}, ink ${ink}`)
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
    await controls.waitFor({ state: 'detached' })
    assert.ok(await stick.isVisible())
    await tap(195, 421)
    await controls.waitFor({ state: 'attached' })
    console.log('Kept the stick available and skipped the reduced-motion sequence.')
    // Discover the room by turning to the right and tapping the actual
    // flight. With reduced motion the landing is reached in a single cut.
    await stand.tap()
    await stick.waitFor()
    await drag(212, 2)
    await drag(212, 2)
    await decks.getByText('stairs').waitFor({ state: 'attached' })
    await tap(195, 412)
    await decks.getByText('DJ booth').waitFor({ state: 'attached' })
    await tap(195, 522)
    await controls.waitFor({ state: 'detached' })
    await decks.getByText('DJ booth').waitFor({ state: 'detached' })
    assert.equal(await decks.getByText(/toggle filter|next light show/).count(), 0)
    // Tapping either record exits the close-up without changing the mix.
    await tap(86, 421)
    await controls.waitFor({ state: 'attached' })
    await tap(195, 522)
    await controls.waitFor({ state: 'detached' })
    await tap(304, 421)
    await controls.waitFor({ state: 'attached' })
    // Turn back from the decks and step onto the physical podium.
    await drag(227, 27)
    await drag(227, 27)
    await drag(227, 27)
    const steps = decks.getByText('rear steps')
    await steps.waitFor({ state: 'attached' })
    await tap(195, 421)
    await steps.waitFor({ state: 'detached' })
    await page.locator('.home').tap()
    await decks.getByText('notebook').waitFor({ state: 'attached' })
    // Walk through the sound lock in both directions using the stick.
    await stand.tap()
    await stick.waitFor()
    await drag(212, 2)
    await drag(212, 2)
    await decks.getByText('stairs').waitFor({ state: 'attached' })
    await tap(195,412)
    await decks.getByText('DJ booth').waitFor({ state: 'attached' })
    await drag(268,30)
    const bay = decks.getByText(/RX-7 pop-up/)
    const forwardUntil = async target => {
        const { x, y, width, height } = await stick.boundingBox()
        await page.mouse.move(x+width/2, y+height/2)
        await page.mouse.down()
        await page.mouse.move(x+width/2, y)
        try { await target.waitFor({ state: 'attached' }) }
        finally { await page.mouse.up() }
    }
    await decks.getByText('DJ booth').waitFor({ state: 'detached' })
    assert.equal(await decks.getByText('walk to the warehouse').count(), 0)
    await tap(195,421)
    await forwardUntil(bay)
    assert.ok(models.some(path => path.endsWith('/warehouse.glb')))
    assert.equal(await decks.getByText(/view the photo/i).count(), 0)
    assert.equal(await decks.getByText(/raise or lower the lift/i).count(), 1)
    for (let i=0;i<3;i++) await drag(227,16)
    assert.equal(await decks.getByText('walk to the club').count(), 0)
    await tap(195,421)
    await drag(-60,0)
    await forwardUntil(steps)
    await page.locator('.home').tap()
    await decks.getByText('notebook').waitFor({ state: 'attached' })
    assert.deepEqual(errors, [])
    const visit = await report()
    assert.equal(visit.device, 'touch')
    assert.ok(visit.cells.some(([id]) => id >= 2000 && id < 4000))
    assert.equal(visit.actions.article, 6)
    assert.equal(visit.actions.booth, 2)
    assert.ok(visit.eggs.includes('terminal') && visit.eggs.includes('powder'))
    console.log('Passed the mobile entrance, paper links, terminal, rotation, powder, booth, podium, warehouse and return to desk.')
    await page.close()
}
