import { en } from "./en";
import { getActiveLocale } from "./locale";
import type { Locale, TranslateParams } from "./types";
import { zhCN, type MessageDictionary, type MessageKey } from "./zh-CN";

export type { LanguageSetting, Locale, TranslateParams } from "./types";
export type { MessageDictionary, MessageKey } from "./zh-CN";
export {
  detectRuntimeLocale,
  getActiveLocale,
  getSystemLocaleOverride,
  isValidLanguageSetting,
  normalizeLocaleTag,
  resolveLocale,
  setActiveLocale,
  setSystemLocaleOverride,
} from "./locale";

export const MESSAGES: Record<Locale, MessageDictionary> = {
  en,
  "zh-CN": zhCN,
};

export function t(
  key: MessageKey,
  params?: TranslateParams,
  locale?: Locale,
): string {
  const active = locale ?? getActiveLocale();
  const dict = MESSAGES[active] ?? en;
  let text = dict[key] ?? en[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
  }
  return text;
}
