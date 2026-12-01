import { createTodoStore } from "@macrohard-todo/core";
import { tauriAdapter } from "../adapter/tauriAdapter";

export {
  normalizeDb,
  type ConfirmRequest,
  type DialogKind,
  type StoreState,
  type SyncStatus,
} from "@macrohard-todo/core";

export const useStore = createTodoStore(tauriAdapter);
