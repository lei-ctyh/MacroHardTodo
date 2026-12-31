import { Alert, Linking, Notifications, Platform } from "./native";
import {
  computeAppBadgeCount,
  createLogger,
  formatLogError,
  isReminderNotificationId,
  resolveLocale,
  selectPendingReminders,
  t,
  todayISO,
  type DB,
  type Locale,
  type MessageKey,
} from "@macrohard-todo/core";

const notifyLog = createLogger("mobile.notifications");

export const REMINDER_CHANNEL_ID = "reminders";

export type NotificationPermissionState = "granted" | "denied" | "undetermined";

let handlerConfigured = false;
let channelLocale: Locale | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let syncChain: Promise<void> = Promise.resolve();
let latestPendingDb: DB | null = null;
let latestPendingPrompt = false;
let autoPromptedInSession = false;
let exactAlarmWarned = false;
let badgeUnavailable = false;
let alarmQueryUnavailable = false;
let lastPermission: string | undefined;
let lastBlocked: string | undefined;
let lastFailure = "";

interface NotificationSyncInputKey {
  today: string;
  tasks: DB["tasks"];
  lists: DB["lists"];
  language: DB["settings"]["language"];
  reminderEnabled: DB["settings"]["reminderEnabled"];
  appBadgeMode: DB["settings"]["appBadgeMode"];
  showDueTodayInMyDay: DB["settings"]["showDueTodayInMyDay"];
  showOverdueInMyDay: DB["settings"]["showOverdueInMyDay"];
}

let lastReconciledInputs: NotificationSyncInputKey | null = null;

function notificationSyncInputKey(db: DB, today = todayISO()): NotificationSyncInputKey {
  return {
    today,
    tasks: db.tasks,
    lists: db.lists,
    language: db.settings.language,
    reminderEnabled: db.settings.reminderEnabled,
    appBadgeMode: db.settings.appBadgeMode,
    showDueTodayInMyDay: db.settings.showDueTodayInMyDay,
    showOverdueInMyDay: db.settings.showOverdueInMyDay,
  };
}

function sameNotificationInputs(
  prev: NotificationSyncInputKey | null,
  next: NotificationSyncInputKey,
): boolean {
  return (
    prev !== null &&
    prev.today === next.today &&
    prev.tasks === next.tasks &&
    prev.lists === next.lists &&
    prev.language === next.language &&
    prev.reminderEnabled === next.reminderEnabled &&
    prev.appBadgeMode === next.appBadgeMode &&
    prev.showDueTodayInMyDay === next.showDueTodayInMyDay &&
    prev.showOverdueInMyDay === next.showOverdueInMyDay
  );
}

function recordPermission(stage: "query" | "request", state: NotificationPermissionState, issue?: { error: unknown }) {
  const mode = issue ? "unavailable" : state;
  if (stage === "request" || mode !== lastPermission) {
    if (issue) {
      notifyLog.warn("Notification permission check failed", { stage, error: formatLogError(issue.error) });
    } else {
      notifyLog.info("Notification permission result", { stage, mode });
    }
  }
  lastPermission = mode;
  return state;
}

export interface SyncNotificationOptions {
  /** 在前台且存在待触发提醒、权限仍未询问时主动弹出一次系统授权 */
  promptIfUndetermined?: boolean;
}

/** 配置前台通知展示行为（角标由 computeAppBadgeCount 统一管理，避免重复叠加） */
export function configureNotificationHandler(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch (error) {
    notifyLog.warn("Notification handler unavailable", { error: formatLogError(error) });
  }
}

function interpretPermission(
  perm: Notifications.NotificationPermissionsStatus,
): NotificationPermissionState {
  if (
    perm.granted ||
    perm.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
  ) {
    return "granted";
  }
  if (perm.status === "denied" || perm.canAskAgain === false) {
    return "denied";
  }
  return "undetermined";
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  try {
    const perm = await Notifications.getPermissionsAsync();
    return recordPermission("query", interpretPermission(perm));
  } catch (error) {
    return recordPermission("query", "denied", { error });
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  try {
    const perm = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    return recordPermission("request", interpretPermission(perm));
  } catch (error) {
    return recordPermission("request", "denied", { error });
  }
}

/** 若权限处于未询问状态则主动申请一次，返回最终授权状态 */
export async function ensureNotificationPermission(): Promise<NotificationPermissionState> {
  const current = await getNotificationPermissionState();
  if (current === "granted" || current === "denied") return current;
  return requestNotificationPermission();
}

/** 申请通知权限；若已被系统拒绝，则引导用户跳转系统设置开启 */
export async function ensureNotificationPermissionWithAlert(
  translate: (key: MessageKey) => string,
): Promise<NotificationPermissionState> {
  const state = await ensureNotificationPermission();
  if (state === "denied") {
    Alert.alert(
      translate("notifications.permissionAlertTitle"),
      translate("notifications.permissionAlertBody"),
      [
        { text: translate("common.cancel"), style: "cancel" },
        {
          text: translate("notifications.openSystemSettings"),
          onPress: () => {
            void Linking.openSettings().catch((error) => {
              notifyLog.warn("Failed to open notification settings", { error: formatLogError(error) });
            });
          },
        },
      ],
    );
  }
  return state;
}

async function ensureAndroidChannel(locale: Locale): Promise<void> {
  if (Platform.OS !== "android") return;
  if (channelLocale === locale) return;
  try {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: t("notifications.channelName", undefined, locale),
      importance: Notifications.AndroidImportance.MAX,
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
      showBadge: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
    channelLocale = locale;
  } catch (err) {
    notifyLog.warn("Failed to configure Android notification channel", {
      error: formatLogError(err),
    });
  }
}

async function reconcileOnce(
  db: DB,
  options?: SyncNotificationOptions,
): Promise<void> {
  const inputKey = notificationSyncInputKey(db);
  configureNotificationHandler();
  const locale = resolveLocale(db.settings.language);
  await ensureAndroidChannel(locale);

  // 1. 同步 App 图标角标
  const badgeCount = computeAppBadgeCount(db);
  try {
    await Notifications.setBadgeCountAsync(badgeCount);
    badgeUnavailable = false;
  } catch (error) {
    if (!badgeUnavailable) notifyLog.warn("Badge update unavailable", { error: formatLogError(error) });
    badgeUnavailable = true;
  }

  // 2. 幂等同步本地定时提醒（预留 1s 缓冲避免临界时间点报错）
  const desired = selectPendingReminders(db, {
    now: Date.now() + 1000,
    locale,
  });

  let existing: Notifications.NotificationRequest[] = [];
  try {
    existing = await Notifications.getAllScheduledNotificationsAsync();
  } catch (err) {
    notifyLog.warn("Failed to read scheduled notifications", {
      error: formatLogError(err),
    });
    return;
  }

  const managedExisting = existing.filter((req) =>
    isReminderNotificationId(req.identifier),
  );

  // Aggregate each batch, never log one entry per notification or expose its ID.
  let scheduledCount = 0;
  let canceledCount = 0;
  let failedCount = 0;
  let error: string | undefined;
  let stage: "cancel" | "schedule" | "both" | undefined;
  function failure(operation: "cancel" | "schedule", err: unknown) {
    stage = stage && stage !== operation ? "both" : operation;
    failedCount++;
    error ??= formatLogError(err);
  }
  async function cancel(id: string) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
      canceledCount++;
    } catch (err) {
      failure("cancel", err);
    }
  }
  function report() {
    const summary = { stage, count: desired.length, scheduledCount, canceledCount, failedCount };
    if (failedCount) {
      const key = JSON.stringify(summary);
      if (key !== lastFailure) notifyLog.warn("Reminder reconciliation failed", { ...summary, error });
      lastFailure = key;
    } else {
      if (scheduledCount || canceledCount || lastFailure) notifyLog.info("Reminders reconciled", summary);
      lastFailure = "";
    }
  }

  // 总开关关闭或无待触发提醒时直接清空已托管的定时通知
  if (desired.length === 0) {
    lastBlocked = undefined;
    await Promise.all(managedExisting.map((req) => cancel(req.identifier)));
    report();
    if (!failedCount) lastReconciledInputs = inputKey;
    return;
  }

  let perm = await getNotificationPermissionState();
  if (
    perm === "undetermined" &&
    options?.promptIfUndetermined &&
    !autoPromptedInSession
  ) {
    autoPromptedInSession = true;
    perm = await requestNotificationPermission();
  }
  if (perm !== "granted") {
    const mode = lastPermission ?? perm;
    const key = mode + desired.length;
    if (key !== lastBlocked) notifyLog.warn("Reminder scheduling blocked", { mode, count: desired.length });
    lastBlocked = key;
    return;
  }
  lastBlocked = undefined;

  if (Platform.OS === "android" && !exactAlarmWarned) {
    try {
      const exact = await Notifications.getExactAlarmPermissionsAsync();
      alarmQueryUnavailable = false;
      if (!exact.granted) {
        exactAlarmWarned = true;
        notifyLog.warn(
          "Android exact alarm permission not granted; reminders may be delayed by the OS",
        );
      }
    } catch (error) {
      if (!alarmQueryUnavailable) notifyLog.warn("Exact alarm permission query unavailable", { error: formatLogError(error) });
      alarmQueryUnavailable = true;
    }
  }

  const desiredById = new Map(desired.map((item) => [item.id, item]));
  const keptUnchanged = new Set<string>();

  for (const req of managedExisting) {
    const target = desiredById.get(req.identifier);
    const data = req.content.data as
      | { taskId?: unknown; reminderAt?: unknown }
      | undefined;
    const sameContent =
      target !== undefined &&
      data?.reminderAt === target.reminderAt &&
      req.content.title === target.title &&
      req.content.body === target.body;

    if (sameContent) {
      keptUnchanged.add(req.identifier);
    } else {
      await cancel(req.identifier);
    }
  }

  for (const item of desired) {
    if (keptUnchanged.has(item.id)) continue;
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: item.id,
        content: {
          title: item.title,
          body: item.body,
          sound: true,
          data: {
            taskId: item.taskId,
            reminderAt: item.reminderAt,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(item.reminderAt),
          ...(Platform.OS === "android"
            ? { channelId: REMINDER_CHANNEL_ID }
            : {}),
        },
      });
      scheduledCount++;
    } catch (err) {
      failure("schedule", err);
    }
  }
  report();
  if (!failedCount) lastReconciledInputs = inputKey;
}

/** 立即串行执行一次提醒与角标同步（保证并发调用按序落定） */
export function syncNotificationsAndBadgeNow(
  db: DB,
  options?: SyncNotificationOptions,
): Promise<void> {
  latestPendingDb = db;
  if (options?.promptIfUndetermined) {
    latestPendingPrompt = true;
  }
  syncChain = syncChain
    .then(async () => {
      const snapshot = latestPendingDb;
      const shouldPrompt = latestPendingPrompt;
      latestPendingPrompt = false;
      if (!snapshot) return;
      await reconcileOnce(snapshot, { promptIfUndetermined: shouldPrompt });
    })
    .catch((err) => {
      notifyLog.warn("Notification & badge sync failed", {
        error: formatLogError(err),
      });
    });
  return syncChain;
}

/** 防抖触发提醒与角标同步（供持久化钩子高频调用） */
export function scheduleNotificationSync(db: DB, delayMs = 250): void {
  if (
    debounceTimer === null &&
    sameNotificationInputs(lastReconciledInputs, notificationSyncInputKey(db))
  ) {
    return;
  }
  latestPendingDb = db;
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    if (latestPendingDb) {
      void syncNotificationsAndBadgeNow(latestPendingDb);
    }
  }, delayMs);
}

/** 从通知点击事件中提取 taskId */
export function extractTaskIdFromResponse(
  response: Notifications.NotificationResponse | null | undefined,
): string | null {
  const raw = response?.notification?.request?.content?.data?.taskId;
  return typeof raw === "string" && raw.trim() ? raw : null;
}

configureNotificationHandler();
