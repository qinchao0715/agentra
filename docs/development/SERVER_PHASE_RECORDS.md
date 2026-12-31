# Server phase records

This record plans the server side that desktop, mobile and bots share.

## S01 orcad headless runtime

Status: pending

- Electron-free runtime
- project/workspace/worktree/terminal/agent
- shared runtime parts
- headless startup
- runtime persistence

Acceptance: `orcad` runs the same runtime logic as desktop main without
Electron.

## S02 RPC contract

Status: pending

- typed RPC method catalog
- request/result/error envelope
- version compatibility
- caller access policy
- phone/CLI/desktop access

Acceptance: desktop, CLI, mobile and remote clients use one versioned RPC
contract.

## S03 WebSocket and relay

Status: pending

- direct LAN WebSocket
- outbound relay WebSocket
- pairing
- frame forwarding
- reconnect/keepalive
- admission counter

Acceptance: mobile/desktop reconnect to a host through direct LAN or relay.

## S04 SSH and WSL

Status: pending

- SSH host runtime
- named pipe / Unix socket
- WSL distro runtime
- WSL tunnel
- guest scripts

Acceptance: desktop connects to orcad on SSH host or WSL distro.

## S05 Cloud VM

Status: pending

- per-workspace VM
- VM recipe
- provision/start/stop
- workspace snapshot
- reconnect

Acceptance: worktree can run on a cloud VM and reconnect after laptop sleep.

## S06 Mobile pairing

Status: pending

- pairing token
- device token
- Keychain
- deep link
- account switcher
- push notification

Acceptance: mobile pairs securely and reconnects without re-entering token.

## S07 Bot server

Status: pending

- GitHub/Slack/Linear webhook
- signature validation
- external conversation mapping
- project mapping
- worktree/agent/PR automation
- needs-you state

Acceptance: external issue/request creates worktree, launches agent, returns
tested PR and replies to source.

## S08 Cloud relay/push/database

Status: pending

- relay ingress/edge/fence
- push gateway
- PostgreSQL schema
- connector contract
- cloud database
- telemetry

Acceptance: relay/push/database services support mobile and remote runtime
without a desktop host.

## S09 Auth/security

Status: pending

- auth
- device authorization
- secret storage
- webhook signature
- RPC caller policy
- path authorization
- audit log

Acceptance: server endpoints and RPC methods reject unauthorized callers and
secrets are never logged.

## S10 Plugin server

Status: pending

- plugin manifest
- plugin entry
- plugin activate
- command/view/status contributions
- plugin permission boundary
- plugin update/install

Acceptance: plugins can contribute commands/views/status without direct
uncontrolled access to Electron main or server.
