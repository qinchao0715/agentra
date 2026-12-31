# 000004 review

Status: completed

Review after implementation:

- [x] provider union only claude/codex
- [x] launch rejects missing terminal
- [x] command writes to current terminal
- [x] status missing agent throws
- [x] output updates status
- [x] done/waiting sets unread
- [x] mark read clears unread
- [x] UI polling shows status/error
- [x] typecheck/build pass

## Findings

### R-001: Heuristic status

Status is keyword-based. Real Claude/Codex hooks/status protocols are deferred.

### R-002: One current terminal

Launch uses current terminal id. Per-worktree terminal mapping and terminal tabs
are deferred.
