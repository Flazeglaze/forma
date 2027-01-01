---
name: Forma — Midnight Glass
description: A mobile-first, dark glossy glassmorphic workout tracker and planner.
colors:
  obsidian-0: "#070B14"
  obsidian-1: "#0D1424"
  glass-surface: "rgba(17, 25, 40, 0.65)"
  glass-inner: "rgba(255, 255, 255, 0.04)"
  rim-strong: "rgba(255, 255, 255, 0.16)"
  rim-soft: "rgba(255, 255, 255, 0.05)"
  specular-top: "rgba(255, 255, 255, 0.42)"
  inner-border: "rgba(255, 255, 255, 0.08)"
  text-primary: "#F8FAFC"
  text-secondary: "#94A3B8"
  accent-indigo: "#818CF8"
  accent-indigo-deep: "#4F46E5"
  accent-cyan: "#67E8F9"
  accent-cyan-deep: "#0891B2"
  success: "#34D399"
  danger: "#FB7185"
  glow-indigo: "rgba(99, 102, 241, 0.12)"
  glow-cyan: "rgba(34, 211, 238, 0.12)"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.01em"
  metric:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum 1, lnum 1"
  input:
    fontFamily: "Manrope Variable, Manrope, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "999px"
spacing:
  "2xs": "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  "2xl": "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent-indigo-deep}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "48px"
    typography: "{typography.title}"
  button-secondary:
    backgroundColor: "{colors.glass-inner}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
    typography: "{typography.label}"
  glass-card:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    padding: "18px"
  inner-surface:
    backgroundColor: "{colors.glass-inner}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "12px"
  input:
    backgroundColor: "{colors.glass-inner}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "44px"
    typography: "{typography.input}"
  chip:
    backgroundColor: "{colors.glass-inner}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "44px"
    typography: "{typography.label}"
  bottom-nav:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.lg}"
    padding: "8px"
    height: "68px"
  set-cell:
    backgroundColor: "{colors.glass-inner}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    height: "44px"
    typography: "{typography.title}"
  tag-pill:
    backgroundColor: "{colors.glass-inner}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.pill}"
    padding: "0 11px"
    height: "28px"
    typography: "{typography.label}"
  pr-badge:
    backgroundColor: "rgba(52, 211, 153, 0.13)"
    textColor: "{colors.success}"
    rounded: "{rounded.pill}"
    padding: "0 9px"
    height: "26px"
    typography: "{typography.label}"
  wheel-picker:
    backgroundColor: "rgba(13, 20, 36, 0.92)"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    height: "220px"
  summary-modal:
    backgroundColor: "rgba(13, 20, 36, 0.93)"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    padding: "22px"
  save-chip:
    backgroundColor: "rgba(52, 211, 153, 0.08)"
    textColor: "{colors.success}"
    rounded: "{rounded.pill}"
    padding: "0 10px"
    height: "30px"
    typography: "{typography.label}"
  button-danger:
    backgroundColor: "rgba(251, 113, 133, 0.32)"
    textColor: "#FFF1F2"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
    typography: "{typography.label}"
---

# Design System: Forma — Midnight Glass

## Overview

**Creative North Star: "Midnight Glass Gym"**

Forma keeps the focused training truth of the old light dashboard — Manrope for interface text, Barlow Condensed for the confident display voice, and six muscle groups — and moves it into a dark gym at night. The surface is deep obsidian glass with a cool indigo and cyan light source behind it. Cards are thick panes with a bright top-left rim and a soft top-down sheen. Numbers and controls sit on flat inner surfaces so they stay crisp over the glass.

The app is **mobile-first** and built for one hand at the rack or on the bench. The composition is a single column with 16px screen padding and 14px gaps below 768px. A frosted bottom bar holds three jobs: Dashboard, Workout Log and Planner. Motion is short and functional — sheet rise, tab cross-fade, bar growth, timer countdown — and never blocks input. It stays on transform and opacity for 60fps.

**Key Characteristics:**
- Deep obsidian ground with two low-opacity glow orbs (indigo, cyan) at about 12%.
- Two depth levels: blurred glass panes for sections, flat inner surfaces for data and inputs.
- Off-white tabular numbers, cool slate secondary text, indigo-to-cyan action color.
- Mobile-first single column; desktop widens into a calm two-column grid, not a different product.
- Display voice stays in screen titles; all data, labels and buttons use Manrope.

## Colors

The palette is **Restrained**: an obsidian neutral family carries the whole surface; indigo and cyan appear only as the light behind the glass and as the action/selection color.

### Primary
- **Signal Indigo** (`accent-indigo` / `accent-indigo-deep`): primary buttons, active tab indicator, selected chips, focus treatment and the first stop of the glow. Deep indigo carries white text; light indigo carries text/icons on dark glass.
- **Coolant Cyan** (`accent-cyan` / `accent-cyan-deep`): the second stop of action gradients, rest-timer progress, live-session marker and chart highlights. Use it with indigo, never as a second competing accent.

### Neutral
- **Obsidian Ground** (`obsidian-0` → `obsidian-1`): page background gradient from near-black blue to slate navy.
- **Smoked Glass** (`glass-surface`): Level 1 card fill over the ground. Always paired with blur and the specular rim.
- **Flat Inner** (`glass-inner` + `inner-border`): Level 2 surfaces for inputs, set rows, routine rows and badges. Never blurred.
- **Chalk** (`text-primary`): numbers, headings, primary copy.
- **Cool Slate** (`text-secondary`): supporting copy, labels, inactive icons, placeholders.

### Semantic
- **Mint** (`success`): completed sets, saved state, "Goal met".
- **Coral** (`danger`): destructive actions and validation errors. Use text-safe `#FDA4AF` on dark surfaces.

### Named Rules
**The Two Depth Levels Rule.** A surface is either blurred glass (Level 1) or flat inner material (Level 2). Never blur an input, set row, list row or badge, and never nest a Level 1 card inside another Level 1 card.

**The 12% Glow Rule.** Background orbs stay at about 12% opacity. Glow supports depth; it never competes with numbers or adds a third accent.

## PWA & Static Hosting

- Vite uses `base: './'` and every link in `index.html` is relative (`./favicon.svg`, `./apple-touch-icon.png`, `./manifest.webmanifest`), so the built app runs from a GitHub Pages project subpath or any static host root.
- `public/manifest.webmanifest`: name “Forma — Workout tracker & planner”, short name “Forma”, `start_url: "./"`, `scope: "./"`, `display: "standalone"`, portrait orientation, background and theme `#070b14`, icons 192 and 512 (`any`) plus a 512 maskable icon. The 180px Apple touch icon is rendered from the same Midnight Glass tile as `favicon.svg`.
- `index.html`: `viewport-fit=cover` with zoom left enabled, `theme-color #070B14`, `color-scheme: dark`, mobile and Apple web-app meta, `apple-mobile-web-app-status-bar-style: black-translucent`, title “Forma”.
- **Offline shell service worker:** `src/service-worker.js` is the worker source. The Vite build writes `dist/sw.js` with `__FORMA_PRECACHE__` filled from every built file as a relative URL (`./index.html`, `./assets/…`, fonts, icons, manifest) and `__FORMA_SW_VERSION__` replaced by a hash of those files. `useAppUpdate` (`src/lib/appUpdate.ts`) registers `new URL('./sw.js', document.baseURI)` on window load in production builds only, so the registration URL and scope follow the deploy folder (root or subpath). It also calls `registration.update()` when the document becomes visible again, so returning to the app on a phone can show the update notice without closing it, and on a 30-minute `setInterval` while the page stays visible, so a long open session checks too (hidden pages skip the timer and check on return). Install precaches every file into `forma-shell-<hash>`. The worker does not skip the wait on its own: a new version installs in the background and waits. When a worker is installed while a controller already exists, or `registration.waiting` is present, the app shows `UpdateNotice` (`src/components/UpdateNotice.tsx`): a full-width glass button in `.notice-stack` above the bottom nav, stacked with the toast (same surface, 14px blur, indigo refresh icon, 56px tap target). Tapping it posts `{ type: 'SKIP_WAITING' }` to the waiting worker; the worker calls `skipWaiting()` only on that message, `clients.claim()` fires `controllerchange`, and the page reloads once (3s fallback reload). Without a tap, the new version activates after every tab and window of the old version closes. Activate then deletes older `forma-shell-*` caches (other caches are left alone) and claims open pages, so pages never mix two builds. Any page load (`navigate`) inside the scope returns the cached `./index.html`; other in-scope GET requests come from the cache, and an uncached request goes to the network. There is no runtime caching, and cross-origin requests are not touched. After the first online visit, the app opens with no network. After a deploy, the next online visit shows the update notice; one tap applies the update.

## Typography

**Display Font:** Barlow Condensed (600/700, with Arial Narrow fallback) — inherited brand voice.
**Body Font:** Manrope Variable (400–800, with system-ui fallback) — inherited body voice.
**Numeric Font:** Manrope Variable with `font-variant-numeric: tabular-nums` and `tnum` on every metric, input and set row.

**Character:** Barlow Condensed gives screen titles a sharp athletic cadence. Manrope keeps controls, labels and data calm, legible and aligned.

### Hierarchy
- **Display** (Barlow Condensed 600, 40px mobile / 48px desktop, 0.98 line-height, -0.01em): screen titles and the brand wordmark. Never used for data or buttons.
- **Headline** (Manrope 700, 20px, 1.2): card headings that own a section, such as "Today's session" or "Weekly schedule".
- **Title** (Manrope 600, 15px, 1.3): list titles, exercise names, button text.
- **Body** (Manrope 400, 14px, 1.55): supporting copy, max 65–75ch.
- **Label** (Manrope 600, 12px, 0.01em): field labels, badges, tab labels, metadata.
- **Metric** (Manrope 700, 28px, 1): KPI numbers and large counters. Tabular, off-white; unit sits smaller on the baseline.
- **Input** (Manrope 600, 16px, 1.2): all editable fields. 16px prevents iOS zoom on focus.

### Named Rules
**The Data Is Manrope Rule.** Display condensed type is for screen titles and the wordmark only. Every number, unit, input, table cell and button label is Manrope with tabular numerals.

## Layout

- **Mobile (<768px):** single-column stack, 16px screen side padding, 14px gap between glass cards, 116px bottom clearance for the fixed glass nav. Nothing scrolls horizontally at 375px (or at 320px).
- **Tablet and desktop (≥768px):** centered frame up to 1120px with 24px screen padding and 18px card gaps. Dashboard top row is the hero card (1.15fr) beside a stacked KPI pair (0.85fr); second row is the muscle chart (1.1fr) beside recent history (0.9fr). Planner and Workout Log stay as centered 820px columns. The bottom nav becomes a floating 460px glass dock.
- **Touch targets:** every button, tab, chip, set cell, check-off control and wheel row is at least 44×44px, including icon, clear and toast-close buttons. Decorative tag pills are 28px tall inside a 44px-tall hit area.

## Elevation & Depth

Depth is a **two-layer material system**, not a shadow scale. Page ground is flat gradient. Level 1 glass panes float with a blurred, desaturated fill, a top-down glossy sheen, a 1px specular rim that fades from top-left to bottom-right, and a soft ambient shadow. Level 2 inner surfaces are optically flat: 4% white fill, 8% white border, no blur, no shadow. Modals and the bottom nav use the same glass language; the rest timer and toast sit on a near-opaque glass fill for legibility.

Primary KPI cards add one more layer: a glossy top-edge specular highlight. A 1px light line fades in from the sides along the top edge, over a soft bloom that falls from the top center. The bloom stays behind the content and stays subtle, so labels and notes keep 4.5:1 or better. Chart tracks, chart footers and history row dividers use stronger edges so bars and values stay readable on dark glass.

### Shadow Vocabulary
- **Glass ambient** (`0 18px 40px -20px rgba(2, 6, 18, 0.9), 0 2px 10px rgba(2, 6, 18, 0.35)`): every Level 1 card.
- **Action glow** (`0 14px 34px -14px rgba(79, 70, 229, 0.65)`): primary buttons and the Start Today's Workout CTA only.
- **Dock lift** (`0 -10px 36px -16px rgba(2, 6, 18, 0.9)`): fixed bottom navigation and overlays.
- **Specular rim** (1px pseudo-border gradient `rim-strong` → `rim-soft`): glass cards, dock and sheets.

### Named Rules
**The Glass Keeps Its Edge Rule.** Every blurred pane carries both the sheen and the rim; remove either one and it stops being glass, so it becomes a plain panel instead. Primary actions may add action glow; inner surfaces never carry shadow.

**The 14px Blur Cap Rule.** `backdrop-filter` blur stays at 14px or less on every surface: glass cards, the CTA, the bottom nav, sheets, the rest timer and the toast. Higher values cost scroll frames on mobile browsers.

**The KPI Specular Rule.** Primary KPI cards carry the top-edge specular line and soft top bloom built from `specular-top`. The bloom sits behind the text and never pushes label or note contrast below 4.5:1.

## Shapes

Cards and sheets use a 16px corner radius. Inputs, set rows, routine rows, buttons and segmented tabs use 12px. Small reorder/icon buttons use 12px; badges, filter chips and status pills are full pills. Borders are always 1px. No hard offset shadows, no angled clip paths, no decorative gradients outside the glass sheen, glow orbs and primary action.

## Components

### Buttons
- **Shape:** 12px radius, 44–48px tall, Manrope 600–700 13–15px.
- **Primary:** indigo-to-cyan gradient over glass (`#4F46E5` → `#2563EB` → `#0891B2`), white text, action glow, 16px inline padding. Used for Start, Finish, Save routine, New routine.
- **Secondary / Ghost:** flat inner surface, 8% border, white text. Used for Add exercise, Cancel, Start empty workout, Edit, Export Backup, Import Backup and Keep data.
- **Danger:** coral-tinted glass gradient (`rgba(251, 113, 133, 0.32)` → `rgba(190, 42, 66, 0.38)`), white-rose text, 44px tall, coral shadow tint. Used only for Replace all data and Clear all data inside confirmation sheets; the dashboard Clear Data trigger is a secondary button with coral text and a 28% coral border.
- **Icon button:** 40–44px square, flat inner surface or transparent ghost, slate icon; danger hover uses coral tint.
- **Hover / Focus / Active:** hover lifts by 1px (transform only); active scales to 0.985; focus-visible shows a 2px cyan ring with 2px offset. Disabled drops to 40% opacity and loses glow.
- **Start Today's Workout CTA:** full-width 72–84px tall glass button with an indigo/cyan internal tint, bright rim, action glow, left title + session meta, right 44px round play badge. It spans the hero card's width.

### Chips / Badges
- **Style:** 1px `inner-border`, 4% white fill, chips are pill-shaped with slate text and a 44px touch height; decorative pills (tag pills, PR badges) are 26–28px tall.
- **State:** selected chip uses indigo tint fill, light indigo text and border; muscle badges are neutral pills; "Today" and "In progress" use cyan dot/tint; custom badges use a quiet indigo pill.
- **Set tag pills:** icon + label at 11px/700, one tint per tag — Warm-up slate, Working indigo, Drop Set cyan, Failure coral. The pill is 28px tall and sits in a transparent 44px-tall hit area.
- **PR badges:** mint tint fill (`rgba(52, 211, 153, 0.13)`), 36% mint border and `--success-text` label with an 11px trophy icon. They pop in with a 240ms scale/opacity keyframe (`pr-pop`).
- **Save status chip:** non-interactive status pill in the header (30px tall, 10.5px/600, Icons 12px). Saved: mint 8% tint, 26% mint border, `--success-text` label “Saved offline”. Failure: coral 12% tint, 42% coral border, `--danger-text` label “Not saved”. It has `role="status"` and `aria-live="polite"`; its `title` explains the failure, and the Data & backup alert repeats the fix in the body. As a status readout it is not a touch target, so it stays below 44px.

### Cards / Containers
- **Level 1 glass card:** 16px radius, 18px mobile / 22px desktop padding (24px for the hero card), glass sheen + specular rim + ambient shadow, `backdrop-filter: blur(14px)`.
- **Level 2 inner surface:** 12px radius, 4% white fill, 8% border, no blur, 12px padding. Used for set rows, routine exercise rows, day schedule rows, editor exercise blocks and set inputs.
- **No nesting:** an inner surface may live in a glass card; a glass card never lives in another glass card.
- **KPI cards:** Level 1 glass plus the glossy top-edge specular highlight (1px `specular-top` line fading at both ends over a soft top-center bloom).
- **Data marks:** muscle chart tracks use a 10% border and 7% fill; chart footers and history row dividers use `inner-border`. Values and totals stay off-white or cool slate at 11.5px or larger, with tabular numerals.
- **Data & Backup Card:** Level 1 glass card at the end of the Dashboard. A single `.data-meta` line lists totals with tabular numerals and ends in “saved on this device” or, while saves fail, “not saved yet”. A coral `.data-alert` (`role="alert"`) appears while `saveStatus` is `full` or `unavailable` and names the fix (export a backup, free space, leave private browsing). Actions stack as full-width 44px secondary buttons on mobile (Export Backup, Import Backup, coral-tinted Clear Data) and become one row of three 164px buttons at ≥768px. Inline `.data-error` (`role="alert"`) reports rejected files under the actions. The file input is `hidden` and opened by the Import Backup button, so one control serves touch, mouse and keyboard. Long file names wrap with `overflow-wrap: anywhere`. No nested glass.

### Inputs / Fields
- **Style:** Level 2 material, 44px height, 12px radius, 16px Manrope 600 tabular text, slate placeholder at 4.5:1 or better.
- **Focus:** border shifts to light indigo with a 3px low-opacity indigo ring.
- **Error:** coral border and 3px coral tint ring, with message text below in `#FDA4AF`.
- **Number fields:** right-aligned optional; no spinners on mobile; `inputMode="decimal"` / `"numeric"`.

### Navigation
- **Bottom bar:** fixed, full-width frosted glass on mobile with safe-area inset; floating 460px dock at ≥768px. Three equal tabs: Dashboard, Workout Log, Planner. Inactive icon/text is slate; the active tab gets an indigo-tinted pill with a light indigo icon and label. A small cyan live dot on Workout Log marks an active session.
- **Planner sub-tabs:** a three-part inner segmented control (Routines / Schedule / Exercises). Selected part is a frosted/selected pill with white text; unselected is slate.

### Sheet (Routine editor, pickers, tags, backup dialogs)
- Native `<dialog>` shown as a bottom sheet on mobile (rounded top corners, full width, max 92dvh, compact `is-compact` variant full-width) and a centered modal on desktop (680px; compact `is-compact` 420px). Glass fill, sheen and rim, dimmed blurred backdrop (4px), 240ms transform/opacity entrance. Sticky footer; focus returns to the opener on close.
- **Import preview:** compact sheet titled “Import backup”. Level 2 file strip (name + “Exported 31 Dec 2026, 07:34” from `Intl.DateTimeFormat`), 2×2 Level 2 stat tiles (Workouts, Routines, PRs, Custom exercises), then a fieldset of two native radio rows (`label.import-option`, 56px+ hit area each; indigo tint when merge is active, coral tint when replace is active; native cyan focus ring from the global `:focus-visible` rule). The footer button reads “Merge backup” (primary) or “Replace all data” (`.btn-danger`); choosing replace also reveals a coral warning with the counts that will be removed. The Import Backup button keeps focus before the sheet opens so Cancel and both confirm choices return focus there.
- **Clear confirmation:** compact sheet titled “Clear all data?” listing workout history and PRs, routines and schedule, and custom exercises and settings with saved counts in a Level 2 list, plus a “This cannot be undone” tip. Footer: “Keep data” (secondary) and “Clear all data” (`.btn-danger`).

### Active Session (signature component)
- Session header glass card: live elapsed clock, sets completed / total and volume so far, shown in the chosen unit.
- Exercise glass cards open with a Level 2 reference strip: **Last** (the most recent session's sets for that exercise, in order) and **Best** (all-time heaviest completed working set). First-time exercises say so instead of showing zeros.
- Set rows use a five-column grid inside Level 2 surfaces: set index, previous-session matching set, weight cell, reps cell and a 44px check-off button. Weight and reps cells are 44px buttons that open the wheel picker sheet. Done rows get a mint-tinted row, keep the mint check and flatten the value cells to transparent.
- Under each set row sits a tag pill (Warm-up, Working, Drop Set, Failure) inside a 44px hit area, plus live PR badges: mint **Weight PR** / **Volume PR** chips that appear when a completed set beats the running best. Warm-up sets never earn PRs. Changing a tag re-evaluates badges at once.
- "+ Add set" appends a set with empty weight, empty reps and tag Working. Check-off needs reps; otherwise a coral row error asks for reps and no timer starts. A missing weight counts as bodyweight (0 kg).
- Rest timer: checking a set auto-starts a fixed glass bar above the nav with the exercise name, countdown, a 3px cyan-to-indigo progress line (GPU `scaleX`) and −15s, +15s, Skip. −15s clamps at zero (shows "Rest done", button becomes Done); +15s revives a finished rest with 15 more seconds. Total never drops below 1s.
- Finish: computes the summary first, saves the workout, clears the session, switches to Dashboard and opens the Workout Summary modal instead of a toast.
- Idle state teaches: shows today's scheduled routine, a quick-start list for other routines, and Start empty workout. No dead ends.
- The rest timer renders in a portal at `document.body` so it always floats above the bottom nav; the session stack adds bottom clearance so the finish card can scroll clear of it.

### Wheel Picker (drum roller)
- Shape: compact frosted sheet (`is-compact`), full-width bottom sheet on mobile and a 420px centered dialog at ≥768px, glass fill blur 14px, sheen + rim, same transform/opacity rise.
- Wheel: 5 rows × 44px = 220px tall scroller with `scroll-snap-type: y mandatory`, centered snap, hidden scrollbar, native momentum, `overscroll-behavior: contain`, top/bottom fade mask (18% each) and 88px top/bottom padding so the first and last option can center.
- Selection band: 44px glass band behind the active row with an `inset 0 1px 0` highlight and a top specular line (`--specular-top` via `.wheel-band::after`), soft white sheen over a translucent navy fill. It never blurs; the sheet is the only Level 1 pane.
- Active row: Manrope 800, off-white, `scale(1.16)`; neighbours stay slate at 50% opacity. Row emphasis animates only transform, opacity and colour.
- Grid: Weight 0–300 kg step 0.5 kg or 0–660 lbs step 2.5 lbs; Reps 1–100 step 1. Switching kg/lbs converts the draft on the grid and remounts the wheel at the converted row.
- Input: touch flick, mouse wheel, trackpad, row tap and keyboard (ArrowUp/Down ±1, PageUp/Down ±10, Home/End). Scroll-driven changes never start a programmatic scroll; keyboard and tap changes smooth-scroll to the row with a guard released by pointer, touch, wheel or `scrollend`.
- Footer: Clear (text button, applies immediately), Cancel (discard draft), Done (commit). Hint under the wheel: "Flick or scroll to set the weight/reps."
- Starting value: the set's current value, else the previous session's matching set index, else the nearest earlier set in this session, else 0 kg / the routine rep minimum. Unit toggle (`kg | lbs`, 56×44 buttons) sits above the wheel with a "Step 0.5 kg" hint.

### Set Tag Sheet
- Compact sheet titled "Set tag" with four 56px option rows: tag pill, one-line hint, check icon on the active row. Tapping an option applies it and closes the sheet.

### Workout Summary Modal
- Native `<dialog>` `.summary-dialog`: centered 420px glass panel (`rgba(13, 20, 36, 0.93)`, blur 14px, sheen + rim, 16px radius, max-height with internal scroll) over a `rgba(3, 7, 18, 0.74)` backdrop with 4px blur and opacity fade.
- Entrance: `summary-in` from `translateY(14px) scale(0.96)` + opacity 0 to none + opacity 1; closes on Done, the 44px close button, Escape or backdrop tap.
- Content: mint trophy medal, Barlow "Workout complete", routine name + short date, 2×2 Level 2 stat tiles (Volume in the display unit, Duration, Sets completed, PRs hit), PR list (exercise, Weight PR / Volume PR chips with set and volume) or an empty-state line, full-width primary Done.

## Do's and Don'ts

### Do:
- **Do** keep Level 1 glass and Level 2 inner surfaces strictly separate: blur only Level 1 panes, nav, sheets and overlays.
- **Do** use `font-variant-numeric: tabular-nums` and `tnum` on every number, input and set row.
- **Do** cap `backdrop-filter` blur at 14px on every surface, including the nav, sheets, timer and toast.
- **Do** store weight in kilograms and convert only for display and entry through `weightUnit` (kg or lbs), using the 0.5 kg / 2.5 lbs grid.
- **Do** keep warm-up sets out of PR detection and let every tag change re-evaluate badges immediately.
- **Do** give primary KPI cards the glossy top-edge specular highlight.
- **Do** maintain at least 4.5:1 contrast for body and placeholder text on the darkest and lightest glass states.
- **Do** keep touch targets at 44px or more and prevent horizontal overflow at 375px.
- **Do** persist routines, schedule assignments, custom exercises, settings, active session sets and completed workouts under the single versioned key `forma-fitness-state-v1`, and save on every state change.
- **Do** surface save failures three ways: the “Not saved” header chip, the Data & backup alert with its fix, and a `beforeunload` warning while `saveStatus` is not `saved`. Keep unreadable stored data under `forma-fitness-state-v1.unreadable` and start from a clean empty state instead of overwriting it.
- **Do** validate every backup file before showing the preview, include workout, routine, PR and custom exercise counts, require an explicit Merge with current data or Replace all data choice, and confirm Clear Data in a modal with counts and a “cannot be undone” note.
- **Do** keep `base: './'` in Vite, relative `./` paths for favicon, manifest, icons and service worker precache entries, and the PWA manifest plus viewport meta in sync with the obsidian and theme colors. Register the worker from `document.baseURI` so it works in a GitHub Pages subfolder; the build hash bumps the cache whenever a built file changes.
- **Do** honor `prefers-reduced-motion` and keep animation to transform and opacity around 150–250ms.

### Don't:
- **Don't** use Barlow Condensed for data, buttons, inputs or labels.
- **Don't** blur inputs, set rows, list rows or badges; blur belongs to Level 1 only.
- **Don't** add a third accent color or raise background glow above about 12% opacity.
- **Don't** use gradient text, colored side-stripe borders, hard offset shadows, or nested glass cards.
- **Don't** put kicker/eyebrow labels above headings; headings carry their own weight.
- **Don't** claim data is saved while `saveStatus` is failing, and don't clear or replace data without the confirmation or preview sheet.
- **Don't** depend on hover for any action; every action works by touch and keyboard.
