import { createTodoStore } from "@macrohard-todo/core";
import { mobileAdapter } from "../adapter/mobileAdapter";

export const useMobileStore = createTodoStore(mobileAdapter);
