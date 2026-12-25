# Implementation Plan: iOS 16.2 Backward Compatibility (`12-25-ios-16-2-compat`)

## 1. Ordered Implementation Checklist

1. **Create iOS compatibility Expo config plugin** (`apps/mobile/plugins/withIosDeploymentTargetCompat.js`):
   - Implement numeric version comparison helper (`compareVersions`).
   - Implement `applyPodfileProperties` (`"ios.deploymentTarget": "16.2"`, `"EXPO_USE_PRECOMPILED_MODULES": "false"`).
   - Implement `clampXcodeProjectDeploymentTarget` across `project.pbxXCBuildConfigurationSection()`.
   - Implement `applyPodfile` (idempotent pre-autolink Ruby hook normalizing `{expo,expo-*,@expo/*,unimodules-*}` `.podspec` and `Package.swift` iOS floors `> 16.2` to `16.2` + clearing stale `ExpoModulesJSI` `.build-hash`, plus `post_install` `IPHONEOS_DEPLOYMENT_TARGET` clamp) and export pure helpers (`lowerPodspecIosTarget`, `lowerPackageSwiftIosTarget`, etc.) for unit tests.
2. **Wire mobile app configuration** (`apps/mobile/app.config.ts`):
   - Set `ios.deploymentTarget: "16.2"`.
   - Add `"./plugins/withIosDeploymentTargetCompat"` to `plugins`.
3. **Create CI Mach-O & `Info.plist` verifier** (`apps/mobile/scripts/verify-ios-min-version.mjs`):
   - Implement `.app` resolution, `Info.plist` `MinimumOSVersion` check (XML/JSON + macOS `/usr/bin/plutil` support for `bplist00`), and 32/64-bit + fat Mach-O `LC_BUILD_VERSION` / `LC_VERSION_MIN_IPHONEOS` inspection.
   - Support CLI execution (`node ../scripts/verify-ios-min-version.mjs Payload --max-ios 16.2`) and named helper exports for Vitest.
4. **Add CI verification step to iOS workflows**:
   - `.github/workflows/mobile-build.yml` (`ios` job, before `zip -r MacroHardTodo-unsigned.ipa Payload`)
   - `.github/workflows/mobile-release.yml` (`ios` job, before `zip -r MacroHardTodo-release-unsigned.ipa Payload`)
   - `.github/workflows/release.yml` (`mobile-ios` job, before `zip -r "${OUT}" Payload`; do **not** alter line 103 public release notes `需 iOS 16.4+`)
5. **Add unit & contract tests** (`tests/ios-deployment-target-compat.test.ts`):
   - Test `applyPodfileProperties`, `clampXcodeProjectDeploymentTarget`, `applyPodfile` idempotency and failure on missing `post_install` anchor, `lowerPodspecIosTarget` (single-line, multi-line, subspec/`test_spec`, preserving `<= 16.2`), and `lowerPackageSwiftIosTarget`.
   - Test `verify-ios-min-version.mjs` with temporary `.app` directory fixtures containing XML `Info.plist` and synthetic 64-bit + fat Mach-O headers (`15.1.0` & `16.2.0` pass; `16.4.0` framework binary fails naming the binary; `Info.plist` `16.4` fails; empty `.app` with no Mach-O binaries fails).
6. **Update internal mobile build spec** (`.trellis/spec/frontend/mobile-builds.md`):
   - Document the iOS 16.2 deployment target compatibility plugin, `EXPO_USE_PRECOMPILED_MODULES=false` requirement, `verify-ios-min-version.mjs` CI gate, and note that public user-facing docs remain `iOS 16.4+` until iOS 16.2 real-device testing completes.

## 2. Local Validation Commands

Run from repository root (using Windows Node/Cargo toolchain per `environment.md`):

```powershell
# 1. Mobile TypeScript & Expo public config evaluation
npm run mobile:typecheck
npx --prefix apps/mobile expo config --type public

# 2. Targeted unit tests for the new plugin & Mach-O verifier
npx vitest run --project assets tests/ios-deployment-target-compat.test.ts

# 3. Full repository quality gate
npm run verify

# 4. Guardrail check: confirm public 16.4+ declarations remain untouched
git diff -- README.md README.zh-CN.md docs/ios-sideload.md docs/ios-sideload.zh-CN.md website/index.html website/app.js
```

## 3. Post-Commit Packaging Flow (for iOS 16.2 Device Testing)

- Phase 3.4 commits locally without pushing (`workflow.md` rule).
- Once the user pushes (or explicitly asks to push and trigger CI), trigger the standalone unsigned Release IPA build on GitHub Actions:
  ```powershell
  gh workflow run mobile-release.yml -f platform=ios
  ```
- Download the `macrohard-todo-ios-release` artifact (`MacroHardTodo-release-unsigned.ipa`, already verified by `verify-ios-min-version.mjs` on `macos-latest`) for the iOS 16.2 TrollStore tester.
- After the tester confirms normal launch, notifications, WebDAV sync, and file/image pickers on iOS 16.2, follow up with a small docs-only task updating the 7 public `iOS 16.4+` declarations to `iOS 16.2+`.

## 4. Risky Files & Rollback Points

- **`apps/mobile/plugins/withIosDeploymentTargetCompat.js`**: Regexes touching `.podspec` and `Package.swift` must only lower iOS versions (`:ios`, `.ios.deployment_target`, `.iOS(...)`) and never alter `:osx => '13.4'`, `:tvos => '16.4'`, or non-Expo packages. Covered by unit tests against real Expo SDK 58 podspec/`Package.swift` snippets.
- **`.github/workflows/release.yml`**: Only add the `verify-ios-min-version.mjs` step in `mobile-ios`; keep line 103 (`- **iOS（需 iOS 16.4+）**`) unchanged.
- **Rollback**: Revert the single implementation commit (or remove `deploymentTarget` + `./plugins/withIosDeploymentTargetCompat` from `apps/mobile/app.config.ts` and the CI verifier step).
