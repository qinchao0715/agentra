import { ElectronAPI } from '@electron-toolkit/preload'
import type {
  AgentProvider,
  AgentStatus,
  AgentStatusResult,
  EditorFileResult,
  GitStatusResult,
  OrchestrationDispatch,
  OrchestrationMessage,
  OrchestrationTask,
  TaskStatus,
  RemoteStatus,
  ExternalConversation,
  BotWorkflowResult,
  PluginInfo,
  TerminalCreateResult,
  WorktreeInfo
} from '../shared/rpc-contract'

interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
}

interface DearElectronApi {
  ping(): Promise<string>
  openDirectory(): Promise<string | null>
  listDirectory(directory: string): Promise<FileEntry[]>
  readFile(filePath: string): Promise<string>
  writeFile(filePath: string, content: string): Promise<void>
  listWorktrees(repoPath: string): Promise<WorktreeInfo[]>
  createWorktree(
    repoPath: string,
    path: string,
    branch: string,
    base?: string,
    reuseExisting?: boolean,
    allowStaleBase?: boolean,
    runSetup?: boolean
  ): Promise<WorktreeInfo>
  openWorktree(path: string): Promise<void>
  removeWorktree(repoPath: string, path: string): Promise<void>
  createTerminal(cwd?: string): Promise<TerminalCreateResult>
  writeTerminal(id: string, data: string): Promise<void>
  resizeTerminal(id: string, cols: number, rows: number): Promise<void>
  closeTerminal(id: string): Promise<void>
  onTerminalData(callback: (id: string, data: string) => void): () => void
  launchAgent(
    provider: AgentProvider,
    terminalId: string
  ): Promise<{ agentId: string; status: AgentStatus }>
  agentStatus(agentId: string): Promise<AgentStatusResult>
  markAgentRead(agentId: string): Promise<void>
  openEditorFile(filePath: string): Promise<EditorFileResult>
  saveEditorFile(filePath: string, content: string): Promise<void>
  quickOpen(root: string, query: string): Promise<string[]>
  gitStatus(repoPath: string): Promise<GitStatusResult>
  gitDiff(repoPath: string, filePath?: string): Promise<string>
  gitStage(repoPath: string, paths: string[]): Promise<void>
  gitUnstage(repoPath: string, paths: string[]): Promise<void>
  gitCommit(repoPath: string, message: string): Promise<string>
  gitPush(repoPath: string): Promise<string>
  gitConflicts(repoPath: string): Promise<string[]>
  gitOriginalFile(repoPath: string, filePath: string): Promise<string>
  resolveConflict(
    repoPath: string,
    filePath: string,
    side: 'ours' | 'theirs'
  ): Promise<void>
  orchestrationTaskCreate(
    title: string,
    description: string
  ): Promise<OrchestrationTask>
  orchestrationTaskList(): Promise<OrchestrationTask[]>
  orchestrationTaskUpdate(taskId: number, status: TaskStatus): Promise<void>
  orchestrationTaskAddDependency(
    taskId: number,
    dependsOn: number
  ): Promise<void>
  orchestrationDispatchCreate(
    taskId: number,
    workerHandle: string
  ): Promise<OrchestrationDispatch>
  orchestrationHeartbeat(dispatchId: number): Promise<void>
  orchestrationInbox(handle: string): Promise<OrchestrationMessage[]>
  orchestrationAsk(
    thread: string,
    fromHandle: string,
    toHandle: string,
    body: string
  ): Promise<OrchestrationMessage>
  orchestrationWorkerDone(
    dispatchId: number,
    reportPath: string,
    summary: string
  ): Promise<void>
  orchestrationReport(taskId: number): Promise<{
    task: OrchestrationTask
    dispatches: OrchestrationDispatch[]
    messages: OrchestrationMessage[]
  }>
  remoteConnect(url: string): Promise<void>
  remoteDisconnect(): Promise<void>
  remoteStatus(): Promise<RemoteStatus>
  remoteRequest(method: string, params: unknown): Promise<unknown>
  botCreateConversation(
    provider: string,
    externalId: string,
    project: string
  ): Promise<ExternalConversation>
  botListConversations(): Promise<ExternalConversation[]>
  botUpdateStatus(conversationId: number, status: string): Promise<void>
  botStartWebhook(port: number, secret?: string): Promise<number>
  botStartWorkflow(
    conversationId: number,
    repoPath: string,
    worktreePath: string,
    branch: string,
    provider: AgentProvider
  ): Promise<BotWorkflowResult>
  botCreatePr(
    repoPath: string,
    branch: string,
    title: string,
    body: string
  ): Promise<string>
  botPrChecks(repoPath: string, prUrl: string): Promise<string>
  botReply(repoPath: string, prUrl: string, comment: string): Promise<void>
  pluginList(): Promise<PluginInfo[]>
  pluginActivate(id: string): Promise<void>
  pluginCommands(): Promise<string[]>
  pluginViews(): Promise<string[]>
  pluginStatus(): Promise<string[]>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: DearElectronApi
  }
}
