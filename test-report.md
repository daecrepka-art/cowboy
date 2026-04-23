# Phase 5.1 Test Report — Ночной Привал

**Preview**: https://dist-gptberwg.devinapps.com
**Session**: https://app.devin.ai/sessions/97400461ea92430da730a128499687a8
**Date**: 2026-04-23

## Summary
Single continuous recorded run. Bug fix from prior pass (CSS `--flame-color` not mirrored to `:root`) verified: constellation lines now recolour in sync with the flame on palette change.

## Assertions

| # | Test | Result | Evidence |
|---|------|--------|----------|
| 1 | Gooey liquid flame with white-hot core | PASS | Filter: `blur(18px) contrast(22) saturate(1.1) drop-shadow(rgb(255, 122, 42) 0px 0px 22px)`; canvas count = 2 |
| 2 | Constellation lines near cursor over sky | PASS | Amber lines fan from cursor to neighbouring stars (~110px radius) |
| 3 | Palette swatch recolours flame + lines together | PASS | Cobalt: `--flame-color=#4aa8ff` → flame + lines + NPC eyes cyan. Ghost: `--flame-color=#7dd3c0` → flame + lines green |
| 4 | Mouse-velocity skew sway | PASS | Matrix skew c-component reached `0.028` during rapid moves, decays to ~0 at rest |
| 5 | Guitar toggle + fade-in arpeggio | PASS | Button label `взять гитару` → `играет`, aria-label `Взять гитару` → `Убрать гитару` |
| 6 | Throw-log intensifies sparks + counter | PASS | Counter `×1` → `×3` after two clicks, flame visibly brighter |

## DOM Inspection (Console)

```
// Initial (ember):
{ filter: "blur(18px) contrast(22) saturate(1.1) drop-shadow(rgb(255, 122, 42) 0px 0px 22px)",
  canvasCount: 2,
  flame: "#ff7a2a" }

// After cobalt click:
{ flame: "#4aa8ff", rgb: "74, 168, 255",
  dropshadow: "blur(18px) contrast(22) saturate(1.1) drop-shadow(rgb(74, 168, 255) 0px 0px 22px)" }

// Mouse-velocity skew sampler (40 synthetic alternating mousemove events, rAF sampling):
{ max: 0.0281, n: 7, nonZero: 7, head: [0.0002, 0.0001, 0.0001, 0.0001, 0.0127, 0.0281, 0.0281] }
```

## Bug Fix Verified
Prior bug: palette swatch click recoloured the flame but left constellation lines amber (StarField reads `--flame-color` from `document.documentElement`; SecretCampfire only set it on a local `motion.div`).

Fix: `useEffect` in SecretCampfire mirrors `--flame-color` and `--flame-rgb` onto `:root` on open, restores previous values on close. Verified live: cobalt and ghost swatches propagate colour to flame, glow, constellation lines, and NPC eye glows together.

## Screenshots

### Initial ember state (gooey flame + amber constellations)
![ember](/home/ubuntu/screenshots/screenshot_552a6542764c494199f4eda4a651b523.png)

### Cobalt palette (flame + lines + NPC eyes all cyan)
![cobalt](/home/ubuntu/screenshots/screenshot_d8300b35e7164fce9bfc647b910701ba.png)

### Ghost palette (green)
![ghost](/home/ubuntu/screenshots/screenshot_15d23d7a1c79483d81c136086db20177.png)

### Guitar playing + throw-log ×3
![final](/home/ubuntu/screenshots/screenshot_ba032103dc4149e097d9044de0726e08.png)
