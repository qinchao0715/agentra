import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  KEYBINDINGS,
  keybindingConflicts,
  keybindingKeys
} from '../keybindings/keybindings'

export function KeyboardShortcutsDialog({
  open,
  onOpenChange
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  const conflicts = keybindingConflicts()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-auto">
          {conflicts.length > 0 && (
            <div className="mb-2 text-xs text-red-500">
              Conflicts: {conflicts.join(', ')}
            </div>
          )}
          {KEYBINDINGS.map((definition) => (
            <div
              key={definition.command}
              className="flex items-center justify-between border-b border-border py-2 text-xs"
            >
              <span>{definition.label}</span>
              <kbd className="rounded border border-border bg-muted px-2 py-1">
                {keybindingKeys(definition)}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
