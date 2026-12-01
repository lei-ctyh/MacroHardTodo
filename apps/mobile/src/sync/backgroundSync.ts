import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { useMobileStore } from "../store/useMobileStore";

export const BACKGROUND_SYNC_TASK = "macrohard-todo-background-sync";

/**
 * 系统后台任务：加载本地库后执行一次 WebDAV 同步。
 * 没有配置 WebDAV 或前台正在同步时直接跳过，避免报错与并发。
 */
TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
  try {
    const store = useMobileStore.getState();
    if (!store.ready) await store.init();

    const state = useMobileStore.getState();
    const { webdavUrl, webdavUser } = state.db.settings;
    if (!webdavUrl || !webdavUser || state.sync.running) {
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    await state.syncNow();
    return useMobileStore.getState().sync.error
      ? BackgroundTask.BackgroundTaskResult.Failed
      : BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** 按是否配置 WebDAV 注册/注销后台同步任务（幂等，失败静默）。 */
export async function syncBackgroundRegistration(
  hasWebdav: boolean,
): Promise<void> {
  try {
    const registered =
      await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK);
    if (hasWebdav && !registered) {
      await BackgroundTask.registerTaskAsync(BACKGROUND_SYNC_TASK, {
        minimumInterval: 15,
      });
    } else if (!hasWebdav && registered) {
      await BackgroundTask.unregisterTaskAsync(BACKGROUND_SYNC_TASK);
    }
  } catch {
    // 部分平台/构建不支持后台任务；前台同步仍然可用。
  }
}

/** 开发调试：请求系统立即跑一次后台任务，并返回注册/可用状态。 */
export async function triggerBackgroundSyncForTesting(): Promise<{
  ok: boolean;
  detail: string;
}> {
  try {
    const status = await BackgroundTask.getStatusAsync();
    const registered =
      await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK);
    const triggered =
      await BackgroundTask.triggerTaskWorkerForTestingAsync();
    const statusLabel =
      status === BackgroundTask.BackgroundTaskStatus.Available
        ? "available"
        : "restricted";
    return {
      ok: triggered,
      detail: `status=${statusLabel}, registered=${registered}`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (__DEV__) {
      console.warn("[background-sync] trigger failed:", message);
    }
    return { ok: false, detail: message };
  }
}
