# OpenBuild Hub — Design System

## Concept: the build line
OpenBuild Hub turns requests into software. The signature element is the **build line**: five stations —
Idea → Proposals → Building → Beta → Released — drawn as a lit track (`src/components/build-line.tsx`).
It appears on the home hero, every idea card, the Idea Board navigation (`ideas/pipeline.tsx`), idea pages,
and product pages that were built for an idea. Everything else stays quiet so this stays memorable.

Colour follows meaning everywhere:

| Meaning | Colour (from the owner's palette) |
|---|---|
| Ideas, "share an idea" | Lyrical Copper |
| Collaboration, proposals, builders | Belladonna Purple (+ Dark Indigo) |
| Products, main actions, beta | Iguazu Blue (+ Salamanca Blue) |
| Released, scanned clean, success | Dark Emerald |
| Errors, reports | Madeira Red |
| Surfaces and text | Diamond Black, Darkest Tungsten, Anthracite, Gunmetal, the silvers, Arctic and English White |

## Colour architecture (`src/app/tokens.css`)
- **Layer 1 — brand palette (20 colours)**, chosen by the owner: `--c-diamond-black` … `--c-lyrical-copper`.
- **Layer 2 — 60 role tokens** in 7 families: Primary (10), Secondary (8), Neutrals (12), Accents (8),
  Semantic (8), Glass & spatial (8), Interaction (6). Each role is a palette colour, a mix of two palette
  colours (`color-mix(in oklab, …)`), or a palette colour with transparency.
- Light theme = `:root` (shown on the first visit, owner decision), dark theme = `.dark` (visitor can switch; the choice is remembered). In dark mode the deep paint colours are mixed
  toward silver when used as text, so text keeps ≥ 4.5:1 contrast.
- Tailwind names come from `@theme inline` in `globals.css`: `bg-surface`, `text-ink`, `text-ink-2`,
  `border-line`, `text-copper`, `bg-primary-soft`, `text-on-accent`, etc.
- Product logos and avatars pick a **palette pair** from the stored hue (`hueStyle()` in `src/lib/utils.ts`).
- **Rule:** no raw hex in components. The only hex values outside `tokens.css` are the `<meta theme-color>`
  values in `layout.tsx` and the static favicon `icon.svg` (both copied from the palette).

## Type
- Display: **Bricolage Grotesque** (headlines, numbers). Body: **Instrument Sans**. Mono: **JetBrains Mono**,
  only for hashes and version numbers. Tabular figures for all numbers (`tabular` utility).

## Surfaces and depth (`globals.css`)
- One light source from the top: every raised surface has a 1px inner top highlight.
- `elev-1` (cards), `elev-2` (important panels), `glass` / `glass-strong` (header, search, hero layers,
  download panel only), `lit-border` (a thin illuminated edge, used on 2–3 hero surfaces).
- Radius scale: 6 / 9 / 12 / 18 / 26 px — bigger means more important.
- Real 3D (perspective/rotate) only in the hero stage, product previews and showcase cards — never on data.

## Motion
- Library: **Motion for React** (`motion/react`), with `MotionConfig reducedMotion="user"`.
- One orchestrated moment: the hero layers arrive in story order (idea → build room → released app).
- Page transition (`src/app/template.tsx` + `.page-enter`): 220 ms CSS fade + 6px rise on navigation. CSS, not Motion, so pages are visible in the server HTML before JavaScript loads.
- Motion that answers actions: nav pill slide, tab underline, search dialog, wizard step change, similar-ideas reveal.
- Live pulse only on things that are actually in progress. All CSS motion is disabled under
  `prefers-reduced-motion`.
- Not used, on purpose: Three.js / React Three Fiber, GSAP, Lenis. The 3D needs are met with CSS
  perspective, which costs nothing on low-end Android phones (most visitors). Revisit only for a real 3D object.

## Previews
Until real screenshots exist, `ProductScreen` draws a preview that shows the **type** of software:
desktop window, phone, website, extension popup, template pages, script terminal (always dark, uses palette
colours directly — the one documented exception to the Layer 2 rule) or AI chat.

## Responsive
- Desktop: floating glass header. Phone: compact header + bottom tab bar (Explore, Ideas, Publish, Building, Makers).
- Hero 3D stage is desktop-only; phones get the same story flat.
- Horizontal snap rails replace long stacks on phones (trending, makers, type chips).

## Visual QA
- `node scripts/shots.mjs <outDir> / /explore …` — full-page screenshots, desktop + phone, dark + light,
  reports horizontal overflow and console errors.
- `node scripts/shot-view.mjs <outDir> <path> <theme> <width> <scrollY…>` — viewport screenshots.
- In Git Bash, prefix with `MSYS_NO_PATHCONV=1` so `/` paths are not rewritten.
