# 000001 decisions

Status: current

## D-001: Keep window.api compatibility

Decision: preserve existing `window.api` method signatures for this first
feature.

Reason: existing App behavior should remain unchanged while the runtime
boundary is introduced. A compatibility bridge reduces migration risk.

## D-002: One IPC channel

Decision: use one `runtime:request` IPC channel with method and params.

Reason: future worktree, terminal, agent, git and orchestration methods can
share one typed transport. Direct per-feature IPC channels would recreate the
current coupling.

## D-003: Shared contract

Decision: put method names, params and results in `src/shared/rpc-contract.ts`.

Reason: main and preload must agree on method types. The shared contract also
becomes the first step toward CLI/mobile/remote clients.

## D-004: Accept generic dispatch assertions for 000001

Decision: keep the generic switch and contained type assertions for this first
runtime feature.

Reason: the method map is small and the feature goal is to establish a stable
transport boundary. A typed handler map should be considered when the method
count grows, because assertion surface becomes a maintenance risk.
