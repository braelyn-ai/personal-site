import { afterEach, beforeEach, expect, setSystemTime, test } from 'bun:test'
import { TerminalSession } from '../dev/src/terminalSession'

const fetchImpl = globalThis.fetch
const WebSocketImpl = globalThis.WebSocket
let starts = 0

class Socket {
    static OPEN = 1
    static all: Socket[] = []
    sent: unknown[] = []
    readyState = 0
    onopen?: () => void
    onclose?: (event: { code: number }) => void
    onmessage?: (event: { data: string }) => void
    onerror?: () => void

    constructor() { Socket.all.push(this) }
    open() { this.readyState = 1; this.onopen?.() }
    send(data: string) { this.sent.push(JSON.parse(data)) }
    close(code = 1000) { this.readyState = 3; this.onclose?.({ code }) }
}

let session: TerminalSession
beforeEach(() => {
    Socket.all = []
    starts = 0
    globalThis.WebSocket = Socket as unknown as typeof WebSocket
    globalThis.fetch = (async () => Response.json({
        session_token: 'fixture' + (++starts), expires_at: new Date(Date.now() + 60_000),
    })) as typeof fetch
    session = new TerminalSession()
    session.clearSession()
})

afterEach(() => {
    setSystemTime()
    session.clearSession()
    globalThis.fetch = fetchImpl
    globalThis.WebSocket = WebSocketImpl
})

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

test('typing during startup uses one session, resizes first and preserves key order', async () => {
    session.resize(12, 42)
    const first = session.initSession()
    session.sendInput('e')
    session.sendInput('c')
    const second = session.initSession()
    await tick()
    expect(starts).toBe(1)
    expect(Socket.all.length).toBe(1)
    session.resize(5, 42)
    const socket = Socket.all[0]
    socket.open()
    expect(await Promise.all([first, second])).toEqual([true, true])
    expect(socket.sent).toEqual([
        { type: 'resize', rows: 5, cols: 42 },
        { type: 'input', data: 'e' },
        { type: 'input', data: 'c' },
    ])
    const output: string[] = []
    const unsubscribe = session.onOutput(data => output.push(data))
    socket.onmessage?.({ data: JSON.stringify({ type: 'output', data: 'hello' }) })
    unsubscribe()
    socket.onmessage?.({ data: JSON.stringify({ type: 'output', data: 'again' }) })
    expect(output).toEqual(['hello'])
})

test('reopening a dropped socket restores the current PTY size without starting a new sandbox', async () => {
    const first = session.initSession()
    await tick()
    Socket.all[0].open()
    await first
    session.resize(12, 42)
    Socket.all[0].close(1006)
    const retry = session.initSession()
    session.sendInput('x')
    Socket.all[1].open()
    expect(await retry).toBeTrue()
    expect(await session.initSession()).toBeTrue()
    expect(starts).toBe(1)
    expect(Socket.all.length).toBe(2)
    expect(Socket.all[1].sent).toEqual([
        { type: 'resize', rows: 12, cols: 42 },
        { type: 'input', data: 'x' },
    ])
})

test('a stale open socket is retired before starting another PTY on the next key', async () => {
    const first = session.initSession()
    await tick()
    Socket.all[0].open()
    await first
    expect(session.isConnected()).toBeTrue()
    setSystemTime(new Date(Date.now() + 61_000))
    expect(session.isConnected()).toBeFalse()
    session.resize(12, 42)
    session.sendInput('n')
    const next = session.initSession()
    await tick()
    expect(Socket.all[0].readyState).toBe(3)
    expect(Socket.all[0].sent).toEqual([])
    Socket.all[1].open()
    expect(await next).toBeTrue()
    expect(starts).toBe(2)
    expect(Socket.all[1].sent).toEqual([
        { type: 'resize', rows: 12, cols: 42 },
        { type: 'input', data: 'n' },
    ])
})

test('an expired or rejected socket settles and cannot replay input into a fresh session', async () => {
    const first = session.initSession()
    await tick()
    session.sendInput('old')
    Socket.all[0].onerror?.()
    Socket.all[0].close(4001)
    expect(await first).toBeFalse()
    expect(session.getSessionToken()).toBeNull()
    const next = session.initSession()
    await tick()
    Socket.all[1].open()
    expect(await next).toBeTrue()
    expect(Socket.all[1].sent).toEqual([])
    expect(starts).toBe(2)
})
