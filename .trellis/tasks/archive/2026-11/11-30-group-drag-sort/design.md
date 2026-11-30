# Design: Group drag sorting on desktop and mobile

## Core

`packages/core/src/views.ts`

```ts
export function moveGroupId(
  orderedIds: string[],
  activeId: string,
  overId: string,
): string[] | null
```

- Returns `null` when either id is missing or they are equal.
- Removes `activeId`, inserts it at the index of `overId` (array-move semantics).

`packages/core/src/store.ts`

- Add `reorderGroups: (orderedIds: string[]) => void` to the store interface.
- Implementation mirrors `reorganizeLists`:

```ts
reorderGroups: (orderedIds) => {
  const orderMap = new Map(orderedIds.map((id, index) => [id, index]));
  commit((db) => ({
    ...db,
    groups: db.groups.map((g) =>
      orderMap.has(g.id)
        ? { ...g, order: orderMap.get(g.id)!, ...touch(db.deviceId) }
        : g,
    ),
  }));
},
```

- Unknown ids are ignored; groups not listed keep their existing order.
- `activeGroups()` already sorts by `order` (tie-break `id`), and `merge.ts` sorts groups by `order`, so no other changes are needed.

## Desktop — `apps/desktop/src/components`

`Sidebar.tsx`

- Keep one `DndContext`. Wrap the group list in a `SortableContext` with `items={groups.map((g) => \`group:${g.id}\`)}` and `verticalListSortingStrategy`.
- In `onDragStart`, record whether the active id starts with `group:` (state `draggingGroup`).
- In `onDragOver`, keep existing list/group highlight behavior.
- In `onDragEnd`:
  - If `activeId` starts with `group:`:
    - resolve `overGroupId` with `groupKeyFor(overId)` (lists map to their parent group; `UNGROUPED_KEY` means no-op),
    - compute `next = moveGroupId(groups.map((g) => g.id), activeGroupId, overGroupId)`,
    - call `reorderGroups(next)`.
  - Otherwise keep the existing `moveList` path.

`GroupRow.tsx`

- Remove `useDroppable({ id: \`group:${id}\` })` (a sortable item is already a droppable with that id).
- Add a wrapper `SortableGroupSection` (new component or inside Sidebar) using `useSortable({ id: \`group:${group.id}\`, data: { type: "group" } })`:
  - apply `transform`/`transition` to the whole section so children move with it,
  - set `opacity` while dragging,
  - pass `attributes` + `listeners` to `GroupRow` and spread them on the `.group-row` header only (not on the children).
- In `GroupRow`, stop pointer-down propagation on the caret button, rename input, and menu trigger so they do not start a drag.
- Keep the existing `group-drop-target` highlight for list drags.

CSS (`styles.css`)

- Add `.group-section.is-dragging { opacity: 0.55; }` and a `cursor: grab` on the header.
- Reuse the accent border/background for the group drag target.

## Mobile — `apps/mobile`

`src/components/GroupIcon.tsx` (new)

```tsx
import Svg, { Path, Rect } from "react-native-svg";
// viewBox 0 0 24 24, stroke currentColor equivalent via `color` prop
// <Rect x="3" y="4" width="18" height="16" rx="2" />
// <Path d="M8 9v6" />
```

- Same geometry as the desktop `GroupIcon` (`strokeWidth` 1.8, round caps/joins).

`src/components/DraggableListSection.tsx`

- Replace `Folder` with `GroupIcon` in `GroupHeaderRow` and keep the right-side `⋯` + chevron aligned with list counts.
- Add props `onReorderGroups: (activeId: string, overId: string) => void`.
- Group gesture:
  - Wrap the group header in a `GestureDetector` with `Gesture.Pan().activateAfterLongPress(220)`.
  - On start: mark the active group, disable list drag.
  - On update: compute the target group index from `translationY / ROW_HEIGHT` over the flat row list; when it changes, `scheduleOnRN(setGroupDragOverId, id)`.
  - On end: if target differs, call `onReorderGroups(activeId, overId)`; clear state.
  - During a list drag, ignore group pan; during a group drag, list pan is not started because the gesture lives on the header, not the list rows.
- Visual: while group-dragging, the dragged row gets reduced opacity and the target group row gets the accent border/background.

`app/index.tsx`

- Import `moveGroupId` from core and add a handler:

```ts
const handleReorderGroups = (activeId: string, overId: string) => {
  const next = moveGroupId(groups.map((g) => g.id), activeId, overId);
  if (next) reorderGroups(next);
};
```

- Pass it to `DraggableListSection`.

## Interaction risks

- **Nested dnd-kit sortables on desktop**: collision detection can return child list ids while dragging a group. `groupKeyFor` maps them to the parent group, so the reorder target is still correct. Dragging a group over its own children resolves to itself → no-op.
- **Mobile gesture conflict**: the header has a Pressable (toggle) and the `⋯` button; a 220 ms long-press threshold prevents accidental drags, and taps still pass through. The `⋯` press handler keeps `stopPropagation`.
- **Sync**: `reorderGroups` touches `updatedAt` so LWW merge keeps the new order. Sequential `order` values avoid ties.

## Tests

- Core: `tests/groups.test.ts` (or a new case) for `moveGroupId` (up, down, no-op, invalid ids) and `reorderGroups` order assignment.
- Typecheck/build: desktop `tsc --noEmit`, `npm run build`; mobile `npm --prefix apps/mobile run typecheck`.
- Manual: desktop drag above/below with children; mobile long-press drag; verify persistence after reload.

## Rollback

- Revert the feature commits; group order semantics are unchanged, so no data migration or repair is needed.
