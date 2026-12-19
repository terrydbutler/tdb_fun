# Gift tags

Scan an NFC tag on a gift, tap to unwrap, and an animation reveals who it is for.

| File | Purpose |
|---|---|
| `index.html` | The reveal page that tags open |
| `maker.html` | Form that builds the link for each tag |
| `confetti.js` | [canvas-confetti](https://github.com/catdad/canvas-confetti) 1.9.3 (ISC license, © Kiril Vatev) |
| `../.nojekyll` | At the top of the repo; tells GitHub Pages to serve the files as they are |

## Link format

`https://terrydbutler.github.io/tdb_fun/eGiftTag/?t=Emma&f=Grandpa&m=Merry%20Christmas`

- `t`: to
- `f`: from
- `m`: message
- `a`: optional, forces an animation: `box`, `snow`, `fireworks`, `santa`, `tree`, `chase` or `rudolph`

Without `a`, each phone plays the animations in random order and sees all of them before any repeat.

## Publish

1. Push this folder to the `main` branch of the public `tdb_fun` repo.
2. In the repo, open Settings > Pages, choose "Deploy from a branch", then `main` and `/ (root)`.
3. Open `https://terrydbutler.github.io/tdb_fun/eGiftTag/maker.html`.

Renaming this folder, the repo or the GitHub account breaks tags that are already written.

## Write a tag

1. On the iPhone, fill in `maker.html` and tap **Copy link**.
2. In NFC Tools: Write > Add a record > URL / URI, and paste the link. Make sure `https://` appears only once.
3. Tap Write and hold the top of the phone to the tag.
4. Scan it to check. Leave the tag unlocked so it can be corrected or reused.

## Good to know

- Phones with Reduce Motion (iPhone) or Remove animations (Android) turned on get a simple fade instead of an animation.
- The chime follows the phone's volume and may be muted by the iPhone's silent switch.
- Gift details are only in the tag's link, so don't commit a list of links to this public repo.
