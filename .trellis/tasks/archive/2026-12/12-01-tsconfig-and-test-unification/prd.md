# Unify tsconfig Base, Test Layout, and Trellis Specs

## Goal

抽离 Monorepo 共享 `tsconfig.base.json` 解除根配置对桌面端的耦合，按所属包统一测试目录与 Vitest 3.2 `test.projects` 编排，并将 `.trellis/spec/` 文档同步至最新仓库结构。

## Dependencies

- 依赖前 3 个子任务（`12-01-repo-hygiene-and-assets`、`12-01-core-domain-layout`、`12-01-desktop-src-restructure`）全部完成后执行。

## Requirements

1. **TypeScript 基线配置抽离**：
   - 新增根 `tsconfig.base.json`，集中定义跨包通用编译选项（`target`、`module`、`moduleResolution`、`allowImportingTsExtensions`、`resolveJsonModule`、`isolatedModules`、`noEmit`、`strict`、`skipLibCheck`、`noFallthroughCasesInSwitch` 等）。
   - `packages/core/tsconfig.json`、`apps/desktop/tsconfig.json`、`apps/agent-bridge/tsconfig.json` 与根 `tsconfig.json` 继承 `tsconfig.base.json`，仅覆盖各自所需 `lib`、`jsx`、`types`、`paths`、`include`。
   - 根 `tsconfig.json` 作为聚合类型检查入口（或配合明确脚本）不再强行把桌面端专属配置硬编码为全仓基线，同时保持 CI 中 `npx tsc --noEmit` 与各包独立 `tsc --noEmit` 全部通过。
   - `apps/mobile/tsconfig.json` 保持继承 `expo/tsconfig.base`（遵守 Expo 约定）。
2. **测试目录归属规范化与统一编排**：
   - 统一各包测试目录命名为复数 `tests/`：
     - `packages/core/tests/`：迁入 11 个纯 core 单元测试（`core-adapter`, `default-list`, `emoji`, `grouping`, `groups`, `i18n`, `merge`, `notifications`, `recurrence`, `sort`, `sync-url`）。
     - `apps/desktop/tests/`：迁入 3 个桌面 store 测试（`collapsed-sections`, `delete-list`, `settings-preferences`），更新对 `../src/store/useStore` 等相对引用。
     - `apps/agent-bridge/tests/`：将 `apps/agent-bridge/test/` 重命名为 `apps/agent-bridge/tests/`，同步更新 `apps/agent-bridge/vitest.config.ts` 与 `apps/agent-bridge/tsconfig.json`。
     - 根 `tests/`：保留跨包资产管道测试 `tests/backgrounds.test.ts`（并可补充桌面端 `dist/` 不含移动端背景的静态守卫测试或保持聚焦资产验证）。
   - 升级根 `vitest.config.ts`，使用 Vitest 3.2 `test.projects` 统一编排 `core`、`desktop`、`agent-bridge`、`assets` 全部测试项目，使根 `npm test` 一条命令跑完所有单测，且 `npm run agent:test` 仍可独立运行。
3. **同步更新 `.trellis/spec/` 文档**：
   - 更新 `.trellis/spec/frontend/directory-structure.md`（完整反映 `packages/core` 五子域、`packages/assets/backgrounds/{desktop,mobile,exports}`、`apps/desktop/src` 新分层、`apps/mobile`、`apps/agent-bridge` 与各包 `tests/`）。
   - 更新 `.trellis/spec/frontend/backgrounds.md`（更新桌面端 SVG 路径 `backgrounds/desktop/<id>.svg` 与 Vite 白名单插件机制）。
   - 更新 `.trellis/spec/frontend/index.md`（修复旧路径 `src/lib/model.ts` 等过期引用，补充新目录约定）。

## Out of Scope

- 不更改测试用例业务逻辑或删减既有断言。
- 不把 `apps/mobile` 引入 Vitest（移动端无 Vitest 依赖，仍通过 `mobile:typecheck` 验证）。

## Acceptance Criteria

- [ ] 根 `tsconfig.base.json` 存在，`packages/core`、`apps/desktop`、`apps/agent-bridge`、`tsconfig.json` 均继承它且各自 `tsc --noEmit` 全部通过。
- [ ] 测试目录全部按所属包归位并统一命名为 `tests/`（`packages/core/tests/`、`apps/desktop/tests/`、`apps/agent-bridge/tests/`、根 `tests/`）。
- [ ] 根 `npm test` 通过 Vitest `test.projects` 一次性执行全部 23 个测试文件（11 core + 3 desktop + 8 agent-bridge + 1 assets）且全绿；`npm run agent:test` 独立运行全绿。
- [ ] `.trellis/spec/frontend/{index,directory-structure,backgrounds}.md` 中不再存在过期路径或与代码不符的描述。
- [ ] 全仓最终回归命令全部通过（见父任务 `implement.md`）。
