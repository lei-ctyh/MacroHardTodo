# Technical Design: iOS 16.2 Backward Compatibility (`12-25-ios-16-2-compat`)

## 1. Architecture & Boundaries

Because `apps/mobile/ios/` is CNG-managed (gitignored and regenerated via `npx expo prebuild --platform ios --no-install --clean`), all native iOS adjustments live in tracked config/scripts and tests:

1. **`apps/mobile/app.config.ts`**:
   - Declares `ios.deploymentTarget: "16.2"`.
   - Registers `"./plugins/withIosDeploymentTargetCompat"` alongside existing Android config plugins.
2. **`apps/mobile/plugins/withIosDeploymentTargetCompat.js`** (CommonJS Expo Config Plugin):
   - Follows the exact module & pure-helper export pattern of `apps/mobile/plugins/withAndroidBuildOptimization.js` so `tests/ios-deployment-target-compat.test.ts` can unit-test every transformation without invoking `expo prebuild` or requiring macOS/CocoaPods.
3. **`apps/mobile/scripts/verify-ios-min-version.mjs`** (ES Module CLI + importable library):
   - Pure Node.js Mach-O + `Info.plist` inspector invoked in GitHub Actions macOS runners before `zip -r ... Payload`.
4. **`.github/workflows/{mobile-build,mobile-release,release}.yml`**:
   - Runs `node ../scripts/verify-ios-min-version.mjs Payload --max-ios 16.2` immediately after copying `*.app` into `Payload/`.
   - Leaves `.github/workflows/release.yml:103` release-notes text (`需 iOS 16.4+`) untouched per staged-rollout scope.
5. **`tests/ios-deployment-target-compat.test.ts`**:
   - Root `assets` Vitest suite contract test covering all plugin pure helpers and Mach-O / plist verification logic.

## 2. Data Flow & Transformation Contracts

### 2.1 `withIosDeploymentTargetCompat.js`

Constant: `TARGET_IOS_VERSION = "16.2"`.

1. **`applyPodfileProperties(props, targetVersion = "16.2")`** (hooked via `withPodfileProperties`):
   - Sets `props["ios.deploymentTarget"] = targetVersion`.
   - Sets `props["EXPO_USE_PRECOMPILED_MODULES"] = "false"` (string `"false"`, matching Expo's template `Podfile` check `podfile_properties['EXPO_USE_PRECOMPILED_MODULES'] == 'false'`).
   - Leaves `ios.buildReactNativeFromSource` unset so `RCT_USE_PREBUILT_RNCORE` stays `"1"` (`React-Core-prebuilt` targets iOS `15.1`).

2. **`clampXcodeProjectDeploymentTarget(project, targetVersion = "16.2")`** (hooked via `withXcodeProject`):
   - Iterates `Object.entries(project.pbxXCBuildConfigurationSection())`, skipping `*_comment` entries and non-`XCBuildConfiguration` items.
   - For each `buildSettings.IPHONEOS_DEPLOYMENT_TARGET` (unquoted numeric version string), compares numerically (`compareVersions(current, targetVersion) > 0`) and clamps values above `16.2` (such as `16.4` on both root `PBXProject` and `mainTarget`) to `"16.2"`.

3. **`applyPodfile(podfileContent, targetVersion = "16.2")`** (hooked via `withPodfile`):
   - **Pre-autolinking Ruby block** (`# macrohard-todo: ios-deployment-target-compat-pre`), prepended before `require File.join(... "scripts/autolinking")`:
     - Discovers `node_modules` roots from `File.expand_path('../node_modules', __dir__)` and `File.dirname(File.dirname(expo_pkg_path))` (supporting both local `apps/mobile/node_modules` and hoisted layouts).
     - Scans `{expo,expo-*,@expo/*,unimodules-*}` packages (skipping nested `node_modules`, `prebuilds`, `.git`, `.build`, `.DerivedData`):
       - In `*.podspec`: lowers `:ios => 'X.Y'`, `ios: 'X.Y'`, and `.ios.deployment_target = 'X.Y'` where `Gem::Version.new(X.Y) > Gem::Version.new('16.2')` to `'16.2'` (covers root specs, subspecs, and `test_spec` blocks such as `expo-dev-menu.podspec:35,119`).
       - In `Package.swift`: lowers `.iOS("X.Y")` where `Gem::Version.new(X.Y) > Gem::Version.new('16.2')` to `.iOS("16.2")` (covers `expo-modules-jsi/apple/Package.swift:74`). When `expo-modules-jsi/apple/Package.swift` is modified, deletes any cached `Products/ExpoModulesJSI.xcframework/*/.build-hash` files to guarantee a clean `16.2` slice build.
   - **Post-install Ruby block** (`# macrohard-todo: ios-deployment-target-compat-post`), injected inside `post_install do |installer|` after `react_native_post_install(...)`:
     - Iterates `installer.pods_project.targets` build configurations and clamps any numeric `IPHONEOS_DEPLOYMENT_TARGET` exceeding `16.2` down to `'16.2'`.
     - Because `ExpoModulesCore.podspec` was already lowered to `16.2` before autolinking, `Expo::Installer#reconcile_expo_module_deployment_targets` (which runs after user `post_install`) reconciles Expo module pods to `16.2` rather than `16.4`.
   - Also exports `lowerPodspecIosTarget(content, targetVersion)` and `lowerPackageSwiftIosTarget(content, targetVersion)` in JS mirroring the exact regex + numeric version comparison rules so unit tests validate real patterns from `Expo.podspec`, `ExpoModulesCore.podspec`, `ExpoSplashScreen.podspec`, `expo-dev-menu.podspec`, and `ExpoModulesJSI/apple/Package.swift`.

### 2.2 `verify-ios-min-version.mjs`

Input: `<payload-or-app-dir> [--max-ios 16.2]`

1. **Locate `.app` bundle**:
   - Accepts either `Payload/` (containing `<Name>.app`) or `<Name>.app` directly.
2. **Verify `Info.plist`**:
   - Reads `<Name>.app/Info.plist`.
   - If header starts with `bplist00`, invokes `/usr/bin/plutil -convert json -o - <path>` via `execFileSync` (no shell interpolation); if XML plist or JSON, parses `MinimumOSVersion` directly.
   - Fails if `MinimumOSVersion` is missing or `compareVersions(MinimumOSVersion, maxIos) > 0`.
3. **Verify Mach-O binaries**:
   - Walks all regular files under `<Name>.app` (skipping `*.dSYM` and `_CodeSignature`).
   - Checks first 4 bytes for Mach-O magic:
     - `0xfeedfacf` (MH_MAGIC_64 LE) / `0xcffaedfe` (MH_CIGAM_64 BE)
     - `0xfeedface` (MH_MAGIC LE) / `0xcefaedfe` (MH_CIGAM BE)
     - `0xcafebabe` (FAT_MAGIC BE) / `0xbebafeca` (FAT_CIGAM LE) -> iterates fat arch slices and parses each slice's Mach-O header.
   - Extracts iOS minimum OS version from load commands:
     - `LC_BUILD_VERSION` (`0x32`): checks `platform === 2` (`PLATFORM_IOS`), unpacks `minos` (`major = minos >>> 16`, `minor = (minos >>> 8) & 0xff`, `patch = minos & 0xff`).
     - `LC_VERSION_MIN_IPHONEOS` (`0x25`): unpacks `version` (`major.minor.patch`) for legacy Mach-O binaries.
   - Fails if zero iOS Mach-O binaries were inspected, or if any iOS slice reports `minos > maxIos`, listing every offending relative path and its detected `minos`.

## 3. Trade-offs, Risks & Rollback

| Topic | Decision | Trade-off & Mitigation |
| --- | --- | --- |
| Patching Expo podspecs / `Package.swift` | Dynamic normalization in `Podfile` during `pod install` | Avoids maintaining brittle `patch-package` diffs across 32 packages on minor SDK bumps; mutates gitignored `node_modules` only on macOS build machines where `pod install` runs. |
| Precompiled binaries | Disable `EXPO_USE_PRECOMPILED_MODULES`, keep `RCT_USE_PREBUILT_RNCORE=1` | Expo modules + `ExpoModulesJSI` compile from source (~2–4 min extra on `macos-latest`), while heavy C++ React Native Core & Hermes stay prebuilt (`15.1`). |
| Unverified iOS 16.2 runtime behavior | Keep public docs/website/release copy at `iOS 16.4+` | Prevents advertising `16.2+` to users before the CI-built unsigned IPA is tested on a physical iOS 16.2 device. |
| Rollback | Remove `ios.deploymentTarget` & `./plugins/withIosDeploymentTargetCompat` from `app.config.ts` and CI verifier steps | Next `expo prebuild --clean` restores stock Expo SDK 58 `16.4` precompiled build with zero persistent state. |
