# 服务端开发

## 1. 目录

```text
service/
  app/
  mock/
  shared/
```

app 是实际服务，mock 是独立 mock 数据服务。

## 2. Ports

- app 7788
- mock 7789

## 3. HTTP

```text
GET /health
POST /rpc
```

## 4. WebSocket

```text
ws://127.0.0.1:7788/ws
ws://127.0.0.1:7789/ws
```

## 5. JSON-RPC

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "runtime.status",
  "params": {}
}
```

response:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {}
}
```

## 6. app service

当前：

- ping
- runtime.status
- worktree.list
- task.list
- bot.listConversations

未来：

- orcad runtime
- SSH/WSL
- relay
- cloud VM
- push
- bot automation

## 7. mock service

当前：

- ping-mock
- runtime.status
- mock worktrees
- mock tasks
- mock conversations
- orchestration.report

## 8. 启动

```bash
npm --prefix service run build
npm --prefix service run start:app
npm --prefix service run start:mock
```

## 9. 验证

```powershell
Invoke-RestMethod http://127.0.0.1:7788/health
Invoke-RestMethod http://127.0.0.1:7789/health
```
