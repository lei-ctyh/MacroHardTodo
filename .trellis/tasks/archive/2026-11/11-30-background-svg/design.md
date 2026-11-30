# Design: Background SVG presets integration

## Asset layout

```
packages/assets/backgrounds/
  dawn.svg ... nebula.svg        # 14 source SVGs (served by desktop publicDir)
  exports/
    dawn.webp ... nebula.webp     # 14 mobile exports (committed, 2400x1500)
  _archive/                       # none; legacy jpg/webp deleted after QA
```

- Desktop: Vite `publicDir` is `packages/assets`, so `presetUrl(id)` → `/backgrounds/<id>.svg`.
- Mobile: `PRESET_BACKGROUNDS[id]` → `require(".../backgrounds/exports/<id>.webp")`.
- The submitted zip moves to `.test-artifacts/` (gitignored) after extraction; it must never stay in `packages/assets`.

## Core metadata

`packages/core/src/themes.ts`:

- `ThemePreset.ext` becomes `"svg"` for every preset; the type adds `"svg"`.
- Add `tone: "light" | "dark"` per preset (artwork luminance class), plus `presetTone(id)`.
- `PRESET_EXT` map is no longer needed for mixed jpg/webp; `presetUrl` defaults to `svg`.
- `PRESET_TONES` exported for UI scrim decisions.

Initial tone classification (finalized after desktop/mobile screenshots):

| tone | presets |
|---|---|
| dark | night, nebula, aurora, city, canyon, sea, dawn |
| light | forest, desert, bloom, alpine, autumn, lake, sakura |

## Desktop

- `MainPane` currently computes `themeLight` only for color themes. Extend it:
  `themeLight = theme.color ? colorLight : theme.preset ? presetTone(theme.preset) === "light" : false`.
- `.main.on-image.on-light` styles already exist and can be reused for light preset artwork.
- No CSS background changes needed beyond the URL extension.

## Mobile

- `ImageBackground` + `resizeMode="cover"` stays; only the `require()` targets change to `exports/*.webp`.
- Scrim (`styles.scrim`) is tone-aware:
  - dark artwork: current values (`0.24` light / `0.56` dark)
  - light artwork: stronger (`0.42` light / `0.62` dark)
- Keep the scrim in one place (`list/[id].tsx`); do not add per-screen copies.

## Generation pipeline

- Add `sharp` as a root devDependency (prebuilt binaries; librsvg SVG rendering).
- `scripts/gen-backgrounds.mjs`:
  1. glob `packages/assets/backgrounds/*.svg`
  2. render each at 2400×1500 (`fit: "cover"`), WebP quality 85, effort 5
  3. write `exports/<id>.webp`
  4. print a size table and fail if any source is missing or an output exceeds a sanity cap (e.g. 400 KB)
- The script is idempotent; exports are committed so mobile builds don't depend on it.

## Verification / tests

- New `tests/backgrounds.test.ts`:
  - every `THEME_PRESETS` id has `backgrounds/<id>.svg` and `backgrounds/exports/<id>.webp`
  - SVG has `viewBox="0 0 1920 1200"`, no `<image>`, no `<filter`
  - every preset has a valid `tone`, and `presetUrl(id)` ends with `.svg`
- Visual QA:
  - desktop: launch Tauri, apply each preset in light and dark mode, screenshot
  - mobile: Expo Go, check full-bleed background, picker thumbnails, and scrim readability
- Commands: `npx vitest run`, desktop `tsc --noEmit`, `npm run build`, mobile `typecheck`.

## Risks & mitigation

- **librsvg vs Chromium rendering differences**: artwork only uses gradients/paths/opacity; verify exports visually against desktop.
- **Light artwork hurts white text**: tone + stronger scrim; verify on screenshots.
- **New devDependency**: `sharp` is already common; if unavailable, fall back to `@resvg/resvg-js` for PNG then convert.
- **Lost originals**: old raster files stay tracked until QA passes; deletion is a separate commit for easy rollback.

## Rollback

- Revert the feature commit; old raster assets are restored from git history.
- Keep the SVG sources and generation script (they are additive and harmless).
