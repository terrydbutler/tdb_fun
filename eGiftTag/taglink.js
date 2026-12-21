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
  ['duct', 'Yippee! It’s Christmas!']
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
