import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import { terminalSession as session } from '../src/terminalSession'
let terminal, fit
export async function connect(node) {
  if (!terminal) {
    terminal = new Terminal({
      cursorBlink: true,
      fontSize: innerWidth < 600 ? 12 : 15,
      theme: {
        foreground: '#87ffbd',
        background: '#041711',
        cursor: '#87ffbd',
      },
    })
    fit = new FitAddon()
    terminal.loadAddon(fit)
    terminal.open(node)
    terminal.onData((data) => session.sendInput(data))
    session.onOutput((s) => terminal.write(s))
    terminal.onResize(({ rows, cols }) => session.resize(rows, cols))
    new ResizeObserver(() => {
      if (!node.hidden) fit.fit()
    }).observe(node)
  }
  fit.fit()
  terminal.focus()
  if (session.isConnected()) return
  terminal.writeln('Starting isolated Linux session…')
  const connected = await Promise.race([
    session.initSession(),
    new Promise((resolve) => setTimeout(() => resolve(false), 18000)),
  ])
  if (connected) session.resize(terminal.rows, terminal.cols)
  else terminal.writeln('Sandbox unavailable. Back out and reopen to retry.')
}
