# 架构设计

## 1. 总体

```text
React renderer
  -> window.api
  -> preload
  -> Electron IPC runtime:request
  -> OrcaRuntimeService
  -> helpers / git / node-pty / SQLite / WebSocket / plugin
```

## 2. Electron main

`src/main/index.ts`

- BrowserWindow
- app lifecycle
- runtime setOutputSink
- orchestration db path
- bot db path
- plugin dir
- runtime:request IPC

## 3. Preload

`src/preload/index.ts`

- contextBridge
- window.api
- runtimeRequest
- terminal:data event

## 4. Renderer

`src/renderer/src/App.tsx`

- Code/Workbench view
- workspace
- tabs
- worktrees
- agent
- Git
- orchestration
- remote
- bots
- plugins

`WorkbenchPage.tsx`

- three-column workbench
- left worktree/agent
- center overview/status
- right details/plugins
- left/right resize

## 5.1 Keybindings

```text
keybindings.ts
  -> registry/platform/conflict
useKeybindings.ts
  -> window keydown
KeyboardShortcutsDialog.tsx
  -> visible shortcut list
```

Terminal focus:

```text
Ctrl/Cmd+`
  -> window event agentra:focus-terminal
  -> TerminalPanel terminal.focus()
```

## 5. Runtime

`OrcaRuntimeService`

owns:

- workspaceRoot
- terminalSessions
- agentSessions
- orchestration
- remote
- bot
- pluginManager

## 6. Git

`git-worktree.ts`

- worktree list/create/remove
- branch reuse
- remote/local collision
- PR history
- stale base
- setup hook
- path policy

`git-runtime.ts`

- status porcelain v2
- diff
- stage/unstage
- commit/push
- conflicts
- original file
- resolve conflict

## 7. Terminal

```text
xterm.js
  -> preload terminal API
  -> runtime:request
  -> node-pty
  -> shell
```

Windows current uses winpty fallback.

## 8. Orchestration

SQLite:

- tasks
- dispatches
- messages
- task_deps

## 9. Service

`service/app`

- real app service
- local Git
- runtime.status
- worktree.list

`service/mock`

- deterministic mock data
- same JSON-RPC shape

## 10. Plugin

`PluginManager`

- plugin.json
- dynamic import entry
- activate context
- commands/views/status

## 11. Security

- workspace path check
- context isolation
- preload white-list
- plugin dynamic import
- webhook signature
- remote JSON-RPC
