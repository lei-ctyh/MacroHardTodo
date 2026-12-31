# 设计

通过 Expo 配置插件幂等注册 TileService，要求 BIND_QUICK_SETTINGS_TILE。Android 14 及以上使用不可变 PendingIntent，较早版本使用 Intent。复用私有 TodoV6QuickAddActivity 及现有操作队列，不添加独立存储或悬浮窗权限。
