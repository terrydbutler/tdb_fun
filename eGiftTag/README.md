# Gift tags

Scan an NFC tag or a QR code on a gift, tap to unwrap, and an animation reveals who it is for.

The whole site is a handful of static files on GitHub Pages. Nothing runs on a server, and nothing about the gifts is collected or stored anywhere except the tags themselves. See [Privacy and data handling](#privacy-and-data-handling).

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

## How it works

Each gift gets its own link. The link carries everything about the gift: who it is to, who it is from, the message, the animation and whether it is locked until Christmas. The link goes onto an NFC tag, a printed QR code, or both. When someone taps the tag or scans the code, their phone opens the link, and the page reads the gift details out of the link itself and plays the animation.

So there is no account, no database and no list of gifts anywhere: each tag is the only copy of its gift's details.

## What you need

- A phone or computer with a browser, to fill in `maker.html`.
- For NFC tags: NFC tag stickers (see [Choosing NFC tags](#choosing-nfc-tags)) and a phone that can write them, with an app such as [NFC Tools](https://www.wakdev.com/en/apps/nfc-tools.html) (iPhone and Android) or NXP TagWriter (Android). Any iPhone from the iPhone 7 on, and most Android phones, can write tags.
- For QR code tags: a printer, card stock or heavy paper, scissors and a hole punch.
- Ribbon or tape to attach the tags.

You can use NFC tags, QR codes or both. A QR code tag with an NFC sticker on its back works for everyone: phones with NFC can tap it, and any phone with a camera can scan it.

## Make a gift's link

1. Open `https://terrydbutler.github.io/tdb_fun/eGiftTag/maker.html`.
2. Fill in **To**, **From** and the **Message**. "Wording above the From name" is optional and replaces "With love from".
3. Pick an **Animation**, or leave it on "Surprise me" to get a random one.
4. "Can be opened before Christmas" starts ticked, so the gift opens as soon as it is tapped. Untick it to show a countdown until Christmas morning instead (see [Christmas lock](#christmas-lock)).
5. Watch the count under the link: "109 of 850 characters used". Shorter links fit smaller NFC tags and make simpler QR codes, so keep messages short.
6. Tap **Test it** to preview the gift. Test it always skips the countdown.

When the gift is done, write it to an NFC tag, add it to the print sheet, or both, then tap **Next gift** to clear the form for the next one.

## Choosing NFC tags

Buy **NTAG215** or **NTAG216** stickers. They are cheap, sold in packs of 10 to 100, and every phone that reads NFC can read them. They are also called "NFC Forum Type 2" tags. They work at 13.56 MHz, which is the kind of RFID that phones use.

How much each kind holds sets how long the gift's link can be:

| Tag | Memory | Longest link, about | Good for |
|---|---|---|---|
| NTAG213 | 144 bytes | 140 characters | Names and a very short message (up to about 40 characters) |
| **NTAG215** | 504 bytes | 490 characters | Names and a message of a few sentences (up to about 280 characters) |
| **NTAG216** | 888 bytes | 870 characters | The longest messages the maker allows (850 characters of link) |

A gift with names and "Merry Christmas!" makes a link of about 110 characters; each extra character of message adds about 1.4 characters to the link. If you are not sure, buy NTAG216: it holds anything the maker makes.

What to look for:

- **Round stickers, 25 to 35 mm (about 1 to 1.4 inches) across.** Bigger tags have bigger antennas and are easier to tap. Tiny tags (10 to 15 mm) work but need the phone held exactly over them.
- **Paper or PET stickers** for tags and cards. Coin-shaped PVC tags and key fobs work too.
- **"Anti-metal" or "on-metal" tags** if a tag goes on a tin, a foil gift bag or foil wrapping paper. Metal stops an ordinary tag from working.

What to avoid:

- **MIFARE Classic** tags (often sold as "S50" or "1K"). Many phones, including every iPhone, cannot read them as links.
- **125 kHz RFID** tags and fobs (EM4100, T5577). They are not NFC, and phones cannot read them at all.
- **Pre-programmed or locked tags.** You need tags you can write.

## Write an NFC tag

1. In `maker.html`, tap **Copy link**.
2. In NFC Tools, go to **Write**, then **Add a record**, then **URL / URI**, and paste the link. NFC Tools adds `https://` on its own, so make sure `https://` appears only once.
3. Tap **Write** and hold the phone to the tag. On an iPhone, hold the top edge of the phone to it; on most Android phones, the middle of the back.
4. Tap the tag to check it. A good tag opens its gift, or shows the countdown if it is locked until Christmas. A damaged one says so when tapped.
5. Stick the tag on the gift, on a gift card, or on the back of a printed QR code tag.

Don't use NFC Tools' **Lock** option: a locked tag can never be changed, so a typo can't be fixed and the tag can't be reused next year. See [Who can read or change a tag](#who-can-read-or-change-a-tag) for the trade-off.

To check what is on a written tag without starting its animation's countdown, open its link with `&test=1` added to the end.

### Tapping a tag

- **iPhone XS and later:** with the screen on, hold the top of the phone near the tag, then tap the notification that appears.
- **iPhone 7 to X:** open Control Center and tap the NFC Tag Reader (add it in Settings > Control Center if it is missing), then hold the phone to the tag.
- **Android:** turn on NFC in Settings if it is off, unlock the phone and hold the middle of its back to the tag.

The tag needs no battery: the phone powers it while it reads.

## Print QR code tags

A printed tag shows a QR code that opens the same gift as the NFC tag, so phones without NFC can scan it with their camera.

1. Fill in `maker.html` for a gift. Under **Printed tag**, choose what the tag shows: the To name, the From name and the message. All three start ticked; untick any you want to keep secret until the gift is opened. With none ticked, the tag says "Merry Christmas!".
   To help you keep track, you can also fill in **What the gift is** ("Red scarf"). It is printed only on the snip-off strip under the tag, never on the tag itself, and it is not put in the link, so it never shows when the gift is opened.
2. Tap **Add to print sheet**. Repeat for each gift. The sheet is kept in that browser until you clear it, so you can add gifts over several days.
3. Tap **Print sheet** and print at 100% ("Actual size", not "Fit to page"), on Letter or A4. Each page holds six 2 × 3.5 inch tags.
4. Print on card stock or heavy matte paper. Glossy paper can reflect light and make codes harder to scan.
5. Cut around the outside dashed line of each tag and punch the circle for the ribbon. Leave the small strip under each tag for now: it names the gift's To and From, even when the tag itself doesn't show them, and what the gift is if you filled that in, so you can keep the tags straight.
6. **Scan every printed tag with a phone camera before you attach it.** Then tie it to the gift the strip names, and snip the strip off along the ✂ line.
7. If you are also using NFC, stick each tag's NFC sticker on the back of its printed tag. Write the same gift's link to both.

The code is printed a little smaller when the From name or the message is on the tag. A message too long for the tag is cut short with "…", and the maker says so. A long message also makes a dense code that is harder to scan, and the maker warns when that happens. To fix either, shorten the message or untick it.

## Check your tags

Before a tag goes on a gift, make sure it's the right one, without unwrapping it.

**Giver mode.** Under **Check your tags** in `maker.html`, tick **Giver mode**. From then on, when you tap or scan a tag in that browser, it shows a plain summary instead of unwrapping: who it is to and from, the message, the animation and whether it is locked until Christmas. **Play it anyway** plays the gift; **Turn off giver mode on this phone** switches it off.

- On an iPhone, tags and QR codes always open in Safari, so turn giver mode on in Safari. If you use another browser for the maker, open `https://terrydbutler.github.io/tdb_fun/eGiftTag/?giver=on` in Safari instead; `?giver=off` turns it off.
- Only the phone where you turn it on is affected. Everyone else's phone unwraps tags as normal.
- Turn it off when you're done, so nobody using your phone sees the gifts. Safari may also turn it off by itself if no gift page is opened in it for about a week.

**Check a link.** To check a link without tapping anything, paste it into **Check a link** in `maker.html`: for example, a link copied from NFC Tools' Read screen. It shows the same summary. It also accepts just the scrambled value after `g=`.

## Christmas lock

From November 1 until the start of December 25, a locked tag shows a countdown instead of the gift. It repeats every year and uses the phone's own clock, so a phone with its date set wrong will open early or late. "Can be opened before Christmas" in `maker.html` starts ticked, so a gift opens straight away; untick it to lock that gift until Christmas. The dates are in `lockedUntil` in `taglink.js`.

The lock is a bit of fun, not security: the countdown is worked out on the phone, and anyone who knows how can skip it (for example, `&test=1` skips it).

## Privacy and data handling

### What the site is

The site is plain HTML, CSS and JavaScript files served as they are by GitHub Pages. There is no server-side code: nothing processes requests, and there is no database, account, login, form submission or upload. Everything happens in the browser on the phone or computer that opens the page.

- **No data is collected or stored by the site.** The gift details never go anywhere to be saved. The site has no analytics, tracking, advertising, cookies or fingerprinting.
- **No outside services.** Every script, picture and sound is in this folder or drawn by code. The pages load nothing from any other website: no web fonts, content delivery networks or social media buttons. Sounds are made on the phone with the Web Audio API; the confetti and QR code libraries are copies kept in this folder.
- **The maker works on your device.** Building the link, scrambling it, drawing the QR code and laying out the print sheet all happen in your browser. Nothing you type in `maker.html` is sent anywhere.

### Where gift details are kept

| Where | What | How long |
|---|---|---|
| The NFC tag or the printed QR code | The gift's link, with the gift details scrambled inside it | Until the tag is rewritten or thrown away |
| The browser you used for `maker.html` | The print sheet: each queued tag's link, its names and message, and what the gift is if you filled that in. What the gift is is kept only here and on the printed strip, never in a link | Until you tap **Clear sheet** or clear the browser's site data |
| Your clipboard | The last link you copied | Until you copy something else |
| The browser on a phone that opens a gift | The link, in that browser's history like any page visited | Until the history is cleared |
| Your own browser, if you turn on giver mode | Only that giver mode is on: the word "on", no gift details | Until you turn it off, or Safari clears it after about a week without a gift page being opened |
| The browser on a phone that opens a gift | Which animations it has already played, so they don't repeat | Until the browser's site data is cleared. This holds no names or messages |

The print sheet, the giver mode setting and the list of played animations are kept with the browser's local storage, not cookies. They stay on that device, are never sent to the server, and other websites can't read them.

### What GitHub sees

Like any website, the pages are delivered by a web server, here GitHub's. When a phone opens a gift, it asks GitHub for the page using the gift's full link, so GitHub's servers receive that request like any other: the address requested (including the scrambled `g` value), the phone's IP address and its browser type. This site does not see, keep or use any of it, and it has no way to. What GitHub does with its server logs is covered by the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

### The scrambling is not encryption

The gift details in the link are scrambled so that a glance at the link, or at a tag read with an NFC app, doesn't show the names or message. It stops casual peeking, but it is not encryption: anyone with the link can open it and see the gift, and anyone who reads the code in `taglink.js` can unscramble it. So treat a gift's link like the gift tag itself, and don't put anything in a message you wouldn't write on a paper tag.

### Who can read or change a tag

- **Reading:** any phone held to an NFC tag, or pointed at a QR code, can open its gift. That is how a gift tag works, so anyone near the gift can read it.
- **Changing:** an unlocked NFC tag can be rewritten by anyone with an NFC app who is holding it. That is why the instructions don't lock tags: unlocked, you can fix mistakes and reuse tags. If tags will be out of your sight before the gifts are opened, you can lock them, which makes them read-only forever, or set a write password in NFC Tools (Other > Set password), which keeps them rewritable for you.
- **Distance:** a phone has to be within a few centimeters (about an inch or two) of an NFC tag to read it. Tags can't be read from across a room.

### Common questions

- **Does the site know who opened a gift, or when?** No. The page sends nothing back when a gift is opened, and the site keeps no logs of its own. The only record is GitHub's ordinary server log of the page being requested (see [What GitHub sees](#what-github-sees)).
- **Is a list of gifts or recipients kept anywhere?** No. The only copies are the tags you write and print, plus the print sheet in your own browser until you clear it.
- **Can someone find my gifts by searching the site?** No. The links aren't listed anywhere, and the scrambled value can't be guessed. Don't post gift links publicly, and don't commit a list of them to this repo, which is public.
- **Does the site use the camera, microphone or location?** No. Scanning a QR code is done by the phone's own camera app before the page opens. The page only plays sound.
- **Does Copy link read my clipboard?** No. It only writes the link to the clipboard when you tap it.
- **Does the demo use real gift details?** No. `demo.html` uses made-up details ("You" from "Secret Santa").
- **What if someone shares a gift's link in a chat app?** The link is then in that chat, and the app (or its servers) may fetch the page to make a preview. The page's HTML holds no gift details, only the title "A gift for…"; the names and message are filled in by its JavaScript when the gift is opened, so a preview normally shows just the title. Anyone in the chat can still open the link and see the gift.

## Link format

`https://terrydbutler.github.io/tdb_fun/eGiftTag/?g=SCRAMBLED`

`maker.html` packs all the gift details into `g` (see [The scrambling is not encryption](#the-scrambling-is-not-encryption)).

Adding `&test=1` to a link skips the Christmas countdown.

An older, readable form also works: `?t=Emma&f=Grandpa&m=Merry%20Christmas&a=tree`

- `t`: to
- `f`: from
- `m`: message
- `l`: optional, replaces the words "With love from"
- `a`: optional, forces an animation: `box`, `snow`, `fireworks`, `santa`, `tree`, `chase`, `rudolph`, `cookies`, `sled`, `tongue`, `ginger`, `carol`, `cat`, `chimney`, `lights` or `duct`

Without `a`, each phone plays the animations in random order and sees all of them before any repeat.

## Publish

1. Push this folder to the `main` branch of the public `tdb_fun` repo.
2. In the repo, open Settings > Pages, choose "Deploy from a branch", then `main` and `/ (root)`.
3. Open `https://terrydbutler.github.io/tdb_fun/eGiftTag/maker.html`.

Renaming this folder, the repo or the GitHub account breaks tags that are already written.

## Good to know

- While an animation plays, a **Skip ›** button in the bottom corner goes straight to the gift tag.
- Phones with Reduce Motion (iPhone) or Remove animations (Android) turned on get a simple fade instead of an animation.
- A random carol plays with each reveal. The tunes are in `TUNES` in `index.html`.
- Sound follows the phone's volume and may be muted by the iPhone's silent switch.
- Gift details are only in the tag's link, so don't commit a list of links to this public repo.
