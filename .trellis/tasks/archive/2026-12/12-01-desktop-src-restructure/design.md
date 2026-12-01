# Technical Design: Restructure apps/desktop/src to Align with Mobile Layering

## Target Layout (Desktop vs Mobile Symmetry)

```text
apps/desktop/src/
├── App.tsx
├── main.tsx
├── styles.css
├── vite-env.d.ts
├── adapter/
│   ├── api.ts
│   └── tauriAdapter.ts
├── hooks/
│   ├── useAvatar.ts
│   └── useI18n.ts
├── store/
│   └── useStore.ts
├── sync/
│   └── syncClient.ts
├── theme/
│   └── themes.ts
├── utils/
│   └── sound.ts
└── components/
    ├── layout/
    │   ├── GroupRow.tsx
    │   ├── MainPane.tsx
    │   ├── SectionHeader.tsx
    │   ├── Sidebar.tsx
    │   ├── SuggestionPanel.tsx
    │   └── ViewMenu.tsx
    ├── task/
    │   ├── QuickAdd.tsx
    │   ├── TaskContextMenu.tsx
    │   ├── TaskDetail.tsx
    │   └── TaskRow.tsx
    ├── dialogs/
    │   ├── ConfirmDialog.tsx
    │   ├── MigrationWizard.tsx
    │   ├── Modal.tsx
    │   ├── RepeatDialog.tsx
    │   └── SyncDialog.tsx
    ├── settings/
    │   └── SettingsPage.tsx
    └── ui/
        ├── DateTimePicker.tsx
        ├── ToggleSwitch.tsx
        └── icons.tsx
```

## Key Implementation Notes

- **Vitest Mock 路径同步**：`tests/collapsed-sections.test.ts`、`tests/delete-list.test.ts`、`tests/settings-preferences.test.ts` 可能通过 `vi.mock("../apps/desktop/src/lib/tauriAdapter")` 或 `api` 来 mock 桌面适配层，迁移时必须全面检索 `lib/` 路径引用（包含字符串形式的 `vi.mock` 参数）一并更新为 `adapter/`。
- **CSS 与资产零影响**：`styles.css` 仍在 `apps/desktop/src/styles.css`，所有组件中 `/logo.png` 与样式类名保持不变。
- **命名约定保持不变**：所有组件继续保持 `PascalCase.tsx` + named export，不添加多余的 barrel `index.ts` 以免影响 Vite tree-shaking 与循环引用排查。
