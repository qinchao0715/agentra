# 000006 - Git runtime

Status: completed

Goal: add git status/diff/commit/push/conflict behavior through runtime.

## Scope

- git status porcelain v1 parser
- diff unstaged/staged
- stage/unstage
- commit
- push
- conflict paths
- preload typed API
- minimal React source control card

## Acceptance

- status branch/ahead/behind/entries
- diff includes unstaged/staged
- stage/unstage updates status
- commit/push work with remote
- conflict paths detected
- UI shows status/error
- typecheck/build pass
