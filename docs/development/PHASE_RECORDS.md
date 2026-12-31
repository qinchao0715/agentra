# Development phase records

This file records every incomplete area from the first 000001-000010 slices.
Each phase has a stable ID and acceptance criteria.

## P01 Runtime/RPC hardening

Status: in progress

- [ ] automated runtime unit tests
- [ ] GUI behavior verification
- [ ] typed handler map instead of generic assertions
- [ ] CLI/mobile/remote runtime client parity
- [ ] runtime error envelope

Acceptance: all runtime methods have unit tests, unknown method/error behavior
is explicit, and CLI/mobile/remote use the same contract.

## P02 Worktree advanced

Status: in progress

- [ ] existing branch reuse
- [ ] branch collision local/remote
- [ ] PR-history branch collision
- [ ] stale-base guard
- [ ] setup hook/orca.yaml
- [ ] per-worktree active map
- [ ] worktree path policy
- [ ] archive/delete

Acceptance: create/reuse/branch collision/stale-base/setup flow works across
local/SSH/runtime and all worktree state is per-worktree.

## P03 Terminal advanced

Status: pending

- [ ] detached terminal daemon
- [ ] Rust PTY host
- [ ] terminal tabs per worktree
- [ ] split panes
- [ ] scrollback persistence
- [ ] process hosting/cancellation
- [ ] terminal links/OSC 8
- [ ] theme DEC 2031

Acceptance: app restart preserves terminal, worktree terminal tabs are stable,
split panes survive resize, links open editor.

## P04 Agent advanced

Status: pending

- [ ] Claude hooks
- [ ] Codex hooks
- [ ] Gemini/Cursor/OpenCode adapters
- [ ] real working/done/waiting protocol
- [ ] permission waiting
- [ ] unread pipeline
- [ ] provider catalog
- [ ] agent process lifecycle

Acceptance: each provider reports real status/permission/unread through one
adapter contract.

## P05 Editor advanced

Status: pending

- [ ] unified tab model
- [ ] Code / Workbench page separation
- [ ] diff tab
- [ ] conflict review tab
- [ ] preview tab
- [ ] markdown/mermaid/image preview
- [ ] quick open/ripgrep
- [ ] file search
- [ ] tab hydration
- [ ] split editor

Acceptance: editor/terminal/diff/conflict/preview share unified tabs and
session hydration.

Code page owns editor/terminal; Workbench page owns worktree/agent/git/
orchestration/remote/bots status.

## P06 Git advanced

Status: pending

- [ ] porcelain v2/rename/copy
- [ ] conflict resolution UI
- [ ] merge/rebase/cherry-pick
- [ ] GitHub checks/cache
- [ ] PR create/merge
- [ ] review comments
- [ ] commit/push UI
- [ ] failing checks to agent

Acceptance: status/diff/conflict/commit/push/PR/checks/review flow works
without direct renderer subprocess.

## P07 Orchestration advanced

Status: pending

- [ ] task DAG/dependencies
- [ ] long-poll keepalive
- [ ] admission counter
- [ ] stale-base guard
- [ ] decision gate reply blocking
- [ ] retry/circuit breaker
- [ ] heartbeat stale detector
- [ ] preamble/report path
- [ ] task status enum validation
- [ ] coordinator/worker lifecycle

Acceptance: one coordinator dispatches a DAG to workers, receives heartbeat,
ask/worker_done/report, and handles stale/retry.

## P08 Remote advanced

Status: pending

- [ ] orcad headless runtime
- [ ] server phase S01-S09
- [ ] SSH transport
- [ ] WSL tunnel
- [ ] relay
- [ ] cloud VM
- [ ] reconnect/keepalive
- [ ] remote RPC contract
- [ ] mobile direct LAN

Acceptance: desktop/CLI/mobile connect to orcad through direct/SSH/WSL/relay
and keep sessions alive.

Server-side planning is in [SERVER_PHASE_RECORDS.md](./SERVER_PHASE_RECORDS.md).

## P09 Mobile advanced

Status: pending

- [ ] pairing token/device token
- [ ] deep link
- [ ] Keychain
- [ ] relay
- [ ] terminal text/copy/paste
- [ ] terminal keyboard/zoom
- [ ] source control parity
- [ ] files tree/image
- [ ] PR/checks/artifacts
- [ ] Android/iOS build

Acceptance: mobile pairs, reconnects, controls terminal/chat/source-control/PR
and survives app restart.

## P10 Bots advanced

Status: pending

- [ ] GitHub webhook signature
- [ ] Slack connector
- [ ] Linear connector
- [ ] external conversation mapping
- [ ] worktree create
- [ ] agent launch
- [ ] PR/CI/review
- [ ] reply automation
- [ ] needs-you state

Acceptance: Slack/Linear/GitHub bot receives issue/request, creates worktree,
launches agent, returns tested PR and replies.

## P11 Full Orca parity

Status: pending

- [ ] all provider catalog
- [ ] all native helpers
- [ ] cloud relay/push/database
- [ ] full desktop UI parity
- [ ] full mobile parity
- [ ] full bot automation
- [ ] full release/build packaging
- [ ] full test suite
- [ ] plugin mechanism
- [ ] plugin manifest/entry/context
- [ ] plugin activate/list/contributions
- [ ] plugin sandbox/security
- [ ] plugin manifest/context/contributions
- [ ] plugin security boundary

Acceptance: the project reaches the behavior and architecture described by the
current Orca repository, with traceable phase records.
