# Dear Electron services

The server side is split into two independent services:

- `app/` - real application service
- `mock/` - mock data service
- `shared/` - shared JSON-RPC types

## Ports

- app service: `7788`
- mock service: `7789`

## Commands

```bash
npm --prefix service install
npm --prefix service run build
npm --prefix service run start:app
npm --prefix service run start:mock
```

Development:

```bash
npm --prefix service run dev:app
npm --prefix service run dev:mock
```

## HTTP

- `GET /health`
- `POST /rpc`

## WebSocket

- `ws://127.0.0.1:7788/ws`
- `ws://127.0.0.1:7789/ws`

Both use JSON-RPC 2.0:

```json
{"jsonrpc":"2.0","id":1,"method":"ping","params":{}}
```
