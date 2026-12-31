export type KeybindingCommand =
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

export interface KeybindingDefinition {
  command: KeybindingCommand
  label: string
  keys: string
  macKeys?: string
}

export const KEYBINDINGS: KeybindingDefinition[] = [
  { command: 'commandPalette', label: 'Command palette', keys: 'Ctrl+Shift+P', macKeys: 'Cmd+Shift+P' },
  { command: 'quickOpen', label: 'Quick open file', keys: 'Ctrl+P', macKeys: 'Cmd+P' },
  { command: 'save', label: 'Save active file', keys: 'Ctrl+S', macKeys: 'Cmd+S' },
  { command: 'openFolder', label: 'Open folder', keys: 'Ctrl+O', macKeys: 'Cmd+O' },
  { command: 'codeView', label: 'Code view', keys: 'Ctrl+1', macKeys: 'Cmd+1' },
  { command: 'workbenchView', label: 'Workbench view', keys: 'Ctrl+2', macKeys: 'Cmd+2' },
  { command: 'sourceControl', label: 'Source control', keys: 'Ctrl+Shift+G', macKeys: 'Cmd+Shift+G' },
  { command: 'worktrees', label: 'Worktrees', keys: 'Ctrl+Shift+W', macKeys: 'Cmd+Shift+W' },
  { command: 'agent', label: 'Agent', keys: 'Ctrl+Shift+A', macKeys: 'Cmd+Shift+A' },
  { command: 'remote', label: 'Remote runtime', keys: 'Ctrl+Shift+R', macKeys: 'Cmd+Shift+R' },
  { command: 'orchestration', label: 'Orchestration', keys: 'Ctrl+Shift+O', macKeys: 'Cmd+Shift+O' },
  { command: 'bots', label: 'Bots', keys: 'Ctrl+Shift+B', macKeys: 'Cmd+Shift+B' },
  { command: 'terminalFocus', label: 'Focus terminal', keys: 'Ctrl+`', macKeys: 'Cmd+`' },
  { command: 'closeActiveTab', label: 'Close active tab', keys: 'Ctrl+W', macKeys: 'Cmd+W' },
  { command: 'nextTab', label: 'Next tab', keys: 'Ctrl+PageDown', macKeys: 'Cmd+PageDown' },
  { command: 'previousTab', label: 'Previous tab', keys: 'Ctrl+PageUp', macKeys: 'Cmd+PageUp' },
  { command: 'toggleSidebar', label: 'Toggle sidebar', keys: 'Ctrl+B', macKeys: 'Cmd+B' },
  { command: 'keyboardShortcuts', label: 'Keyboard shortcuts', keys: 'Ctrl+K', macKeys: 'Cmd+K' }
]

export function isMacPlatform(): boolean {
  return navigator.platform.toLowerCase().includes('mac')
}

export function keybindingKeys(definition: KeybindingDefinition): string {
  return isMacPlatform() && definition.macKeys
    ? definition.macKeys
    : definition.keys
}

export function keybindingConflicts(): string[] {
  const seen = new Map<string, KeybindingCommand>()
  const conflicts: string[] = []
  for (const definition of KEYBINDINGS) {
    const key = keybindingKeys(definition).toLowerCase()
    const previous = seen.get(key)
    if (previous && previous !== definition.command) {
      conflicts.push(`${key}: ${previous}, ${definition.command}`)
    }
    seen.set(key, definition.command)
  }
  return conflicts
}

export function matchesKeybinding(
  event: KeyboardEvent,
  definition: KeybindingDefinition
): boolean {
  const key = keybindingKeys(definition)
  const parts = key.split('+')
  const mainKey = parts.at(-1)?.toLowerCase()
  const modifierText = parts.slice(0, -1).join('+').toLowerCase()
  const hasCtrl = modifierText.includes('ctrl')
  const hasCmd = modifierText.includes('cmd')
  const hasShift = modifierText.includes('shift')
  const hasAlt = modifierText.includes('alt')
  const platformCmd = isMacPlatform()
  const expectedMeta = platformCmd ? hasCmd : hasCtrl
  const expectedCtrl = platformCmd ? false : hasCtrl
  const eventKey = event.key.toLowerCase()
  const keyMatches =
    eventKey === mainKey ||
    (mainKey === '`' && event.code === 'Backquote')
  return (
    keyMatches &&
    event.metaKey === expectedMeta &&
    event.ctrlKey === expectedCtrl &&
    event.shiftKey === hasShift &&
    event.altKey === hasAlt
  )
}
