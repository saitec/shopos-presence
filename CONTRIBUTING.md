# Changing something

Want to **use** the orb? Read [docs/USAGE.md](docs/USAGE.md). This page is for changing it.

| I want to | Go to |
|---|---|
| Change the showcase page | `index.html` |
| Change a light colour or a state | `demo/app.js` |
| Change the glass | `ambientFrag` in `demo/shaders.js` |
| Change the rules for using it | The Warehouse guide first, then `docs/USAGE.md` |

## Look at it

```bash
python3 -m http.server
```

Open http://localhost:8000/demo/. Keys 1 to 5 change the state, and space sends a surge.

Try a small window and a real phone. Shaders that glide on a laptop can crawl on a phone.

A push to `main` is live in a minute or two. Nothing checks it first.

## If a bad version goes live

`git revert <commit>` and push. The old version comes back the same way the bad one arrived.

## You see this, do that

| You see | Do |
|---|---|
| A black screen | A shader didn't compile. The console names the line |
| Nothing at all | The browser has no WebGL 2 |
| The orb looks grey | The light colour is missing. Set one with `?mood=lilac` |
