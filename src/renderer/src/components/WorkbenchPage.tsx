import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface WorktreeSummary {
  path: string
  branch: string | null
  head: string
}

interface GitSummary {
  branch: string
  ahead: number
  behind: number
  entries: Array<{ path: string; status: string }>
}

interface TaskSummary {
  id: number
  title: string
  status: string
}

interface ConversationSummary {
  id: number
  provider: string
  externalId: string
  project: string
  status: string
}

interface PluginSummary {
  id: string
  name: string
  version: string
  active: boolean
  commands: string[]
  views: string[]
  status: string[]
}

export function WorkbenchPage({
  root,
  worktrees,
  agentStatus,
  agentUnread,
  gitStatus,
  orchestrationTasks,
  remoteStatus,
  botConversations,
  plugins,
  pluginError,
  onActivatePlugin,
  onOpenCode,
  onOpenFolder,
  onOpenWorktree
}: {
  root: string
  worktrees: WorktreeSummary[]
  agentStatus: string
  agentUnread: boolean
  gitStatus: GitSummary
  orchestrationTasks: TaskSummary[]
  remoteStatus: string
  botConversations: ConversationSummary[]
  plugins: PluginSummary[]
  pluginError: string
  onActivatePlugin: (id: string) => void
  onOpenCode: () => void
  onOpenFolder: () => void
  onOpenWorktree: (path: string) => void
}): React.JSX.Element {
  const [selectedWorktree, setSelectedWorktree] = useState('')
  const [leftWidth, setLeftWidth] = useState(224)
  const [rightWidth, setRightWidth] = useState(288)
  const [resizingLeft, setResizingLeft] = useState(false)
  const [resizingRight, setResizingRight] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!selectedWorktree && worktrees[0]) {
      setSelectedWorktree(worktrees[0].path)
    }
  }, [selectedWorktree, worktrees])

  useEffect(() => {
    if (!resizingLeft && !resizingRight) return
    const previousUserSelect = document.body.style.userSelect
    document.body.style.userSelect = 'none'
    const handleMove = (event: PointerEvent): void => {
      if (!containerRef.current) return
      const bounds = containerRef.current.getBoundingClientRect()
      if (resizingLeft) {
        setLeftWidth(Math.min(420, Math.max(180, event.clientX - bounds.left)))
      }
      if (resizingRight) {
        setRightWidth(Math.min(480, Math.max(220, bounds.right - event.clientX)))
      }
    }
    const handleUp = (): void => {
      setResizingLeft(false)
      setResizingRight(false)
    }
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    return () => {
      document.body.style.userSelect = previousUserSelect
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }
  }, [resizingLeft, resizingRight])

  const activeWorktree = worktrees.find(
    (worktree) => worktree.path === selectedWorktree
  )

  return (
    <div ref={containerRef} className="flex h-full min-h-0 flex-1 bg-background">
      <aside
        className="shrink-0 border-r border-border bg-muted/20"
        style={{ width: leftWidth }}
      >
        <div className="border-b border-border px-3 py-3">
          <div className="text-sm font-semibold">Workbench</div>
          <div className="text-xs text-muted-foreground">Project control center</div>
        </div>
        <div className="border-b border-border p-3">
          <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
            Workspace
          </div>
          <div className="truncate text-xs">{root || 'No workspace'}</div>
          <Button size="sm" variant="outline" className="mt-2" onClick={onOpenFolder}>
            Open folder
          </Button>
        </div>
        <div className="border-b border-border p-3">
          <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
            Worktrees
          </div>
          <div className="space-y-1">
            {worktrees.map((worktree) => (
              <button
                key={worktree.path}
                className={`w-full rounded px-2 py-2 text-left text-xs hover:bg-accent ${
                  selectedWorktree === worktree.path ? 'bg-accent' : ''
                }`}
                onClick={() => {
                  setSelectedWorktree(worktree.path)
                  onOpenWorktree(worktree.path)
                }}
              >
                <div className="font-medium">
                  {worktree.branch ?? worktree.head.slice(0, 7)}
                </div>
                <div className="truncate text-muted-foreground">{worktree.path}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="p-3">
          <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
            Agent
          </div>
          <div className="rounded border border-border bg-background p-2 text-xs">
            <div>Status: {agentStatus}</div>
            <div className="text-muted-foreground">
              {agentUnread ? 'Unread' : 'No unread'}
            </div>
          </div>
        </div>
      </aside>

      <div
        className="w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-accent"
        onPointerDown={() => setResizingLeft(true)}
      />

      <main className="min-w-0 flex-1 overflow-auto p-5">
        <div className="mx-auto max-w-5xl">
          <Card className="mb-4">
            <CardHeader>
              <CardTitle>Project overview</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium">
                  {activeWorktree?.branch ?? 'No active worktree'}
                </div>
                <div className="max-w-xl truncate text-xs text-muted-foreground">
                  {activeWorktree?.path ?? (root || 'Open a folder')}
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={onOpenFolder}>
                  Open folder
                </Button>
                <Button size="sm" onClick={onOpenCode}>
                  Open Code
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Source control</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="text-muted-foreground">
                  {gitStatus.branch} · ahead {gitStatus.ahead} · behind {gitStatus.behind}
                </div>
                {gitStatus.entries.slice(0, 8).map((entry) => (
                  <div key={entry.path} className="flex justify-between gap-2">
                    <span className="truncate">{entry.path}</span>
                    <span className="text-muted-foreground">{entry.status}</span>
                  </div>
                ))}
                {gitStatus.entries.length === 0 && (
                  <div className="text-muted-foreground">No changed files</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Orchestration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {orchestrationTasks.slice(0, 6).map((task) => (
                  <div key={task.id} className="flex justify-between gap-2">
                    <span className="truncate">
                      #{task.id} {task.title}
                    </span>
                    <span className="text-muted-foreground">{task.status}</span>
                  </div>
                ))}
                {orchestrationTasks.length === 0 && (
                  <div className="text-muted-foreground">No tasks</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Remote runtime</CardTitle>
              </CardHeader>
              <CardContent className="text-xs">
                <div>Status: {remoteStatus}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bots</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {botConversations.slice(0, 6).map((conversation) => (
                  <div key={conversation.id} className="flex justify-between gap-2">
                    <span className="truncate">
                      {conversation.provider} · {conversation.externalId}
                    </span>
                    <span className="text-muted-foreground">
                      {conversation.status}
                    </span>
                  </div>
                ))}
                {botConversations.length === 0 && (
                  <div className="text-muted-foreground">No conversations</div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <div
        className="w-1 shrink-0 cursor-col-resize bg-transparent hover:bg-accent"
        onPointerDown={() => setResizingRight(true)}
      />
      <aside
        className="shrink-0 border-l border-border bg-muted/10"
        style={{ width: rightWidth }}
      >
        <div className="border-b border-border px-3 py-3">
          <div className="text-sm font-semibold">Active details</div>
          <div className="text-xs text-muted-foreground">Selected worktree and plugins</div>
        </div>
        <div className="border-b border-border p-3 text-xs">
          <div className="mb-2 font-semibold">Selected worktree</div>
          <div className="truncate">
            {activeWorktree?.branch ?? activeWorktree?.head.slice(0, 7) ?? 'None'}
          </div>
          <div className="truncate text-muted-foreground">
            {activeWorktree?.path ?? 'No worktree selected'}
          </div>
        </div>
        <div className="border-b border-border p-3 text-xs">
          <div className="mb-2 font-semibold">Agent</div>
          <div>Status: {agentStatus}</div>
          <div className="text-muted-foreground">
            {agentUnread ? 'Unread' : 'No unread'}
          </div>
        </div>
        <div className="border-b border-border p-3 text-xs">
          <div className="mb-2 font-semibold">Plugins</div>
          <div className="space-y-2">
            {plugins.map((plugin) => (
              <div key={plugin.id} className="rounded border border-border p-2">
                <div className="font-medium">
                  {plugin.name} · {plugin.version}
                </div>
                <div className="text-muted-foreground">
                  {plugin.active ? 'active' : 'inactive'}
                </div>
                {!plugin.active && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    onClick={() => onActivatePlugin(plugin.id)}
                  >
                    Activate
                  </Button>
                )}
              </div>
            ))}
            {pluginError && <div className="text-red-500">{pluginError}</div>}
          </div>
        </div>
      </aside>
    </div>
  )
}
