import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { python, pythonArgs as args } from "../scripts/ios-source/transport.mjs";

function inspect(fixture: string, version = "0.4.3-beta.2.ci.41.1") {
  const directory = mkdtempSync(join(tmpdir(), "ios-ipa-"));
  try {
    const path = join(directory, "test.ipa");
    execFileSync(python, [...args, "tests/fixtures/ios-ipa.py", path, version, fixture]);
    return spawnSync(python, [...args, "scripts/inspect-ios-ipa.py", path], { encoding: "utf8" });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe("iOS release IPA metadata", () => {
  it.each([
    ["valid", "0.4.3-beta.2.ci.41.1"],
    ["valid", "0.4.3-beta.2"],
    ["xml", "0.4.2"],
  ])("reads %s metadata and full privacy descriptions for %s", (fixture, version) => {
    const result = inspect(fixture, version);
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      bundleIdentifier: "com.macrohardtodo.app",
      version,
      buildVersion: "6",
      minOSVersion: "16.4",
      appPermissions: {
        entitlements: [],
        privacy: {
          NSCameraUsageDescription: "拍摄任务附件",
          NSFaceIDUsageDescription: "Face ID",
          NSMicrophoneUsageDescription: "Microphone",
          NSPhotoLibraryUsageDescription: "Photos",
        },
      },
    });
  });

  it.each([
    ["wrong-id", "CFBundleIdentifier"],
    ["wrong-os", "MinimumOSVersion"],
    ["higher-target", "device binary supporting 16.4"],
    ["dev", "main.jsbundle"],
    ["empty-js", "main.jsbundle"],
    ["missing-privacy", "review permissions"],
    ["new-privacy", "review permissions"],
    ["blank-privacy", "privacy usage"],
    ["signed", "entitlements require review"],
    ["extension", "extensions"],
    ["second-app", "exactly one"],
    ["path", "Unsafe"],
    ["duplicate", "duplicate"],
    ["link", "Unsafe"],
    ["valid", "CFBundleShortVersionString", "not-a-version"],
  ])("rejects %s with an error naming %s", (fixture, error, version?: string) => {
    const result = inspect(fixture, version);
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain(error);
  });
});
