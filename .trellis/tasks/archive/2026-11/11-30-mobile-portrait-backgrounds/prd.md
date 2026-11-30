# PRD: Mobile portrait background presets

## Goal

Give mobile a portrait-native background for every preset so the full composition (sun, moon, ridges, skyline) stays visible on tall screens. Desktop keeps the existing landscape SVGs.

## Requirements

1. **Portrait SVG sources**
   - Store the 14 provided portrait SVGs under `packages/assets/backgrounds/mobile/<id>.svg`.
   - `viewBox="0 0 1080 1920"`, `preserveAspectRatio="xMidYMid slice"`, no `<image>`, no filters, no external references.
   - Preset IDs and desktop landscape sources stay unchanged.

2. **Mobile exports**
   - `scripts/gen-backgrounds.mjs` reads the portrait sources and writes `packages/assets/backgrounds/exports/<id>.webp` at 1800×3200 (covers 1440p phones without upscaling).
   - Exports are committed; mobile keeps using `exports/<id>.webp` (no mapping change).
   - Generation remains idempotent; output cap stays sane (≤ 500 KB per file).

3. **Desktop unchanged**
   - Desktop continues to serve `/backgrounds/<id>.svg` (landscape 1920×1200).

4. **Tone / UI unchanged**
   - Keep the existing `light`/`dark` tone metadata and scrim rules; revisit only if portrait QA reveals a contrast problem.

5. **Tests / docs**
   - `tests/backgrounds.test.ts` verifies both landscape and portrait sources (viewBox/feature constraints) and the portrait export.
   - Update `.trellis/spec/frontend/backgrounds.md` for the dual-source layout.

6. **Cleanup**
   - Move the submitted zip out of `packages/` (e.g. `.test-artifacts/`); it must not ship.

## Acceptance Criteria

- [ ] All 14 presets render on a portrait phone with the key subject visible and no important element cut off (dawn's sun is the reference case).
- [ ] Mobile exports are 1800×3200 and generated only from `backgrounds/mobile/*.svg`.
- [ ] Desktop rendering is byte-identical in behavior to the landscape setup.
- [ ] `npx vitest run`, desktop `tsc --noEmit`, mobile `typecheck`, and an Expo export bundle pass.
- [ ] The portrait contact sheet and the mobile export both exist in the repo; the zip is not in `packages/`.

## Constraints

- No preset ID changes, no DB migration, no tone changes unless QA requires.
- No runtime SVG rendering on mobile.
- Keep the settings/theme UI free of explanatory footnote hints.

## Out of scope

- New artwork or style changes.
- Per-device (tablet/landscape) art selection.
