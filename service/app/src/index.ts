import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'
import type {
  JsonRpcRequest,
  JsonRpcResponse
} from '../../shared/rpc.js'
import { appRpcHandler } from './rpc.js'

const port = Number(process.env.PORT || 7788)
const host = process.env.HOST || '127.0.0.1'

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ ok: true, mode: 'actual' }))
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
      const result = await appRpcHandler(rpc.method, rpc.params ?? {})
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
      const result = await appRpcHandler(rpc.method, rpc.params ?? {})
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
  console.log(`app service listening on http://${host}:${port}`)
})
