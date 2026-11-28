import { createTodoStore } from "@macrohard-todo/core";
import { tauriAdapter } from "../lib/tauriAdapter";

export {
  normalizeDb,
  type ConfirmRequest,
  type DialogKind,
  type StoreState,
  type SyncStatus,
} from "@macrohard-todo/core";

export const useStore = createTodoStore(tauriAdapter);
