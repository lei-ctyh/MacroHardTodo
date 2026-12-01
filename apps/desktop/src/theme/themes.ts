import {
  resolveThemeBackgroundWith,
  type ListTheme,
} from "@macrohard-todo/core";
import { api } from "../adapter/api";

export {
  MYDAY_THEME_KEY,
  THEME_PRESETS,
  myDayTheme,
  parseGradientStops,
  presetUrl,
  resolveThemeBackgroundWith,
  smartTheme,
  smartThemeKey,
  themeAccent,
  themeFallback,
  type ThemePreset,
} from "@macrohard-todo/core";

export function resolveThemeBackground(
  theme: ListTheme | undefined,
  ensure: (relPath: string) => Promise<boolean>,
): Promise<string | undefined> {
  return resolveThemeBackgroundWith(theme, ensure, (relPath) =>
    api.attachmentRead(relPath),
  );
}
