export interface MachOVersionRecord {
  kind: "LC_BUILD_VERSION" | "LC_VERSION_MIN_IPHONEOS";
  cputype: number;
  platform: number;
  minos: string;
  sdk: string;
}

export interface InspectedMachOBinary {
  path: string;
  records: MachOVersionRecord[];
}

export interface VerifyIosAppBundleResult {
  ok: boolean;
  appDir: string;
  maxIos: string;
  minimumOsVersion: string;
  binaries: InspectedMachOBinary[];
  violations: string[];
}

export function parseVersionParts(raw: string | number): number[] | null;
export function compareVersions(a: string | number, b: string | number): number;
export function unpackMachOVersion(packed: number): string;
export function resolveAppBundleDir(inputPath: string): string;
export function parseInfoPlistMinimumOs(plistPath: string): string;
export function inspectMachOBuffer(
  buf: Buffer,
): { isMachO: true; records: MachOVersionRecord[] } | null;
export function verifyIosAppBundle(
  inputPath: string,
  options?: { maxIos?: string },
): VerifyIosAppBundleResult;
