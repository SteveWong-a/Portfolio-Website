---
name: Steve Wong Portfolio
description: The Telemetry Observatory — dark-glass engineering showcase with reactive WebGL particle telemetry and adaptive performance.
colors:
  obsidian-space: "#0d1117"
  void-black: "#050505"
  glass-surface: "rgba(22, 27, 34, 0.75)"
  hairline-border: "rgba(48, 54, 61, 0.8)"
  electric-cyan: "#00FFFF"
  telemetry-violet: "#bc8cff"
  signal-green: "#3fb950"
  ice-white: "#f0f6fc"
  slate-text: "#c9d1d9"
  muted-steel: "#8b949e"
typography:
  display:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Fira Code, monospace"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Fira Code, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.08em"
rounded:
  sharp: "2px"
  sm: "4px"
  md: "6px"
  xl: "12px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "32px"
  xl: "48px"
  section: "96px"
components:
  button-primary:
    backgroundColor: "{colors.ice-white}"
    textColor: "{colors.obsidian-space}"
    rounded: "{rounded.md}"
    padding: "12px 24px"
  button-outline-cyan:
    backgroundColor: "transparent"
    textColor: "{colors.electric-cyan}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  card-glass:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.slate-text}"
    rounded: "{rounded.sharp}"
    padding: "32px"
  chip-telemetry:
    backgroundColor: "rgba(255, 255, 255, 0.05)"
    textColor: "{colors.electric-cyan}"
    rounded: "{rounded.sharp}"
    padding: "6px 12px"
  nav-dock:
    backgroundColor: "rgba(255, 255, 255, 0.05)"
    textColor: "{colors.slate-text}"
    rounded: "{rounded.sharp}"
    padding: "12px"
---

# Design System: Steve Wong Portfolio

## Overview

**Creative North Star: "The Telemetry Observatory"**

This design system treats a software engineering and AI research portfolio like a precision telemetry observatory suspended inside a deep-space particle field. Dark obsidian surfaces recede behind translucent frosted-glass panels and 1px hairline borders, allowing live 3D particle constellations, monospace telemetry labels, and interactive ML deployments to take center stage without visual clutter.

Every surface balances technical rigor with kinetic restraint: crisp geometric edges (`2px`–`6px` radii) pair with luminous cyan and violet state glows that only awaken on hover, focus, or active inspection. When network bandwidth or GPU capacity is constrained, the system strips back heavy WebGL and continuous motion into a calm, high-contrast static observatory while keeping every piece of content and proof intact.

**Key Characteristics:**
- Translucent dark-glass surfaces (`rgba(22, 27, 34, 0.75)`) framed by 1px hairline borders over a deep obsidian canvas (`#0d1117`).
- Dual-voice typography pairing clean geometric sans-serif (`Inter`) for prose with crisp monospace (`Fira Code`) for section headers, telemetry tags, and mode badges.
- Luminous Electric Cyan (`#00FFFF`), Telemetry Violet (`#bc8cff`), and Signal Green (`#3fb950`) reserved for interactive affordances, domain categories, and status states.
- Adaptive performance (`Auto` / `Lite` / `Full`) that gracefully degrades WebGL particles, custom cursor trails, and horizontal scroll galleries without hiding content.

## Colors

The palette anchors dark-space neutrality in Obsidian Space (`#0d1117`) and channels attention through three high-contrast telemetry accents: Electric Cyan, Telemetry Violet, and Signal Green.

### Primary
- **Electric Cyan** (`#00FFFF`): Primary interactive accent used for hero gradient highlights, active HUD reticles, Resume CTAs, Auto-mode indicators, and primary project card hover glows.

### Secondary
- **Telemetry Violet** (`#bc8cff`): Secondary accent paired with Electric Cyan in brand gradients and used to distinguish AI/Research/Astrophysics cards and Full Graphics mode badges.

### Tertiary
- **Signal Green** (`#3fb950`): Semantic status and domain accent used for Data Science / Econometrics / Web Design cards and Lite Mode (low-bandwidth / reduced-motion) indicators.

### Neutral
- **Obsidian Space** (`#0d1117`): Primary page background and WebGL clear color.
- **Void Black** (`#050505`): Full-screen initializer overlay backdrop.
- **Glass Surface** (`rgba(22, 27, 34, 0.75)`): Translucent surface for elevated cards, dropdowns, and detail modals.
- **Hairline Border** (`rgba(48, 54, 61, 0.8)`): Structural 1px borders and section dividers (`border-card-border/50`).
- **Ice White** (`#f0f6fc`): High-emphasis headings, primary CTA button fill, and active card titles.
- **Slate Text** (`#c9d1d9`): Default body copy and navigation links.
- **Muted Steel** (`#8b949e`): Supporting descriptions, timestamps, and secondary metadata.

### Named Rules
**The Signal Over Noise Rule.** Neon accents (`#00FFFF`, `#bc8cff`, `#3fb950`) are reserved for interactive states, category telemetry, and mode indicators—never as full-bleed solid backgrounds.
**The Mode-Color Binding Rule.** Performance mode indicators stay color-coded consistently across Navbar and Dock: Cyan for `Auto`, Green for `Lite`, and Violet for `Full`.

## Typography

**Display Font:** `Inter` (fallback: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`)
**Body Font:** `Inter` (self-hosted via `next/font/google`)
**Label/Mono Font:** `Fira Code` (fallback: `monospace`, self-hosted via `next/font/google`)

**Character:** Clean geometric `Inter` keeps long-form project descriptions and case studies effortless to scan, while `Fira Code` injects laboratory precision into section headings, skill metadata, and telemetry badges.

### Hierarchy
- **Display** (`700`, `1.875rem`–`2.25rem` / `30px`–`36px`, `1.25` line-height, `-0.02em`): Hero introduction (`Hi, I'm Steve Wong.`) and Flowing Gallery monumental title (`3rem`–`4.5rem`).
- **Headline** (`700`, `1.875rem` / `30px`, `1.2` line-height, `-0.025em`): Major section headers (`AI Lab Deployments`, `Work Experience`, `Skills & Education`) set in `Fira Code`.
- **Title** (`700`, `1.25rem` / `20px`, `1.35` line-height): Card titles, modal headings, and skill column headers.
- **Body** (`400`–`300`, `1rem`–`1.125rem` / `16px`–`18px`, `1.6` line-height): Project summaries, bio copy, and modal case study paragraphs.
- **Label** (`500`, `0.75rem` / `12px`, `0.08em`–`0.2em` tracking, uppercase): Category kickers, technology tags, HUD targets, and mode toggles set in `Fira Code`.

### Named Rules
**The Dual-Voice Pairing Rule.** Use `Inter` for human prose and titles; use `Fira Code` for section headers, technical tags, and status telemetry.

## Layout

Content sits inside a centered `1152px` (`max-w-6xl`) container with `24px` (`px-6`) horizontal padding and `96px` (`pt-24 pb-24`) vertical section cadence, separated by subtle `1px` top borders (`mt-20 pt-24`). Below the Hero (`pt-40 pb-20`, `max-w-3xl`), the Flowing Gallery breaks out to full viewport width (`w-screen`) for a horizontal scroll narrative on desktop, falling back to a responsive 2-column grid (`grid-cols-1 md:grid-cols-2 gap-8`) in Lite/Reduced Motion mode. Skills & Education uses a 3-column grid (`grid-cols-1 md:grid-cols-3 gap-8`) on desktop, collapsing cleanly to single-column on mobile/tablet.

## Elevation & Depth

Depth is conveyed through **translucent glass layering and hairline borders** (`backdrop-blur-md` / `backdrop-blur-xl` over the 3D particle canvas and ambient radial gradients), rather than heavy drop shadows at rest. Shadows are reserved for hover glows and floating overlays.

### Shadow Vocabulary
- **Cyan Glow** (`box-shadow: 0 10px 30px -10px rgba(0, 255, 255, 0.2)`): Applied to primary hero CTAs and card hover states.
- **Domain Hover Glow** (`box-shadow: 0 20px 40px rgba(88, 166, 255, 0.3)` / `rgba(188, 140, 255, 0.3)` / `rgba(63, 185, 80, 0.3)`): Interactive project card lift on hover.
- **Floating Dock Shadow** (`box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5)`): Anchors the bottom navigation dock above scrolling content.

### Named Rules
**The Flat-By-Default Rule.** Cards and containers rest flush with 1px hairline borders (`rgba(255, 255, 255, 0.1)`); luminous shadows appear only in response to hover, focus, or active state.

## Shapes

Sharp, technical geometry (`2px`–`6px` border-radius) dominates cards, tags, dock buttons, and modals—reinforced by `1px` hairline borders and subtle top-edge gradient hairlines (`h-[1px] bg-gradient-to-r from-transparent via-accent-primary to-transparent`) that illuminate on hover. Pill shapes (`9999px`) are reserved exclusively for the hero status badge, email CTA, and modal close button.

## Components

### Buttons
- **Shape:** Gently squared (`6px` radius for primary/secondary buttons; `4px` for dock buttons; `9999px` for contact pill).
- **Primary:** Ice White fill (`#f0f6fc`) with Obsidian Space text (`#0d1117`), `12px 24px` padding (`px-6 py-3`), font-weight `600`.
- **Hover / Focus:** Translates `-4px` on Y-axis with Cyan Glow shadow (`--shadow-glow`).
- **Secondary / Outline:** Glass Surface (`rgba(22, 27, 34, 0.75)`) or transparent fill with `1px` border (`#00FFFF` for Resume CTA, `rgba(48, 54, 61, 0.8)` for social links).

### Chips
- **Style:** Subtle white tint (`rgba(255, 255, 255, 0.05)`), `2px` radius, `1px` border (`rgba(255, 255, 255, 0.1)`), monospace `12px` text in `rgba(0, 255, 255, 0.8)`, `6px 12px` padding.
- **State:** Static metadata badges; hero badge uses `rgba(0, 255, 255, 0.1)` fill with `9999px` radius.

### Cards / Containers
- **Corner Style:** Crisp squared corners (`2px` / `rounded-sm`, or `12px` / `rounded-xl` for the AI Lab container).
- **Background:** `rgba(255, 255, 255, 0.05)` with `backdrop-blur-md`.
- **Shadow Strategy:** Flat at rest; lifts `-4px` with domain-matched glow (`Cyan`, `Violet`, or `Green`) and top-edge gradient hairline reveal on hover.
- **Border:** `1px solid rgba(255, 255, 255, 0.1)`.
- **Internal Padding:** `32px` (`p-8`) on desktop, `16px` (`p-4`) on compact mobile containers.

### Navigation
- **Top Navbar:** Fixed `64px`-area bar with `rgba(0, 0, 0, 0.3)` + `backdrop-blur-md`, `1px` bottom border, desktop links (`lg:flex`), mobile/iPad hamburger drawer (`lg:hidden`), click-toggleable Resume dropdown, and `Auto / Lite / Full` mode badge.
- **Floating Dock:** Fixed bottom-center `backdrop-blur-xl` bar (`rgba(255, 255, 255, 0.05)`) with `40px`–`48px` squared icon buttons, magnetic hover spring (disabled in Lite Mode), mode toggle, audio mute toggle, HUD toggle, and click-toggleable Resume menu.

### Signature Component: Telemetry HUD & Initializer Overlay
- **Initializer Overlay:** Full-screen Void Black (`#050505`) gate with monospace progress readout (`[ 000% ]`), pulsing `INITIALIZE SEQUENCE` button, and an always-enabled `Skip Intro & Enter Lite Mode` bypass (plus a 3.5s auto-fallback watchdog).
- **Vision HUD Overlay:** Toggleable (`H` key) full-screen cyan reticle overlay tracking `[data-hud-target]` sections with corner brackets and confidence tags.

## Do's and Don'ts

### Do:
- **Do** keep `1px` hairline borders (`rgba(255, 255, 255, 0.1)`) and `backdrop-blur` on dark glass surfaces so background particle telemetry remains legible behind cards.
- **Do** pair `Inter` body text with `Fira Code` monospace labels/headers to preserve the engineering observatory tone.
- **Do** keep every scroll-reveal element visible (`opacity: 1`) and every interactive flow functional when `Lite` / `prefers-reduced-motion` is active.
- **Do** use click-toggleable menus (not hover-only `group-hover`) for touch/iPad compatibility.

### Don't:
- **Don't** apply `* { cursor: none !important; }` globally—scope custom cursor hiding strictly to `@media (pointer: fine)` when the custom cursor is active.
- **Don't** use bright neon colors (`#00FFFF`, `#bc8cff`, `#3fb950`) as large solid fills; keep them for accents, borders, text highlights, and glows.
- **Don't** block initial page access behind WebGL or external CDN loading; always preserve the non-blocking Lite Mode fallback.
