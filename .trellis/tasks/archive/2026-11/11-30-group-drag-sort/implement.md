# Implement: Group drag sorting on desktop and mobile

> Start only after `python ./.trellis/scripts/task.py start 11-30-group-drag-sort`.

## Step 1 — Core

- [ ] Add `moveGroupId(orderedIds, activeId, overId)` to `packages/core/src/views.ts` (array-move semantics, `null` for invalid/no-op).
- [ ] Add `reorderGroups(orderedIds)` to the store interface and implementation (`packages/core/src/store.ts`), assigning sequential orders with `touch`.
- [ ] Extend `tests/groups.test.ts` with move up/down/no-op/invalid cases and an order-assignment test.

Validation: `npx vitest run tests/groups.test.ts`.

## Step 2 — Desktop

- [ ] Wrap groups in a `SortableContext` (`group:<id>` items) in `Sidebar.tsx`.
- [ ] Add a sortable group wrapper using `useSortable`; apply transform/transition to the whole section; pass listeners to the header only.
- [ ] Remove `useDroppable` from `GroupRow.tsx`; stop pointer-down propagation on caret/rename/menu.
- [ ] Branch `onDragEnd`: active `group:*` → `moveGroupId` + `reorderGroups`; otherwise keep `moveList`.
- [ ] Add CSS for dragging opacity / grab cursor / target highlight.

Validation: desktop `npx tsc --noEmit`; manual drag QA.

## Step 3 — Mobile

- [ ] Add `GroupIcon` (react-native-svg, same geometry as desktop) and replace `Folder` in `GroupHeaderRow`.
- [ ] Add `onReorderGroups` prop; implement long-press Pan on the group header with target highlight and dragged-row opacity.
- [ ] Wire `moveGroupId` + `reorderGroups` in `app/index.tsx`.
- [ ] Ensure tap-to-toggle and `⋯` menu still work; list drag unaffected.

Validation: `npm --prefix apps/mobile run typecheck`.

## Gate — visual/interaction QA

- [ ] Desktop: drag a group above/below another; children follow; list drag still works; reload persists.
- [ ] Mobile: long-press group, target highlight, release reorders; child lists stay; collapse/menu still work.
- [ ] Icon matches desktop.

## Step 4 — Validation & wrap-up

- [ ] `npx vitest run`, desktop `tsc --noEmit` + `npm run build`, mobile `typecheck`.
- [ ] Update `.trellis/spec/frontend/state-management.md` (or component guidelines) with the group order contract and drag behavior.
- [ ] Commit feature + spec separately, run `/trellis:finish-work`.

## Rollback

- Revert the feature commit; `TaskGroup.order` values remain valid and `activeGroups` still sorts by them.
