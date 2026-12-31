import {
  type Attachment,
  type DB,
  type Step,
  type Task,
  type TaskGroup,
  type TaskList,
} from "../domain/model";
import { normalizeRecurrenceLimits } from "../domain/recurrence";
import { isUntouchedOccurrence } from "../domain/completion";

interface Entity {
  id: string;
  order?: number;
  updatedAt: number;
  updatedBy?: string;
  deletedAt?: number;
}

const TOMBSTONE_TTL = 60 * 86400000; // 60 天

function pickNewer<T extends Entity>(a: T, b: T): T {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  const ua = a.updatedBy ?? "";
  const ub = b.updatedBy ?? "";
  if (ua !== ub) return ua > ub ? a : b;
  return a;
}

function mergeEntities<T extends Entity>(a: T[], b: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of a) map.set(item.id, item);
  for (const item of b) {
    const existing = map.get(item.id);
    map.set(item.id, existing ? pickNewer(existing, item) : item);
  }
  return [...map.values()];
}

function sortByOrder<T extends Entity>(items: T[]): T[] {
  return [...items].sort((x, y) => {
    const ox = x.order ?? 0;
    const oy = y.order ?? 0;
    if (ox !== oy) return ox - oy;
    return x.id < y.id ? -1 : x.id > y.id ? 1 : 0;
  });
}

function mergeSteps(local: Step[], remote: Step[]): Step[] {
  if (!local.length && !remote.length) return [];
  return mergeEntities(local, remote).sort((a, b) => a.order - b.order);
}

function mergeAttachments(local: Attachment[], remote: Attachment[]): Attachment[] {
  if (!local.length && !remote.length) return [];
  return mergeEntities(local, remote).sort((a, b) => a.id.localeCompare(b.id));
}

/** Counts task-level decisions before occurrence deduplication and tombstone expiry.
 * Equal versions and child-only changes are not task-level conflicts. */
export function createMergeStats() {
  return { remoteAdded: 0, remoteUpdated: 0, remoteDeleted: 0, localKept: 0, versionTies: 0 };
}

type MergeStats = ReturnType<typeof createMergeStats>;

function reuseUnchanged<T>(previous: T[] | undefined, next: T[]): T[] {
  return previous && previous.length === next.length &&
    next.every((item, index) => item === previous[index]) ? previous : next;
}

function mergeTasks(local: Task[], remote: Task[], stats?: MergeStats): Task[] {
  const map = new Map<string, Task>();
  for (const t of local) map.set(t.id, t);
  for (const remoteTask of remote) {
    const localTask = map.get(remoteTask.id);
    if (!localTask) {
      if (stats && !remoteTask.deletedAt) stats.remoteAdded++;
      map.set(remoteTask.id, remoteTask);
      continue;
    }
    // Automatic retraction may only remove an untouched successor, even when
    // another device edited it offline before the retraction timestamp.
    const newer = pickNewer(localTask, remoteTask);
    const other = newer === localTask ? remoteTask : localTask;
    const base = newer.recurrenceRetracted && newer.deletedAt && !other.deletedAt &&
      other.previousOccurrenceId && !isUntouchedOccurrence(other) ? other : newer;
    if (stats) {
      const tied = localTask.updatedAt === remoteTask.updatedAt;
      const differentWriter = (localTask.updatedBy ?? "") !== (remoteTask.updatedBy ?? "");
      if (tied && differentWriter) stats.versionTies++;
      if (base === remoteTask) {
        if (base.deletedAt && !localTask.deletedAt) stats.remoteDeleted++;
        else if (!base.deletedAt) stats.remoteUpdated++;
      } else if (!tied || differentWriter) {
        stats.localKept++;
      }
    }
    // Resolve child edits even when the parent version is unchanged.
    const steps = reuseUnchanged(base.steps, mergeSteps(localTask.steps ?? [], remoteTask.steps ?? []));
    const attachments = reuseUnchanged(base.attachments,
      mergeAttachments(localTask.attachments ?? [], remoteTask.attachments ?? []));
    if (steps !== base.steps || attachments !== base.attachments) {
      map.set(remoteTask.id, { ...base, steps, attachments });
    } else if (base !== localTask) {
      map.set(remoteTask.id, base);
    }
  }
  return Array.from(map.values(), (task) => {
    const recurrence = normalizeRecurrenceLimits(task.recurrence);
    return recurrence === task.recurrence ? task : { ...task, recurrence };
  });
}

// Completing the same task offline on different days can yield different due
// dates. Discard redundant generated copies, never independent edits.
function dedupeSuccessors(tasks: Task[]): Task[] {
  const byParent = new Map<string, Task>();
  for (const task of tasks) {
    const parent = task.previousOccurrenceId;
    if (!parent || task.deletedAt) continue;
    const existing = byParent.get(parent);
    if (!existing || !isUntouchedOccurrence(task)) {
      byParent.set(parent, task);
    } else if (isUntouchedOccurrence(existing)) {
      const winner = existing.updatedAt === task.updatedAt && existing.updatedBy === task.updatedBy
        ? (existing.id > task.id ? existing : task)
        : pickNewer(existing, task);
      byParent.set(parent, winner);
    }
  }
  return tasks.filter(task => !task.previousOccurrenceId || task.deletedAt ||
    byParent.get(task.previousOccurrenceId) === task || !isUntouchedOccurrence(task));
}

/** 两台设备都生成了同一重复实例时，只保留一份 */
function dedupeOccurrences(tasks: Task[]): Task[] {
  const byKey = new Map<string, Task>();
  const result: Task[] = [];
  for (const task of tasks) {
    if (!task.occurrenceKey) {
      result.push(task);
      continue;
    }
    const existing = byKey.get(task.occurrenceKey);
    if (!existing) {
      byKey.set(task.occurrenceKey, task);
      result.push(task);
    } else {
      const winner = pickNewer(existing, task);
      byKey.set(task.occurrenceKey, winner);
      const idx = result.indexOf(existing);
      if (idx >= 0) result[idx] = winner;
    }
  }
  return result;
}

function purgeTombstones<T extends Entity>(items: T[], now: number): T[] {
  return items.filter((it) => !it.deletedAt || now - it.deletedAt < TOMBSTONE_TTL);
}

function mergeShared(local: DB["shared"], remote: DB["shared"]): DB["shared"] {
  const out: DB["shared"] = { ...local };
  for (const [key, rv] of Object.entries(remote ?? {})) {
    const lv = out[key];
    if (!lv) {
      out[key] = rv;
      continue;
    }
    if (rv.updatedAt > lv.updatedAt) out[key] = rv;
    else if (rv.updatedAt === lv.updatedAt && (rv.updatedBy ?? "") > (lv.updatedBy ?? ""))
      out[key] = rv;
  }
  return out;
}

export interface MergeOutcome {
  db: DB;
  changed: boolean;
}

/** 合并本地与远端文档；本地设置（窗口/界面）不被覆盖 */
export function mergeDB(local: DB, remote: DB): MergeOutcome {
  const merged = mergeData(local, remote);
  return { db: merged, changed: fingerprint(merged) !== fingerprint(local) };
}

/** Merge without computing a local change flag when the caller only needs the data. */
export function mergeData(local: DB, remote: DB, stats?: MergeStats): DB {
  const now = Date.now();
  const lists: TaskList[] = sortByOrder(
    purgeTombstones(mergeEntities(local.lists ?? [], remote.lists ?? []), now),
  );
  const groups: TaskGroup[] = sortByOrder(
    purgeTombstones(mergeEntities(local.groups ?? [], remote.groups ?? []), now),
  );
  const tasks = sortByOrder(
    purgeTombstones(dedupeOccurrences(dedupeSuccessors(mergeTasks(local.tasks ?? [], remote.tasks ?? [], stats))), now),
  );
  const shared = mergeShared(local.shared ?? {}, remote.shared ?? {});

  return {
    schemaVersion: 1,
    deviceId: local.deviceId,
    lists: reuseUnchanged(local.lists, lists),
    groups: reuseUnchanged(local.groups, groups),
    tasks: reuseUnchanged(local.tasks, tasks),
    shared,
    settings: local.settings,
  };
}

/** 用于判断同步是否有实际变化的稳定指纹 */
export function fingerprint(db: DB): string {
  return JSON.stringify({
    lists: [...db.lists].sort((a, b) => a.id.localeCompare(b.id)),
    groups: [...(db.groups ?? [])].sort((a, b) => a.id.localeCompare(b.id)),
    tasks: [...db.tasks]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map(canonicalTask),
    shared: db.shared,
  });
}

// JSON omits undefined attachments. Both collections need a fixed position
// so round-tripped tasks cannot trigger alternating PUTs.
function canonicalTask({ steps, attachments, ...task }: Task) {
  return {
    ...task,
    steps: [...steps].sort((x, y) => x.id.localeCompare(y.id)),
    attachments: [...(attachments ?? [])].sort((x, y) => x.id.localeCompare(y.id)),
  };
}

/** Compare one task at a time, avoiding two full copies of a large task history. */
export async function matchesRemote(merged: DB, remote: DB): Promise<boolean> {
  if (merged.tasks.length !== remote.tasks.length ||
      fingerprint({ ...merged, tasks: [] }) !== fingerprint({ ...remote, tasks: [] })) return false;

  const byId = new Map<string, Task>();
  for (const task of remote.tasks) byId.set(task.id, task);
  for (let i = 0; i < merged.tasks.length; i++) {
    // Let queued touches run even when the entire history compares equal.
    if (i && i % 256 === 0) await new Promise(resolve => setTimeout(resolve, 0));
    const task = merged.tasks[i];
    const other = byId.get(task.id);
    if (!other) return false;
    if (task !== other && JSON.stringify(canonicalTask(task)) !== JSON.stringify(canonicalTask(other))) {
      return false;
    }
  }
  return true;
}
