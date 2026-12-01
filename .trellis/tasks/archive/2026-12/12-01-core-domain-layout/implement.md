# Implementation Plan: Reorganize packages/core into Domain Subdirectories

## Ordered Checklist

1. [ ] 创建子目录并使用 `git mv` 移动 `packages/core/src/` 下 16 个文件到 `domain/`、`store/`、`sync/`、`theme/`。
2. [ ] 更新移动后文件之间的内部相对 import 路径（保留 `.ts` 或无扩展名与仓库现有风格一致）。
3. [ ] 更新 `packages/core/src/index.ts` 的全部 export 路径，核对导出符号集合与改造前完全一致。
4. [ ] 检查 `packages/core/package.json` 的 `exports` 与 `tsconfig` 配置无失效路径。
5. [ ] 运行全端类型检查、单测与构建验证。

## Validation Commands

```bash
npx tsc --noEmit -p packages/core/tsconfig.json
npx tsc --noEmit
npm test
npm run build
npm run mobile:typecheck
npm run agent:typecheck
npm run agent:test
npm run agent:build
```

## Rollback Points

- 独立提交，若出现 Metro / Vite / esbuild 路径解析问题可直接回退本子任务提交。
