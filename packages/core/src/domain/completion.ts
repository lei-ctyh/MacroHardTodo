import { dateToISO } from "./dates";
import type { Task } from "./model";
import { buildNextTask, nextDateForTask } from "./recurrence";

/** Legacy occurrences have no provenance, so never automatically retract them. */
export function isUntouchedOccurrence(task: Task): boolean {
  return Boolean(
    task.previousOccurrenceId && task.occurrenceKey && !task.completed && !task.deletedAt &&
    task.createdAt === task.updatedAt &&
    task.steps.every(s => !s.completed && !s.deletedAt && s.updatedAt <= task.createdAt) &&
    (task.attachments ?? []).every(a => a.updatedAt <= task.createdAt),
  );
}

/** Apply both halves of a completion in a single database mutation. */
export function changeTaskCompletion(
  tasks: Task[], task: Task, completed: boolean, actor: string, now: number,
) {
  const updated: Task = {
    ...task,
    completed,
    completedAt: completed ? (task.completedAt ?? now) : undefined,
    updatedAt: Math.max(now, task.updatedAt + 1),
    updatedBy: actor,
  };
  let created: Task | undefined;
  let retracted: Task | undefined;
  let retained: Task | undefined;
  if (completed !== task.completed && task.recurrence) {
    const date = nextDateForTask(task, dateToISO(new Date(task.completedAt ?? now)));
    const series = task.seriesId ?? task.id;
    const key = date && `${series}:${date}`;
    const nextIndex = (task.recurrence.occurrenceIndex ?? 1) + 1;
    const successor = tasks.find(t => !t.deletedAt && t.id !== task.id && (
      t.previousOccurrenceId === task.id ||
      (key && t.occurrenceKey === key) ||
      (!t.previousOccurrenceId && t.seriesId === series && t.recurrence?.occurrenceIndex === nextIndex)
    ));
    if (completed && date && !successor) {
      const next = buildNextTask(actor, task, date);
      // All generated steps belong to the same initial revision.
      created = {
        ...next,
        previousOccurrenceId: task.id,
        steps: next.steps.map(step => ({ ...step, updatedAt: next.createdAt })),
      };
    } else if (!completed && successor && !successor.completed) {
      if (successor.previousOccurrenceId === task.id && isUntouchedOccurrence(successor)) {
        retracted = {
          ...successor,
          occurrenceKey: undefined,
          recurrenceRetracted: true,
          deletedAt: now,
          updatedAt: Math.max(now, successor.updatedAt + 1),
          updatedBy: actor,
        };
      } else {
        retained = successor;
      }
    }
  }
  const result = tasks.map(t => {
    if (t.id === updated.id) return updated;
    if (retracted && t.id === retracted.id) return retracted;
    return t;
  });
  if (created) result.push(created);
  return { tasks: result, updated, created, retracted, retained };
}
