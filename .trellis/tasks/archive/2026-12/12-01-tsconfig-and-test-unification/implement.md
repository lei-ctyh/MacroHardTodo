# Implementation Plan: Unify tsconfig Base, Test Layout, and Trellis Specs

## Ordered Checklist

1. [ ] 新增根 `tsconfig.base.json`，并重构根 `tsconfig.json`、`packages/core/tsconfig.json`、`apps/desktop/tsconfig.json`、`apps/agent-bridge/tsconfig.json` 继承之。
2. [ ] 使用 `git mv` 将 11 个 core 单测迁入 `packages/core/tests/`，将 3 个 desktop store 单测迁入 `apps/desktop/tests/` 并修正其相对路径；保留 `tests/backgrounds.test.ts` 在根 `tests/`。
3. [ ] 使用 `git mv` 将 `apps/agent-bridge/test/` 重命名为 `apps/agent-bridge/tests/`，更新 `apps/agent-bridge/vitest.config.ts` 与 `apps/agent-bridge/tsconfig.json`。
4. [ ] 更新根 `vitest.config.ts` 配置 Vitest 3.2 `test.projects` 编排全部 4 个测试项目。
5. [ ] 更新 `.trellis/spec/frontend/directory-structure.md`、`.trellis/spec/frontend/backgrounds.md`、`.trellis/spec/frontend/index.md`（以及若 `.github/workflows/ci.yml` 需补充 core 独立 `tsc` 检查则一并更新）。
6. [ ] 运行全仓最终验证命令，确认 4 个测试项目、全部端 typecheck、桌面/agent 构建及 Rust check 全绿。

## Validation Commands

```bash
npm test
npm run agent:test
npx tsc --noEmit
npx tsc --noEmit -p packages/core/tsconfig.json
npx tsc --noEmit -p apps/desktop/tsconfig.json
npm run agent:typecheck
npm run mobile:typecheck
npm run build
npm run agent:build
cargo check --manifest-path apps/desktop/src-tauri/Cargo.toml
```

## Rollback Points

- 独立提交；配置与测试迁移出现问题可直接 `git revert` 本子任务提交。
