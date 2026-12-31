import { useEffect, useRef } from 'react'
import { Terminal, type ILink } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import '@xterm/xterm/css/xterm.css'

export function TerminalPanel({
  cwd,
  height = 208,
  onTerminalCreated,
  onFilePath
}: {
  cwd: string
  height?: number
  onTerminalCreated?: (id: string) => void
  onFilePath?: (path: string, line?: number, column?: number) => void
}): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null)
  const terminalIdRef = useRef('')

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const terminal = new Terminal({
      convertEol: true,
      cursorBlink: true,
      fontFamily:
        '"Cascadia Mono", "Cascadia Code", Consolas, monospace',
      fontSize: 14,
      fontWeight: 500,
      fontWeightBold: 700,
      lineHeight: 1.2,
      letterSpacing: 0.2,
      theme: {
        background: '#0b0b0b',
        foreground: '#d4d4d4'
      }
    })
    const fitAddon = new FitAddon()
    terminal.loadAddon(fitAddon)
    terminal.loadAddon(new WebLinksAddon())
    terminal.open(container)
    terminal.focus()

    const linkProvider = terminal.registerLinkProvider({
      provideLinks(bufferLineNumber, callback) {
        const bufferLine =
          terminal.buffer.active
            .getLine(bufferLineNumber - 1)
            ?.translateToString() ?? ''
        const startIndex = 0
        const regex =
          /(?:[A-Za-z]:[\\/][^ \t\r\n]+|(?:\.{0,2}[\\/]|\/)[^ \t\r\n]+)(?::\d+:\d+)?/g
        const links: ILink[] = []
        let match: RegExpExecArray | null
        while ((match = regex.exec(bufferLine)) !== null) {
          const suffix = match[0].match(/:(\d+):(\d+)$/)
          const path = suffix ? match[0].slice(0, -suffix[0].length) : match[0]
          const line = suffix ? Number(suffix[1]) : undefined
          const column = suffix ? Number(suffix[2]) : undefined
          const start = match.index + startIndex
          links.push({
            range: {
              start: { x: start + 1, y: bufferLineNumber },
              end: {
                x: start + match[0].length + 1,
                y: bufferLineNumber
              }
            },
            text: match[0],
            activate: () => onFilePath?.(path, line, column)
          })
        }
        callback(links)
      }
    })

    const observer = new ResizeObserver(() => {
      fitAddon.fit()
    })
    observer.observe(container)

    const unsubscribe = window.api.onTerminalData((id, data) => {
      if (id === terminalIdRef.current) terminal.write(data)
    })
    const focusHandler = (): void => terminal.focus()
    window.addEventListener('agentra:focus-terminal', focusHandler)

    terminal.onData((data) => {
      const id = terminalIdRef.current
      if (!id) return
      void window.api.writeTerminal(id, data).catch((error) => {
        terminal.write(`\r\nTerminal write error: ${String(error)}\r\n`)
      })
    })
    terminal.onResize(({ cols, rows }) => {
      const id = terminalIdRef.current
      if (!id) return
      void window.api.resizeTerminal(id, cols, rows).catch((error) => {
        terminal.write(`\r\nTerminal resize error: ${String(error)}\r\n`)
      })
    })

    let disposed = false
    void window.api
      .createTerminal(cwd || undefined)
      .then((result) => {
        if (disposed) {
          void window.api.closeTerminal(result.id)
          return
        }
        terminalIdRef.current = result.id
        onTerminalCreated?.(result.id)
        terminal.write(`\r\nTerminal ${result.pid} ready\r\n`)
        terminal.focus()
        fitAddon.fit()
      })
      .catch((error) => {
        terminal.write(`\r\nTerminal create error: ${String(error)}\r\n`)
      })

    return () => {
      disposed = true
      unsubscribe()
      window.removeEventListener('agentra:focus-terminal', focusHandler)
      observer.disconnect()
      linkProvider.dispose()
      const id = terminalIdRef.current
      if (id) void window.api.closeTerminal(id)
      terminal.dispose()
    }
  }, [cwd, onTerminalCreated, onFilePath])

  return (
    <div
      className="shrink-0 border-t border-border bg-[#0b0b0b] p-1"
      style={{ height }}
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  )
}
