# 实施

验证磁贴注册、保存一次、取消和原生构建。

## 2026-12-31 验证

- Expo 预构建、Gradle assembleDebug、注册幂等测试和全量 verify 通过。
- MuMu 1 Android 15 隔离包无桌面小组件。通过系统 cmd statusbar 添加并点击磁贴，前台为 TodoV6QuickAddActivity。输入后点击背景取消无待处理文件。再次进入保存写入一条默认清单待办，打开主应用后共 5001 条，其中 5000 条已完成，新增标题仅出现一次，待处理队列为空。
- 未覆盖 Android 13 及以下、锁屏和厂商控制中心手工编辑。
