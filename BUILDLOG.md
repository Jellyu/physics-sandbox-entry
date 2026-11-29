# CRATEWORKS YARD

## v2 — color, impact, and a busier yard

- Replaced the pale wash with an azure-to-cyan sky, warm sun and glow, three
  clouds, and three contrasting factory skyline layers with parallax.
- Added dark slate ground, bright hazard stripes, contact shadows, saturated
  outlined materials, varied orange wood, cyan glass, red rubber, steel shine,
  and a pulsing, sparkling gold objective. Captions use compact dark plates;
  the smaller translucent gold win banner sits in the upper third.
- Impacts now throw large soft dust puffs, wooden chips and spark bursts.
  Fast parts show stronger ghosts and streaks; blasts have a flash disc,
  expanding ring, debris and shake. Celebration confetti is larger and brighter.
- Restaged the cover as a broad six-row castle with two towers, two bridge
  levels, a central pyramid, a ball rack and a 0.68-second wrecking-ball strike
  plus three dropped balls. Flight has a taller ramp, level launch lip, second
  loaded rover and a pyramid beside the finish flag. Goal starts with a wide
  rubble field and a bouncing gold crate. Build has an unfinished bridge,
  suspended crane load, loaded vehicle, every part type and a placement ghost.
- Assembled scenes begin in the existing solver's sleeping state, then wake
  through their event, contact, dragging, blast or motor input. Physics and
  controls are unchanged. Goal detection still uses real ground/flag checks.
- Validation: `node --check` passes for render.js, levels.js and main.js.
  Six scene/challenge variants were simulated for ten seconds with finite
  body states and renderer/effect smoke checks. Pre-event structures stayed
  still; the build tableau stayed at rest for ten seconds; both objectives
  triggered. A 1.6-second offline canvas geometry proof was inspected and the
  dust softened in a further visual pass. Browser screenshot capture was
  blocked by the host sandbox; no files under screenshots/ were changed.

An original, offline 2D physics playground in an industrial garden of spare parts.
Build wooden towers, pin rubber wheels to a chassis, swing a wrecking ball,
and let gravity offer its opinion. Everything visible is drawn or synthesized
locally. No libraries, downloaded assets, network calls, or build step.

## Play

Open `game/index.html` in a desktop browser. The initial busy yard is live.
Choose a labeled tool in the left parts bin; click empty space to place it.
Grab any existing part and drag with a spring; releasing preserves momentum.

- **1–6:** Box, Ball, Plank, Wheel, Wedge, Wrecking Ball.
- **R / mouse wheel:** Rotate the placement preview in 15-degree increments.
- **A / D or left / right:** Drive all assembled vehicles.
- **B:** Blast at the cursor. The Blast tool also works with a click.
- **E / V:** Eraser / Move. **Delete:** Remove the hovered part.
- **Space:** Pause or resume; dragging while paused edits positions.
- **Shift-drag / right-drag / middle-drag:** Pan around the yard.
- Place a wheel near a box or plank to make a real pin-jointed axle.
- The toolbar includes materials, Clear, Demo Tower, Goal Mode and Sound.
- Goal Mode offers **Topple the Gold** and **Reach the Flag**. Complete a
  challenge to reveal the button for the next one. Reset Yard rebuilds it.

## Live postcards

Append `?scene=build`, `?scene=tower`, `?scene=flight`, or `?scene=goal` to the
page path. These stage the busy workshop, a timed tower collapse, an airborne
rover, and a genuine golden-crate landing with confetti. Physics runs on load.

## Architecture

Nine classic scripts share `window.CW` in the explicitly ordered HTML page.
The world uses 120 Hz fixed ticks, AABB broadphase, convex SAT with clipped
two-point manifolds, closest-feature circle/polygon detection, accumulated
normal and friction impulses, warm starting, restitution thresholds, split
penetration correction, and sleeping. Twelve solver iterations stabilize
stacks. General point and distance joints serve axles and suspension chains.
Bodies derive mass and rotational inertia from geometry and material density.
The part limit is 120; off-world bodies are removed below y=3000.

Rendering uses a responsive high-DPI canvas with procedural wood grain,
crate braces, metal rivets, tire tread, glass streaks, shadows, motion ghosts,
particles, shake, a waving flag and golden glow. The accessible DOM toolbar
provides labeled controls. WebAudio oscillators and filtered noise supply all
sounds, unlocked only after user interaction.

`main.ts` keeps the kit's executable behavior; only its opening comment changes.
`vendor/`, `LICENSE`, and `serve.ts` are preserved.

## Validation

All JavaScript files are checked with `node --check`. Script references are
verified against the exact nine authored files, in the requested classic-script
order. Additional headless checks exercise collision geometry, stable stacks,
joint attachment and both objectives. See the final build report for results.
