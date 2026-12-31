# 000005 decisions

Status: current

## D-001: Editor methods wrap workspace file methods

Decision: editor.openFile/saveFile call existing workspace read/write methods.

Reason: workspace path security remains one boundary. Editor methods add
editor-specific result/name behavior without duplicating file authorization.

## D-002: Tab id/kind shape

Decision: first unified Tab shape has `id` and `kind: 'editor'`.

Reason: future diff/conflict/preview kinds can use the same tab model without
changing current path-based active state.
