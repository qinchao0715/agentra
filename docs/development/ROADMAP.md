# Dear Electron Orca-inspired roadmap

This roadmap starts from the current `dear-electron` project and evolves toward
the Orca architecture described in the earlier analysis.

## Ordering

| Sequence | Module | Depends on | First deliverable |
|---|---|---|---|
| `000001` | Minimal Runtime/RPC boundary | none | existing ping/file behavior through one typed runtime request |
| `000002` | Worktree runtime | `000001` | project/worktree list/create/open |
| `000003` | Terminal runtime | `000001` | create/attach/write/resize/close terminal |
| `000004` | Agent runtime | `000003` | launch agent, status, unread |
| `000005` | Editor runtime | `000001` | file/tab state through runtime, unified tab model |
| `000006` | Git runtime | `000002` | status/diff/commit/push/conflict |
| `000007` | Orchestration runtime | `000002`, `000004` | task/dispatch/heartbeat/inbox/ask/worker_done |
| `000008` | Remote runtime | `000001` | orcad/WebSocket/SSH/WSL/relay |
| `000009` | Mobile companion | `000008` | Expo pairing and runtime RPC |
| `000010` | Bots/external conversations | `000008` | Slack/Linear/GitHub bot workflow |

## 000001 - Runtime/RPC

Current first feature.

- shared typed contract
- `OrcaRuntimeService`
- one `runtime:request` IPC channel
- existing `window.api` compatibility
- existing workspace path security

## 000002 - Worktree runtime

First worktree slice:

- project/worktree model
- `git worktree list`
- `git worktree add`
- active worktree
- per-worktree state map
- worktree card

Do not add setup scripts, branch reuse, PR metadata or stale-base protection
until the basic create/list/open flow works.

## 000003 - Terminal runtime

First terminal slice:

- xterm.js
- node-pty or existing Electron child process
- create/attach/write/resize/close
- one terminal per worktree
- terminal tab
- scrollback

Do not add detached daemon or Rust PTY host until basic terminal works.

## 000004 - Agent runtime

First agent slice:

- launch Claude/Codex command in terminal
- status working/done/waiting
- unread
- provider adapter boundary

Do not add hooks or all providers until one provider works end-to-end.

## 000005 - Editor runtime

First editor slice:

- file open/save through runtime
- editor tab
- active tab
- dirty state
- unified tab model
- preview tab

Do not add diff/conflict/markdown/image preview until basic edit/save works.

## 000006 - Git runtime

First git slice:

- status
- diff
- stage/unstage
- commit
- push
- conflict detection

Do not add PR merge, checks or advanced conflict resolution until basic
status/diff/commit works.

## 000007 - Orchestration runtime

First orchestration slice:

- task
- dispatch
- worker
- heartbeat
- inbox/check
- ask
- worker_done
- report

Do not add DAG, stale-base guard, keepalive, decision gate or retries until
one task can dispatch to one worker and return a report.

## 000008 - Remote runtime

First remote slice:

- orcad headless runtime
- WebSocket RPC
- direct desktop to orcad
- SSH/WSL connection
- relay later

Do not add mobile or cloud VM until direct WebSocket to orcad works.

## 000009 - Mobile companion

First mobile slice:

- Expo app
- pairing
- runtime WebSocket
- terminal view
- worktree list
- chat/agent reply

Do not add source-control parity, PR checks or artifact viewing until pairing
and terminal/chat work.

## 000010 - Bots/external conversations

First bot slice:

- external conversation model
- Slack or GitHub connector
- project mapping
- worktree create
- agent launch
- reply
- PR link

Do not add Slack + Linear + GitHub together. Start with one connector.
