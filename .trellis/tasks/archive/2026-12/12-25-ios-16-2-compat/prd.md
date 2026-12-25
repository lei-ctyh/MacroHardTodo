# Lower iOS minimum deployment target to 16.2

## Goal & User Value

Enable MacroHard Todo's iOS unsigned `.ipa` builds (both Debug Dev Client and standalone Release) on Expo SDK 58 / React Native 0.88.1 to compile for and run on **iOS 16.2+** devices (such as TrollStore / sideload users pinned to iOS 16.2–16.3.1), while keeping public-facing `iOS 16.4+` documentation and website declarations unchanged until a real iOS 16.2 device confirms runtime stability.

## Confirmed Facts

- `apps/mobile/package.json` uses `expo ~58.1.0` and `react-native 0.88.1`; `apps/mobile/ios/` is gitignored and generated fresh via `npx expo prebuild --platform ios --no-install --clean`.
- React Native Core (`apps/mobile/node_modules/react-native/scripts/cocoapods/helpers.rb:83`, `React-Core-prebuilt.podspec`) and all installed non-Expo RN libraries (`react-native-screens`, `react-native-gesture-handler`, `react-native-svg`, `react-native-reanimated`, `react-native-worklets`, `react-native-safe-area-context`) already target `iOS <= 15.1`, so `RCT_USE_PREBUILT_RNCORE=1` can remain enabled.
- Bundled Expo precompiled XCFrameworks under `apps/mobile/node_modules/expo-{modules-core,file-system,font,modules-jsi}/prebuilds/` have Mach-O `LC_BUILD_VERSION minos = 16.4.0`, `Info.plist MinimumOSVersion = 16.4`, and `.swiftinterface` `-target arm64-apple-ios16.4`. Setting `"EXPO_USE_PRECOMPILED_MODULES": "false"` in `Podfile.properties.json` is mandatory so Expo modules compile from source for `16.2`.
- All installed `expo*` and `@expo/*` native Swift/ObjC sources guard iOS 16.4 APIs with `#available(iOS 16.4, *)` (`expo-modules-core/ios/Core/Views/SwiftUI/SwiftUIHostingView.swift:328`, `@expo/dom-webview/ios/DomWebView.swift:47,320`, `@expo/log-box/ios/ExpoLogBox/ExpoLogBoxWebViewWrapper.swift:98`), and `expo-modules-jsi/apple/Sources/` contains zero iOS 16.3/16.4 symbol requirements.
- 32 `.podspec` files (including both root and `test_spec` in `expo-dev-menu/expo-dev-menu.podspec:35,119`) and 13 `Package.swift` files (including `expo-modules-jsi/apple/Package.swift:74`, compiled via nested `xcodebuild` in `expo-modules-jsi/apple/scripts/build-xcframework.sh`) declare an iOS `16.4` floor.
- Expo's `template.tgz` `project.pbxproj` defines `IPHONEOS_DEPLOYMENT_TARGET = 16.4` in 4 build configurations (lines 251, 279 on root `PBXProject`; lines 346, 398 on `mainTarget`), whereas built-in `@expo/config-plugins/build/ios/DeploymentTarget.js:58` only updates `mainTarget`.

## Requirements

- **R1 — iOS 16.2 Prebuild & Native Floor Compatibility** (`apps/mobile/app.config.ts`, `apps/mobile/plugins/withIosDeploymentTargetCompat.js`):
  - Set `ios.deploymentTarget: "16.2"` in `apps/mobile/app.config.ts` and register `./plugins/withIosDeploymentTargetCompat`.
  - Ensure `Podfile.properties.json` sets `"ios.deploymentTarget": "16.2"` and `"EXPO_USE_PRECOMPILED_MODULES": "false"`.
  - Clamp all `XCBuildConfiguration` entries in `project.pbxproj` (both root `PBXProject` and target configurations) with `IPHONEOS_DEPLOYMENT_TARGET > 16.2` down to `"16.2"`.
  - Inject idempotent Ruby hooks into `Podfile` that normalize iOS platform floors `> 16.2` down to `16.2` across `{expo,expo-*,@expo/*,unimodules-*}` `.podspec` and `Package.swift` files before `scripts/autolinking` runs, and clamp Pod / resource-bundle target `IPHONEOS_DEPLOYMENT_TARGET > 16.2` down to `16.2` in `post_install`.
- **R2 — CI Binary Minimum-OS Gate** (`apps/mobile/scripts/verify-ios-min-version.mjs`, `.github/workflows/mobile-build.yml`, `.github/workflows/mobile-release.yml`, `.github/workflows/release.yml`):
  - Add a dependency-free Node verification script and run it in all three iOS workflows on `Payload` before zipping the unsigned `.ipa`.
  - Fail the CI job if `Info.plist` `MinimumOSVersion` exceeds `16.2`, if zero Mach-O binaries are found, or if any Mach-O binary inside `Payload/*.app` (main executable, embedded `.framework` binaries, `.dylib`s) has iOS `LC_BUILD_VERSION` / `LC_VERSION_MIN_IPHONEOS` `minos > 16.2.0`.
- **R3 — Unit & Contract Tests** (`tests/ios-deployment-target-compat.test.ts`):
  - Verify idempotency and edge cases of `withIosDeploymentTargetCompat.js` pure helpers (`Podfile.properties.json`, `Podfile` hooks, `project.pbxproj` clamping, `.podspec` single/multi-floor lowering, `Package.swift` lowering, preservation of floors `<= 16.2` such as `15.1` and `13.4`).
  - Verify `verify-ios-min-version.mjs` against 64-bit and fat Mach-O fixtures (`15.1.0` and `16.2.0` pass; `16.4.0` fails naming the offending binary; `Info.plist` `MinimumOSVersion` > `16.2` fails).
- **R4 — Staged Rollout & Internal Spec Update** (`.trellis/spec/frontend/mobile-builds.md`):
  - Update `.trellis/spec/frontend/mobile-builds.md:72` to document the iOS 16.2 native deployment target setup and note that public user-facing declarations remain `16.4+` pending iOS 16.2 real-device confirmation.

## Acceptance Criteria

- [ ] **AC1 (`R1`)**: Running `npx expo config --type public` in `apps/mobile` resolves `ios.deploymentTarget` as `"16.2"`, and `npm run mobile:typecheck` exits `0`.
- [ ] **AC2 (`R1`, `R3`)**: `tests/ios-deployment-target-compat.test.ts` passes under `npm test` and `npm run verify`, covering all config-plugin transformations and Mach-O / `Info.plist` verifier pass/fail cases.
- [ ] **AC3 (`R2`)**: `.github/workflows/mobile-build.yml`, `.github/workflows/mobile-release.yml`, and `.github/workflows/release.yml` (`mobile-ios` job) invoke `verify-ios-min-version.mjs` on `Payload` with `--max-ios 16.2` prior to `.ipa` archiving.
- [ ] **AC4 (`R4`)**: `.trellis/spec/frontend/mobile-builds.md` reflects the iOS 16.2 build contract and staged rollout note, while public `iOS 16.4+` declarations (`README.md:132`, `README.zh-CN.md:132`, `docs/ios-sideload.md:10,97`, `docs/ios-sideload.zh-CN.md:10,97`, `website/index.html:1041,1121`, `website/app.js:166,185,365,384`, `.github/workflows/release.yml:103`) remain unchanged.

## Out of Scope

- Updating public-facing `iOS 16.4+` declarations in `README*`, `docs/ios-sideload*`, `website/*`, or `.github/workflows/release.yml:103` before real-device testing on iOS 16.2 confirms runtime behavior.
- Supporting iOS versions below `16.2` or downgrading Expo SDK 58 / React Native 0.88.1.
- Paid Apple Developer signing, App Store distribution, or iOS Widget extensions.
