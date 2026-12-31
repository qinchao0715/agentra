export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
}

export interface WorktreeInfo {
  path: string
  head: string
  branch: string | null
  bare: boolean
  detached: boolean
  prunable: boolean
}

export interface TerminalCreateResult {
  id: string
  pid: number
}

export type AgentProvider = 'claude' | 'codex'
export type AgentStatus = 'working' | 'done' | 'waiting' | 'unknown'

export interface AgentStatusResult {
  status: AgentStatus
  unread: boolean
}

export interface EditorFileResult {
  path: string
  name: string
  content: string
}

export interface GitStatusEntry {
  path: string
  index: string
  worktree: string
  status: string
}

export interface GitStatusResult {
  branch: string
  ahead: number
  behind: number
  entries: GitStatusEntry[]
}

export type TaskStatus =
  | 'pending'
  | 'ready'
  | 'dispatched'
  | 'completed'
  | 'failed'
  | 'blocked'

export interface OrchestrationTask {
  id: number
  title: string
  description: string
  status: TaskStatus
  createdAt: string
  updatedAt: string
  dependencies: number[]
}

export interface OrchestrationDispatch {
  id: number
  taskId: number
  workerHandle: string
  status: string
  lastHeartbeatAt: string | null
  createdAt: string
}

export interface OrchestrationMessage {
  id: number
  thread: string
  fromHandle: string
  toHandle: string
  type: string
  body: string
  payload: string
  read: boolean
  createdAt: string
}

export interface ExternalConversation {
  id: number
  provider: string
  externalId: string
  project: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface BotWorkflowResult {
  worktree: WorktreeInfo
  terminalId: string
  agentId: string
}

export interface PluginInfo {
  id: string
  name: string
  version: string
  active: boolean
  commands: string[]
  views: string[]
  status: string[]
}

export type RemoteStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error'

export interface RuntimeMethodMap {
  ping: {
    params: Record<string, never>
    result: string
  }
  'workspace.openDirectory': {
    params: Record<string, never>
    result: string | null
  }
  'workspace.listDirectory': {
    params: { directory: string }
    result: FileEntry[]
  }
  'workspace.readFile': {
    params: { filePath: string }
    result: string
  }
  'workspace.writeFile': {
    params: { filePath: string; content: string }
    result: void
  }
  'worktree.list': {
    params: { repoPath: string }
    result: WorktreeInfo[]
  }
  'worktree.create': {
    params: {
      repoPath: string
      path: string
      branch: string
      base?: string
      reuseExisting?: boolean
      allowStaleBase?: boolean
      runSetup?: boolean
    }
    result: WorktreeInfo
  }
  'worktree.open': {
    params: { path: string }
    result: void
  }
  'worktree.remove': {
    params: { repoPath: string; path: string }
    result: void
  }
  'terminal.create': {
    params: { cwd?: string }
    result: TerminalCreateResult
  }
  'terminal.write': {
    params: { id: string; data: string }
    result: void
  }
  'terminal.resize': {
    params: { id: string; cols: number; rows: number }
    result: void
  }
  'terminal.close': {
    params: { id: string }
    result: void
  }
  'agent.launch': {
    params: { provider: AgentProvider; terminalId: string }
    result: { agentId: string; status: AgentStatus }
  }
  'agent.status': {
    params: { agentId: string }
    result: AgentStatusResult
  }
  'agent.markRead': {
    params: { agentId: string }
    result: void
  }
  'editor.openFile': {
    params: { filePath: string }
    result: EditorFileResult
  }
  'editor.saveFile': {
    params: { filePath: string; content: string }
    result: void
  }
  'editor.quickOpen': {
    params: { root: string; query: string }
    result: string[]
  }
  'git.status': {
    params: { repoPath: string }
    result: GitStatusResult
  }
  'git.diff': {
    params: { repoPath: string; filePath?: string }
    result: string
  }
  'git.stage': {
    params: { repoPath: string; paths: string[] }
    result: void
  }
  'git.unstage': {
    params: { repoPath: string; paths: string[] }
    result: void
  }
  'git.commit': {
    params: { repoPath: string; message: string }
    result: string
  }
  'git.push': {
    params: { repoPath: string }
    result: string
  }
  'git.conflicts': {
    params: { repoPath: string }
    result: string[]
  }
  'git.originalFile': {
    params: { repoPath: string; filePath: string }
    result: string
  }
  'git.resolveConflict': {
    params: { repoPath: string; filePath: string; side: 'ours' | 'theirs' }
    result: void
  }
  'orchestration.taskCreate': {
    params: { title: string; description: string }
    result: OrchestrationTask
  }
  'orchestration.taskList': {
    params: Record<string, never>
    result: OrchestrationTask[]
  }
  'orchestration.taskUpdate': {
    params: { taskId: number; status: TaskStatus }
    result: void
  }
  'orchestration.taskAddDependency': {
    params: { taskId: number; dependsOn: number }
    result: void
  }
  'orchestration.dispatchCreate': {
    params: { taskId: number; workerHandle: string }
    result: OrchestrationDispatch
  }
  'orchestration.heartbeat': {
    params: { dispatchId: number }
    result: void
  }
  'orchestration.inbox': {
    params: { handle: string }
    result: OrchestrationMessage[]
  }
  'orchestration.ask': {
    params: {
      thread: string
      fromHandle: string
      toHandle: string
      body: string
    }
    result: OrchestrationMessage
  }
  'orchestration.workerDone': {
    params: {
      dispatchId: number
      reportPath: string
      summary: string
    }
    result: void
  }
  'orchestration.report': {
    params: { taskId: number }
    result: {
      task: OrchestrationTask
      dispatches: OrchestrationDispatch[]
      messages: OrchestrationMessage[]
    }
  }
  'remote.connect': {
    params: { url: string }
    result: void
  }
  'remote.disconnect': {
    params: Record<string, never>
    result: void
  }
  'remote.status': {
    params: Record<string, never>
    result: RemoteStatus
  }
  'remote.request': {
    params: { method: string; params: unknown }
    result: unknown
  }
  'bot.createConversation': {
    params: { provider: string; externalId: string; project: string }
    result: ExternalConversation
  }
  'bot.listConversations': {
    params: Record<string, never>
    result: ExternalConversation[]
  }
  'bot.updateStatus': {
    params: { conversationId: number; status: string }
    result: void
  }
  'bot.startWebhook': {
    params: { port: number; secret?: string }
    result: number
  }
  'bot.startWorkflow': {
    params: {
      conversationId: number
      repoPath: string
      worktreePath: string
      branch: string
      provider: AgentProvider
    }
    result: BotWorkflowResult
  }
  'bot.createPr': {
    params: { repoPath: string; branch: string; title: string; body: string }
    result: string
  }
  'bot.prChecks': {
    params: { repoPath: string; prUrl: string }
    result: string
  }
  'bot.reply': {
    params: { repoPath: string; prUrl: string; comment: string }
    result: void
  }
  'plugins.list': {
    params: Record<string, never>
    result: PluginInfo[]
  }
  'plugins.activate': {
    params: { id: string }
    result: void
  }
  'plugins.commands': {
    params: Record<string, never>
    result: string[]
  }
  'plugins.views': {
    params: Record<string, never>
    result: string[]
  }
  'plugins.status': {
    params: Record<string, never>
    result: string[]
  }
}

export type RuntimeMethod = keyof RuntimeMethodMap

export type RuntimeParams<M extends RuntimeMethod> = RuntimeMethodMap[M]['params']

export type RuntimeResult<M extends RuntimeMethod> = RuntimeMethodMap[M]['result']

export interface RuntimeRequest {
  method: RuntimeMethod
  params: RuntimeParams<RuntimeMethod>
}
