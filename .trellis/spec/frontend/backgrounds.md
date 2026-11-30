# Background Assets Pipeline

> Contract for the 14 theme preset backgrounds: SVG sources, desktop vector rendering, mobile WebP exports, and tone-based contrast.

---

## 1. Scope / Trigger

Use this spec when you add, replace, rename, or restyle a preset background, change its light/dark tone, or touch the mobile scrim. The pipeline crosses three layers: core metadata → desktop CSS → mobile asset mapping.

---

## 2. Signatures

```ts
// packages/core/src/themes.ts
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

- Desktop: Vite `publicDir` is `packages/assets`, so `presetUrl("sea")` → `packages/assets/backgrounds/sea.svg`.
- Mobile: `apps/mobile/src/theme/backgrounds.ts` maps each id to `packages/assets/backgrounds/exports/<id>.webp`.

---

## 3. Contracts

### Asset layout

```
packages/assets/backgrounds/
  <id>.svg            # source of truth (desktop uses directly)
  exports/<id>.webp   # mobile export, committed, 2400x1500
```

- SVG requirements: `viewBox="0 0 1920 1200"`, `preserveAspectRatio="xMidYMid slice"`, no `<image>`, no `<filter>`/`feTurbulence`, no external URLs, roughly ≤ 40 elements.
- Preset IDs are persisted in `db.shared` (list and smart-view themes). **Never rename an existing id**; add a new one instead.
- Adding a preset requires: `THEME_PRESETS` entry + `<id>.svg` + `exports/<id>.webp` + i18n labels in `en.ts`/`zh-CN.ts`.

### Generation script

`node scripts/gen-backgrounds.mjs`

- Reads every `packages/assets/backgrounds/*.svg`.
- Rasterizes at `density = 72 * 2400 / 1920` (native 2400 px wide, no upscale blur) and writes `exports/<id>.webp`, quality 85.
- Fails when there are no sources or when any output exceeds 400 KB.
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
| `THEME_PRESETS` id has no SVG | `tests/backgrounds.test.ts` fails; generation script skips it silently, so run tests |
| SVG has `<image>`/`<filter>` | test fails |
| Export missing or empty | test fails; Metro bundle fails on `require` |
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
  - `packages/assets/backgrounds/<id>.svg` exists, non-empty, has the expected viewBox, and contains no `<image>`/`<filter>`.
  - `packages/assets/backgrounds/exports/<id>.webp` exists and is non-empty.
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
