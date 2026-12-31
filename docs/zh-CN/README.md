# Agentra 中文文档

Agentra 是一个 Electron + React + TypeScript Agent 工作台。当前项目包含：

- Code 页面：文件树、Monaco 编辑器、终端、Git、Agent
- Workbench 页面：worktree、agent、Git、orchestration、remote、bots、plugins
- Electron main/preload/renderer 三层
- typed runtime RPC
- app service / mock service
- plugin manager
- mobile Expo companion

## 文档目录

| 文档 | 用途 |
|---|---|
| [开发流程](./DEVELOPMENT.md) | 环境、分支、开发、测试、提交、推送 |
| [使用教程](./USER_GUIDE.md) | 从打开工作区到 Agent/Git/Workbench |
| [函数与接口说明](./API_REFERENCE.md) | Runtime 方法、window.api、类型、函数 |
| [架构设计](./ARCHITECTURE.md) | main/preload/renderer/runtime/service/plugin |
| [服务端开发](./SERVICE_DEVELOPMENT.md) | app service / mock service / JSON-RPC |
| [插件开发](./PLUGIN_DEVELOPMENT.md) | plugin.json、entry、context、activate |
| [测试验证](./TESTING.md) | build、typecheck、手工测试、回归清单 |
| [部署打包](./DEPLOYMENT.md) | Windows/macOS/Linux 打包 |
| [排障指南](./TROUBLESHOOTING.md) | Git、终端、服务、Electron、插件 |
| [安全设计](./SECURITY.md) | workspace 路径、context isolation、webhook、插件 |
| [术语表](./GLOSSARY.md) | worktree、runtime、RPC、agent、orchestration |
| [更新记录](./CHANGELOG.md) | 当前版本和已完成能力 |

## 当前版本边界

当前项目是“最小可用 Agent 工作台”，不是完整 Orca。已实现的核心包括：

- runtime RPC
- worktree list/create/open/remove
- terminal node-pty/xterm
- Claude/Codex launch
- Monaco editor
- Git status/diff/stage/unstage/commit/push/conflict
- orchestration SQLite task/dispatch/message
- direct WebSocket remote runtime
- Expo mobile pairing/ping
- GitHub/Slack/Linear webhook
- plugin manager

尚未完整实现：

- detached terminal daemon
- Rust PTY host
- full provider hooks
- full DAG coordinator
- orcad headless server
- SSH/WSL/relay/cloud VM
- mobile Keychain/deep link/terminal parity
- full bot PR/CI/reply automation
