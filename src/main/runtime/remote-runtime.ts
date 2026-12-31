import WebSocket from 'ws'
import type { RemoteStatus } from '../../shared/rpc-contract'

interface PendingRequest {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
}

export class RemoteRuntime {
  private socket: WebSocket | null = null
  private status: RemoteStatus = 'disconnected'
  private requestSequence = 0
  private pending = new Map<number, PendingRequest>()
  private url = ''
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private keepaliveTimer: ReturnType<typeof setInterval> | null = null
  private autoReconnect = true

  async connect(url: string): Promise<void> {
    this.url = url
    this.autoReconnect = true
    if (this.socket) this.disconnect()
    this.status = 'connecting'
    this.socket = new WebSocket(url)
    await new Promise<void>((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Remote socket was not created'))
        return
      }
      this.socket.on('open', () => {
        this.status = 'connected'
        this.startKeepalive()
        resolve()
      })
      this.socket.on('error', (error) => {
        this.status = 'error'
        reject(error)
      })
      this.socket.on('close', () => {
        this.status = 'disconnected'
        this.stopKeepalive()
        if (this.autoReconnect) this.scheduleReconnect()
      })
      this.socket.on('message', (data) => this.onMessage(data))
    })
  }

  async request(method: string, params: unknown): Promise<unknown> {
    if (!this.socket || this.status !== 'connected') {
      throw new Error('Remote runtime is not connected')
    }
    const id = ++this.requestSequence
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.socket?.send(
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          method,
          params
        })
      )
    })
  }

  getStatus(): RemoteStatus {
    return this.status
  }

  disconnect(): void {
    this.autoReconnect = false
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.reconnectTimer = null
    this.stopKeepalive()
    if (this.socket) {
      this.socket.close()
      this.socket = null
    }
    this.status = 'disconnected'
    for (const pending of this.pending.values()) {
      pending.reject(new Error('Remote runtime disconnected'))
    }
    this.pending.clear()
  }

  private onMessage(data: WebSocket.RawData): void {
    let response: {
      id?: number
      result?: unknown
      error?: { message?: string }
    }
    try {
      response = JSON.parse(data.toString())
    } catch {
      return
    }
    if (typeof response.id !== 'number') return
    const pending = this.pending.get(response.id)
    if (!pending) return
    this.pending.delete(response.id)
    if (response.error) {
      pending.reject(new Error(response.error.message || 'Remote RPC error'))
      return
    }
    pending.resolve(response.result)
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || !this.url || !this.autoReconnect) return
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      void this.connect(this.url).catch(() => {
        this.scheduleReconnect()
      })
    }, 1000)
  }

  private startKeepalive(): void {
    this.stopKeepalive()
    this.keepaliveTimer = setInterval(() => {
      if (this.socket?.readyState !== WebSocket.OPEN) return
      this.socket.send(
        JSON.stringify({
          jsonrpc: '2.0',
          method: '_keepalive',
          params: {}
        })
      )
    }, 10000)
  }

  private stopKeepalive(): void {
    if (this.keepaliveTimer) clearInterval(this.keepaliveTimer)
    this.keepaliveTimer = null
  }
}
