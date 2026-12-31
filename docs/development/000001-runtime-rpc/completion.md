# 000001 completion

Status: completed

## Completed behavior

- shared typed runtime contract in `src/shared/rpc-contract.ts`
- `OrcaRuntimeService` owns ping/workspace behavior
- main registers only `runtime:request`
- preload exposes existing `window.api` methods through runtime request
- existing App renderer code remains unchanged
- old direct ping/dialog/fs IPC channels are absent
- workspace path security check remains inside runtime service

## Verification

- `npm run typecheck` - passed
- `npm run build` - passed
- static search for old direct channels - no matches
- static search for preload `ipcRenderer.invoke` - only `runtime:request`
- static search for main `ipcMain.handle` - only `runtime:request`

## Known gaps

- no automated runtime unit test
- no GUI behavior verification for ping/open/list/read/write
- generic dispatch still uses type assertions
- no CLI/mobile/remote runtime client yet
