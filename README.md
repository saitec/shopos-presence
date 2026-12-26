<p align="center"><img src="media/orb.gif" width="360" alt="The ShopOS glass orb: a clear bead holding the white mark, iris light turning on its rim"></p>

<h1 align="center">ShopOS presence shaders</h1>

<p align="center"><b>Hosted version:</b> <a href="https://saitec.github.io/shopos-presence/">saitec.github.io/shopos-presence</a> · <b>Cloud artifact version:</b> <a href="https://claude.ai/artifact/2Tq1KrNproABhjiaRDL3x1">on Claude</a></p>

<p align="center">The ShopOS orb, built from the shaders behind Lumen's presence.<br>
<a href="https://saitec.github.io/shopos-presence/"><b>Showcase</b></a> · <a href="https://saitec.github.io/shopos-presence/demo/"><b>Live study</b></a> · <a href="docs/USAGE.md"><b>How to use it</b></a></p>

---

Lumen ([os.lumenridge.studio](https://os.lumenridge.studio/)) is an OS for AI with a living orb at its centre. Its presence is drawn by three shaders: an ambient field, Paper Shaders' Heatmap on a circle, and the same Heatmap stretched round the edge of the screen. This repository rebuilds all three with the ShopOS mark in place of the orb. It adds a clear glass bead that follows the ShopOS rules: the logo stays white, and colour arrives only as light on the rim.

![The study at desktop width: the glass orb on night, controls along the bottom](media/hero.png)

## Four ways to hold the mark

<p align="center"><img src="media/modes.gif" width="420" alt="The four modes in turn: glass orb, heat orb, heat mark, glass mark"></p>

| | Mode | What it is | Use |
|---|---|---|---|
| <img src="media/mode-glass-orb.png" width="120"> | **Glass orb** | Clear glass bead, white mark, a thin film of iris turning on the rim | **Ships** |
| <img src="media/mode-heat-orb.png" width="120"> | Heat orb | Lumen's original orb: the Heatmap fills a round glass, with the mark set in it | Study |
| <img src="media/mode-heat-mark.png" width="120"> | Heat mark | The Heatmap given the mark as its image, so the heat wraps the outline | Study |
| <img src="media/mode-glass-mark.png" width="120"> | Glass mark | A signed distance field of the mark turns it into bevelled glass | Study |

## Five states

<p align="center"><img src="media/states.gif" width="420" alt="Still, musing, listening, thinking and answer, one after another"></p>

Still, Musing, Listening, Thinking and Answer each set the Heatmap's speed, contour, inner glow, outer glow and angle, and the field's glow, swirl and size. Values move through springs, so changes settle and nothing snaps. Answer flashes the contour and outer glow once on entry. A tap sends a surge through the edge glow:

![A tap sends a surge round the edge of the screen](media/surge.gif)

## The three shaders

### 1. Ambient field (WebGL 1)

One full-screen pass draws the night ground, a pool of light under the presence that brightens with its glow, a soft light that follows the cursor, a vignette and grain. Two branches are optional:

- **Silk**: three octaves of simplex noise, domain-warped twice, with two slow aurora blooms.
- **Liquid glass**: the orb. The presence's signed distance (a circle, or the mark's distance field) gives the edge; a sphere or a bevel gives the normal; fresnel, a specular highlight and a thin film give the glass.

For ShopOS the glass is made clear (the night shows through), and the film turns between the two iris colours only, held to the outer fifth of the bead. Lumen's cosine rainbow holds green, so ShopOS drops it.

![The silk field behind the glass orb](media/silk.png)

### 2. Heatmap (Paper Shaders, WebGL 2)

The Heatmap takes an image, not a shape. Before upload the image is padded and blurred three ways: the red channel is the shape, green a wide glow (3 × box blur of 150px) and blue a contour (3 × 18px). The shader sweeps three copies of a shadow shape through the inside, on a ten-second loop a third apart. It adds an outer glow masked by a band that runs up the image, then maps the heat onto a five-stop palette. Lumen feeds it a circle; heat mark feeds it the ShopOS mark.

<p align="center"><img src="media/heatmark.gif" width="300" alt="The heat mark, thinking"> <img src="media/heatorb.gif" width="300" alt="The heat orb, thinking"></p>

### 3. Edge glow

The same Heatmap fed a full-screen black rectangle, picked from ten aspect ratios to match the window. It is drawn at most 360px on its long side, scaled up 1.36× past the edges, blurred 6px and screen-blended at about a third opacity. The surge turns it 12°, grows it 24% and speeds it up.

## Light colours

![Nine light colours, all from the ShopOS iris](media/colours.png)

Pairs from the ShopOS iris, with no green: peach, rose, lilac, blue, sky, cream and amber, plus indigo and dusk from the after-dark set. Lumen's own nine moods are listed in `demo/app.js`.

## Use it

Read **[docs/USAGE.md](docs/USAGE.md)** before putting the orb on anything. In short:

- Only the glass orb ships. The other modes put colour or glow on the logo.
- One orb per screen. Edge glow is the perimeter form of light, so with it there are no rays and no sunlight.
- Keep silk off for ShopOS.
- As built, edge glow is a full-screen layer, blurred and blended while it moves. On a real page draw the perimeter another way.

Open the study with settings in the URL:

```
demo/?mark=bead-glass&state=musing&mood=lilac     mark: bead-glass | bead-heat | heat | glass
demo/?embed                                        hides the header, for an iframe
demo/?bare                                         hides every control
demo/?capture                                      steps frames by hand: window.__advance(ms, frames)
```

Keys 1 to 5 switch state. Space or a tap on the orb sends a surge.

<p align="center"><img src="media/mobile.png" width="260" alt="The study at phone width"></p>

## Layout

```
index.html            showcase page
demo/                 the live study: index.html, app.js, shaders.js, fonts
docs/USAGE.md         how to use the orb (mirror of the Warehouse guide)
source/               the shaders as Lumen ships them
media/                screenshots, GIFs and clips in this README
```

No build step. Serve the folder (`python3 -m http.server`) and open `/demo/`. It needs WebGL 2.

## Credits

- Lumen and its presence shaders were written for [Lumenridge](https://os.lumenridge.studio/).
- Heatmap and its image preparation: [Paper Shaders](https://github.com/paper-design/shaders), Apache-2.0.
- Simplex noise: Ashima Arts and Stefan Gustavson, MIT.
- Geist and Geist Mono: SIL Open Font License 1.1.

Code is MIT except as listed in [NOTICE](NOTICE). The ShopOS name and marks are trademarks of ShopOS.

**Guides:** [How to change something](CONTRIBUTING.md) · [notes for agents](AGENTS.md) · [whose work we use](THIRD-PARTY.md)
