# 安全设计

## 1. Workspace path

`assertInsideWorkspace`：

- no workspace
- relative path
- `..`
- absolute relative
- outside workspace

## 2. Context isolation

Preload：

- contextBridge
- window.api
- no full ipcRenderer

## 3. Runtime RPC

Renderer 不直接调用 arbitrary IPC。

## 4. Plugin

当前 plugin dynamic import：

- no sandbox
- no permission
- no deactivate

生产使用前需要 plugin permission/sandbox.

## 5. Webhook

GitHub signature:

- x-hub-signature-256
- HMAC SHA256
- timingSafeEqual

Slack/Linear current webhook receive has no full auth.

## 6. Remote

current direct WebSocket:

- no auth
- no encryption beyond ws://
- production use wss
- token/device auth
