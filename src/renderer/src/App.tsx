import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Editor, { DiffEditor, loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import editorWorker from '../../../node_modules/monaco-editor/esm/vs/editor/editor.worker.js?worker'
import jsonWorker from '../../../node_modules/monaco-editor/esm/vs/language/json/json.worker.js?worker'
import cssWorker from '../../../node_modules/monaco-editor/esm/vs/language/css/css.worker.js?worker'
import htmlWorker from '../../../node_modules/monaco-editor/esm/vs/language/html/html.worker.js?worker'
import tsWorker from '../../../node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js?worker'
import {
  ChevronDown,
  ChevronRight,
  Command,
  Bot,
  File,
  FolderOpen,
  GitBranch,
  Keyboard,
  ListTodo,
  Monitor,
  Moon,
  Network,
  PackageOpen,
  Radio,
  Save,
  Search,
  Sun,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut
} from '@/components/ui/command'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip'
import {
  getThemeMode,
  setThemeMode,
  type ThemeMode
} from './theme/theme'
import { TerminalPanel } from './components/TerminalPanel'
import { WorkbenchPage } from './components/WorkbenchPage'
import { KeyboardShortcutsDialog } from './components/KeyboardShortcutsDialog'
import { useKeybindings } from './keybindings/useKeybindings'

interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
}

interface Tab {
  id: string
  kind: 'editor' | 'diff' | 'conflict' | 'preview'
  path: string
  name: string
  content: string
  dirty: boolean
  original?: string
}

interface WorktreeInfo {
  path: string
  head: string
  branch: string | null
  bare: boolean
  detached: boolean
  prunable: boolean
}

interface GitStatusEntry {
  path: string
  index: string
  worktree: string
  status: string
}

interface GitStatusResult {
  branch: string
  ahead: number
  behind: number
  entries: GitStatusEntry[]
}

interface OrchestrationTask {
  id: number
  title: string
  description: string
  status: string
  createdAt: string
  updatedAt: string
  dependencies: number[]
}

interface OrchestrationMessage {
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

function SidebarSection({
  id,
  title,
  defaultOpen = false,
  children
}: {
  id: string
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section id={`sidebar-${id}`} className="mb-2">
      <button
        className="flex w-full items-center gap-1 rounded px-2 py-2 text-left text-xs font-semibold uppercase hover:bg-accent"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        {title}
      </button>
      {open && <div>{children}</div>}
    </section>
  )
}

Object.assign(globalThis, {
  MonacoEnvironment: {
    getWorker(_moduleId: string, label: string): Worker {
      if (label === 'json') return new jsonWorker()
      if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker()
      if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker()
      if (label === 'typescript' || label === 'javascript') return new tsWorker()
      return new editorWorker()
    }
  }
})
loader.config({ monaco })

function languageFor(fileName: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase()
  if (extension === 'ts' || extension === 'tsx') return 'typescript'
  if (extension === 'js' || extension === 'jsx') return 'javascript'
  if (extension === 'json') return 'json'
  if (extension === 'css') return 'css'
  if (extension === 'html') return 'html'
  return 'plaintext'
}

function TreeNode({
  entry,
  onOpen
}: {
  entry: FileEntry
  onOpen: (entry: FileEntry) => void
}): React.JSX.Element {
  const [expanded, setExpanded] = useState(false)
  const [children, setChildren] = useState<FileEntry[]>([])

  const toggle = async (): Promise<void> => {
    if (!expanded && children.length === 0) {
      setChildren(await window.api.listDirectory(entry.path))
    }
    setExpanded((value) => !value)
  }

  if (!entry.isDirectory) {
    return (
      <button
        className="flex w-full items-center gap-1 rounded px-2 py-1 text-left text-xs hover:bg-accent"
        onClick={() => onOpen(entry)}
      >
        <File size={14} />
        <span className="truncate">{entry.name}</span>
      </button>
    )
  }

  return (
    <div>
      <button
        className="flex w-full items-center gap-1 rounded px-2 py-1 text-left text-xs hover:bg-accent"
        onClick={toggle}
      >
        {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        <FolderOpen size={14} />
        <span className="truncate">{entry.name}</span>
      </button>
      {expanded && (
        <div className="ml-3 border-l border-border pl-1">
          {children.map((child) => (
            <TreeNode key={child.path} entry={child} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  )
}

function App(): React.JSX.Element {
  const [root, setRoot] = useState('')
  const [sidebarView, setSidebarView] = useState<
    'files' | 'source-control' | 'worktrees' | 'agent' | 'remote' | 'orchestration' | 'bots'
  >('files')
  const [viewMode, setViewMode] = useState<'code' | 'workbench'>('code')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [plugins, setPlugins] = useState<
    Array<{
      id: string
      name: string
      version: string
      active: boolean
      commands: string[]
      views: string[]
      status: string[]
    }>
  >([])
  const [pluginError, setPluginError] = useState('')
  const [explorerWidth, setExplorerWidth] = useState(256)
  const [terminalHeight, setTerminalHeight] = useState(208)
  const [resizingExplorer, setResizingExplorer] = useState(false)
  const [resizingTerminal, setResizingTerminal] = useState(false)
  const activityRef = useRef<HTMLElement>(null)
  const mainRef = useRef<HTMLElement>(null)
  const [entries, setEntries] = useState<FileEntry[]>([])
  const [tabs, setTabs] = useState<Tab[]>([])
  const [activePath, setActivePath] = useState('')
  const [commandOpen, setCommandOpen] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>(getThemeMode())
  const [worktrees, setWorktrees] = useState<WorktreeInfo[]>([])
  const [worktreePath, setWorktreePath] = useState('')
  const [worktreeBranch, setWorktreeBranch] = useState('')
  const [worktreeBase, setWorktreeBase] = useState('')
  const [reuseExistingBranch, setReuseExistingBranch] = useState(false)
  const [allowStaleBase, setAllowStaleBase] = useState(false)
  const [runSetupHook, setRunSetupHook] = useState(false)
  const [activeWorktreeByRepo, setActiveWorktreeByRepo] = useState<
    Record<string, string>
  >({})
  const [worktreeError, setWorktreeError] = useState('')
  const [terminalId, setTerminalId] = useState('')
  const [agentId, setAgentId] = useState('')
  const [agentStatus, setAgentStatus] = useState<'working' | 'done' | 'waiting' | 'unknown'>('unknown')
  const [agentUnread, setAgentUnread] = useState(false)
  const [agentError, setAgentError] = useState('')
  const [gitStatus, setGitStatus] = useState<GitStatusResult>({
    branch: 'HEAD',
    ahead: 0,
    behind: 0,
    entries: []
  })
  const [gitDiffText, setGitDiffText] = useState('')
  const [commitMessage, setCommitMessage] = useState('')
  const [gitError, setGitError] = useState('')
  const [gitConflicts, setGitConflicts] = useState<string[]>([])
  const [orchestrationTasks, setOrchestrationTasks] = useState<OrchestrationTask[]>([])
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [dependsOnTaskId, setDependsOnTaskId] = useState(0)
  const [selectedTaskId, setSelectedTaskId] = useState(0)
  const [workerHandle, setWorkerHandle] = useState('')
  const [dispatchId, setDispatchId] = useState(0)
  const [inboxHandle, setInboxHandle] = useState('')
  const [inboxMessages, setInboxMessages] = useState<OrchestrationMessage[]>([])
  const [askBody, setAskBody] = useState('')
  const [reportPath, setReportPath] = useState('')
  const [workerSummary, setWorkerSummary] = useState('')
  const [reportText, setReportText] = useState('')
  const [orchestrationError, setOrchestrationError] = useState('')
  const [quickOpenQuery, setQuickOpenQuery] = useState('')
  const [quickOpenResults, setQuickOpenResults] = useState<string[]>([])
  const [quickOpenError, setQuickOpenError] = useState('')
  const [remoteUrl, setRemoteUrl] = useState('ws://127.0.0.1:7788')
  const [remoteStatusState, setRemoteStatusState] = useState('disconnected')
  const [remoteMethod, setRemoteMethod] = useState('ping')
  const [remoteParams, setRemoteParams] = useState('{}')
  const [remoteResult, setRemoteResult] = useState('')
  const [remoteError, setRemoteError] = useState('')
  const [botProvider, setBotProvider] = useState('github')
  const [botExternalId, setBotExternalId] = useState('')
  const [botProject, setBotProject] = useState('')
  const [botStatus, setBotStatus] = useState('')
  const [botConversations, setBotConversations] = useState<
    Array<{
      id: number
      provider: string
      externalId: string
      project: string
      status: string
      createdAt: string
      updatedAt: string
    }>
  >([])
  const [botWebhookPort, setBotWebhookPort] = useState(0)
  const [botWebhookSecret, setBotWebhookSecret] = useState('')
  const [workflowRepoPath, setWorkflowRepoPath] = useState('')
  const [workflowWorktreePath, setWorkflowWorktreePath] = useState('')
  const [workflowBranch, setWorkflowBranch] = useState('')
  const [prUrl, setPrUrl] = useState('')
  const [prTitle, setPrTitle] = useState('')
  const [prBody, setPrBody] = useState('')
  const [prChecks, setPrChecks] = useState('')
  const [replyComment, setReplyComment] = useState('')
  const [botError, setBotError] = useState('')

  const activeTab = useMemo(
    () => tabs.find((tab) => tab.id === activePath),
    [activePath, tabs]
  )

  const stagedEntries = useMemo(
    () =>
      gitStatus.entries.filter(
        (entry) =>
          entry.index !== ' ' &&
          entry.index !== '?' &&
          entry.status !== 'UU'
      ),
    [gitStatus.entries]
  )
  const changedEntries = useMemo(
    () =>
      gitStatus.entries.filter(
        (entry) =>
          entry.status !== 'UU' &&
          (entry.status === '??' ||
            (entry.worktree !== ' ' && entry.worktree !== '?'))
      ),
    [gitStatus.entries]
  )
  const conflictEntries = useMemo(
    () => gitStatus.entries.filter((entry) => entry.status === 'UU'),
    [gitStatus.entries]
  )

  const save = useCallback(async (): Promise<void> => {
    if (!activeTab) return
    await window.api.saveEditorFile(activeTab.path, activeTab.content)
    setTabs((current) =>
      current.map((tab) =>
        tab.path === activeTab.path ? { ...tab, dirty: false } : tab
      )
    )
  }, [activeTab])

  useEffect(() => {
    if (!resizingExplorer && !resizingTerminal) return
    const previousUserSelect = document.body.style.userSelect
    document.body.style.userSelect = 'none'
    const handleMove = (event: PointerEvent): void => {
      if (resizingExplorer && activityRef.current) {
        const width = event.clientX - activityRef.current.getBoundingClientRect().right
        setExplorerWidth(Math.min(520, Math.max(180, width)))
      }
      if (resizingTerminal && mainRef.current) {
        const height =
          mainRef.current.getBoundingClientRect().bottom - event.clientY
        setTerminalHeight(Math.min(500, Math.max(120, height)))
      }
    }
    const handleUp = (): void => {
      setResizingExplorer(false)
      setResizingTerminal(false)
    }
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    return () => {
      document.body.style.userSelect = previousUserSelect
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }
  }, [resizingExplorer, resizingTerminal])

  useEffect(() => {
    if (!commandOpen || !root) return
    const timer = window.setTimeout(() => {
      void window.api
        .quickOpen(root, quickOpenQuery)
        .then((paths) => {
          setQuickOpenResults(paths)
          setQuickOpenError('')
        })
        .catch((error) => {
          setQuickOpenError(
            error instanceof Error ? error.message : String(error)
          )
        })
    }, 150)
    return () => window.clearTimeout(timer)
  }, [commandOpen, quickOpenQuery, root])

  const refreshGitStatus = useCallback(async (): Promise<void> => {
    if (!root) return
    try {
      setGitStatus(await window.api.gitStatus(root))
      setGitConflicts(await window.api.gitConflicts(root))
      setGitError('')
    } catch (error) {
      setGitError(error instanceof Error ? error.message : String(error))
    }
  }, [root])

  useEffect(() => {
    void refreshGitStatus()
  }, [refreshGitStatus])

  const refreshOrchestrationTasks = useCallback(async (): Promise<void> => {
    try {
      setOrchestrationTasks(await window.api.orchestrationTaskList())
      setOrchestrationError('')
    } catch (error) {
      setOrchestrationError(error instanceof Error ? error.message : String(error))
    }
  }, [])

  useEffect(() => {
    void refreshOrchestrationTasks()
  }, [refreshOrchestrationTasks])

  const refreshRemoteStatus = useCallback(async (): Promise<void> => {
    try {
      setRemoteStatusState(await window.api.remoteStatus())
    } catch (error) {
      setRemoteError(error instanceof Error ? error.message : String(error))
    }
  }, [])

  useEffect(() => {
    void refreshRemoteStatus()
    const interval = window.setInterval(() => void refreshRemoteStatus(), 1000)
    return () => window.clearInterval(interval)
  }, [refreshRemoteStatus])

  const refreshBotConversations = useCallback(async (): Promise<void> => {
    try {
      setBotConversations(await window.api.botListConversations())
      setBotError('')
    } catch (error) {
      setBotError(error instanceof Error ? error.message : String(error))
    }
  }, [])

  useEffect(() => {
    void refreshBotConversations()
  }, [refreshBotConversations])

  useEffect(() => {
    void window.api.pluginList().then(setPlugins).catch((error) => {
      setPluginError(error instanceof Error ? error.message : String(error))
    })
  }, [])

  const activatePlugin = async (id: string): Promise<void> => {
    try {
      await window.api.pluginActivate(id)
      setPlugins(await window.api.pluginList())
      setPluginError('')
    } catch (error) {
      setPluginError(error instanceof Error ? error.message : String(error))
    }
  }

  useEffect(() => {
    if (!agentId) return
    const poll = async (): Promise<void> => {
      try {
        const result = await window.api.agentStatus(agentId)
        setAgentStatus(result.status)
        setAgentUnread(result.unread)
      } catch (error) {
        setAgentError(error instanceof Error ? error.message : String(error))
      }
    }
    void poll()
    const interval = window.setInterval(() => void poll(), 1000)
    return () => window.clearInterval(interval)
  }, [agentId])

  const openDirectory = async (): Promise<void> => {
    const directory = await window.api.openDirectory()
    if (!directory) return
    setRoot(directory)
    setActiveWorktreeByRepo((current) => ({
      ...current,
      [directory]: current[directory] ?? directory
    }))
    setEntries(await window.api.listDirectory(directory))
    try {
      setGitStatus(await window.api.gitStatus(directory))
      setGitConflicts(await window.api.gitConflicts(directory))
      setGitError('')
    } catch (error) {
      setGitError(error instanceof Error ? error.message : String(error))
    }
    try {
      setWorktrees(await window.api.listWorktrees(directory))
      setWorktreeError('')
    } catch (error) {
      setWorktrees([])
      setWorktreeError(error instanceof Error ? error.message : String(error))
    }
  }

  const refreshWorktrees = async (): Promise<void> => {
    if (!root) return
    try {
      setWorktrees(await window.api.listWorktrees(root))
      setWorktreeError('')
    } catch (error) {
      setWorktreeError(error instanceof Error ? error.message : String(error))
    }
  }

  const createWorktree = async (): Promise<void> => {
    if (!root || !worktreePath.trim() || !worktreeBranch.trim()) return
    try {
      await window.api.createWorktree(
        root,
        worktreePath.trim(),
        worktreeBranch.trim(),
        worktreeBase.trim() || undefined,
        reuseExistingBranch,
        allowStaleBase,
        runSetupHook
      )
      setWorktreePath('')
      setWorktreeBranch('')
      setWorktreeBase('')
      setReuseExistingBranch(false)
      setAllowStaleBase(false)
      setRunSetupHook(false)
      setWorktreeError('')
      await refreshWorktrees()
    } catch (error) {
      setWorktreeError(error instanceof Error ? error.message : String(error))
    }
  }

  const openWorktree = async (path: string): Promise<void> => {
    try {
      await window.api.openWorktree(path)
      setRoot(path)
      setActiveWorktreeByRepo((current) => ({
        ...current,
        [root]: path
      }))
      setEntries(await window.api.listDirectory(path))
      setWorktrees(await window.api.listWorktrees(path))
      setGitStatus(await window.api.gitStatus(path))
      setGitConflicts(await window.api.gitConflicts(path))
      setWorktreeError('')
    } catch (error) {
      setWorktreeError(error instanceof Error ? error.message : String(error))
    }
  }

  const removeWorktree = async (path: string): Promise<void> => {
      if (!root) return
      try {
        await window.api.removeWorktree(root, path)
        await refreshWorktrees()
        setWorktreeError('')
      } catch (error) {
        setWorktreeError(error instanceof Error ? error.message : String(error))
      }
  }

  const handleTerminalCreated = useCallback((id: string): void => {
    setTerminalId(id)
  }, [])

  const handleFilePath = useCallback(
    (path: string, _line?: number, _column?: number): void => {
      void window.api.openEditorFile(path).then((file) => {
        setTabs((current) => [
          ...current.filter((tab) => tab.path !== file.path),
          {
            id: file.path,
            kind: 'editor',
            path: file.path,
            name: file.name,
            content: file.content,
            dirty: false
          }
        ])
        setActivePath(file.path)
      })
    },
    []
  )

  const launchAgent = async (
    provider: 'claude' | 'codex'
  ): Promise<void> => {
    if (!terminalId) {
      setAgentError('Terminal is not ready')
      return
    }
    try {
      const result = await window.api.launchAgent(provider, terminalId)
      setAgentId(result.agentId)
      setAgentStatus(result.status)
      setAgentUnread(false)
      setAgentError('')
    } catch (error) {
      setAgentError(error instanceof Error ? error.message : String(error))
    }
  }

  const markAgentRead = async (): Promise<void> => {
    if (!agentId) return
    try {
      await window.api.markAgentRead(agentId)
      setAgentUnread(false)
    } catch (error) {
      setAgentError(error instanceof Error ? error.message : String(error))
    }
  }

  const loadGitDiff = async (): Promise<void> => {
      if (!root) return
      try {
        setGitDiffText(await window.api.gitDiff(root))
        setGitError('')
      } catch (error) {
        setGitError(error instanceof Error ? error.message : String(error))
      }
    }

  const stagePath = async (path: string): Promise<void> => {
      if (!root) return
      try {
        await window.api.gitStage(root, [path])
        await refreshGitStatus()
      } catch (error) {
        setGitError(error instanceof Error ? error.message : String(error))
      }
    }

  const unstagePath = async (path: string): Promise<void> => {
      if (!root) return
      try {
        await window.api.gitUnstage(root, [path])
        await refreshGitStatus()
      } catch (error) {
        setGitError(error instanceof Error ? error.message : String(error))
      }
    }

  const commit = async (): Promise<void> => {
      if (!root || !commitMessage.trim()) return
      try {
        await window.api.gitCommit(root, commitMessage.trim())
        setCommitMessage('')
        setGitError('')
        await refreshGitStatus()
      } catch (error) {
        setGitError(error instanceof Error ? error.message : String(error))
      }
    }

  const push = async (): Promise<void> => {
      if (!root) return
      try {
        await window.api.gitPush(root)
        setGitError('')
        await refreshGitStatus()
      } catch (error) {
        setGitError(error instanceof Error ? error.message : String(error))
      }
  }

  const resolveConflict = async (
        path: string,
        side: 'ours' | 'theirs'
      ): Promise<void> => {
        if (!root) return
        try {
          await window.api.resolveConflict(root, path, side)
          setGitError('')
          await refreshGitStatus()
        } catch (error) {
          setGitError(error instanceof Error ? error.message : String(error))
        }
  }

  const createTask = async (): Promise<void> => {
        if (!taskTitle.trim()) return
        try {
          const task = await window.api.orchestrationTaskCreate(
            taskTitle.trim(),
            taskDescription.trim()
          )
          setSelectedTaskId(task.id)
          setTaskTitle('')
          setTaskDescription('')
          await refreshOrchestrationTasks()
        } catch (error) {
          setOrchestrationError(error instanceof Error ? error.message : String(error))
        }
      }

  const dispatchTask = async (): Promise<void> => {
        if (!selectedTaskId || !workerHandle.trim()) return
        try {
          const dispatch = await window.api.orchestrationDispatchCreate(
            selectedTaskId,
            workerHandle.trim()
          )
          setDispatchId(dispatch.id)
          setOrchestrationError('')
          await refreshOrchestrationTasks()
        } catch (error) {
          setOrchestrationError(error instanceof Error ? error.message : String(error))
        }
  }

  const addDependency = async (): Promise<void> => {
          if (!selectedTaskId || !dependsOnTaskId) return
          try {
            await window.api.orchestrationTaskAddDependency(
              selectedTaskId,
              dependsOnTaskId
            )
            setDependsOnTaskId(0)
            setOrchestrationError('')
            await refreshOrchestrationTasks()
          } catch (error) {
            setOrchestrationError(error instanceof Error ? error.message : String(error))
        }
      }

  const heartbeat = async (): Promise<void> => {
        if (!dispatchId) return
        try {
          await window.api.orchestrationHeartbeat(dispatchId)
          setOrchestrationError('')
        } catch (error) {
          setOrchestrationError(error instanceof Error ? error.message : String(error))
        }
      }

  const loadInbox = async (): Promise<void> => {
        if (!inboxHandle.trim()) return
        try {
          setInboxMessages(await window.api.orchestrationInbox(inboxHandle.trim()))
          setOrchestrationError('')
        } catch (error) {
          setOrchestrationError(error instanceof Error ? error.message : String(error))
        }
      }

  const ask = async (): Promise<void> => {
        if (!selectedTaskId || !workerHandle.trim() || !askBody.trim()) return
        try {
          await window.api.orchestrationAsk(
            `task-${selectedTaskId}`,
            'coordinator',
            workerHandle.trim(),
            askBody.trim()
          )
          setAskBody('')
          setOrchestrationError('')
        } catch (error) {
          setOrchestrationError(error instanceof Error ? error.message : String(error))
        }
      }

  const workerDone = async (): Promise<void> => {
        if (!dispatchId || !reportPath.trim()) return
        try {
          await window.api.orchestrationWorkerDone(
            dispatchId,
            reportPath.trim(),
            workerSummary.trim()
          )
          setOrchestrationError('')
          await refreshOrchestrationTasks()
        } catch (error) {
          setOrchestrationError(error instanceof Error ? error.message : String(error))
        }
      }

  const loadReport = async (): Promise<void> => {
        if (!selectedTaskId) return
        try {
          const report = await window.api.orchestrationReport(selectedTaskId)
          setReportText(JSON.stringify(report, null, 2))
          setOrchestrationError('')
        } catch (error) {
          setOrchestrationError(error instanceof Error ? error.message : String(error))
        }
  }

  const remoteConnect = async (): Promise<void> => {
          try {
            await window.api.remoteConnect(remoteUrl.trim())
            setRemoteError('')
            await refreshRemoteStatus()
          } catch (error) {
            setRemoteError(error instanceof Error ? error.message : String(error))
          }
        }

  const remoteDisconnect = async (): Promise<void> => {
          try {
            await window.api.remoteDisconnect()
            setRemoteError('')
            await refreshRemoteStatus()
          } catch (error) {
            setRemoteError(error instanceof Error ? error.message : String(error))
          }
        }

  const remoteRequest = async (): Promise<void> => {
          try {
            const params = JSON.parse(remoteParams)
            const result = await window.api.remoteRequest(remoteMethod.trim(), params)
            setRemoteResult(JSON.stringify(result, null, 2))
            setRemoteError('')
          } catch (error) {
            setRemoteError(error instanceof Error ? error.message : String(error))
          }
  }

  const botCreateConversation = async (): Promise<void> => {
            if (!botExternalId.trim() || !botProject.trim()) return
            try {
              await window.api.botCreateConversation(
                botProvider.trim(),
                botExternalId.trim(),
                botProject.trim()
              )
              setBotExternalId('')
              setBotProject('')
              setBotError('')
              await refreshBotConversations()
            } catch (error) {
              setBotError(error instanceof Error ? error.message : String(error))
            }
          }

  const botUpdateStatus = async (
            conversationId: number,
            status: string
          ): Promise<void> => {
            try {
              await window.api.botUpdateStatus(conversationId, status)
              setBotError('')
              await refreshBotConversations()
            } catch (error) {
              setBotError(error instanceof Error ? error.message : String(error))
            }
          }

  const botStartWebhook = async (): Promise<void> => {
            try {
              const port = await window.api.botStartWebhook(
                0,
                botWebhookSecret.trim() || undefined
              )
              setBotWebhookPort(port)
              setBotError('')
            } catch (error) {
              setBotError(error instanceof Error ? error.message : String(error))
            }
  }

  const botCreatePr = async (): Promise<void> => {
    if (!workflowRepoPath.trim() || !workflowBranch.trim() || !prTitle.trim()) {
      return
    }
    try {
      const url = await window.api.botCreatePr(
        workflowRepoPath.trim(),
        workflowBranch.trim(),
        prTitle.trim(),
        prBody.trim()
      )
      setPrUrl(url)
      setBotError('')
    } catch (error) {
      setBotError(error instanceof Error ? error.message : String(error))
    }
  }

  const botPrChecks = async (): Promise<void> => {
    if (!workflowRepoPath.trim() || !prUrl.trim()) return
    try {
      setPrChecks(
        await window.api.botPrChecks(workflowRepoPath.trim(), prUrl.trim())
      )
      setBotError('')
    } catch (error) {
      setBotError(error instanceof Error ? error.message : String(error))
    }
  }

  const botReply = async (): Promise<void> => {
    if (!workflowRepoPath.trim() || !prUrl.trim() || !replyComment.trim()) {
      return
    }
    try {
      await window.api.botReply(
        workflowRepoPath.trim(),
        prUrl.trim(),
        replyComment.trim()
      )
      setReplyComment('')
      setBotError('')
    } catch (error) {
      setBotError(error instanceof Error ? error.message : String(error))
    }
  }

  const botStartWorkflow = async (): Promise<void> => {
    const conversation = botConversations[0]
    if (
      !conversation ||
      !workflowRepoPath.trim() ||
      !workflowWorktreePath.trim() ||
      !workflowBranch.trim()
    ) {
      return
    }
    try {
      await window.api.botStartWorkflow(
        conversation.id,
        workflowRepoPath.trim(),
        workflowWorktreePath.trim(),
        workflowBranch.trim(),
        'claude'
      )
      setBotError('')
      await refreshBotConversations()
    } catch (error) {
      setBotError(error instanceof Error ? error.message : String(error))
    }
  }

  const openFile = async (entry: FileEntry): Promise<void> => {
    if (entry.isDirectory) return
    const existing = tabs.find((tab) => tab.path === entry.path)
    if (existing) {
      setActivePath(entry.path)
      return
    }
    const file = await window.api.openEditorFile(entry.path)
    setTabs((current) => [
      ...current,
      {
        id: file.path,
        kind: 'editor',
        path: file.path,
        name: file.name,
        content: file.content,
        dirty: false
      }
    ])
    setActivePath(entry.path)
  }

  const openDiff = async (path: string): Promise<void> => {
    if (!root) return
    const id = `diff:${path}`
    const existing = tabs.find((tab) => tab.id === id)
    if (existing) {
      setActivePath(id)
      return
    }

    const original = await window.api.gitOriginalFile(root, path)
    const content = await window.api.readFile(path)
    const name = path.split(/[\\/]/).pop() ?? path
    setTabs((current) => [
      ...current,
      {
        id,
        kind: 'diff',
        path,
        name: `${name} (diff)`,
        content,
        original,
        dirty: false
      }
    ])
    setActivePath(id)
  }

  const renderGitEntry = (entry: GitStatusEntry): React.JSX.Element => {
    const isUntracked = entry.status === '??'
    const isConflict = entry.status === 'UU'
    const isStaged = entry.index !== ' ' && entry.index !== '?'
    const isUnstaged = entry.worktree !== ' ' && entry.worktree !== '?'
    const statusLabel =
      entry.status === '??'
        ? 'U'
        : entry.status === 'UU'
          ? '!'
          : entry.status.trim() || entry.status

    return (
      <div key={entry.path} className="flex items-center gap-1 text-xs">
        <button
          className="truncate text-left hover:text-foreground"
          onClick={() => void openDiff(entry.path)}
        >
          {entry.path}
        </button>
        <span className="text-muted-foreground">{statusLabel}</span>
        {isConflict ? (
          <>
            <button
              className="text-blue-500"
              onClick={() => void resolveConflict(entry.path, 'ours')}
            >
              ours
            </button>
            <button
              className="text-blue-500"
              onClick={() => void resolveConflict(entry.path, 'theirs')}
            >
              theirs
            </button>
          </>
        ) : (
          <>
            {(isUntracked || isUnstaged) && (
              <button
                className="text-blue-500"
                onClick={() => void stagePath(entry.path)}
              >
                stage
              </button>
            )}
            {isStaged && (
              <button
                className="text-blue-500"
                onClick={() => void unstagePath(entry.path)}
              >
                unstage
              </button>
            )}
          </>
        )}
      </div>
    )
  }

  const closeTab = (id: string): void => {
    const next = tabs.filter((tab) => tab.id !== id)
    setTabs(next)
    if (activePath === id) setActivePath(next.at(-1)?.id ?? '')
  }


  const chooseTheme = (mode: ThemeMode): void => {
    setThemeMode(mode)
    setTheme(mode)
  }

  const cycleTab = (delta: number): void => {
    if (tabs.length === 0) return
    const currentIndex = tabs.findIndex((tab) => tab.path === activePath)
    const index =
      currentIndex === -1
        ? 0
        : (currentIndex + delta + tabs.length) % tabs.length
    setActivePath(tabs[index].path)
  }

  useKeybindings({
    commandPalette: () => setCommandOpen(true),
    quickOpen: () => {
      setQuickOpenQuery('')
      setCommandOpen(true)
    },
    save: () => void save(),
    openFolder: () => void openDirectory(),
    codeView: () => setViewMode('code'),
    workbenchView: () => setViewMode('workbench'),
    sourceControl: () => {
      setViewMode('code')
      setSidebarView('source-control')
      setSidebarCollapsed(false)
    },
    worktrees: () => {
      setViewMode('code')
      setSidebarView('worktrees')
      setSidebarCollapsed(false)
    },
    agent: () => {
      setViewMode('code')
      setSidebarView('agent')
      setSidebarCollapsed(false)
    },
    remote: () => {
      setViewMode('code')
      setSidebarView('remote')
      setSidebarCollapsed(false)
    },
    orchestration: () => {
      setViewMode('code')
      setSidebarView('orchestration')
      setSidebarCollapsed(false)
    },
    bots: () => {
      setViewMode('code')
      setSidebarView('bots')
      setSidebarCollapsed(false)
    },
    terminalFocus: () =>
      window.dispatchEvent(new Event('agentra:focus-terminal')),
    closeActiveTab: () => {
      if (activePath) closeTab(activePath)
    },
    nextTab: () => cycleTab(1),
    previousTab: () => cycleTab(-1),
    toggleSidebar: () => setSidebarCollapsed((value) => !value),
    keyboardShortcuts: () => setShortcutsOpen(true)
  })

  const selectSidebarView = (
    view:
      | 'files'
      | 'source-control'
      | 'worktrees'
      | 'agent'
      | 'remote'
      | 'orchestration'
      | 'bots'
  ): void => {
    setSidebarView(view)
  }

  return (
    <TooltipProvider>
      <div className="flex h-full flex-col bg-background text-foreground">
        <header className="flex h-9 items-center border-b border-border px-2">
          <div className="mr-3 text-xs font-semibold">Agentra</div>
          <div className="mr-2 flex gap-1">
            <Button
              variant={viewMode === 'code' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('code')}
            >
              Code
            </Button>
            <Button
              variant={viewMode === 'workbench' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('workbench')}
            >
              Workbench
            </Button>
          </div>
          {root && (
            <Button variant="ghost" size="icon" onClick={openDirectory}>
              <FolderOpen size={16} />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => void save()}>
            <Save size={16} />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setCommandOpen(true)}>
            <Command size={16} />
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Keyboard shortcuts"
                onClick={() => setShortcutsOpen(true)}
              >
                <Keyboard size={16} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Keyboard shortcuts</TooltipContent>
          </Tooltip>
          <div className="ml-2 flex items-center gap-1 border-l border-border pl-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={theme === 'light' ? 'secondary' : 'ghost'}
                  size="icon"
                  aria-label="Light theme"
                  onClick={() => chooseTheme('light')}
                >
                  <Sun size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Light theme</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={theme === 'dark' ? 'secondary' : 'ghost'}
                  size="icon"
                  aria-label="Dark theme"
                  onClick={() => chooseTheme('dark')}
                >
                  <Moon size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Dark theme</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={theme === 'system' ? 'secondary' : 'ghost'}
                  size="icon"
                  aria-label="Follow system theme"
                  onClick={() => chooseTheme('system')}
                >
                  <Monitor size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Follow system</TooltipContent>
            </Tooltip>
          </div>
          <div className="ml-auto text-xs text-muted-foreground">{root || 'No workspace'}</div>
        </header>
        <div className="flex min-h-0 flex-1">
          {viewMode === 'code' ? (
            <>
          {!sidebarCollapsed && (
          <>
          <aside
            ref={activityRef}
            className="flex w-12 flex-col items-center gap-1 border-r border-border py-1"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none"
                  aria-label="Explorer"
                  onClick={() => selectSidebarView('files')}
                >
                  <File size={22} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Explorer</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none"
                  aria-label="Search"
                  onClick={() => setCommandOpen(true)}
                >
                  <Search size={22} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Search</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none"
                  aria-label="Source control"
                  onClick={() => selectSidebarView('source-control')}
                >
                  <GitBranch size={22} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Source control</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none"
                  aria-label="Worktrees"
                  onClick={() => selectSidebarView('worktrees')}
                >
                  <PackageOpen size={22} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Worktrees</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none"
                  aria-label="Agent"
                  onClick={() => selectSidebarView('agent')}
                >
                  <Bot size={22} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Agent</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none"
                  aria-label="Remote"
                  onClick={() => selectSidebarView('remote')}
                >
                  <Network size={22} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Remote</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none"
                  aria-label="Orchestration"
                  onClick={() => selectSidebarView('orchestration')}
                >
                  <ListTodo size={22} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Orchestration</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-none"
                  aria-label="Bots"
                  onClick={() => selectSidebarView('bots')}
                >
                  <Radio size={22} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Bots</TooltipContent>
            </Tooltip>
          </aside>
          <aside
            className="shrink-0 border-r border-border"
            style={{ width: explorerWidth }}
          >
            <div className="flex h-9 items-center px-3 text-xs font-semibold uppercase">
              Explorer
            </div>
            <ScrollArea className="h-[calc(100%-2.25rem)]">
              {!root ? (
                <div className="p-3">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Open a folder</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Button size="sm" onClick={openDirectory}>
                        <FolderOpen size={14} />
                        Open folder
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="px-1 py-1">
                  {sidebarView === 'worktrees' && (
                  <SidebarSection id="worktrees" title="Worktrees" defaultOpen>
                  <Card className="mb-2">
                    <CardHeader className="hidden">
                      <CardTitle className="text-sm">Worktrees</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {worktrees.map((worktree) => (
                        <div key={worktree.path} className="flex items-center gap-1">
                          <button
                            className={`flex flex-1 items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-accent ${activeWorktreeByRepo[root] === worktree.path ? 'bg-accent' : ''}`}
                            onClick={() => void openWorktree(worktree.path)}
                          >
                            <GitBranch size={14} />
                            <span className="truncate">
                              {worktree.branch ?? worktree.head.slice(0, 7)}
                            </span>
                          </button>
                          <button
                            className="text-xs text-red-500"
                            onClick={() => void removeWorktree(worktree.path)}
                          >
                            remove
                          </button>
                        </div>
                      ))}
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="New branch"
                        value={worktreeBranch}
                        onChange={(event) => setWorktreeBranch(event.target.value)}
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Worktree path"
                        value={worktreePath}
                        onChange={(event) => setWorktreePath(event.target.value)}
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Base (optional)"
                        value={worktreeBase}
                        onChange={(event) => setWorktreeBase(event.target.value)}
                      />
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={reuseExistingBranch}
                          onChange={(event) =>
                            setReuseExistingBranch(event.target.checked)
                          }
                        />
                        Reuse existing branch
                      </label>
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={allowStaleBase}
                          onChange={(event) =>
                            setAllowStaleBase(event.target.checked)
                          }
                        />
                        Allow stale base
                      </label>
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={runSetupHook}
                          onChange={(event) =>
                            setRunSetupHook(event.target.checked)
                          }
                        />
                        Run setup hook
                      </label>
                      <Button size="sm" onClick={() => void createWorktree()}>
                        Create worktree
                      </Button>
                      {worktreeError && (
                        <p className="text-xs text-red-500">{worktreeError}</p>
                      )}
                    </CardContent>
                  </Card>
                  </SidebarSection>
                  )}
                  {sidebarView === 'bots' && (
                  <SidebarSection id="bots" title="Bots" defaultOpen>
                  <Card className="mb-2">
                    <CardHeader className="hidden">
                      <CardTitle className="text-sm">Bots</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Provider"
                        value={botProvider}
                        onChange={(event) => setBotProvider(event.target.value)}
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="External id"
                        value={botExternalId}
                        onChange={(event) => setBotExternalId(event.target.value)}
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Project"
                        value={botProject}
                        onChange={(event) => setBotProject(event.target.value)}
                      />
                      <Button size="sm" onClick={() => void botCreateConversation()}>
                        Create conversation
                      </Button>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Status"
                        value={botStatus}
                        onChange={(event) => setBotStatus(event.target.value)}
                      />
                      {botConversations.map((conversation) => (
                        <div key={conversation.id} className="text-xs">
                          <p>
                            #{conversation.id} {conversation.provider} · {conversation.externalId}
                          </p>
                          <p className="text-muted-foreground">
                            {conversation.project} · {conversation.status}
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void botUpdateStatus(conversation.id, botStatus || 'updated')
                            }
                          >
                            Update status
                          </Button>
                        </div>
                      ))}
                      <Button size="sm" variant="outline" onClick={() => void botStartWebhook()}>
                        Start GitHub webhook
                      </Button>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Webhook secret"
                        value={botWebhookSecret}
                        onChange={(event) =>
                          setBotWebhookSecret(event.target.value)
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        Webhook port: {botWebhookPort || '-'}
                      </p>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Workflow repo path"
                        value={workflowRepoPath}
                        onChange={(event) =>
                          setWorkflowRepoPath(event.target.value)
                        }
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Workflow worktree path"
                        value={workflowWorktreePath}
                        onChange={(event) =>
                          setWorkflowWorktreePath(event.target.value)
                        }
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Workflow branch"
                        value={workflowBranch}
                        onChange={(event) =>
                          setWorkflowBranch(event.target.value)
                        }
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void botStartWorkflow()}
                      >
                        Start bot workflow
                      </Button>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="PR title"
                        value={prTitle}
                        onChange={(event) => setPrTitle(event.target.value)}
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="PR body"
                        value={prBody}
                        onChange={(event) => setPrBody(event.target.value)}
                      />
                      <Button size="sm" variant="outline" onClick={() => void botCreatePr()}>
                        Create PR
                      </Button>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="PR URL"
                        value={prUrl}
                        onChange={(event) => setPrUrl(event.target.value)}
                      />
                      <Button size="sm" variant="outline" onClick={() => void botPrChecks()}>
                        PR checks
                      </Button>
                      <textarea
                        className="h-16 w-full rounded border border-border bg-background p-2 text-xs"
                        readOnly
                        value={prChecks}
                        placeholder="PR checks"
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Reply comment"
                        value={replyComment}
                        onChange={(event) => setReplyComment(event.target.value)}
                      />
                      <Button size="sm" variant="outline" onClick={() => void botReply()}>
                        Reply
                      </Button>
                      {botError && <p className="text-xs text-red-500">{botError}</p>}
                    </CardContent>
                  </Card>
                  </SidebarSection>
                  )}
                  {sidebarView === 'remote' && (
                  <SidebarSection id="remote" title="Remote runtime" defaultOpen>
                  <Card className="mb-2">
                    <CardHeader className="hidden">
                      <CardTitle className="text-sm">Remote runtime</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="ws://host:port"
                        value={remoteUrl}
                        onChange={(event) => setRemoteUrl(event.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => void remoteConnect()}>
                          Connect
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void remoteDisconnect()}>
                          Disconnect
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Status: {remoteStatusState}
                      </p>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="RPC method"
                        value={remoteMethod}
                        onChange={(event) => setRemoteMethod(event.target.value)}
                      />
                      <textarea
                        className="h-16 w-full rounded border border-border bg-background p-2 text-xs"
                        value={remoteParams}
                        onChange={(event) => setRemoteParams(event.target.value)}
                        placeholder="JSON params"
                      />
                      <Button size="sm" variant="outline" onClick={() => void remoteRequest()}>
                        Request
                      </Button>
                      <textarea
                        className="h-24 w-full rounded border border-border bg-background p-2 text-xs"
                        readOnly
                        value={remoteResult}
                        placeholder="Remote result"
                      />
                      {remoteError && <p className="text-xs text-red-500">{remoteError}</p>}
                    </CardContent>
                  </Card>
                  </SidebarSection>
                  )}
                  {sidebarView === 'orchestration' && (
                  <SidebarSection id="orchestration" title="Orchestration" defaultOpen>
                  <Card className="mb-2">
                    <CardHeader className="hidden">
                      <CardTitle className="text-sm">Orchestration</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Task title"
                        value={taskTitle}
                        onChange={(event) => setTaskTitle(event.target.value)}
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Task description"
                        value={taskDescription}
                        onChange={(event) => setTaskDescription(event.target.value)}
                      />
                      <Button size="sm" onClick={() => void createTask()}>
                        Create task
                      </Button>
                      {orchestrationTasks.map((task) => (
                        <button
                          key={task.id}
                          className={`flex w-full rounded px-2 py-1 text-left text-xs hover:bg-accent ${selectedTaskId === task.id ? 'bg-accent' : ''}`}
                          onClick={() => setSelectedTaskId(task.id)}
                        >
                          #{task.id} {task.title} · {task.status}
                        </button>
                      ))}
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Depends on task id"
                        type="number"
                        value={dependsOnTaskId || ''}
                        onChange={(event) =>
                          setDependsOnTaskId(Number(event.target.value))
                        }
                      />
                      <Button size="sm" variant="outline" onClick={() => void addDependency()}>
                        Add dependency
                      </Button>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Worker handle"
                        value={workerHandle}
                        onChange={(event) => setWorkerHandle(event.target.value)}
                      />
                      <Button size="sm" variant="outline" onClick={() => void dispatchTask()}>
                        Dispatch
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Dispatch #{dispatchId || '-'}
                      </p>
                      <Button size="sm" variant="outline" onClick={() => void heartbeat()}>
                        Heartbeat
                      </Button>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Inbox handle"
                        value={inboxHandle}
                        onChange={(event) => setInboxHandle(event.target.value)}
                      />
                      <Button size="sm" variant="outline" onClick={() => void loadInbox()}>
                        Inbox
                      </Button>
                      {inboxMessages.map((message) => (
                        <p key={message.id} className="text-xs text-muted-foreground">
                          {message.fromHandle}: {message.body}
                        </p>
                      ))}
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Ask body"
                        value={askBody}
                        onChange={(event) => setAskBody(event.target.value)}
                      />
                      <Button size="sm" variant="outline" onClick={() => void ask()}>
                        Ask
                      </Button>
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Report path"
                        value={reportPath}
                        onChange={(event) => setReportPath(event.target.value)}
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Worker summary"
                        value={workerSummary}
                        onChange={(event) => setWorkerSummary(event.target.value)}
                      />
                      <Button size="sm" variant="outline" onClick={() => void workerDone()}>
                        Worker done
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => void loadReport()}>
                        Report
                      </Button>
                      <textarea
                        className="h-24 w-full rounded border border-border bg-background p-2 text-xs"
                        readOnly
                        value={reportText}
                        placeholder="Report JSON"
                      />
                      {orchestrationError && (
                        <p className="text-xs text-red-500">{orchestrationError}</p>
                      )}
                    </CardContent>
                  </Card>
                  </SidebarSection>
                  )}
                  {sidebarView === 'source-control' && (
                  <SidebarSection id="source-control" title="Source control" defaultOpen>
                  <Card className="mb-2">
                    <CardHeader className="hidden">
                      <CardTitle className="text-sm">Source control</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Current workspace: {root || 'No workspace'}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={openDirectory}
                      >
                        Open Git folder
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        {gitStatus.branch} · ahead {gitStatus.ahead} · behind {gitStatus.behind}
                      </p>
                      {stagedEntries.length > 0 && (
                        <div className="text-xs font-semibold uppercase">
                          Staged Changes ({stagedEntries.length})
                        </div>
                      )}
                      {stagedEntries.map(renderGitEntry)}
                      {changedEntries.length > 0 && (
                        <div className="text-xs font-semibold uppercase">
                          Changes ({changedEntries.length})
                        </div>
                      )}
                      {changedEntries.map(renderGitEntry)}
                      {conflictEntries.length > 0 && (
                        <div className="text-xs font-semibold uppercase text-red-500">
                          Merge Changes ({conflictEntries.length})
                        </div>
                      )}
                      {conflictEntries.map(renderGitEntry)}
                      {gitConflicts.length > 0 && (
                        <p className="text-xs text-red-500">
                          Conflicts: {gitConflicts.join(', ')}
                        </p>
                      )}
                      <Button size="sm" variant="outline" onClick={() => void loadGitDiff()}>
                        Diff
                      </Button>
                      <textarea
                        className="h-24 w-full rounded border border-border bg-background p-2 text-xs"
                        readOnly
                        value={gitDiffText}
                        placeholder="Diff output"
                      />
                      <input
                        className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                        placeholder="Commit message"
                        value={commitMessage}
                        onChange={(event) => setCommitMessage(event.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => void commit()}>
                          Commit
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void push()}>
                          Push
                        </Button>
                      </div>
                      {gitError && <p className="text-xs text-red-500">{gitError}</p>}
                    </CardContent>
                  </Card>
                  </SidebarSection>
                  )}
                  {sidebarView === 'agent' && (
                  <SidebarSection id="agent" title="Agent" defaultOpen>
                  <Card className="mb-2">
                    <CardHeader className="hidden">
                      <CardTitle className="text-sm">Agent</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => void launchAgent('claude')}>
                          Claude
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void launchAgent('codex')}>
                          Codex
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Status: {agentStatus}
                        {agentUnread ? ' · unread' : ''}
                      </p>
                      {agentUnread && (
                        <Button size="sm" variant="outline" onClick={() => void markAgentRead()}>
                          Mark read
                        </Button>
                      )}
                      {agentError && <p className="text-xs text-red-500">{agentError}</p>}
                    </CardContent>
                  </Card>
                  </SidebarSection>
                  )}
                  {sidebarView === 'files' && (
                  <div id="sidebar-files">
                  {entries.map((entry) => (
                    <TreeNode key={entry.path} entry={entry} onOpen={openFile} />
                  ))}
                  </div>
                  )}
                </div>
              )}
            </ScrollArea>
          </aside>
          <div
            className="w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-accent"
            onPointerDown={() => setResizingExplorer(true)}
          />
          </>
          )}
          <main ref={mainRef} className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-9 border-b border-border">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className={`flex items-center gap-2 border-r border-border px-3 text-xs ${activePath === tab.path ? 'bg-accent' : 'text-muted-foreground'
                    }`}
                  onClick={() => setActivePath(tab.id)}
                >
                  {tab.name}
                  {tab.dirty && <span className="text-blue-500">●</span>}
                  <X size={12} onClick={(event) => {
                    event.stopPropagation()
                    closeTab(tab.id)
                  }} />
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1">
              {activeTab?.kind === 'diff' ? (
                <DiffEditor
                  height="100%"
                  theme="vs-dark"
                  language={languageFor(activeTab.name)}
                  original={activeTab.original ?? ''}
                  modified={activeTab.content}
                  options={{ minimap: { enabled: false }, fontSize: 14 }}
                />
              ) : activeTab ? (
                <Editor
                  height="100%"
                  theme="vs-dark"
                  language={languageFor(activeTab.name)}
                  value={activeTab.content}
                  onChange={(value) =>
                    setTabs((current) =>
                      current.map((tab) =>
                        tab.path === activeTab.path
                          ? { ...tab, content: value ?? '', dirty: true }
                          : tab
                      )
                    )
                  }
                  options={{ minimap: { enabled: false }, fontSize: 14 }}
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <div className="space-y-3 text-center text-sm text-muted-foreground">
                    <p>Open a folder to start.</p>
                    <Button size="sm" onClick={openDirectory}>
                      Open folder
                    </Button>
                  </div>
                </div>
              )}
            </div>
            <div
              className="h-1 shrink-0 cursor-row-resize bg-transparent hover:bg-accent"
              onPointerDown={() => setResizingTerminal(true)}
            />
            <TerminalPanel
              key={root || 'default'}
              cwd={root}
              height={terminalHeight}
              onTerminalCreated={handleTerminalCreated}
              onFilePath={handleFilePath}
            />
          </main>
            </>
          ) : (
            <WorkbenchPage
              root={root}
              worktrees={worktrees}
              agentStatus={agentStatus}
              agentUnread={agentUnread}
              gitStatus={gitStatus}
              orchestrationTasks={orchestrationTasks}
              remoteStatus={remoteStatusState}
              botConversations={botConversations}
              plugins={plugins}
              onActivatePlugin={(id) => void activatePlugin(id)}
              pluginError={pluginError}
              onOpenCode={() => setViewMode('code')}
              onOpenFolder={() => void openDirectory()}
              onOpenWorktree={(path) => void openWorktree(path)}
            />
          )}
        </div>
        <footer className="flex h-6 items-center border-t border-border px-2 text-[11px] text-muted-foreground">
          <span>{activeTab ? activeTab.name : 'No file'}</span>
          <span className="ml-auto">
            {activeTab ? `${languageFor(activeTab.name)} · UTF-8` : 'Ready'}
          </span>
        </footer>
      </div>
      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput
          placeholder="Type a command or file..."
          value={quickOpenQuery}
          onValueChange={setQuickOpenQuery}
        />
        <CommandList>
          <CommandEmpty>{quickOpenError || 'No results found.'}</CommandEmpty>
          <CommandGroup heading="Workspace">
            <CommandItem onSelect={() => {
              setCommandOpen(false)
              void openDirectory()
            }}>
              Open folder
              <CommandShortcut>Ctrl+O</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => {
              setCommandOpen(false)
              void save()
            }}>
              Save active file
              <CommandShortcut>Ctrl+S</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => {
              setCommandOpen(false)
              setShortcutsOpen(true)
            }}>
              Keyboard shortcuts
              <CommandShortcut>Ctrl+K</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Files">
            {quickOpenResults.map((path) => (
              <CommandItem
                key={path}
                onSelect={() => {
                  setCommandOpen(false)
                  handleFilePath(`${root}/${path}`)
                }}
              >
                {path}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
      <KeyboardShortcutsDialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
      />
    </TooltipProvider>
  )
}

export default App
