# 000006 review

Status: completed

Review after implementation:

- [x] status parser branch/ahead/behind
- [x] diff unstaged/staged
- [x] stage/unstage
- [x] commit/push
- [x] conflict paths
- [x] UI errors visible
- [x] no direct git subprocess in renderer
- [x] typecheck/build pass

## Findings

### R-001: Porcelain v1

Status parser uses porcelain v1. Rename/copy and porcelain v2 fields are deferred.

### R-002: Conflict review

Conflict paths are detected, but conflict resolution UI is deferred.
