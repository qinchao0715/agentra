# 000002 - Worktree runtime

Status: completed

Goal: add project/worktree runtime model, worktree list/create/open, and
per-worktree active state.

## Scope

- shared WorktreeInfo contract
- git worktree list porcelain parser
- git worktree add new branch
- runtime worktree list/create/open
- preload typed API
- minimal React worktree panel

## Acceptance

- current unborn repo list returns current worktree
- temporary committed repo can create a worktree
- created worktree is listed
- open worktree sets workspace root
- old direct IPC channels remain absent
- typecheck/build pass
