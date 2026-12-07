export const LOCKSTEP_JSON_FILES: readonly string[];

export interface ReleaseCheckResult {
  ok: boolean;
  version: string | null;
  prerelease: boolean;
  versions: Record<string, string | null>;
  changelogBody: string | null;
  errors: string[];
}

export function normalizeTagVersion(raw: string): string;
export function isValidSemver(version: string): boolean;
export function isPrereleaseVersion(raw: string): boolean;
export function parseCargoTomlVersion(tomlText: string): string | null;
export function parseCargoLockVersion(
  lockText: string,
  packageName?: string,
): string | null;
export function parseMobileAppConfigVersion(tsText: string): string | null;
export function extractChangelogSection(
  changelogText: string,
  rawVersion: string,
): string | null;
export function checkVersionConsistency(
  rootDir: string,
  expectedTag?: string,
): ReleaseCheckResult;
