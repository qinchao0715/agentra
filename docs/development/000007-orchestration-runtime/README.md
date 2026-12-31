# 000007 - Orchestration runtime

Status: completed

Goal: add task/dispatch/heartbeat/inbox/ask/worker_done/report flow.

## Scope

- SQLite persistence
- task create/list/update
- dispatch create
- heartbeat
- inbox
- ask decision gate
- worker_done
- report

## Acceptance

- task persists in SQLite
- dispatch updates task status
- heartbeat updates dispatch
- ask appears in inbox
- worker_done completes task
- report returns task/dispatch/messages
- typecheck/build pass
