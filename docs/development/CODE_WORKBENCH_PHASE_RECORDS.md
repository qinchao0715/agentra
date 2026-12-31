# Code / Workbench phase records

## C01 Code page

Status: implemented

- editor tabs
- Monaco editor
- diff tab
- terminal
- quick open
- explorer
- resize handles

Acceptance: Code page owns editing, terminal and file navigation.

## C02 Workbench page

Status: implemented

- worktree summary
- agent status
- source control summary
- orchestration tasks
- remote status
- bot conversations
- plugins

Acceptance: Workbench page owns cross-system status and actions.

## C03 Workbench actions

Status: pending

- worktree create/open/remove
- agent launch
- git stage/unstage/commit/push
- orchestration dispatch/ask/worker_done
- remote connect
- bot workflow
- plugin activate

Acceptance: all current sidebar operations move to Workbench without
duplicating logic.

## C04 Page persistence

Status: pending

- last page
- per-worktree page
- page layout
- page shortcuts
- page hydration

Acceptance: Code/Workbench selection survives restart and per-worktree
selection is restored.
