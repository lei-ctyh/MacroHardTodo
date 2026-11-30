# PRD: Group drag sorting on desktop and mobile

## Goal

Let users reorder task groups by dragging, on both desktop and mobile. A group moves together with its child lists. Group order is already persisted (`TaskGroup.order`) and synced; this task adds the missing reorder entry points and interaction.

## Requirements

1. **Core ordering contract**
   - Add a pure helper `moveGroupId(orderedIds, activeId, overId): string[] | null` returning the new group order.
   - Add a store action `reorderGroups(orderedIds: string[])` that assigns sequential `order` values and touches `updatedAt`/`updatedBy` so the change wins LWW merge.
   - No schema change or migration.

2. **Desktop (dnd-kit)**
   - Make each group section sortable; dragging the group header moves the whole block (header + child lists).
   - Existing list drag (within/between groups) must keep working.
   - Group caret, inline rename, and context menu must not start a drag.
   - Show a clear drop target/active state; persist on drop.

3. **Mobile (long-press drag)**
   - Long-press a group header to start dragging; highlight the group it will swap with; release to reorder.
   - Child lists and the list-drag behavior stay unchanged.
   - The group row icon must match the desktop `GroupIcon` (rounded rectangle + left vertical line), rendered with `react-native-svg`.
   - Keep the recently aligned right-side controls (`⋯` + collapse chevron).

4. **Consistency**
   - Order semantics identical on both platforms (move active group to the target group's index).
   - Preserve collapsed state and child membership after reordering.
   - No new explanatory hint text.

## Acceptance Criteria

- [ ] Desktop: drag a group above/below another; its child lists move with it; release persists order; reload keeps the new order.
- [ ] Desktop: list drag into/out of groups and within a group still works.
- [ ] Mobile: long-press a group header, highlight follows the target, release reorders; child lists stay in the group.
- [ ] Mobile: normal tap still toggles collapse; `⋯` still opens the group menu; list drag unaffected.
- [ ] Mobile group icon visually matches the desktop `GroupIcon`.
- [ ] `npx vitest run`, desktop `tsc --noEmit`, desktop build, and mobile `typecheck` pass.
- [ ] Group order survives a simulated sync merge (updatedAt wins).

## Constraints

- No nested groups, no drag between different parents (there are none).
- Do not change group/list membership semantics.
- Keep the settings/theme UI free of explanatory footnote hints.

## Out of scope

- Group sorting in the "move to group" submenu.
- Keyboard-only reordering beyond existing dnd-kit sensors.
