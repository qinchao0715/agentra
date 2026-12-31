# 000004 decisions

Status: current

## D-001: One terminal per agent

Decision: first agent launch uses the current xterm terminal.

Reason: this proves runtime launch/status/unread without adding terminal tabs,
per-worktree terminal mapping or detached sessions.

## D-002: Heuristic status

Decision: first status uses terminal output keywords.

Reason: provider hooks are separate. Claude/Codex real status protocols should
be added later through provider adapters.
