import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type {
  OrchestrationDispatch,
  OrchestrationMessage,
  OrchestrationTask,
  RemoteStatus,
  ExternalConversation,
  PluginInfo,
  BotWorkflowResult,
  TaskStatus,
  GitStatusResult,
  EditorFileResult,
  AgentProvider,
  AgentStatus,
  AgentStatusResult,
  TerminalCreateResult,
  WorktreeInfo,
  RuntimeMethod,
  RuntimeParams,
  RuntimeResult
} from '../shared/rpc-contract'

function runtimeRequest<M extends RuntimeMethod>(
  method: M,
  params: RuntimeParams<M>
): Promise<RuntimeResult<M>> {
  return ipcRenderer
    .invoke('runtime:request', method, params)
    .catch((error: unknown) => {
      const text = error instanceof Error ? error.message : String(error)
      const clean = text.split(/Error:\s*/).pop()?.trim() || text
      throw new Error(clean)
    }) as Promise<RuntimeResult<M>>
}

// Custom APIs for renderer
const api = {
  ping: (): Promise<string> => runtimeRequest('ping', {}),
  openDirectory: (): Promise<string | null> =>
    runtimeRequest('workspace.openDirectory', {}),
  listDirectory: (directory: string): Promise<unknown[]> =>
    runtimeRequest('workspace.listDirectory', { directory }),
  readFile: (filePath: string): Promise<string> =>
    runtimeRequest('workspace.readFile', { filePath }),
  writeFile: (filePath: string, content: string): Promise<void> =>
    runtimeRequest('workspace.writeFile', { filePath, content }),
  listWorktrees: (repoPath: string): Promise<WorktreeInfo[]> =>
    runtimeRequest('worktree.list', { repoPath }),
  createWorktree: (
    repoPath: string,
    path: string,
    branch: string,
    base?: string,
    reuseExisting?: boolean,
    allowStaleBase?: boolean,
    runSetup?: boolean
  ): Promise<WorktreeInfo> =>
    runtimeRequest('worktree.create', {
      repoPath,
      path,
      branch,
      base,
      reuseExisting,
      allowStaleBase,
      runSetup
    }),
  openWorktree: (path: string): Promise<void> =>
    runtimeRequest('worktree.open', { path }),
  removeWorktree: (repoPath: string, path: string): Promise<void> =>
    runtimeRequest('worktree.remove', { repoPath, path }),
  createTerminal: (cwd?: string): Promise<TerminalCreateResult> =>
    runtimeRequest('terminal.create', { cwd }),
  writeTerminal: (id: string, data: string): Promise<void> =>
    runtimeRequest('terminal.write', { id, data }),
  resizeTerminal: (id: string, cols: number, rows: number): Promise<void> =>
    runtimeRequest('terminal.resize', { id, cols, rows }),
  closeTerminal: (id: string): Promise<void> =>
    runtimeRequest('terminal.close', { id }),
  onTerminalData: (
    callback: (id: string, data: string) => void
  ): (() => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      id: string,
      data: string
    ): void => callback(id, data)
    ipcRenderer.on('terminal:data', listener)
    return () => ipcRenderer.removeListener('terminal:data', listener)
  },
  launchAgent: (
    provider: AgentProvider,
    terminalId: string
  ): Promise<{ agentId: string; status: AgentStatus }> =>
    runtimeRequest('agent.launch', { provider, terminalId }),
  agentStatus: (agentId: string): Promise<AgentStatusResult> =>
    runtimeRequest('agent.status', { agentId }),
  markAgentRead: (agentId: string): Promise<void> =>
    runtimeRequest('agent.markRead', { agentId }),
  openEditorFile: (filePath: string): Promise<EditorFileResult> =>
    runtimeRequest('editor.openFile', { filePath }),
  saveEditorFile: (filePath: string, content: string): Promise<void> =>
    runtimeRequest('editor.saveFile', { filePath, content }),
  quickOpen: (root: string, query: string): Promise<string[]> =>
    runtimeRequest('editor.quickOpen', { root, query }),
  gitStatus: (repoPath: string): Promise<GitStatusResult> =>
    runtimeRequest('git.status', { repoPath }),
  gitDiff: (repoPath: string, filePath?: string): Promise<string> =>
    runtimeRequest('git.diff', { repoPath, filePath }),
  gitStage: (repoPath: string, paths: string[]): Promise<void> =>
    runtimeRequest('git.stage', { repoPath, paths }),
  gitUnstage: (repoPath: string, paths: string[]): Promise<void> =>
    runtimeRequest('git.unstage', { repoPath, paths }),
  gitCommit: (repoPath: string, message: string): Promise<string> =>
    runtimeRequest('git.commit', { repoPath, message }),
  gitPush: (repoPath: string): Promise<string> =>
    runtimeRequest('git.push', { repoPath }),
  gitConflicts: (repoPath: string): Promise<string[]> =>
    runtimeRequest('git.conflicts', { repoPath }),
  gitOriginalFile: (repoPath: string, filePath: string): Promise<string> =>
    runtimeRequest('git.originalFile', { repoPath, filePath }),
  resolveConflict: (
    repoPath: string,
    filePath: string,
    side: 'ours' | 'theirs'
  ): Promise<void> =>
    runtimeRequest('git.resolveConflict', { repoPath, filePath, side }),
  orchestrationTaskCreate: (
    title: string,
    description: string
  ): Promise<OrchestrationTask> =>
    runtimeRequest('orchestration.taskCreate', { title, description }),
  orchestrationTaskList: (): Promise<OrchestrationTask[]> =>
    runtimeRequest('orchestration.taskList', {}),
  orchestrationTaskUpdate: (
    taskId: number,
    status: TaskStatus
  ): Promise<void> =>
    runtimeRequest('orchestration.taskUpdate', { taskId, status }),
  orchestrationTaskAddDependency: (
    taskId: number,
    dependsOn: number
  ): Promise<void> =>
    runtimeRequest('orchestration.taskAddDependency', {
      taskId,
      dependsOn
    }),
  orchestrationDispatchCreate: (
    taskId: number,
    workerHandle: string
  ): Promise<OrchestrationDispatch> =>
    runtimeRequest('orchestration.dispatchCreate', { taskId, workerHandle }),
  orchestrationHeartbeat: (dispatchId: number): Promise<void> =>
    runtimeRequest('orchestration.heartbeat', { dispatchId }),
  orchestrationInbox: (handle: string): Promise<OrchestrationMessage[]> =>
    runtimeRequest('orchestration.inbox', { handle }),
  orchestrationAsk: (
    thread: string,
    fromHandle: string,
    toHandle: string,
    body: string
  ): Promise<OrchestrationMessage> =>
    runtimeRequest('orchestration.ask', {
      thread,
      fromHandle,
      toHandle,
      body
    }),
  orchestrationWorkerDone: (
    dispatchId: number,
    reportPath: string,
    summary: string
  ): Promise<void> =>
    runtimeRequest('orchestration.workerDone', {
      dispatchId,
      reportPath,
      summary
    }),
  orchestrationReport: (taskId: number): Promise<{
    task: OrchestrationTask
    dispatches: OrchestrationDispatch[]
    messages: OrchestrationMessage[]
  }> => runtimeRequest('orchestration.report', { taskId }),
  remoteConnect: (url: string): Promise<void> =>
    runtimeRequest('remote.connect', { url }),
  remoteDisconnect: (): Promise<void> =>
    runtimeRequest('remote.disconnect', {}),
  remoteStatus: (): Promise<RemoteStatus> =>
    runtimeRequest('remote.status', {}),
  remoteRequest: (method: string, params: unknown): Promise<unknown> =>
    runtimeRequest('remote.request', { method, params }),
  botCreateConversation: (
    provider: string,
    externalId: string,
    project: string
  ): Promise<ExternalConversation> =>
    runtimeRequest('bot.createConversation', {
      provider,
      externalId,
      project
    }),
  botListConversations: (): Promise<ExternalConversation[]> =>
    runtimeRequest('bot.listConversations', {}),
  botUpdateStatus: (
    conversationId: number,
    status: string
  ): Promise<void> =>
    runtimeRequest('bot.updateStatus', { conversationId, status }),
  botStartWebhook: (port: number, secret?: string): Promise<number> =>
    runtimeRequest('bot.startWebhook', { port, secret }),
  botStartWorkflow: (
    conversationId: number,
    repoPath: string,
    worktreePath: string,
    branch: string,
    provider: AgentProvider
  ): Promise<BotWorkflowResult> =>
    runtimeRequest('bot.startWorkflow', {
      conversationId,
      repoPath,
      worktreePath,
      branch,
      provider
    }),
  botCreatePr: (
    repoPath: string,
    branch: string,
    title: string,
    body: string
  ): Promise<string> =>
    runtimeRequest('bot.createPr', { repoPath, branch, title, body }),
  botPrChecks: (repoPath: string, prUrl: string): Promise<string> =>
    runtimeRequest('bot.prChecks', { repoPath, prUrl }),
  botReply: (
    repoPath: string,
    prUrl: string,
    comment: string
  ): Promise<void> =>
    runtimeRequest('bot.reply', { repoPath, prUrl, comment })
  ,
  pluginList: (): Promise<PluginInfo[]> =>
    runtimeRequest('plugins.list', {}),
  pluginActivate: (id: string): Promise<void> =>
    runtimeRequest('plugins.activate', { id }),
  pluginCommands: (): Promise<string[]> =>
    runtimeRequest('plugins.commands', {}),
  pluginViews: (): Promise<string[]> =>
    runtimeRequest('plugins.views', {}),
  pluginStatus: (): Promise<string[]> =>
    runtimeRequest('plugins.status', {})
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
