import { dialog } from 'electron'
import { basename, join, relative, isAbsolute, sep } from 'path'
import { readFile, readdir, writeFile } from 'fs/promises'
import { stat } from 'fs/promises'
import { spawn, type IPty } from 'node-pty'
import { execFile } from 'child_process'
import {
  type AgentProvider,
  type AgentStatus,
  type RuntimeMethod,
  type RuntimeParams,
  type RuntimeResult
} from '../../shared/rpc-contract'
import {
  createWorktree,
  listWorktrees,
  removeWorktree
} from './git-worktree'
import {
  gitCommit,
  gitConflicts,
  gitOriginalFile,
  gitResolveConflict,
  gitDiff,
  gitPush,
  gitStage,
  gitStatus,
  gitUnstage
} from './git-runtime'
import { OrchestrationRuntime } from './orchestration-runtime'
import { RemoteRuntime } from './remote-runtime'
import { BotRuntime } from './bot-runtime'
import { PluginManager } from '../plugins/plugin-manager'
import { agentProviderAdapters } from './agent-provider'

export class OrcaRuntimeService {
  private workspaceRoot: string | null = null
  private terminalSessions = new Map<string, IPty>()
  private terminalSequence = 0
  private outputSink: ((id: string, data: string) => void) | null = null
  private agentSequence = 0
  private agentSessions = new Map<
    string,
    {
      provider: AgentProvider
      terminalId: string
      status: AgentStatus
      unread: boolean
    }
  >()
  private orchestration: OrchestrationRuntime | null = null
  private orchestrationDbPath: string | null = null
  private remote: RemoteRuntime | null = null
  private bot: BotRuntime | null = null
  private botDbPath: string | null = null
  private pluginManager: PluginManager | null = null
  private pluginsDir: string | null = null

  setPluginsDir(dir: string): void {
    this.pluginsDir = dir
  }

  setBotDbPath(dbPath: string): void {
    this.botDbPath = dbPath
  }

  setOrchestrationDbPath(dbPath: string): void {
    this.orchestrationDbPath = dbPath
  }

  setOutputSink(sink: (id: string, data: string) => void): void {
    this.outputSink = sink
  }

  async request<M extends RuntimeMethod>(
    method: M,
    params: RuntimeParams<M>
  ): Promise<RuntimeResult<M>> {
    switch (method) {
      case 'ping':
        return 'pong' as RuntimeResult<M>
      case 'workspace.openDirectory':
        return this.openDirectory() as Promise<RuntimeResult<M>>
      case 'workspace.listDirectory':
        return this.listDirectory(
          (params as RuntimeParams<'workspace.listDirectory'>).directory
        ) as Promise<RuntimeResult<M>>
      case 'workspace.readFile':
        return this.readFile(
          (params as RuntimeParams<'workspace.readFile'>).filePath
        ) as Promise<RuntimeResult<M>>
      case 'workspace.writeFile': {
        const writeParams = params as RuntimeParams<'workspace.writeFile'>
        await this.writeFile(writeParams.filePath, writeParams.content)
        return undefined as RuntimeResult<M>
      }
      case 'worktree.list':
        return this.listWorktrees(
          (params as RuntimeParams<'worktree.list'>).repoPath
        ) as Promise<RuntimeResult<M>>
      case 'worktree.create': {
        const createParams = params as RuntimeParams<'worktree.create'>
        return this.createWorktree(createParams) as Promise<RuntimeResult<M>>
      }
      case 'worktree.open':
        await this.openWorktree(
          (params as RuntimeParams<'worktree.open'>).path
        )
        return undefined as RuntimeResult<M>
      case 'worktree.remove': {
        const removeParams = params as RuntimeParams<'worktree.remove'>
        await removeWorktree(removeParams.repoPath, removeParams.path)
        return undefined as RuntimeResult<M>
      }
      case 'terminal.create':
        return this.createTerminal(
          (params as RuntimeParams<'terminal.create'>).cwd
        ) as Promise<RuntimeResult<M>>
      case 'terminal.write': {
        const writeParams = params as RuntimeParams<'terminal.write'>
        await this.writeTerminal(writeParams.id, writeParams.data)
        return undefined as RuntimeResult<M>
      }
      case 'terminal.resize': {
        const resizeParams = params as RuntimeParams<'terminal.resize'>
        await this.resizeTerminal(
          resizeParams.id,
          resizeParams.cols,
          resizeParams.rows
        )
        return undefined as RuntimeResult<M>
      }
      case 'terminal.close':
        await this.closeTerminal(
          (params as RuntimeParams<'terminal.close'>).id
        )
        return undefined as RuntimeResult<M>
      case 'agent.launch': {
        const launchParams = params as RuntimeParams<'agent.launch'>
        return this.launchAgent(
          launchParams.provider,
          launchParams.terminalId
        ) as Promise<RuntimeResult<M>>
      }
      case 'agent.status':
        return this.agentStatus(
          (params as RuntimeParams<'agent.status'>).agentId
        ) as Promise<RuntimeResult<M>>
      case 'agent.markRead':
        await this.markAgentRead(
          (params as RuntimeParams<'agent.markRead'>).agentId
        )
        return undefined as RuntimeResult<M>
      case 'editor.openFile':
        return this.openEditorFile(
          (params as RuntimeParams<'editor.openFile'>).filePath
        ) as Promise<RuntimeResult<M>>
      case 'editor.saveFile': {
        const saveParams = params as RuntimeParams<'editor.saveFile'>
        await this.writeFile(saveParams.filePath, saveParams.content)
        return undefined as RuntimeResult<M>
      }
      case 'editor.quickOpen': {
        const quickParams = params as RuntimeParams<'editor.quickOpen'>
        return this.quickOpen(
          quickParams.root,
          quickParams.query
        ) as Promise<RuntimeResult<M>>
      }
      case 'git.status':
        return gitStatus(
          (params as RuntimeParams<'git.status'>).repoPath
        ) as Promise<RuntimeResult<M>>
      case 'git.diff': {
        const diffParams = params as RuntimeParams<'git.diff'>
        return gitDiff(diffParams.repoPath, diffParams.filePath) as Promise<
          RuntimeResult<M>
        >
      }
      case 'git.stage': {
        const stageParams = params as RuntimeParams<'git.stage'>
        await gitStage(stageParams.repoPath, stageParams.paths)
        return undefined as RuntimeResult<M>
      }
      case 'git.unstage': {
        const unstageParams = params as RuntimeParams<'git.unstage'>
        await gitUnstage(unstageParams.repoPath, unstageParams.paths)
        return undefined as RuntimeResult<M>
      }
      case 'git.commit': {
        const commitParams = params as RuntimeParams<'git.commit'>
        return gitCommit(
          commitParams.repoPath,
          commitParams.message
        ) as Promise<RuntimeResult<M>>
      }
      case 'git.push':
        return gitPush(
          (params as RuntimeParams<'git.push'>).repoPath
        ) as Promise<RuntimeResult<M>>
      case 'git.conflicts':
        return gitConflicts(
          (params as RuntimeParams<'git.conflicts'>).repoPath
        ) as Promise<RuntimeResult<M>>
      case 'git.originalFile': {
        const originalParams = params as RuntimeParams<'git.originalFile'>
        return gitOriginalFile(
          originalParams.repoPath,
          originalParams.filePath
        ) as Promise<RuntimeResult<M>>
      }
      case 'git.resolveConflict': {
        const resolveParams = params as RuntimeParams<'git.resolveConflict'>
        await gitResolveConflict(
          resolveParams.repoPath,
          resolveParams.filePath,
          resolveParams.side
        )
        return undefined as RuntimeResult<M>
      }
      case 'orchestration.taskCreate': {
        const taskParams = params as RuntimeParams<'orchestration.taskCreate'>
        return this.getOrchestration().taskCreate(
          taskParams.title,
          taskParams.description
        ) as RuntimeResult<M>
      }
      case 'orchestration.taskList':
        return this.getOrchestration().taskList() as RuntimeResult<M>
      case 'orchestration.taskUpdate': {
        const updateParams = params as RuntimeParams<'orchestration.taskUpdate'>
        this.getOrchestration().taskUpdate(
          updateParams.taskId,
          updateParams.status
        )
        return undefined as RuntimeResult<M>
      }
      case 'orchestration.taskAddDependency': {
        const dependencyParams =
          params as RuntimeParams<'orchestration.taskAddDependency'>
        this.getOrchestration().taskAddDependency(
          dependencyParams.taskId,
          dependencyParams.dependsOn
        )
        return undefined as RuntimeResult<M>
      }
      case 'orchestration.dispatchCreate': {
        const dispatchParams =
          params as RuntimeParams<'orchestration.dispatchCreate'>
        return this.getOrchestration().dispatchCreate(
          dispatchParams.taskId,
          dispatchParams.workerHandle
        ) as RuntimeResult<M>
      }
      case 'orchestration.heartbeat':
        this.getOrchestration().heartbeat(
          (params as RuntimeParams<'orchestration.heartbeat'>).dispatchId
        )
        return undefined as RuntimeResult<M>
      case 'orchestration.inbox':
        return this.getOrchestration().inbox(
          (params as RuntimeParams<'orchestration.inbox'>).handle
        ) as RuntimeResult<M>
      case 'orchestration.ask': {
        const askParams = params as RuntimeParams<'orchestration.ask'>
        return this.getOrchestration().ask(
          askParams.thread,
          askParams.fromHandle,
          askParams.toHandle,
          askParams.body
        ) as RuntimeResult<M>
      }
      case 'orchestration.workerDone': {
        const doneParams =
          params as RuntimeParams<'orchestration.workerDone'>
        this.getOrchestration().workerDone(
          doneParams.dispatchId,
          doneParams.reportPath,
          doneParams.summary
        )
        return undefined as RuntimeResult<M>
      }
      case 'orchestration.report':
        return this.getOrchestration().report(
          (params as RuntimeParams<'orchestration.report'>).taskId
        ) as RuntimeResult<M>
      case 'remote.connect':
        await this.connectRemote(
          (params as RuntimeParams<'remote.connect'>).url
        )
        return undefined as RuntimeResult<M>
      case 'remote.disconnect':
        this.remote?.disconnect()
        this.remote = null
        return undefined as RuntimeResult<M>
      case 'remote.status':
        return (this.remote?.getStatus() ?? 'disconnected') as RuntimeResult<M>
      case 'remote.request': {
        const requestParams = params as RuntimeParams<'remote.request'>
        if (!this.remote) throw new Error('Remote runtime is not connected')
        return this.remote.request(
          requestParams.method,
          requestParams.params
        ) as Promise<RuntimeResult<M>>
      }
      case 'bot.createConversation': {
        const conversationParams =
          params as RuntimeParams<'bot.createConversation'>
        return this.getBot().createConversation(
          conversationParams.provider,
          conversationParams.externalId,
          conversationParams.project
        ) as RuntimeResult<M>
      }
      case 'bot.listConversations':
        return this.getBot().listConversations() as RuntimeResult<M>
      case 'bot.updateStatus': {
        const statusParams = params as RuntimeParams<'bot.updateStatus'>
        this.getBot().updateStatus(
          statusParams.conversationId,
          statusParams.status
        )
        return undefined as RuntimeResult<M>
      }
      case 'bot.startWebhook':
        return this.getBot().startWebhook(
          (params as RuntimeParams<'bot.startWebhook'>).port,
          (params as RuntimeParams<'bot.startWebhook'>).secret
        ) as Promise<RuntimeResult<M>>
      case 'bot.startWorkflow': {
        const workflowParams =
          params as RuntimeParams<'bot.startWorkflow'>
        return this.startBotWorkflow(
          workflowParams.conversationId,
          workflowParams.repoPath,
          workflowParams.worktreePath,
          workflowParams.branch,
          workflowParams.provider
        ) as Promise<RuntimeResult<M>>
      }
      case 'bot.createPr': {
        const prParams = params as RuntimeParams<'bot.createPr'>
        return this.getBot().createPr(
          prParams.repoPath,
          prParams.branch,
          prParams.title,
          prParams.body
        ) as Promise<RuntimeResult<M>>
      }
      case 'bot.prChecks': {
        const checksParams = params as RuntimeParams<'bot.prChecks'>
        return this.getBot().prChecks(
          checksParams.repoPath,
          checksParams.prUrl
        ) as Promise<RuntimeResult<M>>
      }
      case 'bot.reply': {
        const replyParams = params as RuntimeParams<'bot.reply'>
        await this.getBot().reply(
          replyParams.repoPath,
          replyParams.prUrl,
          replyParams.comment
        )
        return undefined as RuntimeResult<M>
      }
      case 'plugins.list':
        return this.getPluginManager().list() as Promise<RuntimeResult<M>>
      case 'plugins.activate':
        await this.getPluginManager().activate(
          (params as RuntimeParams<'plugins.activate'>).id
        )
        return undefined as RuntimeResult<M>
      case 'plugins.commands':
        return this.getPluginManager().getCommands() as RuntimeResult<M>
      case 'plugins.views':
        return this.getPluginManager().getViews() as RuntimeResult<M>
      case 'plugins.status':
        return this.getPluginManager().getStatus() as RuntimeResult<M>
      default:
        throw new Error(`Unknown runtime method: ${String(method)}`)
    }
  }

  private assertInsideWorkspace(targetPath: string): void {
    if (!this.workspaceRoot) throw new Error('No workspace is open')
    const relativePath = relative(this.workspaceRoot, targetPath)
    if (
      relativePath === '..' ||
      relativePath.startsWith(`..${sep}`) ||
      isAbsolute(relativePath)
    ) {
      throw new Error('Path is outside the open workspace')
    }
  }

  private async openDirectory(): Promise<string | null> {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    })
    if (result.canceled || result.filePaths.length === 0) return null
    this.workspaceRoot = result.filePaths[0]
    return this.workspaceRoot
  }

  private async listDirectory(directory: string) {
    this.assertInsideWorkspace(directory)
    const entries = await readdir(directory, { withFileTypes: true })
    return entries
      .filter((entry) => !entry.name.startsWith('.'))
      .map((entry) => ({
        name: entry.name,
        path: join(directory, entry.name),
        isDirectory: entry.isDirectory()
      }))
      .sort(
        (a, b) =>
          Number(b.isDirectory) - Number(a.isDirectory) ||
          a.name.localeCompare(b.name)
      )
  }

  private async readFile(filePath: string): Promise<string> {
    this.assertInsideWorkspace(filePath)
    return readFile(filePath, 'utf8')
  }

  private async writeFile(filePath: string, content: string): Promise<void> {
    this.assertInsideWorkspace(filePath)
    await writeFile(filePath, content, 'utf8')
  }

  private async listWorktrees(repoPath: string) {
    return listWorktrees(repoPath)
  }

  private async createWorktree(
    params: RuntimeParams<'worktree.create'>
  ) {
    return createWorktree(
      params.repoPath,
      params.path,
      params.branch,
      params.base,
      params.reuseExisting,
      params.allowStaleBase,
      params.runSetup
    )
  }

  private async openWorktree(path: string): Promise<void> {
    const info = await stat(path)
    if (!info.isDirectory()) throw new Error('Worktree path is not a directory')
    this.workspaceRoot = path
  }

  private async createTerminal(cwd?: string) {
    const shell =
      process.platform === 'win32'
        ? process.env.COMSPEC || 'cmd.exe'
        : process.env.SHELL || '/bin/bash'
    const workingDirectory = cwd || process.cwd()
    const session = spawn(shell, [], {
      cwd: workingDirectory,
      env: process.env,
      name: 'xterm-256color',
      cols: 80,
      rows: 24,
      useConpty: process.platform === 'win32' ? false : undefined
    })
    const id = `terminal-${++this.terminalSequence}`
    this.terminalSessions.set(id, session)
    session.onData((data) => {
      this.outputSink?.(id, data)
      this.updateAgentStatus(id, data)
    })
    session.onExit(() => this.terminalSessions.delete(id))
    return { id, pid: session.pid }
  }

  private async writeTerminal(id: string, data: string): Promise<void> {
    const session = this.terminalSessions.get(id)
    if (!session) throw new Error(`Terminal not found: ${id}`)
    session.write(data)
  }

  private async resizeTerminal(
    id: string,
    cols: number,
    rows: number
  ): Promise<void> {
    const session = this.terminalSessions.get(id)
    if (!session) throw new Error(`Terminal not found: ${id}`)
    session.resize(cols, rows)
  }

  private async closeTerminal(id: string): Promise<void> {
    const session = this.terminalSessions.get(id)
    if (!session) return
    session.kill()
    this.terminalSessions.delete(id)
  }

  private async launchAgent(
    provider: AgentProvider,
    terminalId: string
  ): Promise<{ agentId: string; status: AgentStatus }> {
    if (!this.terminalSessions.has(terminalId)) {
      throw new Error(`Terminal not found: ${terminalId}`)
    }
    const agentId = `agent-${++this.agentSequence}`
    this.agentSessions.set(agentId, {
      provider,
      terminalId,
      status: 'working',
      unread: false
    })
    const command = provider === 'claude' ? 'claude' : 'codex'
    await this.writeTerminal(
      terminalId,
      command + (process.platform === 'win32' ? '\r' : '\n')
    )
    return { agentId, status: 'working' }
  }

  private async agentStatus(agentId: string) {
    const agent = this.agentSessions.get(agentId)
    if (!agent) throw new Error(`Agent not found: ${agentId}`)
    return { status: agent.status, unread: agent.unread }
  }

  private async markAgentRead(agentId: string): Promise<void> {
    const agent = this.agentSessions.get(agentId)
    if (!agent) throw new Error(`Agent not found: ${agentId}`)
    agent.unread = false
  }

  private updateAgentStatus(terminalId: string, data: string): void {
    for (const agent of this.agentSessions.values()) {
      if (agent.terminalId !== terminalId) continue
      const status = agentProviderAdapters[agent.provider].parseStatus(data)
      if (!status) continue
      agent.status = status
      if (status === 'done' || status === 'waiting') agent.unread = true
    }
  }

  private async openEditorFile(filePath: string) {
    const content = await this.readFile(filePath)
    return {
      path: filePath,
      name: basename(filePath),
      content
    }
  }

  private async quickOpen(root: string, query: string): Promise<string[]> {
    return new Promise((resolvePromise, reject) => {
      execFile(
        'rg',
        ['--files', '--hidden', '--glob', '!.git'],
        { cwd: root },
        (error, stdout, stderr) => {
          if (error) {
            reject(new Error(stderr.trim() || error.message))
            return
          }
          const lower = query.toLowerCase()
          resolvePromise(
            stdout
              .split(/\r?\n/)
              .map((path) => path.trim())
              .filter(Boolean)
              .filter((path) => path.toLowerCase().includes(lower))
              .slice(0, 50)
          )
        }
      )
    })
  }

  private getOrchestration(): OrchestrationRuntime {
    if (!this.orchestrationDbPath) {
      throw new Error('Orchestration database path is not configured')
    }
    if (!this.orchestration) {
      this.orchestration = new OrchestrationRuntime(this.orchestrationDbPath)
    }
    return this.orchestration
  }

  private async connectRemote(url: string): Promise<void> {
    this.remote?.disconnect()
    this.remote = new RemoteRuntime()
    await this.remote.connect(url)
  }

  private getBot(): BotRuntime {
    if (!this.botDbPath) throw new Error('Bot database path is not configured')
    if (!this.bot) this.bot = new BotRuntime(this.botDbPath)
    return this.bot
  }

  private getPluginManager(): PluginManager {
    if (!this.pluginsDir) throw new Error('Plugins directory is not configured')
    if (!this.pluginManager) {
      this.pluginManager = new PluginManager(this.pluginsDir)
    }
    return this.pluginManager
  }

  private async startBotWorkflow(
    conversationId: number,
    repoPath: string,
    worktreePath: string,
    branch: string,
    provider: AgentProvider
  ) {
    const worktree = await createWorktree(
      repoPath,
      worktreePath,
      branch,
      undefined,
      false,
      false,
      false
    )
    const terminal = await this.createTerminal(worktree.path)
    const agent = await this.launchAgent(provider, terminal.id)
    this.getBot().updateStatus(conversationId, 'working')
    return {
      worktree,
      terminalId: terminal.id,
      agentId: agent.agentId
    }
  }
}
