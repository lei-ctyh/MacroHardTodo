import type { LanguageSetting, Locale } from "./types";

let systemLocaleOverride: string | null = null;
let activeLocale: Locale | null = null;

export function isValidLanguageSetting(value: unknown): value is LanguageSetting {
  return value === "system" || value === "en" || value === "zh-CN";
}

export function normalizeLocaleTag(raw?: string | null): Locale {
  if (!raw) return "en";
  const cleaned = raw.trim();
  if (!cleaned) return "en";
  return /^zh(?:\b|[-_.])/i.test(cleaned) ? "zh-CN" : "en";
}

export function detectRuntimeLocale(): string {
  if (systemLocaleOverride) return systemLocaleOverride;
  try {
    if (typeof navigator !== "undefined") {
      const firstLang = Array.isArray(navigator.languages) ? navigator.languages[0] : undefined;
      if (firstLang) return firstLang;
      if (navigator.language) return navigator.language;
    }
  } catch {
    /* ignore */
  }
  try {
    const intlLocale = Intl.DateTimeFormat().resolvedOptions().locale;
    if (intlLocale) return intlLocale;
  } catch {
    /* ignore */
  }
  return "en";
}

export function setSystemLocaleOverride(raw: string | null | undefined): void {
  systemLocaleOverride = raw?.trim() || null;
}

export function getSystemLocaleOverride(): string | null {
  return systemLocaleOverride;
}

export function resolveLocale(
  pref?: LanguageSetting | null,
  rawSystemLocale?: string | null,
): Locale {
  if (pref === "en" || pref === "zh-CN") return pref;
  return normalizeLocaleTag(rawSystemLocale ?? detectRuntimeLocale());
}

export function setActiveLocale(locale: Locale): void {
  activeLocale = locale;
}

export function getActiveLocale(): Locale {
  return activeLocale ?? resolveLocale("system");
}
