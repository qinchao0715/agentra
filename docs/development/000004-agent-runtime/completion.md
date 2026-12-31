# 000004 completion

Status: completed

## Completed behavior

- Claude/Codex provider union
- launch command written to current terminal
- agent session map
- status working/done/waiting/unknown
- done/waiting unread
- mark read
- React Agent panel/status polling
- terminal id callback from xterm panel

## Verification

- `npm run build` - passed
- direct runtime Claude launch - passed
- output `ready` updated status done/unread true
- mark read updated unread false
- static search confirmed one runtime request channel

## Known gaps

- no real provider hooks
- no permission protocol
- no all-provider adapter
- no per-worktree terminal mapping
- no terminal tabs
- no GUI automated test
