import type { DB } from "@macrohard-todo/core";

export interface WidgetSnapshotInputKey {
  today: string;
  tasks: DB["tasks"];
  lists: DB["lists"];
  language: DB["settings"]["language"];
  weekStartsOn: DB["settings"]["weekStartsOn"];
  sortBy: DB["settings"]["sortBy"];
  showDueTodayInMyDay: DB["settings"]["showDueTodayInMyDay"];
  showOverdueInMyDay: DB["settings"]["showOverdueInMyDay"];
  eventsEnabled: DB["settings"]["eventsEnabled"];
}

export function widgetSnapshotInputKey(db: DB, today: string): WidgetSnapshotInputKey {
  return {
    today,
    tasks: db.tasks,
    lists: db.lists,
    language: db.settings.language,
    weekStartsOn: db.settings.weekStartsOn,
    sortBy: db.settings.sortBy,
    showDueTodayInMyDay: db.settings.showDueTodayInMyDay,
    showOverdueInMyDay: db.settings.showOverdueInMyDay,
    eventsEnabled: db.settings.eventsEnabled,
  };
}

export function sameWidgetSnapshotInputs(
  prev: WidgetSnapshotInputKey | null,
  next: WidgetSnapshotInputKey,
): boolean {
  return (
    prev !== null &&
    prev.today === next.today &&
    prev.tasks === next.tasks &&
    prev.lists === next.lists &&
    prev.language === next.language &&
    prev.weekStartsOn === next.weekStartsOn &&
    prev.sortBy === next.sortBy &&
    prev.showDueTodayInMyDay === next.showDueTodayInMyDay &&
    prev.showOverdueInMyDay === next.showOverdueInMyDay &&
    prev.eventsEnabled === next.eventsEnabled
  );
}

// Keep only one list view in memory. Each async write also yields to UI events.
export async function writeWidgetSnapshot<T>(
  header: object,
  options: readonly T[],
  buildView: (option: T) => object,
  write: (chunk: string, append: boolean) => Promise<void>,
  publish: () => Promise<void>,
  isCurrent: () => boolean,
): Promise<void> {
  const prefix = JSON.stringify(header).slice(0, -1);
  await write(`${prefix}${prefix === "{" ? "" : ","}"listViews":[`, false);
  for (const [index, option] of options.entries()) {
    if (!isCurrent()) return;
    const json = JSON.stringify(buildView(option));
    await write(index === 0 ? json : `,${json}`, true);
  }
  if (!isCurrent()) return;
  await write("]}", true);
  if (isCurrent()) await publish();
}
