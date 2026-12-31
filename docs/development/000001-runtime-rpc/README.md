# 000001 - Minimal Runtime/RPC boundary

Status: completed

## Goal

Create the first stable runtime boundary so renderer code does not call
direct Electron IPC channels. Existing behavior remains compatible through
`window.api`.

## Scope

- shared typed runtime contract
- `OrcaRuntimeService`
- single `runtime:request` IPC channel
- preload runtime request bridge
- migrate ping, openDirectory, listDirectory, readFile, writeFile
- preserve workspace path security check
- preserve existing `window.api` method signatures

## Acceptance

- renderer continues to use existing `window.api` methods
- preload does not invoke old direct channels
- main dispatches only through `runtime:request`
- unknown runtime method throws
- workspace paths outside the open workspace are rejected
- `npm run typecheck` passes
- `npm run build` passes

## Implementation plan

1. add shared RPC contract
2. add runtime service
3. replace direct main IPC handlers with runtime dispatch
4. replace preload direct invoke calls with runtime request
5. verify existing behavior
6. write decision/review/completion/change records
