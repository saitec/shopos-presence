# For agents

The ShopOS orb, drawn with three shaders. Plain files, no build.

```bash
python3 -m http.server
```

Open `/` for the showcase and `/demo/` for the live study. It needs WebGL 2.

## Where things are

- `demo/shaders.js`, `demo/app.js`: the working code.
- `docs/USAGE.md`: how the orb may be used. **A mirror.** The original is the guide in the ShopOS Warehouse, so change that first.
- `source/`: the shaders as Lumen and Paper ship them. For reading. Don't edit.
- `media/`: pictures for the README.

## Rules

1. Only the **glass orb** ships. The other three modes are studies.
2. One orb on a screen. The mark stays white. No green, anywhere.
3. Silk stays off for ShopOS.
4. Values move on springs. Nothing snaps.
5. Changed something that came from Paper Shaders? Say so in NOTICE. Its licence asks for that.
6. The settings in the URL are used by other pages. Don't rename them.

## Done means

You looked at all five states with keys 1 to 5, pressed space for the surge, tried `?embed` and `?bare`, and did it again at phone width. To take steady pictures, use `?capture` and `window.__advance(ms, frames)`. GitHub Pages serves `main` from the root, with no check first.
