# The orb: how to use the presence shaders

This is a mirror. The source of truth is the **Presence shaders** guide in the ShopOS Design System 2027 folder in the Warehouse. Change it there first.

The orb is ShopOS as a presence: a clear glass bead that holds the white mark, with iris light turning on its rim. This guide covers the shaders that draw it, which of them ship, and how to set them.

## What ships and what is a study

| Mode | What it is | Use |
|---|---|---|
| **Glass orb** | Clear glass bead, white mark inside, a thin film of iris on the rim | **Ships.** This is the orb. |
| Heat orb | Lumen's original orb: Paper's Heatmap filling a round glass, white mark on top | Study. Colour fills the bead instead of the rim. |
| Heat mark | The Heatmap shaped like the mark, a halo round the white logo | Study. It puts a glow on the logo. |
| Glass mark | The mark itself as bevelled glass | Study. The logo stops being ink. |
| Colour on mark | The raw Heatmap with colour inside the logo | Never outside the study. |

Only the glass orb follows the brand rules: the logo stays white, and colour is light on the rim of the bead. The other modes are there to show how the shaders work.

## Light on the screen

- The glass orb is the orb. It can be on any screen, once.
- **Edge glow** is the perimeter form of light. With it on, the screen has no sunlight and no rays.
- **Silk field** is not one of the four forms of light. Keep it off for ShopOS work.
- The pool of light under the orb and the soft light that follows the cursor belong to the orb. They don't count as a second form.

## Ground and size

- As built, the orb sits on night `#0B0B0C`. The bead is clear, so on white or warm paper it needs a light-ground version, which doesn't exist yet.
- Hero orb: `clamp(84px, 11.8vw, 170px)` across, as in DESIGN.md.
- The white mark inside is 49% of the bead's diameter (0.36 of the 420px box, where the bead is 0.734). The mark is `#FFFFFF` and has nothing on it.

## Colour

The light uses pairs from the iris, never green. The first colour leads, the second blends in.

| Name | Pair |
|---|---|
| Peach | `#FFD0A8` `#F7A9C4` |
| Rose | `#F7A9C4` `#B9A3FF` |
| Lilac (default) | `#B9A3FF` `#6F8CFF` |
| Blue | `#6F8CFF` `#BFE3FF` |
| Sky | `#BFE3FF` `#FFF4E0` |
| Cream | `#FFF4E0` `#FFD0A8` |
| Amber | `#FFB27A` `#F7A9C4` |
| Indigo (after dark) | `#5868FF` `#A878FF` |
| Dusk (after dark) | `#A878FF` `#FFAE6E` |

The Heatmap's palette is built from the pair: a transparent first stop, a shadow of the second colour, the blend of both, the first colour, and a lit version of the first colour. The glass orb's rim film turns between the two colours only. Lumen's rainbow iridescence holds green, so ShopOS doesn't use it.

## States

Pick the state from what ShopOS is doing, not for decoration.

| State | When | Heat speed, contour, inner, outer, angle | Field glow, swirl, size |
|---|---|---|---|
| Still | At rest. The default on a page. | 0.5, 0.5, 0.35, 0.3, 0° | 0.25, 0.1, 0.92 |
| Musing | Present but idle, waiting for someone | 1.1, 0.8, 0.42, 0.48, 60° | 0.42, 0.55, 0.95 |
| Listening | Someone is typing or speaking to it | 0.7, 0.62, 0.8, 0.1, 180° | 0.85, 0.2, 1.08 |
| Thinking | Work is running | 2.2, 0.92, 0.5, 0.55, 90° | 0.65, 1.0, 0.98 |
| Answer | A result is arriving. Flashes once on entry | 0.45, 0.68, 0.45, 0.42, 0° | 0.95, 0.35, 1.04 |

- Values move through springs, so a change of state settles over about a second; nothing snaps.
- Energy (from a voice or a microphone level, 0 to 1) speeds the heat and raises its glow. Feed it real input or leave it at zero. Don't fake a voice on a page.
- A tap sends one surge through the edge glow. Use it to confirm one action, never on a loop.

## Motion and speed

- Time runs slowly: the field drifts at about 0.035× real time, and the rim film turns once in about 18 seconds.
- With reduced motion on, the orb stands still in its current state and still reads.
- The field renders at 0.72× the device pixel ratio (pixel ratio capped at 2). The Heatmap canvases cap at 1920 × 1080 × 4 pixels.
- Stop drawing when the orb is off screen.
- **Edge glow as built breaks the speed rule.** It is a full-screen layer, blurred and screen-blended while it moves. On a real page, use `so-edge` from tokens.css, or draw the perimeter into the field pass, and drop the CSS blur and blend.

## Don't

- Don't use heat mark, glass mark or colour on mark in ShopOS work.
- Don't put a second orb on the screen, or a second form of light beside the edge glow.
- Don't add green, or Lumen's rainbow, to the rim.
- Don't tint the mark, outline it or glow it. Light goes on the bead, never on the logo.
- Don't loop surges or states to make the page look busy.

## Where things are

- Live study: `demo/` (`?mark=bead-glass&state=musing&mood=lilac` sets it, `?embed` hides the header, `?bare` hides every control).
- Shaders: `demo/shaders.js`. `ambientFrag` holds the field and both glass branches; `heatmapFrag` and `paperVert` are Paper Shaders' Heatmap (Apache-2.0).
- Behaviour: `demo/app.js`. The `MODES`, `MOODS`, `FIELD` and `HEAT` tables at the top hold every number in this guide.
- Original sources: `source/`.

## Known gaps

- No light-ground orb yet.
- It isn't packaged as a component yet. To place it, embed `demo/?embed&bare&mark=bead-glass` or lift the two shaders and the `tick` loop.
- Checked in headless Chrome with a software renderer at 1200 and 390 wide. It hasn't been checked on a real GPU, in Safari or on a phone.
