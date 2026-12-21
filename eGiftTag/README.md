# Gift tags

Scan an NFC tag on a gift, tap to unwrap, and an animation reveals who it is for.

| File | Purpose |
|---|---|
| `index.html` | The reveal page that tags open |
| `maker.html` | Form that builds the link for each tag, and prints QR code tags |
| `demo.html` | Demo with made-up gift details: pick an animation, or play them in order. Opens `index.html?demo` |
| `taglink.js` | Scrambles and reads the links, lists the animations, and sets the Christmas lock dates |
| `cartoons.js` | All sixteen animations, with their characters and sound effects |
| `tags.js` | The gift tag design that each animation ends on |
| `confetti.js` | [canvas-confetti](https://github.com/catdad/canvas-confetti) 1.9.3 (ISC license, © Kiril Vatev) |
| `qrcode.js` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT license, © Kazuhiko Arase), used by `maker.html` |
| `../.nojekyll` | At the top of the repo; tells GitHub Pages to serve the files as they are |

## Link format

`https://terrydbutler.github.io/tdb_fun/eGiftTag/?g=SCRAMBLED`

`maker.html` packs all the gift details into `g` so nobody can read them in the link. This stops casual peeking; it is not encryption.

Adding `&test=1` to a link skips the Christmas countdown. To see what is on a written tag, open its link with that added.

An older, readable form also works: `?t=Emma&f=Grandpa&m=Merry%20Christmas&a=tree`

- `t`: to
- `f`: from
- `m`: message
- `l`: optional, replaces the words "With love from"
- `a`: optional, forces an animation: `box`, `snow`, `fireworks`, `santa`, `tree`, `chase`, `rudolph`, `cookies`, `sled`, `tongue`, `ginger`, `carol`, `cat`, `chimney` or `lights`

Without `a`, each phone plays the animations in random order and sees all of them before any repeat.

## Christmas lock

From November 1 until the start of December 25, tags show a countdown instead of the gift. It repeats every year and uses the phone's own clock. "Can be opened before Christmas" in `maker.html` starts ticked, so a gift opens straight away; untick it to lock that gift until Christmas. The dates are in `lockedUntil` in `taglink.js`.

## Publish

1. Push this folder to the `main` branch of the public `tdb_fun` repo.
2. In the repo, open Settings > Pages, choose "Deploy from a branch", then `main` and `/ (root)`.
3. Open `https://terrydbutler.github.io/tdb_fun/eGiftTag/maker.html`.

Renaming this folder, the repo or the GitHub account breaks tags that are already written.

## Write a tag

1. On the iPhone, fill in `maker.html` and tap **Copy link**.
2. In NFC Tools: Write > Add a record > URL / URI, and paste the link. Make sure `https://` appears only once.
3. Tap Write and hold the top of the phone to the tag.
4. Scan it to check. A good tag opens its gift, or shows the countdown if it is locked until Christmas; a damaged one says so when tapped. Don't use NFC Tools' lock option, so the tag can be corrected or reused.

## Print QR code tags

A printed tag shows a QR code that opens the same gift as the NFC tag, so phones without NFC can scan it. Stick the NFC tag on the back.

1. Fill in `maker.html` for a gift and tap **Add to print sheet**. Repeat for each gift; the sheet is kept in that browser until you clear it.
2. Tap **Print sheet** and print at 100% ("Actual size"), on Letter or A4. Each page holds six 2 × 3.5 inch tags.
3. Cut along the dashed lines, punch the circle for the ribbon, and scan each printed tag to check it.

Each tag can show the To name, the From name and the message. All three start ticked; untick any you want to leave off. With none of them ticked it prints "Merry Christmas!". The code is printed a little smaller when the From name or the message is on the tag, and a message too long for the tag is cut short with "…" (the maker tells you). Keep messages short: a long one makes a dense code that is harder to scan, and the maker warns when that happens.

## Good to know

- Phones with Reduce Motion (iPhone) or Remove animations (Android) turned on get a simple fade instead of an animation.
- A random carol plays with each reveal. The tunes are in `TUNES` in `index.html`.
- Sound follows the phone's volume and may be muted by the iPhone's silent switch.
- Gift details are only in the tag's link, so don't commit a list of links to this public repo.
