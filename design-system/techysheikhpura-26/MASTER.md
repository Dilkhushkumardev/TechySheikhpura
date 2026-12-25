# Design System Master File — TechySheikhpura '26

> **SOURCE OF TRUTH:** Aligned with the live **TechySheikhpura '26** repository theme (`tailwind.config.js`, `src/index.css`, and `index.html`) for Government Engineering College, Sheikhpura.
> Check `design-system/techysheikhpura-26/pages/[page-name].md` first if a page-specific override exists; otherwise strictly follow these tokens and component rules.

---

**Project:** TechySheikhpura '26 (`GEC Sheikhpura`)
**Theme Aesthetic:** TechVerse Cyber Void Dark UI (`Fuchsia / Pink / Purple / Emerald Glassmorphism`)
**Entry Policy:** 100% Free Entry (`₹0`) across all events, passes, and squad registrations

---

## Global Rules

### Color Palette (Repo Exact Tokens)

| Role | Hex / Value | Token / Tailwind |
| ---- | ----------- | ---------------- |
| Void Background | `#020003` | `--bg-primary` / `bg-background` |
| Deep Surface | `#050308` / `#080512` | `bg-navy-900` / `bg-navy-850` (inputs & headers) |
| Card Glass | `#0b0b11` | `--bg-card` / `.glass-card` |
| Card Elevations | `linear-gradient(155deg, rgba(17,13,27,0.86), rgba(9,8,15,0.88))` | `.glass-card` |
| Primary Glow (Fuchsia) | `#e879f9` / `#d45d8c` | `--accent-fuchsia` / `techverse-fuchsia` |
| Signature Pink | `#ff8cb8` | `--accent-pink` / `techverse-pink` |
| Accent Purple / Violet | `#a855f7` / `#e293e0` | `--accent-purple` / `techverse-purple` |
| Secondary Accent (Emerald) | `#34d399` | `--accent-emerald` / `emerald-400` |
| HUD Cyan | `#00f0ff` | `techverse-cyan` |
| Gold (Winners / Results) | `#fbbf24` / `#f59e0b` | `amber-400` / `amber-500` |
| Foreground Text | `#f1f5f9` / `#cbd5e1` | `slate-100` / `slate-300` |
| Muted Text (WCAG AA) | `#94a3b8` | `slate-400` |
| Border Default | `rgba(255, 255, 255, 0.12)` | `border-white/10` / `border-white/15` |
| Border Hover / Active | `rgba(232, 121, 249, 0.48)` | `border-fuchsia-500/45` |
| Focus Ring | `#e879f9` | `:focus-visible` (`2px solid #e879f9`) |

---

### Typography (Repo Exact Google Fonts Stack)

- **Hero & Display (`h1, h2`):** `Oxanium` (`font-display`)
- **Section & Card Headings (`h3–h6`):** `Space Grotesk` (`font-heading`)
- **UI Body & Forms:** `Plus Jakarta Sans` (`font-sans`)
- **Telemetry, Badges, Code & Mono Nav:** `JetBrains Mono` (`font-mono`)
- **Banner / Footer Credits:** `Barlow Condensed` (`font-condensed`)

**Google Fonts Import (`index.html`):**

```html
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=JetBrains+Mono:wght@400;600;700;800&family=Oxanium:wght@500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
```

---

### Architectural Surfaces & Utilities (`src/index.css`)

- `.cyber-grid-bg`: Subtle 56px × 56px architectural blueprint grid (`rgba(217, 70, 239, 0.055)` & `rgba(168, 85, 247, 0.05)`).
- `.cyber-section-divider`: 1px glowing gradient separator with centered rotated fuchsia diamond node.
- `.glass-card`: Frosted obsidian gradient (`backdrop-filter: blur(20px)`), hover lift `-3px`, fuchsia border + emerald glow shadow.
- `.holo-card`: Diagonal holographic glass sheen sweep on hover.
- `.hud-corners`: Tech HUD top-left fuchsia + bottom-right emerald corner brackets.
- `.techverse-border-glow`: Animated multi-stop gradient border (`#e879f9 -> #a855f7 -> #34d399 -> #ec4899`).
- `.text-gradient-techverse`: Signature heading gradient (`#ffffff -> #ff8cb8 -> #e293e0 -> #c084fc`).

---

## Component Specs

### Buttons & Touch Targets

- **Primary CTA:** Fuchsia-Pink-Purple gradient (`bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600`) + `shadow-glow-fuchsia`, white bold monospace uppercase label, minimum height `44px`.
- **Secondary CTA:** Emerald dark glass (`bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300`), minimum height `44px`.
- **Ghost / Utility Button:** Dark surface (`bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200`).
- **Gold Winner Upgrade CTA:** Amber-Gold gradient (`from-amber-500 to-yellow-600 text-black`) reserved exclusively for winner distinction cards & Gold Certificates.

### Cards

- Default Card Container: Rounded `rounded-3xl` (or `rounded-2xl` in Admin console), surface `bg-[#0b0b11]/85` + `.glass-card`, crisp `border-white/10 hover:border-fuchsia-400/55`, internal padding `20px–32px`.
- Admin Ops Cards: Dark cyber violet gradient (`from-[#0e071c] via-[#080512] to-[#05030b]`) + category border tint (`fuchsia-500/35`, `emerald-500/35`, `amber-500/35`).

### Inputs & Forms

- Surface: Dark obsidian (`bg-[#080512]` / `bg-[#030107]`), border `border-white/15`, rounded `rounded-xl`, `min-h-[44px]`.
- Placeholders: `placeholder:text-slate-400` (`>= 4.5:1` contrast on `#080512` dark input background).
- Focus State: `focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-500/30` plus global `:focus-visible`.

### Modals & Dialogs (`useDialogA11y`)

- Scrim Backdrop: `fixed inset-0 z-50 bg-black/85 backdrop-blur-xl`.
- Modal Surface: `bg-[#0b0b11]` (or `#09080f`), `border border-fuchsia-500/40 rounded-3xl shadow-2xl`.
- Accessibility: Focus trap (`Tab` / `Shift+Tab`), initial focus, body scroll lock, `Escape` dismissal, restore focus on close, and `min-h-[44px] min-w-[44px]` close (`X`) button.

---

## Anti-Patterns (Do NOT Use)

- ❌ **Light backgrounds or white modals** inside TechySheikhpura dark UI (`#020003` dark-only theme)
- ❌ **Raw Matrix `#00FF41` / `#FF3333` clash** that overrides the signature Pink/Fuchsia/Emerald TechVerse palette
- ❌ **Low-contrast muted text** (`slate-500` or darker on `#0b0b11` — keep muted copy at `slate-400` `#94a3b8` or brighter)
- ❌ **Emojis as structural UI icons** — always use crisp vector SVG icons from `lucide-react`
- ❌ **Sub-44px mobile interactive controls** or overlapping bottom floating action buttons (`TechyBot` bottom-left, Audio/Top bottom-right)
- ❌ **Removed focus outlines** without a visible `:focus-visible` indicator
- ❌ **Non-pausable tickers/animations** or ignoring `prefers-reduced-motion`

---

## Pre-Delivery Checklist

- [x] Repo TechVerse dark palette (`#020003`, `#0b0b11`, `#ff8cb8`, `#e879f9`, `#a855f7`, `#34d399`) synchronized across all pages & `MASTER.md`
- [x] Lucide vector icons used consistently (no structural UI emojis)
- [x] `scroll-padding-top: 7.5rem`, `:focus-visible` rings, and `useDialogA11y` focus traps active on all dialogs
- [x] `prefers-reduced-motion` respected + Marquee Pause/Resume control available
- [x] Mobile `375px` touch targets `>= 44px` and bottom FABs non-overlapping
- [x] Verified via `npx oxlint`, `npx tsc -b`, `npx vite build`, `npm test`, and GitHub Actions CI + Pages deploy
