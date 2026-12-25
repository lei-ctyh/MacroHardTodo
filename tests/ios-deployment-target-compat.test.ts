import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  compareVersions as compareVerifierVersions,
  inspectMachOBuffer,
  unpackMachOVersion,
  verifyIosAppBundle,
} from "../apps/mobile/scripts/verify-ios-min-version.mjs";

const require = createRequire(import.meta.url);
const compatPlugin = require("../apps/mobile/plugins/withIosDeploymentTargetCompat.js") as {
  TARGET_IOS_VERSION: string;
  PRE_AUTOLINK_MARKER: string;
  POST_INSTALL_MARKER: string;
  compareVersions: (a: string, b: string) => number;
  isVersionGreaterThan: (candidate: string, floor: string) => boolean;
  applyPodfileProperties: (
    current: Record<string, string>,
    targetVersion?: string,
  ) => Record<string, string>;
  clampXcodeProjectDeploymentTarget: (
    project: { pbxXCBuildConfigurationSection: () => Record<string, unknown> },
    targetVersion?: string,
  ) => unknown;
  lowerPodspecIosTarget: (content: string, targetVersion?: string) => string;
  lowerPackageSwiftIosTarget: (content: string, targetVersion?: string) => string;
  applyPodfile: (current: string, targetVersion?: string) => string;
};

const SAMPLE_EXPO_PODFILE = `require File.join(File.dirname(\`node --print "require.resolve('expo/package.json')"\`), "scripts/autolinking")
require File.join(File.dirname(\`node --print "require.resolve('react-native/package.json')"\`), "scripts/react_native_pods")

require 'json'
podfile_properties = JSON.parse(File.read(File.join(__dir__, 'Podfile.properties.json'))) rescue {}

ENV['EXPO_USE_PRECOMPILED_MODULES'] = '0' if podfile_properties['EXPO_USE_PRECOMPILED_MODULES'] == 'false'
ENV['EXPO_USE_PRECOMPILED_MODULES'] ||= '1'
platform :ios, podfile_properties['ios.deploymentTarget'] || '16.4'

target 'MacroHardTodo' do
  use_expo_modules!
  config = use_native_modules!

  post_install do |installer|
    react_native_post_install(
      installer,
      config[:reactNativePath],
      :mac_catalyst_enabled => false,
      :ccache_enabled => ccache_enabled?(podfile_properties),
    )
  end
end
`;

function packVersion(major: number, minor: number, patch = 0): number {
  return ((major & 0xffff) << 16) | ((minor & 0xff) << 8) | (patch & 0xff);
}

function buildMachO64WithBuildVersion({
  platform = 2,
  minos = packVersion(16, 2, 0),
  sdk = packVersion(18, 0, 0),
  useLegacyMinIphoneOs = false,
}: {
  platform?: number;
  minos?: number;
  sdk?: number;
  useLegacyMinIphoneOs?: boolean;
} = {}): Buffer {
  const cmdSize = useLegacyMinIphoneOs ? 16 : 24;
  const buf = Buffer.alloc(32 + cmdSize);
  buf.writeUInt32LE(0xfeedfacf, 0); // MH_MAGIC_64 (LE)
  buf.writeUInt32LE(0x0100000c, 4); // CPU_TYPE_ARM64
  buf.writeUInt32LE(0, 8);
  buf.writeUInt32LE(2, 12); // MH_EXECUTE
  buf.writeUInt32LE(1, 16); // ncmds = 1
  buf.writeUInt32LE(cmdSize, 20); // sizeofcmds
  buf.writeUInt32LE(0, 24);
  buf.writeUInt32LE(0, 28);

  if (useLegacyMinIphoneOs) {
    buf.writeUInt32LE(0x25, 32); // LC_VERSION_MIN_IPHONEOS
    buf.writeUInt32LE(cmdSize, 36);
    buf.writeUInt32LE(minos, 40);
    buf.writeUInt32LE(sdk, 44);
  } else {
    buf.writeUInt32LE(0x32, 32); // LC_BUILD_VERSION
    buf.writeUInt32LE(cmdSize, 36);
    buf.writeUInt32LE(platform, 40);
    buf.writeUInt32LE(minos, 44);
    buf.writeUInt32LE(sdk, 48);
    buf.writeUInt32LE(0, 52); // ntools
  }
  return buf;
}

function buildFatMachO(slices: Buffer[]): Buffer {
  const headerSize = 8 + slices.length * 20;
  let totalSize = headerSize;
  const offsets: number[] = [];
  for (const slice of slices) {
    offsets.push(totalSize);
    totalSize += slice.length;
  }
  const out = Buffer.alloc(totalSize);
  out.writeUInt32BE(0xcafebabe, 0); // FAT_MAGIC
  out.writeUInt32BE(slices.length, 4);
  slices.forEach((slice, idx) => {
    const entry = 8 + idx * 20;
    out.writeUInt32BE(0x0100000c, entry);
    out.writeUInt32BE(0, entry + 4);
    out.writeUInt32BE(offsets[idx], entry + 8);
    out.writeUInt32BE(slice.length, entry + 12);
    out.writeUInt32BE(14, entry + 16);
    slice.copy(out, offsets[idx]);
  });
  return out;
}

function buildXmlInfoPlist(minimumOsVersion: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>MacroHardTodo</string>
  <key>MinimumOSVersion</key>
  <string>${minimumOsVersion}</string>
</dict>
</plist>
`;
}

describe("withIosDeploymentTargetCompat", () => {
  it("compares numeric iOS versions accurately without lexicographic pitfalls", () => {
    expect(compatPlugin.compareVersions("9.0", "10.0")).toBe(-1);
    expect(compatPlugin.compareVersions("16.2", "16.2.0")).toBe(0);
    expect(compatPlugin.compareVersions("16.4", "16.2")).toBe(1);
    expect(compatPlugin.compareVersions("16.10", "16.4")).toBe(1);
    expect(compatPlugin.isVersionGreaterThan("16.4", "16.2")).toBe(true);
    expect(compatPlugin.isVersionGreaterThan("15.1", "16.2")).toBe(false);
    expect(compatPlugin.isVersionGreaterThan("$(inherited)", "16.2")).toBe(false);
  });

  it("sets ios.deploymentTarget=16.2 and disables EXPO_USE_PRECOMPILED_MODULES idempotently", () => {
    const base = {
      "expo.jsEngine": "hermes",
      EX_DEV_CLIENT_NETWORK_INSPECTOR: "true",
    };
    const once = compatPlugin.applyPodfileProperties(base);
    const twice = compatPlugin.applyPodfileProperties(once);
    expect(twice).toEqual(once);
    expect(once).toEqual({
      "expo.jsEngine": "hermes",
      EX_DEV_CLIENT_NETWORK_INSPECTOR: "true",
      "ios.deploymentTarget": "16.2",
      EXPO_USE_PRECOMPILED_MODULES: "false",
    });
  });

  it("clamps both root PBXProject and target XCBuildConfiguration deployment targets above 16.2", () => {
    const section: Record<string, any> = {
      ROOT_DEBUG: {
        isa: "XCBuildConfiguration",
        buildSettings: { IPHONEOS_DEPLOYMENT_TARGET: "16.4" },
      },
      ROOT_DEBUG_comment: "Debug",
      ROOT_RELEASE: {
        isa: "XCBuildConfiguration",
        buildSettings: { IPHONEOS_DEPLOYMENT_TARGET: '"16.4"' },
      },
      TARGET_DEBUG: {
        isa: "XCBuildConfiguration",
        buildSettings: { IPHONEOS_DEPLOYMENT_TARGET: "16.4" },
      },
      LOWER_POD_TARGET: {
        isa: "XCBuildConfiguration",
        buildSettings: { IPHONEOS_DEPLOYMENT_TARGET: "15.1" },
      },
      INHERITED_TARGET: {
        isa: "XCBuildConfiguration",
        buildSettings: { IPHONEOS_DEPLOYMENT_TARGET: "$(inherited)" },
      },
    };
    const fakeProject = {
      pbxXCBuildConfigurationSection: () => section,
    };

    compatPlugin.clampXcodeProjectDeploymentTarget(fakeProject);
    expect(section.ROOT_DEBUG.buildSettings.IPHONEOS_DEPLOYMENT_TARGET).toBe("16.2");
    expect(section.ROOT_RELEASE.buildSettings.IPHONEOS_DEPLOYMENT_TARGET).toBe('"16.2"');
    expect(section.TARGET_DEBUG.buildSettings.IPHONEOS_DEPLOYMENT_TARGET).toBe("16.2");
    expect(section.LOWER_POD_TARGET.buildSettings.IPHONEOS_DEPLOYMENT_TARGET).toBe("15.1");
    expect(section.INHERITED_TARGET.buildSettings.IPHONEOS_DEPLOYMENT_TARGET).toBe("$(inherited)");
  });

  it("lowers Expo podspec iOS floors (root, single-line, and test_spec) without touching tvOS/macOS or <=16.2 pods", () => {
    const samplePodspec = `
Pod::Spec.new do |s|
  s.platforms = {
    :ios => '16.4',
    :osx => '13.4',
    :tvos => '16.4'
  }
  s.subspec 'Splash' do |sp|
    sp.platforms = { :ios => "16.4", :tvos => "16.4" }
    sp.ios.deployment_target = '16.4'
  end
  s.subspec 'ModernRubyHash' do |mh|
    mh.platforms = { ios: '16.4', tvos: '16.4' }
  end
  s.subspec 'LegacyRN' do |rn|
    rn.platforms = { :ios => '15.1' }
  end
  s.test_spec 'Tests' do |test_spec|
    test_spec.platforms = {
      :ios => '16.4'
    }
  end
end
`;
    const once = compatPlugin.lowerPodspecIosTarget(samplePodspec);
    const twice = compatPlugin.lowerPodspecIosTarget(once);
    expect(twice).toBe(once);
    expect(once).not.toContain(":ios => '16.4'");
    expect(once).not.toContain(':ios => "16.4"');
    expect(once).not.toContain("ios: '16.4'");
    expect(once).not.toContain("deployment_target = '16.4'");
    expect(once).toContain(":ios => '16.2'");
    expect(once).toContain(':ios => "16.2"');
    expect(once).toContain("ios: '16.2'");
    expect(once).toContain("sp.ios.deployment_target = '16.2'");
    expect(once).toContain(":osx => '13.4'");
    expect(once).toContain(":tvos => '16.4'");
    expect(once).toContain(":ios => '15.1'");
  });

  it("lowers Package.swift .iOS(\"16.4\") floors while preserving .tvOS, .macOS, and <=16.2 targets", () => {
    const samplePackageSwift = `
let package = Package(
  name: "ExpoModulesJSI",
  platforms: [
    .iOS("16.4"),
    .tvOS("16.4"),
    .macOS("13.4"),
    .iOS("15.1"),
  ]
)
`;
    const once = compatPlugin.lowerPackageSwiftIosTarget(samplePackageSwift);
    const twice = compatPlugin.lowerPackageSwiftIosTarget(once);
    expect(twice).toBe(once);
    expect(once).toContain('.iOS("16.2")');
    expect(once).toContain('.tvOS("16.4")');
    expect(once).toContain('.macOS("13.4")');
    expect(once).toContain('.iOS("15.1")');
    expect(once).not.toContain('.iOS("16.4")');
  });

  it("injects pre-autolink and post_install hooks idempotently around nested parentheses in Podfile", () => {
    const once = compatPlugin.applyPodfile(SAMPLE_EXPO_PODFILE);
    const twice = compatPlugin.applyPodfile(once);
    expect(twice).toBe(once);

    const preIdx = once.indexOf(compatPlugin.PRE_AUTOLINK_MARKER);
    const autolinkIdx = once.indexOf('"scripts/autolinking"');
    const rnPostInstallCallIdx = once.indexOf("react_native_post_install(");
    const nestedCcacheIdx = once.indexOf(":ccache_enabled => ccache_enabled?(podfile_properties),");
    const postIdx = once.indexOf(compatPlugin.POST_INSTALL_MARKER);

    expect(preIdx).toBeGreaterThanOrEqual(0);
    expect(preIdx).toBeLessThan(autolinkIdx);
    expect(postIdx).toBeGreaterThan(rnPostInstallCallIdx);
    expect(postIdx).toBeGreaterThan(nestedCcacheIdx);
  });

  it("throws when Podfile lacks expected post_install or react_native_post_install anchors", () => {
    expect(() => compatPlugin.applyPodfile("target 'App' do\nend")).toThrow(/post_install/);
    expect(() =>
      compatPlugin.applyPodfile("post_install do |installer|\n  puts installer\nend"),
    ).toThrow(/react_native_post_install/);
  });
});

describe("verify-ios-min-version", () => {
  const tempDirs: string[] = [];

  function makeTempDir(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mht-ios-min-ver-"));
    tempDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir && fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it("unpacks Mach-O packed X.Y.Z versions and inspects 64-bit and fat binaries", () => {
    expect(unpackMachOVersion(packVersion(16, 2, 0))).toBe("16.2.0");
    expect(unpackMachOVersion(packVersion(15, 1, 3))).toBe("15.1.3");
    expect(compareVerifierVersions("16.2.0", "16.2")).toBe(0);

    const single = inspectMachOBuffer(
      buildMachO64WithBuildVersion({ minos: packVersion(16, 2, 0) }),
    );
    expect(single?.records).toHaveLength(1);
    expect(single?.records[0]?.minos).toBe("16.2.0");

    const fat = inspectMachOBuffer(
      buildFatMachO([
        buildMachO64WithBuildVersion({ minos: packVersion(15, 1, 0) }),
        buildMachO64WithBuildVersion({ minos: packVersion(16, 2, 0) }),
      ]),
    );
    expect(fat?.records.map((r: { minos: string }) => r.minos)).toEqual(["15.1.0", "16.2.0"]);

    // Non-Mach-O Java .class-like header (0xcafebabe followed by class version 61 > 16) is ignored.
    const fakeJavaClass = Buffer.alloc(32);
    fakeJavaClass.writeUInt32BE(0xcafebabe, 0);
    fakeJavaClass.writeUInt32BE(61, 4);
    expect(inspectMachOBuffer(fakeJavaClass)).toBeNull();
  });

  it("passes when Info.plist and all main + embedded framework Mach-O binaries are <= 16.2", () => {
    const payloadDir = path.join(makeTempDir(), "Payload");
    const appDir = path.join(payloadDir, "MacroHardTodo.app");
    const reactFwDir = path.join(appDir, "Frameworks", "React.framework");
    const jsiFwDir = path.join(appDir, "Frameworks", "ExpoModulesJSI.framework");
    fs.mkdirSync(reactFwDir, { recursive: true });
    fs.mkdirSync(jsiFwDir, { recursive: true });

    fs.writeFileSync(path.join(appDir, "Info.plist"), buildXmlInfoPlist("16.2"), "utf8");
    fs.writeFileSync(
      path.join(appDir, "MacroHardTodo"),
      buildMachO64WithBuildVersion({ minos: packVersion(16, 2, 0) }),
    );
    fs.writeFileSync(
      path.join(reactFwDir, "React"),
      buildMachO64WithBuildVersion({ minos: packVersion(15, 1, 0), useLegacyMinIphoneOs: true }),
    );
    fs.writeFileSync(
      path.join(jsiFwDir, "ExpoModulesJSI"),
      buildFatMachO([buildMachO64WithBuildVersion({ minos: packVersion(16, 2, 0) })]),
    );
    fs.writeFileSync(path.join(appDir, "icon.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]));

    const result = verifyIosAppBundle(payloadDir, { maxIos: "16.2" });
    expect(result.ok).toBe(true);
    expect(result.violations).toEqual([]);
    expect(result.binaries).toHaveLength(3);
  });

  it("fails and names the offending framework when an embedded binary has minos=16.4.0", () => {
    const payloadDir = path.join(makeTempDir(), "Payload");
    const appDir = path.join(payloadDir, "MacroHardTodo.app");
    const badFwDir = path.join(appDir, "Frameworks", "ExpoModulesCore.framework");
    fs.mkdirSync(badFwDir, { recursive: true });

    fs.writeFileSync(path.join(appDir, "Info.plist"), buildXmlInfoPlist("16.2"), "utf8");
    fs.writeFileSync(
      path.join(appDir, "MacroHardTodo"),
      buildMachO64WithBuildVersion({ minos: packVersion(16, 2, 0) }),
    );
    fs.writeFileSync(
      path.join(badFwDir, "ExpoModulesCore"),
      buildMachO64WithBuildVersion({ minos: packVersion(16, 4, 0) }),
    );

    const result = verifyIosAppBundle(payloadDir, { maxIos: "16.2" });
    expect(result.ok).toBe(false);
    expect(result.violations).toEqual([
      "Frameworks/ExpoModulesCore.framework/ExpoModulesCore: Mach-O LC_BUILD_VERSION minos=16.4.0 exceeds max allowed iOS 16.2",
    ]);
  });

  it("fails when Info.plist MinimumOSVersion exceeds 16.2 or when no Mach-O binaries exist", () => {
    const appDir = path.join(makeTempDir(), "MacroHardTodo.app");
    fs.mkdirSync(appDir, { recursive: true });
    fs.writeFileSync(path.join(appDir, "Info.plist"), buildXmlInfoPlist("16.4"), "utf8");

    const result = verifyIosAppBundle(appDir, { maxIos: "16.2" });
    expect(result.ok).toBe(false);
    expect(result.violations).toContain(
      "Info.plist MinimumOSVersion is 16.4, exceeding max allowed iOS 16.2",
    );
    expect(result.violations.some((v: string) => v.includes("No Mach-O binaries"))).toBe(true);
  });
});

describe("repository iOS 16.2 build wiring contracts", () => {
  const repoRoot = path.resolve(import.meta.dirname, "..");

  it("wires deploymentTarget 16.2 and withIosDeploymentTargetCompat in apps/mobile/app.config.ts", () => {
    const appConfig = fs.readFileSync(
      path.join(repoRoot, "apps", "mobile", "app.config.ts"),
      "utf8",
    );
    expect(appConfig).toContain('deploymentTarget: "16.2"');
    expect(appConfig).toContain('"./plugins/withIosDeploymentTargetCompat"');
  });

  it("enforces verify-ios-min-version.mjs --max-ios 16.2 in all three iOS CI workflows", () => {
    for (const wf of ["mobile-build.yml", "mobile-release.yml", "release.yml"]) {
      const content = fs.readFileSync(path.join(repoRoot, ".github", "workflows", wf), "utf8");
      expect(content).toContain("node ../scripts/verify-ios-min-version.mjs Payload --max-ios 16.2");
    }
  });
});
