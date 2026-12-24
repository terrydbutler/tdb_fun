'use strict';
/* Shared by index.html and maker.html.
   Packs gift details into one scrambled, URL-safe value so nobody can read the names in a
   tag's link. This only prevents peeking; it is not encryption. Changing how it works
   breaks tags that are already written. */

// Every animation: its code in links, and its name in menus. The demo plays them in this order.
const ANIMATIONS = [
  ['box', 'Something’s alive in there'],
  ['snow', 'Snow globe family'],
  ['fireworks', 'Dad’s fireworks'],
  ['santa', 'Santa’s big swerve'],
  ['tree', 'Granny’s candlelit tree'],
  ['chase', 'Mrs. Claus chases Santa'],
  ['rudolph', 'Rudolph’s sneeze'],
  ['cookies', 'Santa and the cookies'],
  ['sled', 'Sledding disaster'],
  ['tongue', 'Tongue stuck to the pole'],
  ['ginger', 'Gingerbread man'],
  ['carol', 'Wassailers’ high note'],
  ['cat', 'Cat vs. tree'],
  ['chimney', 'Stuck in the chimney'],
  ['lights', 'Dad and the lights'],
  ['duct', 'Yippee Ki…ristmas!']
];
const animationOptions = () => ANIMATIONS.map(([code, name]) => new Option(name, code));

// The first byte is random and scrambles the rest, so two tags for one person look unrelated.
function scramble(bytes, salt) {
  return bytes.map((b, i) => b ^ ((salt + i * 31) & 255));
}

function encodeTag(tag) {
  const salt = 1 + Math.floor(Math.random() * 255);
  const fields = [tag.t, tag.f, tag.m, tag.a, tag.open ? 1 : 0];
  if (tag.l) fields.push(tag.l);      // custom wording is optional, so most links stay shorter
  const json = JSON.stringify(fields);
  const bytes = [salt].concat(scramble(Array.from(new TextEncoder().encode(json)), salt));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Returns { t, f, m, a, l, open }, or null if the value is damaged.
function decodeTag(value) {
  try {
    const bytes = Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const json = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(scramble(bytes.slice(1), bytes[0])));
    const [t, f, m, a, open, l = ''] = JSON.parse(json);
    return { t: String(t), f: String(f), m: String(m), a: String(a), l: String(l), open: open === 1 };
  } catch (e) {
    return null;
  }
}

// Gifts are locked from November 1 until December 25 each year, by the phone's own clock.
// Returns the unlock time, or null if gifts can be opened now.
function lockedUntil(now = new Date()) {
  const christmas = new Date(now.getFullYear(), 11, 25);
  return now >= new Date(now.getFullYear(), 10, 1) && now < christmas ? christmas : null;
}

/* ---------- Giver mode: check a tag before it goes on a gift ----------
   Turned on in maker.html, or with index.html?giver=on. It is kept in this browser's local storage
   (never a cookie, so it is not sent anywhere), and while it is on, opening any gift link here shows
   what the tag says instead of playing it. */
const GIVER_KEY = 'giftGiverMode';
function giverMode() {
  try { return localStorage.getItem(GIVER_KEY) === 'on'; } catch (e) { return false; }
}
function setGiverMode(on) {
  try { if (on) localStorage.setItem(GIVER_KEY, 'on'); else localStorage.removeItem(GIVER_KEY); } catch (e) {}
  return giverMode();
}

// Reads a gift from link parameters: the scrambled ?g= form, or the older readable one.
// Returns { tag, damaged }; tag is null when the link holds no gift details at all.
function tagFromParams(params) {
  if (params.has('g')) { const tag = decodeTag(params.get('g')); return { tag, damaged: !tag }; }
  const text = key => (params.get(key) || '').trim();
  const tag = { t: text('t'), f: text('f'), m: text('m'), a: text('a'), l: text('l'), open: false };
  return { tag: tag.t || tag.f || tag.m ? tag : null, damaged: false };
}

// Reads whatever was pasted: a whole link, or just the scrambled value after g=
function tagFromText(text) {
  text = text.trim();
  if (!text) return null;
  if (/^[A-Za-z0-9_-]+$/.test(text)) { const tag = decodeTag(text); return { tag, damaged: !tag }; }
  try { return tagFromParams(new URL(/^[a-z]+:/i.test(text) ? text : 'https://' + text).searchParams); }
  catch (e) { return { tag: null, damaged: true }; }
}

// A gift in plain words, as [label, value] rows
function describeTag(tag) {
  const named = ANIMATIONS.find(([code]) => code === tag.a);
  const rows = [['To', tag.t || '(no name)'], ['From', tag.f || '(no name)']];
  if (tag.l) rows.push(['Wording above From', tag.l]);
  rows.push(['Message', tag.m || '(none: the tag says “Merry Christmas!”)'],
    ['Animation', named ? named[1] : tag.a ? `${tag.a} (not one of the animations, so a random one plays)` : 'Surprise me (random)'],
    ['Opens', tag.open ? 'Right away' : 'On Christmas Day, with a countdown from November 1']);
  return rows;
}
