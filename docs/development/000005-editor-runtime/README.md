# 000005 - Editor runtime

Status: completed

Goal: move editor/file/tab state through runtime RPC and add unified tab model.

## Scope

- EditorFileResult contract
- editor.openFile/saveFile runtime
- preload typed editor API
- App open/save through runtime
- Tab id/kind unified shape

## Acceptance

- open file returns path/name/content
- save file writes content
- App open/save uses runtime
- Tab has id/kind
- typecheck/build pass
