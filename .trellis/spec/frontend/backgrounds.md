# Background Assets Pipeline

> Contract for the 14 theme preset backgrounds: SVG sources, desktop vector rendering, mobile WebP exports, and tone-based contrast.

---

## 1. Scope / Trigger

Use this spec when you add, replace, rename, or restyle a preset background, change its light/dark tone, or touch the mobile scrim. The pipeline crosses three layers: core metadata → desktop CSS → mobile asset mapping.

---

## 2. Signatures

```ts
// packages/core/src/theme/themes.ts
export interface ThemePreset {
  id: string;
  name: string;
  labelKey: MessageKey;
  ext?: "jpg" | "webp" | "svg";
  tone: "light" | "dark";
}

export function presetUrl(id: string): string;      // `/backgrounds/${id}.svg`
export function presetTone(id: string): "light" | "dark"; // unknown id → "dark"
```

- Desktop: `apps/desktop/vite.config.ts` uses `publicDir: false` with a whitelist plugin (`desktopAssetsPlugin`) serving and copying only `packages/assets/logo.png` → `/logo.png` and `packages/assets/backgrounds/desktop/<id>.svg` → `/backgrounds/<id>.svg`. Mobile SVGs and WebP exports never enter `apps/desktop/dist/`.
- Mobile: `apps/mobile/src/theme/backgrounds.ts` maps each id to `packages/assets/backgrounds/exports/<id>.webp`.

---

## 3. Contracts

### Asset layout

```
packages/assets/backgrounds/
  desktop/<id>.svg        # landscape source (1920x1200) — desktop
  mobile/<id>.svg         # portrait source (1080x1920) — mobile
  exports/<id>.webp       # portrait export (1800x3200), committed
```

- Desktop: `presetUrl(id)` → `/backgrounds/<id>.svg` (landscape, vector).
- Mobile: `PRESET_BACKGROUNDS[id]` → `exports/<id>.webp` (portrait export). A 16:10 landscape image on a 9:19.5 phone would keep only ~29% of the width, so mobile **must** use the portrait source/export.
- SVG requirements (both variants): `preserveAspectRatio="xMidYMid slice"`, no `<image>`, no `<filter>`/`feTurbulence`, no external URLs, roughly ≤ 40 elements. Landscape needs `viewBox="0 0 1920 1200"`; portrait needs `viewBox="0 0 1080 1920"` with the subject inside the middle 55–80% band.
- Preset IDs are persisted in `db.shared` (list and smart-view themes). **Never rename an existing id**; add a new one instead.
- Adding a preset requires: `THEME_PRESETS` entry + `desktop/<id>.svg` + `mobile/<id>.svg` + `exports/<id>.webp` + i18n labels in `en.ts`/`zh-CN.ts`.

### Generation script

`node scripts/gen-backgrounds.mjs`

- Reads every `packages/assets/backgrounds/mobile/*.svg` (portrait sources).
- Rasterizes at `density = 72 * 1800 / 1080` (native 1800 px wide, no upscale blur) and writes `exports/<id>.webp` at 1800×3200, quality 85.
- Fails when there are no sources or when any output exceeds 500 KB.
- Re-running must be byte-for-byte idempotent; commit the exports so mobile builds do not depend on the script.

### Tone rules

| Layer | Dark artwork | Light artwork |
|---|---|---|
| Desktop header text | white (`.main.on-image`) | dark (`.main.on-image.on-art-light`) in **both** UI modes |
| Desktop welcome card | dark frosted, white text | same dark frosted, white text (`.on-photo`) |
| Mobile scrim (light UI) | `rgba(12, 16, 24, 0.24)` | `rgba(12, 16, 24, 0.42)` |
| Mobile scrim (dark UI) | `rgba(12, 14, 18, 0.56)` | `rgba(12, 14, 18, 0.62)` |

`.on-light` is reserved for light **color themes** (its `var(--text)` becomes white in dark mode). Preset artwork must use `.on-art-light` instead.

---

## 4. Validation & Error Matrix

| Condition | Result |
|---|---|
| `THEME_PRESETS` id has no landscape SVG | `tests/backgrounds.test.ts` fails |
| `THEME_PRESETS` id has no portrait SVG | `tests/backgrounds.test.ts` fails; mobile would fall back to a stretched landscape crop |
| SVG has `<image>`/`<filter>` | test fails |
| Export missing, empty, or not 1800×3200 | test fails; Metro bundle fails on `require` |
| Invalid `tone` value | TypeScript error; runtime `presetTone` falls back to `"dark"` |
| Legacy `.jpg`/`.webp` left in `packages/assets` | served publicly on desktop and may bloat the bundle; delete after QA |
| Source zip left in `packages/assets` | copied into the production build; keep it in `.test-artifacts/` |
| Light artwork without `on-art-light` | white header text on light background in dark UI |

---

## 5. Good / Base / Bad Cases

- **Good**: new dark artwork, `tone: "dark"`, SVG + regenerated export, tests and desktop/mobile screenshots pass.
- **Base**: light artwork gets `on-art-light` on desktop and the stronger scrim on mobile; welcome card remains dark frosted with white text.
- **Bad**: light artwork reuses `.on-light`; in dark UI mode `var(--text)` is near-white and the header disappears.

---

## 6. Tests Required

- `tests/backgrounds.test.ts` assertions:
  - 14 unique ids; every preset `ext === "svg"`; `tone` is `"light"` or `"dark"`.
  - `presetUrl(id) === "/backgrounds/<id>.svg"`.
  - Landscape source `backgrounds/desktop/<id>.svg` exists, non-empty, viewBox `0 0 1920 1200`, no `<image>`/`<filter>`.
  - Portrait source `backgrounds/mobile/<id>.svg` exists, non-empty, viewBox `0 0 1080 1920`, no `<image>`/`<filter>`.
  - `exports/<id>.webp` exists, is a RIFF/WEBP file, and is 1800×3200 (checked with `sharp`).
- Manual QA: desktop screenshots for all presets in light and dark modes; mobile check of full-bleed background, picker thumbnails, and scrim.

---

## 7. Wrong vs Correct

### Wrong
```ts
// mobile still pointing at deleted photos
sea: require("../../../../packages/assets/backgrounds/sea.jpg")
```
```css
/* light artwork in dark UI → var(--text) is white */
.main.on-image.on-light .main-title { color: var(--text); }
```

### Correct
```ts
sea: require("../../../../packages/assets/backgrounds/exports/sea.webp")
```
```css
.main.on-image.on-art-light .main-title { color: #1f1f1f; }
```
```bash
node scripts/gen-backgrounds.mjs   # regenerate exports after editing an SVG
```
