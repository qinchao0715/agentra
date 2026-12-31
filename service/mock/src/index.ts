import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'
import type {
  JsonRpcRequest,
  JsonRpcResponse
} from '../../shared/rpc.js'
import {
  mockConversations,
  mockTasks,
  mockWorktrees
} from './data.js'

const port = Number(process.env.PORT || 7789)
const host = process.env.HOST || '127.0.0.1'

const handleRpc = async (
  method: string,
  params: unknown
): Promise<unknown> => {
  if (method === 'ping') return 'pong-mock'
  if (method === 'runtime.status') {
    return {
      name: 'agentra-mock-service',
      version: '0.1.0',
      mode: 'mock'
    }
  }
  if (method === 'worktree.list') return mockWorktrees
  if (method === 'task.list') return mockTasks
  if (method === 'bot.listConversations') return mockConversations
  if (method === 'orchestration.report') {
    return {
      task: mockTasks[0],
      dispatches: [],
      messages: []
    }
  }
  throw new Error(`Unknown mock RPC method: ${method}`)
}

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ ok: true, mode: 'mock' }))
    return
  }
  if (request.method !== 'POST' || request.url !== '/rpc') {
    response.writeHead(404)
    response.end()
    return
  }
  let body = ''
  request.on('data', (chunk) => {
    body += String(chunk)
  })
  request.on('end', async () => {
    try {
      const rpc = JSON.parse(body) as JsonRpcRequest
      const result = await handleRpc(rpc.method, rpc.params ?? {})
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(
        JSON.stringify({
          jsonrpc: '2.0',
          id: rpc.id,
          result
        } satisfies JsonRpcResponse)
      )
    } catch (error) {
      response.writeHead(400, { 'content-type': 'application/json' })
      response.end(
        JSON.stringify({
          jsonrpc: '2.0',
          id: 0,
          error: {
            code: -32603,
            message: error instanceof Error ? error.message : String(error)
          }
        } satisfies JsonRpcResponse)
      )
    }
  })
})

const webSocketServer = new WebSocketServer({ noServer: true })
server.on('upgrade', (request, socket, head) => {
  if (request.url !== '/ws') {
    socket.destroy()
    return
  }
  webSocketServer.handleUpgrade(request, socket, head, (socket) => {
    webSocketServer.emit('connection', socket, request)
  })
})
webSocketServer.on('connection', (socket) => {
  socket.on('message', async (data) => {
    try {
      const rpc = JSON.parse(data.toString()) as JsonRpcRequest
      const result = await handleRpc(rpc.method, rpc.params ?? {})
      socket.send(
        JSON.stringify({
          jsonrpc: '2.0',
          id: rpc.id,
          result
        } satisfies JsonRpcResponse)
      )
    } catch (error) {
      socket.send(
        JSON.stringify({
          jsonrpc: '2.0',
          id: 0,
          error: {
            code: -32603,
            message: error instanceof Error ? error.message : String(error)
          }
        } satisfies JsonRpcResponse)
      )
    }
  })
})

server.listen(port, host, () => {
  console.log(`mock service listening on http://${host}:${port}`)
})
