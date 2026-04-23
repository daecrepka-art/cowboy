# Test Plan — Ночной Привал (Phase 5.1 rework)

**Preview:** https://dist-gptberwg.devinapps.com

## What changed (user-visible)
1. Fire is no longer a fountain of dots — it is a **gooey liquid flame** (CSS `filter: blur() contrast()` + animated blobs, with a white-hot core and coloured body).
2. Fire reacts to **mouse velocity**: sweeping the cursor horizontally over the flame should **skew the flame** in the direction of motion and push sparks sideways.
3. **Starfield with constellations**: the upper ~58 % of the screen has twinkling stars; hovering the cursor over the sky connects nearby stars to each other *and* the cursor with tinted lines whose colour follows the current flame palette.
4. **Guitar / gramophone** button added (bottom-left). Clicking it fades in a Karplus-Strong plucked-string cowboy arpeggio over the ambient bed.
5. **Audio rig rebuilt** — no more digital pops. Soft brown-noise fire rumble + pink-noise air hiss + distant forest low-pass; balanced by dedicated gain nodes with linear ramps.

Code references:
- Fire rework: <ref_file file="/home/ubuntu/projects/neuroflow/src/components/GooeyFire.tsx" />
- Star field + constellations: <ref_file file="/home/ubuntu/projects/neuroflow/src/components/StarField.tsx" />
- Audio rig: <ref_file file="/home/ubuntu/projects/neuroflow/src/lib/campfireAudio.ts" />
- Orchestration + mouse-velocity wind + guitar UI: <ref_file file="/home/ubuntu/projects/neuroflow/src/components/SecretCampfire.tsx" />
- Mouse velocity → wind hook: <ref_snippet file="/home/ubuntu/projects/neuroflow/src/components/SecretCampfire.tsx" lines="210-250" />

## Entry point
Footer → click the "костёр в лагере горит" pulsing ember pill (`Footer.onOpenCampfire` in <ref_snippet file="/home/ubuntu/projects/neuroflow/src/App.tsx" lines="2345-2354" />). Alternative entry: Konami code `↑ ↑ ↓ ↓ ← → ← → B A` (handled in <ref_snippet file="/home/ubuntu/projects/neuroflow/src/App.tsx" lines="2613-2643" />) — I will not use this path; the button path is enough to prove the feature.

## Primary flow + adversarial assertions

Single recorded run through the new scene. After each assertion I will pause so the assertion is visible in the video.

| # | Action | Pass criteria (concrete) |
|---|---|---|
| 1 | Maximize browser, navigate to preview, scroll to footer, click "костёр в лагере горит" | Full-screen overlay appears with top bar "Ночной Привал · секретная стоянка". **If still a fountain of dots and no blurred blobs visible, test fails.** |
| 2 | Observe the flame for ~2 s without moving the mouse | A coherent **liquid flame body** is visible: continuous (not dotted) shape with a brighter white/yellow core inside an orange body that **visibly pulses** (CSS keyframes — several keyframes per second). A `div` with `filter: blur(...) contrast(...)` must exist in DOM (I will confirm via a single devtools `document.querySelector('[style*="blur(18px) contrast(22)"]')` call at the end). |
| 3 | Hover cursor slowly over empty sky area (top ~50 % of screen) | When mouse is over the sky, **thin tinted lines appear** connecting the cursor to nearby stars, and neighbouring stars connect to each other. When mouse moves away, lines fade within one frame. If no lines are ever drawn → fail. |
| 4 | Click the cobalt palette swatch (middle of three flame dots in top bar) | Within ~300 ms: flame body recolours **blue**, ground glow turns blue, silhouette eye-dots and NPC glow turn blue, and the constellation lines drawn in step 3 must now be **blue** (proves `--flame-color` propagation). |
| 5 | Sweep cursor rapidly left → right across the middle of the fire several times | Flame visibly **skews in the direction of sweep** (transform: skewX ≤ ±10°). Sparks bias toward the direction of motion. When the cursor stops, flame returns to vertical within ~500 ms. If flame is stiff-vertical regardless of mouse, test fails. |
| 6 | Click the gramophone button "взять гитару" (bottom-left) | Button label changes to "играет", icon pulses, **plucked-string arpeggio audible on the recording**. AudioContext state must be "running". A second click mutes (label back to "взять гитару"). |
| 7 | Click "Подбросить дров" × 2 | Counter increments: `×1` → `×2` → `×3`. Sparks visibly increase in density, fire glow gets stronger for a few seconds, then counter decays back toward `×1`. |
| 8 | Devtools console peek (last, one line): `document.querySelectorAll('canvas').length >= 2` | Must return `true` (≥ 2 canvases: one for sparks, one for starfield). Audio rig: `performance.now()` before vs after toggling guitar should differ; visible guitar button pulse proves state change without needing a separate check. |

## Would this same sequence look identical if broken?
- Step 2: if the gooey fire is broken we'd still see canvas sparks, but the characteristic white-core-inside-blurred-body shape would be missing → visibly different.
- Step 3: constellation lines are purely additive; a broken StarField would show static stars or nothing → clearly different.
- Step 4: if `--flame-color` plumbing broke, swatches would recolour the palette button only, not the flame/constellations.
- Step 5: if mouse-velocity wiring broke, the flame would stay perfectly vertical regardless of sweep speed.
- Step 6: if audio rig / Karplus-Strong synth broke, recording has no guitar audio.
- Step 7: if intensity-state wiring broke, counter wouldn't increment or visual would be static.

## Out of scope for this run
- NPC chat content (already covered in previous recording)
- Rain layer (already covered in previous recording)
- Escape / mute / close — only exercised incidentally at the end.

Regression baseline I will keep an eye on (label any as **Regression**):
- Existing site (Main, School, Shop, Express) should still render at 60 FPS when exiting the campfire.
