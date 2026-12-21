/**
 * Terminal Session Management
 * Handles E2B terminal session lifecycle with WebSocket for interactive PTY
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WS_BASE = API_BASE.replace(/^http/, 'ws')
const SESSION_TOKEN_KEY = 'terminal_session_token'
const SESSION_EXPIRY_KEY = 'terminal_session_expiry'

interface SessionResponse {
    session_token: string
    expires_at: string
    expires_in: number
}

type OutputCallback = (data: string) => void

export class TerminalSession {
    private token: string | null = null
    private expiresAt: Date | null = null
    private ws: WebSocket | null = null
    private outputCallbacks: Set<OutputCallback> = new Set()
    private reconnectAttempts = 0
    private maxReconnectAttempts = 3
    private connecting: Promise<boolean> | null = null
    private retry: ReturnType<typeof setTimeout> | null = null
    private size: { rows: number, cols: number } | null = null
    private sessionPromise: Promise<boolean> | null = null
    private pendingInput: string[] = []

    constructor() {
        try {
            this.loadFromStorage()
        } catch {
            // In-app browsers can disable storage. Keep the token in memory.
        }
    }

    private loadFromStorage(): void {
        const token = localStorage.getItem(SESSION_TOKEN_KEY)
        const expiry = localStorage.getItem(SESSION_EXPIRY_KEY)

        if (token && expiry) {
            const expiresAt = new Date(expiry)
            if (expiresAt > new Date()) {
                this.token = token
                this.expiresAt = expiresAt
            } else {
                // Expired, clear storage
                this.clearSession()
            }
        }
    }

    private saveToStorage(): void {
        if (this.token && this.expiresAt) {
            try {
                localStorage.setItem(SESSION_TOKEN_KEY, this.token)
                localStorage.setItem(SESSION_EXPIRY_KEY, this.expiresAt.toISOString())
            } catch {
                // Storage is optional for the lifetime of this page.
            }
        }
    }

    /**
     * Register a callback to receive terminal output
     */
    onOutput(callback: OutputCallback): () => void {
        this.outputCallbacks.add(callback)
        return () => this.outputCallbacks.delete(callback)
    }

    private notifyOutput(data: string): void {
        this.outputCallbacks.forEach(cb => {
            try {
                cb(data)
            } catch (e) {
                console.error('Output callback error:', e)
            }
        })
    }

    async initSession(): Promise<boolean> {
        // The sandbox can time out while the browser socket stays open.
        // A fresh token must never reuse the previous sandbox's connection.
        if (this.token && !this.isSessionValid()) this.clearSession()
        if (this.token) return this.connectWebSocket()

        // If already creating a session, wait for that to complete
        if (this.sessionPromise) return this.sessionPromise

        // Create new session
        this.sessionPromise = this._createSession()

        try {
            return await this.sessionPromise
        } finally {
            this.sessionPromise = null
        }
    }

    private async _createSession(): Promise<boolean> {
        try {
            const response = await fetch(`${API_BASE}/api/terminal/session/start`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
            })

            if (!response.ok) {
                throw new Error(`Failed to start session: ${response.statusText}`)
            }

            const data: SessionResponse = await response.json()
            this.token = data.session_token
            this.expiresAt = new Date(data.expires_at)
            this.saveToStorage()
            this.reconnectAttempts = 0

            // Connect WebSocket
            return this.connectWebSocket()
        } catch (error) {
            console.error('Failed to initialize session:', error)
            this.pendingInput = []
            return false
        }
    }

    private async connectWebSocket(): Promise<boolean> {
        if (!this.token) return false
        if (this.isConnected()) return true
        // Taps, keystrokes and a scheduled retry can all arrive together.
        // Share one handshake so a late retry never closes the working PTY.
        if (this.connecting) return this.connecting
        if (this.retry) clearTimeout(this.retry)
        this.retry = null
        let socket: WebSocket
        try {
            socket = new WebSocket(WS_BASE + '/api/terminal/ws/' + this.token)
        } catch {
            return false
        }
        const previous = this.ws
        this.ws = socket
        previous?.close()
        const attempt = new Promise<boolean>(resolve => {
            const timeout = setTimeout(() => {
                socket.close()
                resolve(false)
            }, 5000)

            socket.onopen = () => {
                clearTimeout(timeout)
                if (this.ws !== socket) {
                    resolve(false)
                    return
                }
                if (!this.isSessionValid()) {
                    this.clearSession()
                    resolve(false)
                    return
                }
                this.reconnectAttempts = 0
                // The keyboard may have opened or rotated during the handshake.
                if (this.size) this.resize(this.size.rows, this.size.cols)
                for (const data of this.pendingInput.splice(0)) this.sendInput(data)
                resolve(true)
            }

            socket.onmessage = event => {
                if (this.ws !== socket) return
                try {
                    const message = JSON.parse(event.data)
                    if (message.type === 'output') this.notifyOutput(message.data)
                    if (message.type === 'error') this.notifyOutput(`\r\nError: ${message.message}\r\n`)
                } catch (error) {
                    console.error('Failed to parse terminal output', error)
                }
            }

            socket.onerror = () => {
                clearTimeout(timeout)
                resolve(false)
            }
            socket.onclose = event => {
                clearTimeout(timeout)
                resolve(false)
                if (this.ws !== socket) return
                this.ws = null
                if (event.code === 4001) {
                    this.clearSession()
                } else if (this.isSessionValid() && this.reconnectAttempts < this.maxReconnectAttempts) {
                    this.retry = setTimeout(() => {
                        if (this.isSessionValid() && !this.ws) void this.connectWebSocket()
                    }, 1000 * ++this.reconnectAttempts)
                }
            }
        })
        this.connecting = attempt
        try {
            return await attempt
        } finally {
            if (this.connecting === attempt) this.connecting = null
        }
    }

    /**
     * Send input to the terminal (for interactive PTY mode)
     */
    sendInput(data: string): boolean {
        if (this.token && !this.isSessionValid()) this.clearSession()
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            // Queue input for when connection is ready
            this.pendingInput.push(data)
            if (!this.connecting && !this.sessionPromise) void this.initSession()
            return false
        }

        try {
            this.ws.send(JSON.stringify({ type: 'input', data }))
            return true
        } catch (e) {
            console.error('Failed to send input:', e)
            return false
        }
    }

    /**
     * Resize the terminal
     */
    resize(rows: number, cols: number): boolean {
        this.size = { rows, cols }
        if (!this.ws || !this.isConnected()) {
            return false
        }

        try {
            this.ws.send(JSON.stringify({ type: 'resize', rows, cols }))
            return true
        } catch (e) {
            console.error('Failed to resize:', e)
            return false
        }
    }

    /**
     * Execute a command (sends command + newline for interactive mode)
     */
    async executeCommand(command: string, _isRetry = false): Promise<string> {
        // Ensure we have a WebSocket connection
        if (!this.isConnected()) {
            const success = await this.initSession()
            if (!success) {
                return 'Error: Could not establish terminal session'
            }
        }

        // In PTY mode, we send the command with a newline
        // The output will come via the onOutput callback
        this.sendInput(command + '\n')

        // Return empty - output comes via callback
        return ''
    }

    async endSession(): Promise<void> {
        // Close WebSocket
        if (this.ws) {
            this.ws.close()
            this.ws = null
        }

        if (!this.token) return

        try {
            await fetch(`${API_BASE}/api/terminal/session/end`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    session_token: this.token,
                }),
            })
        } catch (error) {
            console.error('Failed to end session:', error)
        } finally {
            this.clearSession()
        }
    }

    clearSession(): void {
        if (this.retry) clearTimeout(this.retry)
        this.retry = null
        this.connecting = null
        this.token = null
        this.expiresAt = null
        this.reconnectAttempts = 0
        this.pendingInput = []
        try {
            localStorage.removeItem(SESSION_TOKEN_KEY)
            localStorage.removeItem(SESSION_EXPIRY_KEY)
        } catch {
            // Storage can be unavailable even after a successful connection.
        }
        if (this.ws) {
            this.ws.close()
            this.ws = null
        }
    }

    isSessionValid(): boolean {
        return !!(this.token && this.expiresAt && this.expiresAt > new Date())
    }

    isConnected(): boolean {
        return this.ws?.readyState === WebSocket.OPEN && this.isSessionValid()
    }

    getSessionToken(): string | null {
        return this.isSessionValid() ? this.token : null
    }
}

// Global singleton instance
export const terminalSession = new TerminalSession()
