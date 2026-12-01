# Restructure apps/desktop/src to Align with Mobile Layering

## Goal

重整 `apps/desktop/src/` 的目录分层使其与 `apps/mobile/src/` 语义对齐：消除大杂烩 `lib/`、将分散的 hook 收归 `hooks/`，并将 `components/` 下平铺的 20 个文件按职责清晰分组。

## Dependencies

- 建议在 `12-01-repo-hygiene-and-assets` 与 `12-01-core-domain-layout` 完成后执行。

## Requirements

1. **拆分非组件模块（移除大杂烩 `lib/`，对齐 `apps/mobile/src/`）**：
   - `adapter/`：`api.ts`、`tauriAdapter.ts`
   - `hooks/`：`useAvatar.ts`（原 `components/useAvatar.ts`）、`useI18n.ts`（原 `lib/useI18n.ts`）
   - `sync/`：`syncClient.ts`
   - `theme/`：`themes.ts`
   - `utils/`：`sound.ts`
   - `store/`：保持 `useStore.ts`
2. **语义化分组 `components/`（将原 19 个 TSX 组件按职责归类）**：
   - `components/layout/`：`Sidebar.tsx`, `MainPane.tsx`, `GroupRow.tsx`, `SectionHeader.tsx`, `ViewMenu.tsx`, `SuggestionPanel.tsx`
   - `components/task/`：`TaskRow.tsx`, `TaskDetail.tsx`, `QuickAdd.tsx`, `TaskContextMenu.tsx`
   - `components/dialogs/`：`Modal.tsx`, `ConfirmDialog.tsx`, `RepeatDialog.tsx`, `SyncDialog.tsx`, `MigrationWizard.tsx`
   - `components/settings/`：`SettingsPage.tsx`
   - `components/ui/`：`DateTimePicker.tsx`, `ToggleSwitch.tsx`, `icons.tsx`
3. 使用 `git mv` 迁移全部文件并更新 `apps/desktop/src/` 及 `tests/`（若测试直接引用 `apps/desktop/src/lib/*` 的 mock 路径）中的全部 import / `vi.mock` 路径。

## Out of Scope

- 不重构任何组件内部实现、props 接口、CSS 类名或 UI 交互行为。
- 不改动 `apps/mobile/src/` 或 `apps/desktop/src-tauri/` Rust 代码。

## Acceptance Criteria

- [ ] `apps/desktop/src/lib/` 已清空并移除，`apps/desktop/src/` 具备 `adapter/`、`hooks/`、`sync/`、`theme/`、`utils/`、`store/`、`components/{layout,task,dialogs,settings,ui}` 清晰分层。
- [ ] `apps/desktop/src/components/` 根目录下不再残留平铺 `.tsx` 或 `.ts` hook 文件。
- [ ] `npx tsc --noEmit`、`npx tsc --noEmit -p apps/desktop/tsconfig.json`、`npm test`、`npm run build` 全部通过。
