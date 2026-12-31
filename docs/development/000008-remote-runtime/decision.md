# 000008 decisions

Status: current

## D-001: Generic JSON-RPC

Decision: first remote request uses JSON-RPC 2.0 `{id,method,params}`.

Reason: orcad RPC can evolve without changing the transport. The first
transport proves connection/request/error/disconnect.

## D-002: Direct WebSocket

Decision: first remote connection is direct WebSocket.

Reason: SSH, WSL tunnel, relay and cloud VM are separate transport adapters.
