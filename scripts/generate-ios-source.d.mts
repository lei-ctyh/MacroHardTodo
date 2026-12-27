import type { Run, Build, Groups, Versioned } from "./ios-source/catalog.mjs";
import type { History } from "./ios-source/transport.mjs";

type FetchBytes = (url: string) => Promise<Buffer>;
interface Item {
  version: string;
  size: number;
  date: string;
  sha256: string;
  downloadURL: string;
  info: {
    version: string;
    bundleIdentifier: string;
    minOSVersion: string;
    appPermissions: { privacy: Record<string,string>; entitlements: string[] };
  };
}
export function pack(path:string, version:string, dir:string, run:Run): void;
export function candidateFrom(dir:string, expected:string, run:Run): Build;
export function assemble(options: {
  dir:string;
  groups:Groups;
  history:History;
  runId:string;
  candidate?:Build;
  candidateDir?:string;
  read?:FetchBytes;
  loadRelease?:(release:Versioned) => Promise<Item>;
}): Promise<boolean>;
export function verify(dir:string, read?:FetchBytes): Promise<string>;
