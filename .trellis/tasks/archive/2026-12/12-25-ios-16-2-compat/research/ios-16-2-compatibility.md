# Research: iOS 16.2 Backward Compatibility on Expo SDK 58

## 1. Current Baseline & Build Pipeline

- **Mobile stack** (`apps/mobile/package.json`):
  - `expo`: `~58.1.0`
  - `react-native`: `0.88.1`
  - Native directories (`apps/mobile/ios/`, `apps/mobile/android/`) are CNG-managed (gitignored) and generated fresh in CI via `npx expo prebuild --platform ios --no-install --clean`.
- **CI workflows building iOS unsigned IPAs**:
  - `.github/workflows/mobile-build.yml` (`ios` job, Debug unsigned IPA `MacroHardTodo-unsigned.ipa`)
  - `.github/workflows/mobile-release.yml` (`ios` job, Release unsigned IPA `MacroHardTodo-release-unsigned.ipa`)
  - `.github/workflows/release.yml` (`mobile-ios` job, Release unsigned IPA `MacroHard-Todo_${VER}_ios_unsigned.ipa`)

## 2. Dependency Minimum iOS Versions

- **React Native & 3rd-party RN pods** (already `<= 15.1`):
  - `React-Core` & `React-Core-prebuilt`: `min_ios_version_supported = '15.1'` (`apps/mobile/node_modules/react-native/scripts/cocoapods/helpers.rb:83`)
  - `react-native-screens`: `15.1`
  - `react-native-gesture-handler`: `15.1`
  - `react-native-svg`: `15.1`
  - `react-native-reanimated` & `react-native-worklets`: `13.4`
  - `react-native-safe-area-context`: `12.4`
- **Expo SDK 58 pods & SwiftPM packages** (`16.4`):
  - 32 `.podspec` files across `expo`, `expo-*`, `@expo/*`, and `unimodules-app-loader` declare `:ios => '16.4'` (note `expo-dev-menu.podspec` declares `:ios => '16.4'` both at root line 35 and inside `test_spec 'Tests'` line 119).
  - 13 `Package.swift` files declare `.iOS("16.4")`. Under CocoaPods builds, **`apps/mobile/node_modules/expo-modules-jsi/apple/Package.swift:74`** is actively compiled during Xcode's `Build ExpoModulesJSI xcframework` script phase (`apps/mobile/node_modules/expo-modules-jsi/apple/scripts/build-xcframework.sh`).

## 3. Precompiled Binary Verification (Mach-O & `.swiftinterface`)

Direct binary inspection of bundled tarballs under `apps/mobile/node_modules/expo-{modules-core,file-system,font,modules-jsi}/prebuilds/`:

- `ExpoModulesCore.xcframework`, `ExpoModulesWorklets.xcframework`, `ExpoFileSystem.xcframework`, `ExpoFont.xcframework`:
  - Mach-O `LC_BUILD_VERSION` (`cmd = 0x32`): `plat = 2 (iOS)`, **`minos = 16.4.0`**
  - Framework `Info.plist`: **`MinimumOSVersion = 16.4`**
  - `.swiftinterface`: **`-target arm64-apple-ios16.4`**
- `ExpoModulesJSIHeaders.xcframework`:
  - `.swiftinterface`: **`-target arm64-apple-ios16.4`**
- **Conclusion**:
  1. `Podfile.properties.json` **must** set `"EXPO_USE_PRECOMPILED_MODULES": "false"` (honored directly by Expo's template `Podfile` line: `ENV['EXPO_USE_PRECOMPILED_MODULES'] = '0' if podfile_properties['EXPO_USE_PRECOMPILED_MODULES'] == 'false'`).
  2. `RCT_USE_PREBUILT_RNCORE` can **remain enabled (`1`)**, because `React-Core-prebuilt` targets `15.1`, avoiding a slow full C++ React Native source build in CI.

## 4. Native Source API Compatibility Audit (16.2 vs 16.4)

Full scan of `*.{swift,m,mm,h}` across all installed `expo*` and `@expo/*` packages in `apps/mobile/node_modules`:

- `expo-modules-core/ios/Core/Views/SwiftUI/SwiftUIHostingView.swift:328`:
  `guard #available(iOS 16.4, tvOS 16.4, macOS 13.3, *) else { ... }` around `safeAreaRegions`.
- `@expo/dom-webview/ios/DomWebView.swift:47,320`:
  `if #available(iOS 16.4, *)` around `webView.isInspectable`.
- `@expo/log-box/ios/ExpoLogBox/ExpoLogBoxWebViewWrapper.swift:98`:
  `if #available(iOS 16.4, *)` around `webView.isInspectable`.
- Zero unguarded iOS 16.3 / 16.4 APIs were found in installed Expo native sources.

## 5. Prebuild, Autolinking, CocoaPods & Xcode Pitfalls

1. **`project.pbxproj` root vs target build settings**:
   - Expo's `template.tgz` (`HelloWorld.xcodeproj/project.pbxproj`) has **4** `IPHONEOS_DEPLOYMENT_TARGET = 16.4;` entries (lines 251, 279 on root `PBXProject`; lines 346, 398 on `mainTarget`).
   - Built-in `@expo/config-plugins/build/ios/DeploymentTarget.js` (`updateDeploymentTargetForPbxproj`) only updates `mainTarget` (2 entries), leaving root `PBXProject` Debug/Release at `16.4`. A custom config plugin should update **all** `XCBuildConfiguration` entries in `project.pbxproj` that set `IPHONEOS_DEPLOYMENT_TARGET` > `16.2`.
2. **Expo autolinking & CocoaPods spec validation**:
   - `expo-modules-autolinking/scripts/ios/package.rb:26` (`PackagePod#supports_platform?`) loads each module's `.podspec` via `Pod::Specification.from_file` and skips linking any module whose podspec `:ios` version (`16.4`) exceeds the Podfile's `platform :ios, '16.2'`.
   - CocoaPods itself also calls `Pod::Specification.from_file` when resolving `Expo`, `ExpoModulesCore`, `ExpoModulesJSI`, etc., and `Expo::Installer#reconcile_expo_module_deployment_targets` (`installer.rb:158`) raises all autolinked Expo pods to `ExpoModulesCore`'s `deployment_target(:ios)`.
   - Lowering `:ios => '16.4'` → `'16.2'` in Pod::Specification (or patching `.podspec` + `Package.swift` files / intercepting `Pod::Specification.from_file` in `Podfile` + lowering `ExpoModulesJSI/apple/Package.swift` `.iOS("16.4")` → `.iOS("16.2")`) satisfies autolinking, CocoaPods resolution, `reconcile_expo_module_deployment_targets`, and `build-xcframework.sh` simultaneously.
3. **`ExpoModulesJSI` build phase**:
   - `apps/mobile/node_modules/expo-modules-jsi/apple/scripts/build-xcframework.sh` invokes a clean `env -i ... xcodebuild build -scheme ExpoModulesJSI -sdk iphoneos ...` against `apps/mobile/node_modules/expo-modules-jsi/apple/Package.swift`.
   - Because `env -i` strips parent Xcode build variables and SwiftPM reads `.iOS("16.4")` directly from `Package.swift`, `Package.swift` on disk **must** have `.iOS("16.2")` before `xcodebuild` runs (e.g., rewritten during `expo prebuild` by our iOS config plugin or in `Podfile` `pre_install`), and `Package.swift` is already part of `compute_hash()` in `build-xcframework.sh` so cache invalidation is automatic.

## 6. Repository Locations Referencing `iOS 16.4`

1. `.trellis/spec/frontend/mobile-builds.md:72`
2. `.github/workflows/release.yml:103`
3. `README.md:132`
4. `README.zh-CN.md:132`
5. `docs/ios-sideload.md:10,97`
6. `docs/ios-sideload.zh-CN.md:10,97`
7. `website/index.html:1041,1121`
8. `website/app.js:166,185,365,384`
