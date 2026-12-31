# 000004 - Agent runtime

Status: completed

Goal: add agent launch/status/unread pipeline and provider adapters.

## Scope

- Claude/Codex provider union
- launch command in current terminal
- agent session map
- status working/done/waiting/unknown
- unread for done/waiting
- status polling UI
- mark read

## Acceptance

- Claude/Codex launch writes command to current terminal
- status result exists
- terminal output updates status
- done/waiting sets unread
- mark read clears unread
- UI shows status/error
- typecheck/build pass
