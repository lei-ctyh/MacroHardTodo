# Implementation Plan: In-App AI Agent Integration Guide UI

## Ordered Checklist

1. [ ] 在 `packages/core/src/sync/agentBridgeGuide.ts` 实现 `getAgentBridgeReadiness`、`buildAgentMcpSnippet`、`buildAgentEnvSnippet`、`AGENT_BRIDGE_DOCS_URL`，经 `packages/core/src/index.ts` 导出。
2. [ ] 在 `packages/core/src/store/store.ts` 扩展 `DialogKind` 增加 `"agent"`。
3. [ ] 在 `packages/core/src/i18n/zh-CN.ts` 与 `packages/core/src/i18n/en.ts` 补齐所有 `agentGuide.*` 双语文案。
4. [ ] 在 `packages/core/tests/agent-bridge-guide.test.ts` 编写单元测试并验证通过。
5. [ ] 桌面端实现：
   - `apps/desktop/src/components/ui/icons.tsx` 导出 `Bot as BotIcon`。
   - 新增 `apps/desktop/src/components/dialogs/AgentBridgeDialog.tsx` 并在 `apps/desktop/src/App.tsx` 挂载。
   - 更新 `apps/desktop/src/components/settings/SettingsPage.tsx`「同步与数据」新增入口行。
   - 在 `apps/desktop/src/styles.css` 添加纯 design token 代码卡片样式（验证浅色/深色模式）。
6. [ ] 移动端实现：
   - 新增 `apps/mobile/app/settings/agent-bridge.tsx` 并在 `apps/mobile/app/settings/_layout.tsx` 注册。
   - 更新 `apps/mobile/app/settings/index.tsx`「同步与数据」新增入口行。
7. [ ] 更新 `README.md` 与 `README.zh-CN.md` 补充 AI Agent 桥接介绍与文档链接。
8. [ ] 执行全量检查（单测、全端 typecheck、桌面构建、必要时浏览器视觉抽检浅色/深色弹窗效果）。

## Validation Commands

```bash
npm test
npx tsc --noEmit -p packages/core/tsconfig.json
npx tsc --noEmit
npx tsc --noEmit -p apps/desktop/tsconfig.json
npm run mobile:typecheck
npm run agent:typecheck
npm run build
```

## Rollback Points

- 独立任务提交，涉及核心纯函数、i18n、桌面/移动端 UI 与 README，不涉及数据存储结构，可安全回滚。
