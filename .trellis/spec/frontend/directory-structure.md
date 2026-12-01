# Directory Structure

> How code is organized across the MacroHard Todo monorepo (shared core + Tauri desktop + Expo mobile).

---

## Directory Layout

```text
MacroHardTodo/
├── packages/
│   ├── core/                       @macrohard-todo/core — 100% pure TypeScript shared domain kernel
│   │   └── src/
│   │       ├── adapter.ts          PlatformAdapter & SyncTransport interfaces
│   │       ├── cryptoSpec.ts       MHT1 E2EE framing + Argon2id parameter constants
│   │       ├── model.ts            DB/Task/TaskList/TaskGroup/Step/Theme types + factories
│   │       ├── merge.ts            per-entity LWW merge, tombstones, dedupe (lists, groups, tasks)
│   │       ├── recurrence.ts       next-occurrence rules (with anchor day/month), catch-up, buildNextTask
│   │       ├── views.ts            smart views, per-view sorting, counts, suggestions, sections, grouping
│   │       ├── dates.ts            date formatting helpers (dueLabel, dueDateLabel, dayLabel, reminderLabel)
│   │       ├── emoji.ts            leading-emoji grapheme splitting for custom list names
│   │       ├── themes.ts           preset backgrounds, accent/gradient parsing, theme image resolution
│   │       ├── graphImport.ts      Microsoft Graph mapping + idempotent import
│   │       ├── syncClient.ts       WebDAV sync orchestration (merge + upload via SyncTransport)
│   │       ├── store.ts            createTodoStore(adapter) Zustand factory + normalizeDb
│   │       ├── widgetSnapshot.ts   compact My Day snapshot generator for mobile home-screen widgets
│   │       ├── search.ts
│   │       └── index.ts            barrel export
│   └── assets/                     Shared logo.png and 14 CC0 backgrounds/ (used by Vite publicDir & Metro watchFolders)
├── apps/
│   ├── desktop/                    @macrohard-todo/desktop — Tauri v2 + React 18 + Vite (in root npm workspaces)
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── App.tsx             app shell, theme/reminder/sync effects, dialog switching
│   │   │   ├── main.tsx            React root
│   │   │   ├── styles.css          single stylesheet + design tokens
│   │   │   ├── components/         desktop UI components (PascalCase .tsx)
│   │   │   ├── lib/                desktop-only adapters & wrappers:
│   │   │   │   ├── api.ts          typed wrappers around Tauri invoke commands
│   │   │   │   ├── tauriAdapter.ts PlatformAdapter implementation for Tauri desktop
│   │   │   │   ├── sound.ts        Web Audio API completion chime
│   │   │   │   ├── syncClient.ts   desktop wrapper binding doSyncWith to tauriAdapter
│   │   │   │   └── themes.ts       desktop wrapper binding resolveThemeBackgroundWith to api
│   │   │   └── store/
│   │   │       └── useStore.ts     createTodoStore(tauriAdapter)
│   │   └── src-tauri/
│   │       ├── src/{lib,storage,sync,graph,secret,crypto}.rs
│   │       ├── capabilities/default.json
│   │       └── tauri.conf.json
│   └── mobile/                     @macrohard-todo/mobile — Expo SDK 58 + React 19 (standalone node_modules)
│       ├── app.config.ts           Android + iOS bundle IDs, scheme, App Group entitlements
│       ├── metro.config.js         watches packages/{core,assets}; blockLists repo root node_modules
│       ├── app/                    Expo Router screens (index, list/[id], task/[id], search, settings, sync)
│       └── src/
│           ├── adapter/            mobileAdapter.ts (expo-file-system/legacy, SecureStore, Haptics), mobileWebdav.ts, mobileCrypto.ts
│           ├── components/         SwipeableTaskCard.tsx, MoveToListSheet.tsx
│           ├── store/              useMobileStore.ts (createTodoStore(mobileAdapter))
│           └── theme/              colors.ts
├── tests/                          Vitest specs for packages/core and store mutations
├── scripts/                        bump-version.mjs, gen-backgrounds.mjs, gen-mobile-icons.mjs
└── .trellis/                       Trellis workflow, spec, tasks
```

---

## Module Organization & Dependency Isolation

- **Workspace boundary (CRITICAL)**: Root `package.json` workspaces ONLY includes `["packages/*", "apps/desktop"]` (React 18.3.1). `apps/mobile` manages its own `node_modules` and `package-lock.json` (Expo SDK 58 + React 19.3.0) and links `@macrohard-todo/core` via `"file:../../packages/core"`. Never hoist `apps/mobile` into root workspaces — it would cause React 18/19 and Metro/expo-router hoisting conflicts and bloat desktop CI.
- **Metro isolation**: `apps/mobile/metro.config.js` watches `packages/core` and `packages/assets` and uses `resolver.blockList` to exclude repo-root `node_modules` (do not use `disableHierarchicalLookup = true`, which breaks nested `@expo/metro-runtime` lookup inside `expo-router`).
- **Expo SDK 58 conventions**: Do not add a redundant `babel.config.js` referencing `babel-preset-expo` (Expo 58 bundles it inside `expo/node_modules` and auto-loads it). Use `expo-file-system/legacy` for `documentDirectory` / `readAsStringAsync` APIs.
- **Domain types & pure logic**: Live only in `packages/core/src/`. No React, no Tauri `invoke`, no `window`/`localStorage` access. Both desktop and mobile import directly from `@macrohard-todo/core`.
- **Platform adapters**: All platform I/O (disk, secrets, WebDAV, crypto, sound/haptics, widget snapshot persistence) flows through `PlatformAdapter` (`apps/desktop/src/lib/tauriAdapter.ts` vs `apps/mobile/src/adapter/mobileAdapter.ts`).
- **Desktop Tauri commands**: Declared in `apps/desktop/src-tauri/src/*.rs`, wrapped once in `apps/desktop/src/lib/api.ts`. Components call `api` or `useStore`, never `invoke` directly.

---

## Naming Conventions

- Components: `PascalCase.tsx`, named export (`export function TaskRow`); only `App` and Expo Router route screens use default exports.
- Core & lib modules: `camelCase.ts`, named exports.
- Stores: `useStore` (desktop), `useMobileStore` (mobile), both created by `createTodoStore(adapter)`.
- Desktop CSS: kebab-case classes in `apps/desktop/src/styles.css`.
- Data IDs: `uid("task"|"list"|"step"|"dev")` from `@macrohard-todo/core`.
