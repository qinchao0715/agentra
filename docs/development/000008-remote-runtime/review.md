# 000008 review

Status: completed

Review after implementation:

- [x] connect/open status
- [x] request id/result/error
- [x] disconnect
- [x] no direct WebSocket in renderer
- [x] typed preload API
- [x] typecheck/build pass
- [x] React remote panel

## Findings

### R-001: Direct WebSocket only

SSH, WSL tunnel, relay and cloud VM are deferred.

### R-002: Generic JSON-RPC

The remote protocol uses generic JSON-RPC. orcad-specific envelope/contract
mapping is deferred.
