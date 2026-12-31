# 函数与接口说明

## 1. Runtime RPC

Renderer 通过 preload 的 `runtime:request` 调用 main runtime。

```text
window.api
  -> ipcRenderer.invoke('runtime:request', method, params)
  -> OrcaRuntimeService.request(method, params)
  -> concrete helper
```

## 2. RuntimeMethodMap

`src/shared/rpc-contract.ts` 是共享契约。

### Workspace

| method | params | result |
|---|---|---|
| ping | {} | string |
| workspace.openDirectory | {} | string/null |
| workspace.listDirectory | directory | FileEntry[] |
| workspace.readFile | filePath | string |
| workspace.writeFile | filePath,content | void |

### Worktree

| method | params | result |
|---|---|---|
| worktree.list | repoPath | WorktreeInfo[] |
| worktree.create | repoPath,path,branch,base?,reuseExisting?,allowStaleBase?,runSetup? | WorktreeInfo |
| worktree.open | path | void |
| worktree.remove | repoPath,path | void |

### Terminal

| method | params | result |
|---|---|---|
| terminal.create | cwd? | TerminalCreateResult |
| terminal.write | id,data | void |
| terminal.resize | id,cols,rows | void |
| terminal.close | id | void |

### Agent

| method | params | result |
|---|---|---|
| agent.launch | provider,terminalId | agentId,status |
| agent.status | agentId | AgentStatusResult |
| agent.markRead | agentId | void |

### Editor

| method | params | result |
|---|---|---|
| editor.openFile | filePath | EditorFileResult |
| editor.saveFile | filePath,content | void |
| editor.quickOpen | root,query | string[] |

### Git

| method | params | result |
|---|---|---|
| git.status | repoPath | GitStatusResult |
| git.diff | repoPath,filePath? | string |
| git.stage | repoPath,paths | void |
| git.unstage | repoPath,paths | void |
| git.commit | repoPath,message | string |
| git.push | repoPath | string |
| git.conflicts | repoPath | string[] |
| git.originalFile | repoPath,filePath | string |
| git.resolveConflict | repoPath,filePath,side | void |

### Orchestration

| method | params | result |
|---|---|---|
| orchestration.taskCreate | title,description | OrchestrationTask |
| orchestration.taskList | {} | OrchestrationTask[] |
| orchestration.taskUpdate | taskId,status | void |
| orchestration.taskAddDependency | taskId,dependsOn | void |
| orchestration.dispatchCreate | taskId,workerHandle | OrchestrationDispatch |
| orchestration.heartbeat | dispatchId | void |
| orchestration.inbox | handle | OrchestrationMessage[] |
| orchestration.ask | thread,fromHandle,toHandle,body | OrchestrationMessage |
| orchestration.workerDone | dispatchId,reportPath,summary | void |
| orchestration.report | taskId | task/dispatches/messages |

### Remote

| method | params | result |
|---|---|---|
| remote.connect | url | void |
| remote.disconnect | {} | void |
| remote.status | {} | RemoteStatus |
| remote.request | method,params | unknown |

### Bot

| method | params | result |
|---|---|---|
| bot.createConversation | provider,externalId,project | ExternalConversation |
| bot.listConversations | {} | ExternalConversation[] |
| bot.updateStatus | conversationId,status | void |
| bot.startWebhook | port,secret? | number |
| bot.startWorkflow | conversationId,repoPath,worktreePath,branch,provider | BotWorkflowResult |
| bot.createPr | repoPath,branch,title,body | string |
| bot.prChecks | repoPath,prUrl | string |
| bot.reply | repoPath,prUrl,comment | void |

### Plugins

| method | params | result |
|---|---|---|
| plugins.list | {} | PluginInfo[] |
| plugins.activate | id | void |
| plugins.commands | {} | string[] |
| plugins.views | {} | string[] |
| plugins.status | {} | string[] |

## 3. Interfaces

### FileEntry

```ts
interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
}
```

### WorktreeInfo

```ts
interface WorktreeInfo {
  path: string
  head: string
  branch: string | null
  bare: boolean
  detached: boolean
  prunable: boolean
}
```

### AgentStatus

```ts
type AgentStatus = 'working' | 'done' | 'waiting' | 'unknown'
```

### GitStatusEntry

```ts
interface GitStatusEntry {
  path: string
  index: string
  worktree: string
  status: string
}
```

### OrchestrationTask

```ts
interface OrchestrationTask {
  id: number
  title: string
  description: string
  status: TaskStatus
  createdAt: string
  updatedAt: string
  dependencies: number[]
}
```

### PluginInfo

```ts
interface PluginInfo {
  id: string
  name: string
  version: string
  active: boolean
  commands: string[]
  views: string[]
  status: string[]
}
```

## 4. Key functions

### OrcaRuntimeService.request

Runtime method dispatcher。

### createWorktree

Git worktree create/reuse/stale-base/setup。

### listWorktrees

解析 `git worktree list --porcelain`。

### gitStatus

解析 `git status --porcelain=v2 -b`。

### gitResolveConflict

checkout ours/theirs，再 add。

### OrchestrationRuntime

SQLite task/dispatch/message。

### RemoteRuntime

WebSocket JSON-RPC, keepalive, reconnect。

### PluginManager

manifest list, dynamic import, activate context。

## 5. Keybinding system

### KeybindingCommand

```ts
type KeybindingCommand =
  | 'commandPalette'
  | 'quickOpen'
  | 'save'
  | 'openFolder'
  | 'codeView'
  | 'workbenchView'
  | 'sourceControl'
  | 'worktrees'
  | 'agent'
  | 'remote'
  | 'orchestration'
  | 'bots'
  | 'terminalFocus'
  | 'closeActiveTab'
  | 'nextTab'
  | 'previousTab'
  | 'toggleSidebar'
  | 'keyboardShortcuts'
```

### KEYBINDINGS

集中 registry，包含 command、label、keys、macKeys。

### matchesKeybinding

判断 KeyboardEvent 是否匹配。

### keybindingConflicts

检查重复 key。

### useKeybindings

监听 window keydown，调用 command handler。

### KeyboardShortcutsDialog

显示所有快捷键和冲突。

### visible entry

顶部 keyboard icon 和 command palette Keyboard shortcuts。
