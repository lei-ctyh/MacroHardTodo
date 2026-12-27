export interface Run { run: string; attempt: string; runId: string; commit: string }
export interface Build extends Run { version: string; size: number; sha256: string; date: string }
export interface Asset { name: string; size: number; state: string; browser_download_url: string; digest?: string }
export interface Release { tag_name: string; draft: boolean; prerelease: boolean; assets?: Asset[] }
export interface Versioned extends Release { version: string }
export type Groups = Record<"source" | "beta", Versioned[]>;
export const site: string, github: string, manifest: string, ipaName: string;
export function buildPath(version: string): string;
export function digest(data: Buffer | string): string;
export function checkBytes(file: { size: number; digest?: string }, bytes: Buffer, sha256: string): void;
export function checksum(text: string, name: string): string;
export function releaseAssets(release: Versioned): {ipa: Asset; sums: Asset};
export function releasesByChannel(releases: Release[]): Groups;
export function nextVersion(current: string, groups: Groups, run: string, attempt: string): string;
export function retainBuilds(previous: Build[], candidate?: Build): Build[];
