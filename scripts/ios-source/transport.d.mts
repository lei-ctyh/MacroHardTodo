import type { Build, Release } from "./catalog.mjs";
export const python: string;
export const pythonArgs: string[];
export interface History { builds: Build[]; hashes: Record<string,string> }
export function getReleases(): Promise<Release[]>;
export function readHistory(bootstrap: boolean, ci: boolean, allowPending?: boolean): Promise<History | null>;
export function verifyHistory(runId: string): Promise<void>;
