import { useEffect } from 'react'
import {
  KEYBINDINGS,
  matchesKeybinding,
  type KeybindingCommand
} from './keybindings'

export function useKeybindings(
  handlers: Partial<Record<KeybindingCommand, () => void>>
): void {
  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      for (const definition of KEYBINDINGS) {
        if (!matchesKeybinding(event, definition)) continue
        const commandHandler = handlers[definition.command]
        if (!commandHandler) continue
        event.preventDefault()
        commandHandler()
        return
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handlers])
}
