import { readdir, readFile } from 'fs/promises'
import { join } from 'path'
import { pathToFileURL } from 'url'

export interface PluginInfo {
  id: string
  name: string
  version: string
  active: boolean
  commands: string[]
  views: string[]
  status: string[]
}

interface PluginManifest {
  id: string
  name: string
  version: string
  entry: string
}

interface PluginContext {
  registerCommand(id: string, label: string): void
  registerView(id: string, label: string): void
  registerStatusBar(id: string, label: string): void
}

export class PluginManager {
  private manifests = new Map<string, PluginManifest>()
  private active = new Set<string>()
  private commands = new Map<string, string>()
  private views = new Map<string, string>()
  private status = new Map<string, string>()

  constructor(private pluginsDir: string) {}

  async list(): Promise<PluginInfo[]> {
    const entries = await readdir(this.pluginsDir, { withFileTypes: true })
    const plugins: PluginInfo[] = []
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const manifestPath = join(this.pluginsDir, entry.name, 'plugin.json')
      const manifest = JSON.parse(
        await readFile(manifestPath, 'utf8')
      ) as PluginManifest
      this.manifests.set(manifest.id, manifest)
      plugins.push({
        id: manifest.id,
        name: manifest.name,
        version: manifest.version,
        active: this.active.has(manifest.id),
        commands: [...this.commands.keys()].filter((id) =>
          id.startsWith(`${manifest.id}.`)
        ),
        views: [...this.views.keys()].filter((id) =>
          id.startsWith(`${manifest.id}.`)
        ),
        status: [...this.status.keys()].filter((id) =>
          id.startsWith(`${manifest.id}.`)
        )
      })
    }
    return plugins
  }

  async activate(id: string): Promise<void> {
    const manifest = this.manifests.get(id)
    if (!manifest) throw new Error(`Plugin not found: ${id}`)
    const entryPath = join(this.pluginsDir, manifest.id, manifest.entry)
    const plugin = (await import(pathToFileURL(entryPath).href)) as {
      activate?: (context: PluginContext) => void
      default?: { activate?: (context: PluginContext) => void }
    }
    const activate = plugin.activate ?? plugin.default?.activate
    if (!activate) throw new Error(`Plugin has no activate: ${id}`)
    activate({
      registerCommand: (commandId, label) =>
        this.commands.set(commandId, label),
      registerView: (viewId, label) => this.views.set(viewId, label),
      registerStatusBar: (statusId, label) =>
        this.status.set(statusId, label)
    })
    this.active.add(id)
  }

  getCommands(): string[] {
    return [...this.commands.values()]
  }

  getViews(): string[] {
    return [...this.views.values()]
  }

  getStatus(): string[] {
    return [...this.status.values()]
  }
}
