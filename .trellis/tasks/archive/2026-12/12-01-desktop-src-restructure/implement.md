# Implementation Plan: Restructure apps/desktop/src to Align with Mobile Layering

## Ordered Checklist

1. [ ] 检索 `apps/desktop/src/` 与 `tests/` 中所有引用 `./lib/`、`../lib/`、`apps/desktop/src/lib/`、`useAvatar` 及组件相对路径的地方（含 `vi.mock(...)`）。
2. [ ] 使用 `git mv` 将 `lib/*` 与 `components/useAvatar.ts` 迁入 `adapter/`、`hooks/`、`sync/`、`theme/`、`utils/`。
3. [ ] 使用 `git mv` 将 `components/*.tsx` 迁入 `components/{layout,task,dialogs,settings,ui}`。
4. [ ] 批量更新 `App.tsx`、各组件、`store/useStore.ts`、各适配模块及 `tests/` 中的相对 import 与 `vi.mock` 路径。
5. [ ] 确认 `apps/desktop/src/lib/` 已移除，无残余旧路径引用。
6. [ ] 执行 typecheck、单元测试与 Vite 生产构建验证。

## Validation Commands

```bash
npx tsc --noEmit
npx tsc --noEmit -p apps/desktop/tsconfig.json
npm test
npm run build
```

## Rollback Points

- 独立提交；纯文件移动与相对路径替换，出现异常可直接 `git revert`。
