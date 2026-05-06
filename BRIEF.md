# AKIRA アキラ — Design Brief

## Overview

AKIRA is a fictional premium smartphone product launch website built as a cyberpunk concept piece. The experience is designed to feel like a living piece of future technology: dark, kinetic, and fully immersive. Every interaction reinforces the world the product inhabits.

---

## Design Choices & Rationale

### Palette
- **Background #0A0A0F** — Near-black avoids pure black's harshness, gives depth for glow effects to work against without washing out
- **Cyan #00F0FF** — The universal signal colour of digital intelligence since *Ghost in the Shell* and *Akira* (1988). Used for data, UI chrome, and ambient glow
- **Red #FF003C** — Reserved for CTAs and danger signals only. Scarcity creates hierarchy: red demands attention
- **Why not more colours?** — Two-accent cyberpunk is more sophisticated than rainbow neon. Constraint = premium

### Typography
- **Orbitron** (display) — Geometric, space-age letterforms. Every header reads like a system designation
- **JetBrains Mono** (data) — Actual developer monospaced font with ligatures. Used for specs and readouts for authenticity — this is what real terminal data looks like
- **Why no body font?** — JetBrains Mono _is_ the body font. Monospace everywhere enforces the "you are reading system output" aesthetic

### Motion Philosophy
- **Scroll is time.** The phone rotates, moves, and reacts to scroll position — the 3D scene is never decorative, it's always responding
- **GSAP scrub** rather than keyframe CSS gives frame-perfect synchronisation between scroll and visuals
- **Float animation** on the phone persists at low amplitude even while scroll is active — adds life without distraction

---

## Tech Stack Decisions

| Choice | Rationale |
|--------|-----------|
| Vanilla HTML/CSS/JS | Zero framework overhead. Full DOM control. Essential for custom Three.js + GSAP integration |
| Three.js (importmap CDN) | ES modules via importmap — no bundler needed, clean import syntax, works locally with Live Server |
| GSAP + ScrollTrigger | Industry-standard scroll animation library. Pin, scrub, and stagger APIs eliminate manual scroll math |
| CSS `position: sticky` for feature panels | Native browser sticky performs better than ScrollTrigger pin for tall multi-step sequences |
| 2D textured plane for phone | `PlaneGeometry` + `phone.png` (high-quality cyberpunk render) gives an exact photographic result. GLB was attempted but rendered invisible despite multiple debug passes — the image-plane approach is more reliable and equally cinematic |

---

## Section Breakdown — What Makes Each One Stand Out

### S1 — Boot Sequence
ASCII logo draws in line by line via async JavaScript, followed by system check lines with progress bar. The skip-on-keypress mechanic respects user time. **The site reveals itself — it doesn't just load.**

### S2 — Hero
A 3D phone floats on a fixed canvas that persists the entire session. Mouse movement tilts the phone via parallax. The tagline typewriters in at human reading speed. Stats row reinforces headline claims immediately below the fold.

### S3 — Scroll Reveal
The phone rotates 720° as the user scrolls through a 220vh section. Four spec callouts fly in with leader lines pointing at phone components — the design explains the product physically. This is the "engineer's tour" of the hardware.

### S4 — Feature Deep Dive
Four feature slides share a single `position: sticky` container — CSS handles the pinning with zero JavaScript. ScrollTrigger watches section progress and swaps the active slide. The phone moves to the right edge of the viewport during this section, leaving full left-panel space for copy. **Phone and text are always in dialogue.**

### S5 — Color Showcase
GSAP `xPercent` animation hijacks vertical scroll to drive horizontal panel movement — the entire section pins while four colour options scroll by. The additive-blended glow plane behind the phone (`glowMat.color`) transitions in real time via GSAP tweening as each colour panel enters view. **The phone's ambient halo changes colour as you browse.**

### S6 — Spec Sheet
Animated counters use GSAP object tweening with `onUpdate` to roll numbers. Monospace data dump in a spec-row grid gives the "classified document" feel. Every row glitches slightly on hover (x offset + brief blur).

### S7 — Pricing Tiers
Three holographic cards use CSS `@property` with `conic-gradient` to animate a colour-wheel shimmer on hover. The Pro card uses cyan glow; the Limited Edition uses red. Scarcity signal ("2099 UNITS ONLY") on the Limited tier creates urgency without fake discounts.

### S8 — Pre-Order CTA + Footer
Live countdown to January 1, 2099. Units remaining decrements by 1-2 at random intervals to simulate real demand. Dystopian fine print in Japanese kana functions as both aesthetic detail and deadpan satire.

---

## Always-On Effects

- **Scan lines** — `repeating-linear-gradient` at 4px pitch, slow-drifts via keyframe. Imperceptible at a glance; unmissable as atmosphere
- **CRT vignette** — Radial gradient from transparent centre to 55% dark at edges. Focuses attention and softens harsh screen edges
- **Targeting reticle cursor** — SVG with rotating outer ring (`transform-origin` on the ring element). Cursor tracks with 18% lerp for a slightly lagging, "weapon lock" feel
- **Japanese kana** — 13 oversized characters drift across the full page height at different phases and speeds via CSS keyframe animations. Real Japanese vocabulary: 未来 = future, アキラ = Akira, 量子 = quantum, 神経 = neural
- **Side data tickers** — Fixed left/right edge columns scroll 64 lines of hex addresses and system readouts upward on a 35-second CSS loop. Atmospheric system noise
- **Radial glow pulses** — Cyan top-left and red bottom-right blobs pulse on 10s and 13s cycles via `mix-blend-mode: screen`. Adds colour temperature to the dark background without competing with content

## Hero-Contextual HUD Layers

These elements appear only during the hero and scroll-reveal sections (`#hero-hud` wrapper, `opacity: 0` from Features onward):

- **HUD rings** — Three concentric SVG circles rotate around the phone at different speeds (CW 30s, CCW 45s, CW 60s) with tick marks and cardinal degree labels
- **Corner clusters** — Four fixed-position data panels (scan code, latency/temp, neural wave, GPS coordinates) with live-fluctuating temperature display
- **Measurement lines** — Three technical dimension callouts (8.9mm, 164.2mm, 76.3mm) with arrow end-caps pointing at phone geometry
- **Crosshair markers** — Four pulsing SVG crosshairs at approximate phone corners
- **Terminal window** — Scrolling live terminal in bottom-left, cycling 14 system messages at random intervals

## Section Mini-Panels

Lightweight HUD panels that fade in per section as the hero HUD fades out:

- **Features** — Top-left: `[FEATURE.0X] / [TOTAL.04]` counter updates live as slides advance
- **Specs** — Bottom-right: `▮ DATABASE.LINK / READOUT: VERIFIED / TIMESTAMP: HH:MM:SS` with live clock
- **Pricing** — Top-right: `[TIER.SELECTION] / COMPARING: 03 OPTIONS / RECOMMENDATION: PRO`

---

## Easter Egg

**↑↑↓↓←→←→BA** — Konami code triggers full SYSTEM OVERRIDE sequence (~3 seconds):

1. **Instant white flash** → dark red overlay fades in (`z-index: 9998`, below custom cursor so reticle stays visible)
2. **Body `hue-rotate(360deg)`** cycles over 0.5 s (skipped under `prefers-reduced-motion`)
3. **Viewport shake** — ±3px randomised translate loop for 1.1 s (skipped under `prefers-reduced-motion`)
4. **Phone full 360° Y-axis spin** — 1 s `power2.inOut`, bypasses lerp loop via `overrideSpin` flag, normalises rotation to prevent unwinding
5. **Glow plane flares** to full red intensity, then restores to section colour on completion
6. **Three-line text overlay** staggers in: *"▮ SYSTEM OVERRIDE ▮"* / *"アキラ // PROTOCOL UNLOCKED"* / *"ACCESS GRANTED — LEVEL 9"* — hold 1.5 s, then stagger out
7. **Web Audio beep** synthesised on trigger: 880 Hz square wave (80 ms) + 440 Hz sine (200 ms). Falls back silently if `AudioContext` is blocked
8. **Console log** in styled red/cyan confirms the unlock
9. Sequence is fully re-triggerable. Input buffer resets on wrong key or if focus is in an `<input>`

---

## Talking Points for Your Professor

1. **"The Three.js canvas is fixed-position and the HTML scrolls over it"** — This creates a seamless parallax between the 3D world and the 2D content without any CSS hacks or iframes.

2. **"Every animated value goes through a lerp, not direct assignment"** — The phone doesn't snap to positions; it follows its targets with a 0.04 factor per frame. This makes every transition feel physical even when driven by discrete scroll progress events.

3. **"The phone is a 2D textured plane, not a 3D model"** — `phone.png` is loaded as a Three.js texture on a `PlaneGeometry`. The GLB model was attempted but rendered invisible despite multiple debug passes, so we pivoted to a high-quality baked render that is more reliable and aesthetically appropriate for the cyberpunk photographic style. A subtle CRT scanline plane sits in front at 8% additive opacity.

4. **"GSAP ScrollTrigger `scrub` synchronises animation to scroll velocity"** — The user controls the timeline. Fast scroll = fast animation. Slow scroll = slow animation. This gives a cinematic, under-control feeling that CSS transitions cannot replicate.

5. **"The pricing cards use CSS `@property` for gradient animation"** — The `--holo-angle` custom property is registered as `<angle>` type, which allows CSS to interpolate it through a `conic-gradient`. This is a modern CSS feature (2023+) that enables effects previously requiring canvas.
