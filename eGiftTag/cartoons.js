'use strict';
/* All fifteen animations, added to the scenes in index.html (which must load first).
   To add one, write another async function below that ends with handOver(), and add its
   name to ANIMATIONS in taglink.js, and give it a tag design in tags.js if you like. The name is also the value for &a= in a link.
   Each is drawn in a 400 x 700 space that is scaled to fit the screen. Backgrounds are
   drawn far past those edges so they fill any screen shape. */

/* ---------- Toolkit ---------- */
const EASE = {
  line: t => t,
  in: t => t * t,
  out: t => 1 - (1 - t) * (1 - t),
  both: t => t * t * (3 - 2 * t),
  back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2)
};

function cartoon(art) {
  const svg = add('full', `<svg viewBox="0 0 400 700" stroke-linecap="round" stroke-linejoin="round"><g class="world">${art}</g></svg>`).firstChild;
  svg.get = name => svg.querySelector('.' + name);
  return svg;
}

// Adds more drawing on top of everything in a cartoon
function draw(svg, art) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = art;
  svg.appendChild(g);
  return g;
}

// Positions a group. x, y: place. r: rotation. s: size, or sx and sy separately.
function pose(el, p) {
  const q = el.pose = Object.assign({ x: 0, y: 0, r: 0, sx: 1, sy: 1 }, el.pose, p);
  if ('s' in p) q.sx = q.sy = p.s;
  el.setAttribute('transform', `translate(${q.x} ${q.y}) rotate(${q.r}) scale(${q.sx} ${q.sy})`);
}

// Glides a group from where it is to a new pose. arc adds a hop of that height.
function glide(el, target, ms, ease = EASE.both, arc = 0) {
  if (!el.pose) pose(el, {});
  const end = Object.assign({}, target);
  if ('s' in end) { end.sx = end.sy = end.s; delete end.s; }
  const start = Object.assign({}, el.pose);
  return tween(ms, t => {
    const now = {}, k = ease(t);
    for (const key in end) now[key] = start[key] + (end[key] - start[key]) * k;
    if (arc) now.y = ('y' in now ? now.y : start.y) - arc * 4 * t * (1 - t);
    pose(el, now);
  });
}

// Runs fn(seconds) every frame until stopped or the scene is cleared. Returns the stop function.
function loop(svg, fn) {
  let on = true;
  const began = performance.now();
  (function step() {
    if (!on || !svg.isConnected) return;
    fn((performance.now() - began) / 1000);
    requestAnimationFrame(step);
  })();
  return () => { on = false; };
}

const show = (el, visible = true) => { el.style.display = visible ? '' : 'none'; };
const talk = (el, open) => { show(el.querySelector('.yell'), open); show(el.querySelector('.grin'), !open); };

// Words that pop up, hang around, and vanish
async function say(svg, words, x, y, { size = 30, fill = '#fff', ms = 900, r = 0 } = {}) {
  const g = draw(svg, `<text text-anchor="middle" font-size="${size}" font-weight="bold" fill="${fill}" stroke="#2b1a17" stroke-width="${size / 5}" paint-order="stroke">${words}</text>`);
  pose(g, { x, y, r, s: .2 });
  await glide(g, { s: 1 }, 180, EASE.back);
  await sleep(ms);
  g.remove();
}

function puff(svg, x, y, color = '#fff', size = 1) {
  const blobs = Array.from({ length: 14 }, (_, i) => ({ a: i / 14 * 6.28, d: rand(50, 110) * size, r: rand(16, 34) * size }));
  const g = draw(svg, blobs.map(() => `<circle fill="${color}"/>`).join(''));
  tween(800, t => {
    blobs.forEach((b, i) => {
      const c = g.children[i], k = EASE.out(t);
      c.setAttribute('cx', x + Math.cos(b.a) * b.d * k);
      c.setAttribute('cy', y + Math.sin(b.a) * b.d * k * .7);
      c.setAttribute('r', b.r * (.5 + k));
    });
    g.setAttribute('opacity', 1 - t * t);
  }).then(() => g.remove());
}

const shake = (svg, size = 8, ms = 450) => {
  const world = svg.get('world'), x = world.pose ? world.pose.x : 0;
  return tween(ms, t => pose(world, { x: x + Math.sin(t * 45) * size * (1 - t) }));
};

// A point in a cartoon, as the 0 to 1 screen position that confetti uses
function spot(svg, x, y) {
  const m = svg.getScreenCTM();
  return { x: (m.a * x + m.e) / innerWidth, y: (m.d * y + m.f) / innerHeight };
}

// Ends a cartoon: the full-size tag flies out from wherever the little one is
function handOver(el) {
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  show(el, false);
  bigConfetti(y / innerHeight);
  return `translate(${x - innerWidth / 2}px, ${y - innerHeight / 2}px) scale(${Math.max(.1, Math.min(.6, r.width / 360))}) rotate(-25deg)`;
}

/* ---------- Sound effects ---------- */
function tone(from, until, seconds, { type = 'sine', vol = .1, at = 0 } = {}) {
  if (!audio) return;
  const t = audio.currentTime + at, osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(until, t + seconds);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(.0001, t + seconds);
  osc.connect(gain); gain.connect(audio.destination);
  osc.start(t); osc.stop(t + seconds);
}
function noise(seconds, { pitch = 800, vol = .3, at = 0 } = {}) {
  if (!audio) return;
  const t = audio.currentTime + at, length = Math.ceil(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(1, length, audio.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = pitch; gain.gain.value = vol;
  source.connect(filter); filter.connect(gain); gain.connect(audio.destination);
  source.start(t);
}
// An animal voice: a buzzy tone that glides through several pitches, shaped like a throat
function voice(pitches, seconds, { vol = .3, at = 0, warble = 0, throat = 1000 } = {}) {
  if (!audio) return;
  const t = audio.currentTime + at, osc = audio.createOscillator(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(pitches[0], t);
  pitches.slice(1).forEach((p, i) => osc.frequency.linearRampToValueAtTime(p, t + seconds * (i + 1) / (pitches.length - 1)));
  filter.type = 'bandpass'; filter.Q.value = 2.500; filter.frequency.value = throat;
  gain.gain.setValueAtTime(.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + seconds * .15);
  gain.gain.exponentialRampToValueAtTime(.0001, t + seconds);
  if (warble) {
    const shiver = audio.createOscillator(), depth = audio.createGain();
    shiver.frequency.value = 27; depth.gain.value = pitches[0] * warble;
    shiver.connect(depth); depth.connect(osc.frequency);
    shiver.start(t); shiver.stop(t + seconds);
  }
  osc.connect(filter); filter.connect(gain); gain.connect(audio.destination);
  osc.start(t); osc.stop(t + seconds);
}
const sound = {
  munch: () => noise(.09, { pitch: 2200, vol: .3 }),
  whump: () => { noise(.5, { pitch: 350, vol: .9 }); tone(120, 40, .4, { vol: .3 }); },
  twang: () => { tone(180, 520, .12, { type: 'sawtooth' }); tone(520, 130, .6, { type: 'triangle', vol: .16, at: .12 }); },
  splash: () => noise(.6, { pitch: 2600, vol: .4 }),
  boing: () => tone(180, 620, .3, { type: 'triangle', vol: .15 }),
  fall: () => tone(1100, 180, .85, { vol: .07 }),
  pop: () => { tone(300, 1200, .08, { type: 'square', vol: .08 }); noise(.3, { pitch: 900, vol: .5 }); },
  zap: () => { tone(90, 70, .45, { type: 'sawtooth', vol: .14 }); noise(.4, { pitch: 5000, vol: .2 }); },
  bells: () => { tone(3300, 3200, .12, { vol: .035 }); tone(4150, 4100, .1, { vol: .03, at: .05 }); },
  click: () => noise(.03, { pitch: 5000, vol: .4 }),
  clunk: () => tone(150, 60, .18, { type: 'square', vol: .07 }),
  glass: () => [2100, 2800, 3500, 2500].forEach((f, i) => tone(f, f * .9, .25, { vol: .05, at: i * .05 })),
  mew: (high = 1) => { tone(900 * high, 1500 * high, .09, { type: 'triangle', vol: .08 }); tone(1500 * high, 850 * high, .22, { type: 'triangle', vol: .08, at: .09 }); },
  hiss: () => noise(.45, { pitch: 9000, vol: .22 }),
  yowl: (pitch, at = 0) => voice([pitch, pitch * 1.900, pitch * 1.600, pitch * .8], .5, { vol: .6, at, warble: .1, throat: 1500 }),
  bark: (high = 1) => { voice([300 * high, 520 * high, 190 * high], .17, { vol: .8, throat: 800 * high }); noise(.09, { pitch: 1800, vol: .5 }); },
  meow: () => { tone(500, 850, .2, { type: 'triangle' }); tone(850, 420, .4, { type: 'triangle', at: .2 }); }
};

/* ---------- Props and characters, mostly drawn with their feet at 0,0 ---------- */
// The small gift tag, drawn in the design of this animation's tag when tags.js has one
const miniTag = (name = 'mini') => `<g class="${name}">${typeof miniArt === 'function' && miniArt() || `<path d="M-16-12L0-27L16-12V26H-16Z" fill="#fff8e7" stroke="#b3122b" stroke-width="4"/><circle cy="-13" r="4" fill="#f5c542"/><path d="M-8 3H8M-8 12H8" stroke="#b3122b" stroke-width="3"/>`}</g>`;
const ground = (y, color = '#f4f8ff') => `<path d="M-2000 ${y}H-100Q50 ${y - 18} 200 ${y}T500 ${y}H2400V2500H-2000Z" fill="${color}"/>`;
const room = (wall, stripe) => `<rect x="-2000" y="-1500" width="4400" height="2060" fill="${wall}"/><path d="${Array.from({ length: 45 }, (_, i) => `M${-1980 + i * 100}-1500V550`).join('')}" stroke="${stripe}" stroke-width="22"/>
  <rect x="-2000" y="548" width="4400" height="16" fill="#e9dcc3"/><rect x="-2000" y="564" width="4400" height="2000" fill="#7a4b2a"/><path d="M-2000 610H2400M-2000 670H2400" stroke="#693e21" stroke-width="3"/>`;

function person(name, { coat, hat, skin = '#f6c9a4', arms = 'down', elf = false }) {
  const reach = { down: 'M-19-64L-30-38M19-64L30-38', up: 'M-19-64L-36-94M19-64L36-94', ears: 'M-19-64L-35-78L-24-94M19-64L35-78L24-94', book: 'M-19-62L-13-42M19-62L13-42' }[arms];
  const hands = { down: [30, -36], up: [37, -96], ears: [23, -96], book: [13, -42] }[arms];
  return `<g class="${name}"><path d="M-9-32V-8M9-32V-8" stroke="#33415c" stroke-width="13"/><path d="M-2-10H-17L-21 0H-2ZM2-10H17L21 0H2Z" fill="#2b1a17"/>
    <path d="M-23-28Q-25-74 0-78Q25-74 23-28Q0-20-23-28Z" fill="${coat}"/>
    <path d="${reach}" stroke="${coat}" stroke-width="12" fill="none"/>
    ${elf ? `<path d="M-18-98L-36-106L-19-88ZM18-98L36-106L19-88Z" fill="${skin}"/>` : ''}
    <circle cy="-96" r="21" fill="${skin}"/><g fill="#e8745f" opacity=".5"><circle cx="-13" cy="-89" r="4"/><circle cx="13" cy="-89" r="4"/></g>
    <g class="eyes"><circle cx="-7" cy="-97" r="2.800"/><circle cx="7" cy="-97" r="2.800"/></g>
    <path class="grin" d="M-6-87Q0-82 6-87" fill="none" stroke="#5a1a1a" stroke-width="2.500"/><ellipse class="yell" style="display:none" cy="-85" rx="6" ry="7" fill="#5a1a1a"/>
    <path d="M-14-76Q0-69 14-76" fill="none" stroke="${hat}" stroke-width="9"/>
    ${elf ? `<path d="M-21-104Q-12-128 22-146Q10-124 21-104Z" fill="${hat}"/><circle cx="23" cy="-146" r="5" fill="#f5c542"/>` : `<path d="M-21-104Q-20-127 0-127Q20-127 21-104Z" fill="${hat}"/><circle cy="-129" r="6" fill="#fff"/>`}
    <path d="M-20-104H20" stroke="#fff" stroke-width="7"/>
    ${arms === 'book' ? '<path d="M-18-52L0-46L18-52V-32L0-27L-18-32Z" fill="#8f0d22"/><path d="M-15-53L0-48L15-53" stroke="#fff" stroke-width="3" fill="none"/>' : ''}
    <g fill="#fff"><circle cx="${-hands[0]}" cy="${hands[1]}" r="6.500"/><circle cx="${hands[0]}" cy="${hands[1]}" r="6.500"/></g></g>`;
}

// A decorated tree, with the base of its stand at 0,0
const BAUBLES = [[-58, -232, 15, '#ff304f'], [44, -262, 10, '#4aa8ff'], [10, -205, 10, '#f5c542'], [-70, -118, 11, '#c77dff'], [68, -128, 11, '#ff304f'], [0, -110, 10, '#4aa8ff'], [-8, -305, 8, '#f5c542']];
const firTree = `<path d="M-34 0H34L26-26H-26Z" fill="#b3122b"/><path d="M0-20V-70" stroke="#6b3f22" stroke-width="20"/><path d="M0-230L112-58Q0-36-112-58Z" fill="#0f5132"/><path d="M0-310L88-156Q0-136-88-156Z" fill="#14693f"/><path d="M0-378L62-252Q0-234-62-252Z" fill="#1b7f4d"/>
        ${BAUBLES.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 4}" fill="#fff"/>`).join('')}<path d="M0-402L7-385L25-384L11-372L16-354L0-364L-16-354L-11-372L-25-384L-7-385Z" fill="#ffd65a"/>`;

// Kittens and puppies, facing right. Pass a tag to tie it to the tail.
function critter(name, { fur, shade, dog = false, tag = '' }) {
  return `<g class="${name}"><g class="wag"><path d="${dog ? 'M0 0Q-16-6-20-22' : 'M0 0Q-22-4-20-32'}" fill="none" stroke="${shade}" stroke-width="${dog ? 11 : 9}"/>${tag && `<path d="M-20-32Q-40-34-44-18" fill="none" stroke="#e11d3f" stroke-width="3"/><g transform="translate(-46 6) rotate(8) scale(.95)">${tag}</g>`}</g>
    <g class="stepA"><path d="M-18-18V-4M20-18V-4" stroke="${shade}" stroke-width="11"/></g><g class="stepB"><path d="M-8-18V-4M11-18V-4" stroke="${fur}" stroke-width="11"/></g>
    <ellipse cy="-27" rx="30" ry="18" fill="${fur}"/>${dog ? `<ellipse cx="-8" cy="-33" rx="13" ry="9" fill="${shade}"/>` : `<path d="M-12-43V-34M0-44V-34M10-43V-35" stroke="${shade}" stroke-width="4"/>`}
    ${dog ? '' : `<path d="M9-58L9-80L26-68ZM32-68L47-80L48-58Z" fill="${fur}"/><path d="M13-63L13-73L21-67ZM37-67L44-73L44-63Z" fill="#f2a7a0"/>`}
    <circle cx="28" cy="-50" r="${dog ? 23 : 21}" fill="${fur}"/>
    ${dog ? `<path d="M10-68Q-8-62-2-38Q8-34 14-54ZM46-68Q64-62 58-38Q50-34 44-54Z" fill="${shade}"/><ellipse cx="32" cy="-41" rx="14" ry="10" fill="#fff8e7"/><ellipse cx="32" cy="-46" rx="5.500" ry="4" fill="#2b1a17"/><path d="M28-36H37V-28Q32-22 28-28Z" fill="#f0647a"/>`
      : '<ellipse cx="32" cy="-42" rx="10" ry="7" fill="#fff8e7"/><path d="M29-47H36L32-43Z" fill="#e8745f"/><path d="M42-43L56-46M42-40L56-38M22-43L10-46M22-40L10-38" stroke="#fff" stroke-width="1.300"/>'}
    <circle cx="20" cy="-54" r="5.500" fill="#2b1a17"/><circle cx="39" cy="-54" r="5.500" fill="#2b1a17"/><circle cx="22" cy="-56" r="2" fill="#fff"/><circle cx="41" cy="-56" r="2" fill="#fff"/></g>`;
}

// A mouse, facing right, about a third the size of a cat. Its tail wags from .wag; pass a tag to tie it to the tail.
function mouseArt(name, tag = '') {
  return `<g class="${name}"><g class="wag"><path d="M0 0Q-12 6-20-2Q-28-10-36-4" fill="none" stroke="#e3a0a8" stroke-width="2.600"/>${tag && `<path d="M-36-4Q-42 0-41 6" fill="none" stroke="#e11d3f" stroke-width="2"/><g transform="translate(-42 30) rotate(6) scale(.8)">${tag}</g>`}</g>
    <g class="stepA"><path d="M-8-5V-1M9-5V-1" stroke="#77737f" stroke-width="3.500"/></g><g class="stepB"><path d="M-3-5V-1M4-5V-1" stroke="#9c98a6" stroke-width="3.500"/></g>
    <ellipse cy="-11" rx="16" ry="9.500" fill="#a9a6b3"/><circle cx="12" cy="-22" r="6" fill="#a9a6b3"/><circle cx="12" cy="-22" r="3.400" fill="#f2a7a0"/>
    <circle cx="17" cy="-14" r="7" fill="#a9a6b3"/><path d="M20-19L30-13L20-8Z" fill="#a9a6b3"/><circle cx="30" cy="-13" r="2.200" fill="#f0647a"/>
    <path d="M27-14L36-17M27-12L36-11" stroke="#fff" stroke-width=".9"/><circle cx="20" cy="-16" r="1.900" fill="#2b1a17"/><circle cx="20.600" cy="-16.700" r=".7" fill="#fff"/>
    <path d="M21-10Q24-8 26-10" fill="none" stroke="#5a3a3a" stroke-width="1.100"/></g>`;
}

// A leaping reindeer, facing right, centred on its belly
const reindeer = (name, nose = '#2b1a17') => `<g class="${name}"><g transform="translate(-48 -50)"><g class="hooves"><path d="M28 56L16 72L6 70M35 58L28 78L17 82M63 58L80 68L76 82M68 54L88 60L93 72" fill="none" stroke="#7a4a26" stroke-width="6"/></g><path d="M23 50L16 43" stroke="#7a4a26" stroke-width="6"/>
  <path d="M22 52Q24 42 40 44L62 44Q68 36 72 24L80 18L94 25Q95 30 88 31L82 32Q78 48 72 58Q68 64 58 62L36 62Q24 64 22 52Z" fill="#a86b3c"/>
  <path d="M76 20Q70 10 74 2M73 12L64 8M80 18Q80 8 88 3M81 11L90 12" fill="none" stroke="#e9cf9f" stroke-width="3"/><path d="M66 42L76 50" stroke="#e11d3f" stroke-width="5"/>
  <circle cx="82" cy="23" r="3.500" fill="#fff"/><circle cx="83" cy="23" r="1.700"/><circle cx="94" cy="27" r="${nose === '#2b1a17' ? 3 : 5}" fill="${nose}"/></g></g>`;
const sleighArt = name => `<g class="${name}"><path d="M-48-4Q-56-36-30-42Q-24-50-18-42Q2-32-6 0Z" fill="#14603a"/><path d="M-34-38H-14" stroke="#f5c542" stroke-width="4"/>
  <path d="M-56-26Q-50-6-26-2H28Q40-4 44-18Q54-14 50 2Q46 24 24 26H-28Q-56 24-56-26Z" fill="#b3122b" stroke="#f5c542" stroke-width="3"/><path d="M-26 26L-30 40M24 26L28 40M-50 41H44Q62 39 58 24" fill="none" stroke="#f5c542" stroke-width="4"/></g>`;
// All of Santa, arms in the air
const santaWhole = name => `<g class="${name}">${person(name + 'Body', { coat: '#d3172f', hat: '#d3172f', arms: 'up' })}<path d="M-25-36H25" stroke="#2b1a17" stroke-width="7"/><rect x="-6" y="-41" width="12" height="10" fill="#f5c542"/>
  <path d="M-21-95Q-25-56 0-54Q25-56 21-95Q12-86 0-87Q-12-86-21-95Z" fill="#fff"/><ellipse class="yell" style="display:none" cy="-77" rx="6" ry="7" fill="#5a1a1a"/><circle cy="-90" r="4" fill="#e8745f"/></g>`;

// A fuzzy outline, for anyone who has recently been on fire
const frizz = (cx, cy, rx, ry, spikes, size) => 'M' + Array.from({ length: spikes * 2 }, (_, i) => {
  const a = i / spikes * Math.PI, k = i % 2 ? 1 : 1 + size;
  return `${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`;
}).join('L') + 'Z';
const granny = `<path d="M-9-14V-4M9-14V-4" stroke="#f6c9a4" stroke-width="10"/><path d="M-2-8H-16L-20 0H-2ZM2-8H16L20 0H2Z" fill="#2b1a17"/>
  <path d="M-17-76Q0-82 17-76Q24-50 34-12Q0 0-34-12Q-24-50-17-76Z" fill="#7a5aa8"/><path d="M-13-58H13L21-14Q0-7-21-14Z" fill="#fff8e7"/><path d="M-24-52Q-22-80 0-80Q22-80 24-52Q12-66 0-58Q-12-66-24-52Z" fill="#d98ba6"/><path d="M-19-66L-28-40" stroke="#7a5aa8" stroke-width="11"/><circle cx="-29" cy="-37" r="6.500" fill="#f6c9a4"/>
  <circle cy="-128" r="11" fill="#dcdce6"/><circle cy="-100" r="24" fill="#dcdce6"/><circle cy="-95" r="20" fill="#f6c9a4"/><path d="M-20-98Q-14-118 0-114Q14-118 20-98Q10-108 0-107Q-10-108-20-98Z" fill="#dcdce6"/>
  <g fill="#e8745f" opacity=".5"><circle cx="-12" cy="-87" r="4"/><circle cx="12" cy="-87" r="4"/></g><g class="eyes"><circle cx="-7" cy="-96" r="2.500"/><circle cx="7" cy="-96" r="2.500"/></g>
  <g fill="#ffffff30" stroke="#b8860b" stroke-width="2"><circle cx="-8" cy="-96" r="7"/><circle cx="8" cy="-96" r="7"/></g><path class="grin" d="M-6-85Q0-80 6-85" fill="none" stroke="#5a1a1a" stroke-width="2.500"/><ellipse class="yell" style="display:none" cy="-82" rx="5.500" ry="6.500" fill="#5a1a1a"/>`;

// Santa and Mrs. Claus in profile, facing right, for anything involving running
const hipLeg = (name, x, color) => `<g transform="translate(78 136)"><g class="gait${name}"><g transform="translate(-78 -136)"><path d="M${x} 138V168" stroke="${color}" stroke-width="17"/><path d="M${x - 10} 166H${x + 9}L${x + 20} 176V186H${x - 10}Z" fill="#2b1a17"/></g></g></g>`;
const santaRunning = name => `<g class="${name}"><g transform="translate(-80 -186)"><g class="sack"><path d="M60 64Q36 48 18 70Q-10 106 12 134Q40 152 64 126Z" fill="#14603a"/><path d="M20 78Q6 104 18 124" fill="none" stroke="#1f8a55" stroke-width="5" stroke-linecap="round"/></g>
      ${hipLeg('a', 72, '#8f0d22')}${hipLeg('b', 86, '#b3122b')}
      <ellipse cx="80" cy="112" rx="35" ry="37" fill="#e11d3f"/><path d="M46 120Q80 136 114 118" fill="none" stroke="#2b1a17" stroke-width="9"/><rect x="88" y="119" width="16" height="13" rx="2" fill="#f5c542"/>
      <path d="M74 88L56 66" stroke="#b3122b" stroke-width="14" stroke-linecap="round"/><circle cx="55" cy="64" r="8" fill="#fff"/>
      <circle cx="90" cy="56" r="21" fill="#f6c9a4"/><path d="M72 54Q78 70 104 64Q116 70 106 88Q88 104 74 86Q66 70 72 54Z" fill="#fff"/>
      <ellipse cx="103" cy="73" rx="4" ry="5" fill="#7a1a22"/><circle cx="111" cy="59" r="5" fill="#ef9a86"/><circle cx="101" cy="51" r="5" fill="#fff"/><circle cx="102.500" cy="51" r="2.500"/>
      <path d="M70 42Q62 14 34 24Q50 24 56 44Z" fill="#e11d3f"/><path d="M68 42Q72 14 92 18Q112 24 110 42Z" fill="#e11d3f"/><path d="M68 43H112" stroke="#fff" stroke-width="10" stroke-linecap="round"/><circle cx="34" cy="25" r="8" fill="#fff"/>
      <g transform="translate(90 96)"><g class="arm"><g transform="translate(-90 -96)"><path d="M90 96L116 106" stroke="#c9172f" stroke-width="14" stroke-linecap="round"/><circle cx="121" cy="107" r="8" fill="#fff"/></g></g></g></g></g>`;
const mrsRunning = name => `<g class="${name}"><g transform="translate(-80 -186)">${hipLeg('a', 70, '#f6c9a4')}${hipLeg('b', 86, '#f6c9a4')}
      <path d="M62 80H92Q100 112 118 152Q78 166 34 152Q54 112 62 80Z" fill="#c9172f"/><path d="M34 152Q78 166 118 152" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
      <path d="M78 86H94Q98 116 110 144Q94 150 78 150Z" fill="#fff8e7"/>
      <circle cx="62" cy="32" r="13" fill="#e6e6ee"/><circle cx="80" cy="54" r="24" fill="#e6e6ee"/><circle cx="88" cy="58" r="20" fill="#f6c9a4"/><path d="M66 50Q76 32 106 46Q88 46 72 66Z" fill="#e6e6ee"/>
      <circle cx="98" cy="57" r="7" fill="#fff" stroke="#b8860b" stroke-width="2"/><circle cx="100" cy="57" r="2.500"/><path d="M91 57L72 54" stroke="#b8860b" stroke-width="2"/><path d="M89 44L106 50" stroke="#8a8a96" stroke-width="4" stroke-linecap="round"/>
      <path d="M96 73Q101 68 106 72" fill="none" stroke="#7a1a22" stroke-width="3" stroke-linecap="round"/><circle cx="87" cy="67" r="4" fill="#ef9a86"/>
      <g transform="translate(82 96)"><g class="broom"><g transform="translate(-82 -96)"><path d="M102 112L122 14" stroke="#a8713a" stroke-width="6" stroke-linecap="round"/><path d="M114 16L130 19L140-20L112-26Z" fill="#e8bd5a"/><path d="M114 10L131 14" stroke="#b3122b" stroke-width="5"/>
        <path d="M122-20L121 4M131-18L126 5" stroke="#b98a2c" stroke-width="2"/>
        <path d="M82 96L108 84" stroke="#e11d3f" stroke-width="13" stroke-linecap="round"/><circle cx="109" cy="82" r="8" fill="#f6c9a4"/></g></g></g></g></g>`;

// The same long-suffering Dad, wherever things go wrong
const theDad = arms => person('dadBody', { coat: '#b3472b', hat: '#33518f', arms }) + '<path d="M-8-91Q0-96 8-91" stroke="#5a3018" stroke-width="5" fill="none"/>';

// Santa from the waist up, with his waist at 0,0
const santaBust = `<path d="M-95 20Q-104-92 0-104Q104-92 95 20Z" fill="#d3172f"/><path d="M0-90V20" stroke="#fff" stroke-width="20"/>
  <circle cy="-142" r="52" fill="#f6c9a4"/>
  <path d="M-52-138Q-62-50 0-44Q62-50 52-138Q34-116 0-118Q-34-116-52-138Z" fill="#fff"/>
  <g class="cheeks" fill="#f3b596"><circle cx="-33" cy="-122" r="13"/><circle cx="33" cy="-122" r="13"/></g>
  <ellipse class="jaw" cy="-98" rx="15" ry="5" fill="#5a1a1a"/><path d="M-34-110Q-16-124 0-112Q16-124 34-110Q16-102 0-108Q-16-102-34-110Z" fill="#fff" stroke="#dfe3ee" stroke-width="2"/>
  <circle cy="-124" r="9" fill="#e8745f"/>
  <g class="looking"><circle cx="-18" cy="-148" r="12" fill="#fff"/><circle cx="18" cy="-148" r="12" fill="#fff"/><g class="pupils"><circle cx="-18" cy="-148" r="5.500"/><circle cx="18" cy="-148" r="5.500"/></g></g>
  <path d="M-30-166L-12-170M30-166L12-170" stroke="#fff" stroke-width="6"/>
  <path d="M-52-172Q-40-240 20-236Q78-232 84-180Q60-200 50-172Z" fill="#d3172f"/><path d="M-52-174H52" stroke="#fff" stroke-width="20"/><circle cx="84" cy="-176" r="13" fill="#fff"/>`;

/* ---------- The cartoons ---------- */
Object.assign(scenes, {

  // Something in there is alive, and it is not getting along with its brothers and sisters
  async box() {
    snow.level = 0;
    const floor = 630;
    const litter = [['grey', '#9aa5b8', '#6f7a90'], ['ginger1', '#eb9a45', '#c97220'], ['snowy', '#f1ece4', '#b9b0a6'], ['shadow', '#4a4558', '#2f2b3a']];
    const svg = cartoon(`${room('#3f6b57', '#487862')}
      <rect x="185" y="140" width="130" height="130" rx="6" fill="#14224f" stroke="#e9dcc3" stroke-width="10"/><path d="M250 140V270M185 205H315" stroke="#e9dcc3" stroke-width="5"/>
      <g transform="translate(62 590) scale(.92)">${firTree}</g><ellipse cx="200" cy="${floor + 6}" rx="230" ry="36" fill="#8f2b3b"/><ellipse cx="200" cy="${floor + 6}" rx="204" ry="28" fill="none" stroke="#f5c542" stroke-width="3"/>
      <g class="claws" style="display:none"><path d="M350 440V90M360 450V70M370 440V100" stroke="#2c4d3f" stroke-width="3" stroke-dasharray="46 16"/></g>
      <g class="crate"><g class="swipeL"><path d="M40 0H0" stroke="#eb9a45" stroke-width="17"/><path d="M-6-5H-12M-7 1H-13M-6 7H-12" stroke="#fff" stroke-width="2.500"/></g><g class="swipeR"><path d="M-40 0H0" stroke="#9aa5b8" stroke-width="17"/><path d="M6-5H12M7 1H13M6 7H12" stroke="#fff" stroke-width="2.500"/></g>
        <g class="gap"><rect x="-80" y="-160" width="160" height="50" fill="#1d0d12"/><g class="stares">${[[-50, 7], [-4, 9], [44, 7]].map(([x, r]) => `<g transform="translate(${x} -139)" fill="#f4f7c8"><circle cx="-10" r="${r}"/><circle cx="10" r="${r}"/><g class="glance" fill="#000"><circle cx="-10" r="3.500"/><circle cx="10" r="3.500"/></g></g>`).join('')}</g></g>
        <rect x="-84" y="-126" width="168" height="126" rx="6" fill="#b3122b"/><g fill="#ffffff2e"><circle cx="-54" cy="-92" r="8"/><circle cx="-34" cy="-56" r="8"/><circle cx="-56" cy="-24" r="8"/><circle cx="54" cy="-92" r="8"/><circle cx="36" cy="-56" r="8"/><circle cx="56" cy="-24" r="8"/></g><rect x="-15" y="-126" width="30" height="126" fill="#f5c542"/>
        <ellipse class="opening" style="display:none" cy="-126" rx="82" ry="15" fill="#1d0d12"/>
        <g class="top"><path d="M0-158C-38-160-62-174-52-192S-10-190 0-158C10-190 42-210 52-192S38-160 0-158Z" fill="#f5c542" stroke="#c8921a" stroke-width="4"/><circle cy="-162" r="10" fill="#ffe08a" stroke="#c8921a" stroke-width="3"/><rect x="-93" y="-156" width="186" height="36" rx="7" fill="#e11d3f"/><rect x="-15" y="-156" width="30" height="36" fill="#f5c542"/></g></g>
      ${litter.map(([name, fur, shade]) => critter(name, { fur, shade })).join('')}${critter('pup', { fur: '#d9a868', shade: '#8a5a2c', dog: true })}${mouseArt('mouse', miniTag())}`);
    const crate = svg.get('crate'), lid = svg.get('top'), gap = svg.get('gap'), paws = [svg.get('swipeL'), svg.get('swipeR')];
    const pets = [...litter.map(l => l[0]), 'pup', 'mouse'].map(svg.get);
    const [grey, ginger, snowy, shadow, pup, mouse] = pets;
    pose(crate, { x: 200, y: floor }); pose(lid, {}); show(gap, false);
    paws.forEach((p, i) => { pose(p, { x: i ? 60 : -60, y: -112 }); });
    pets.forEach(p => { show(p, false); pose(p, { x: 262, y: floor - 8, s: .4 }); });
    let hurry = 1;
    loop(svg, t => pets.forEach((p, i) => {
      const k = t * 26 * hurry + i, stride = p === mouse ? 3 : 9;
      pose(p.querySelector('.stepA'), { x: stride * hurry * Math.sin(k) }); pose(p.querySelector('.stepB'), { x: -stride * hurry * Math.sin(k) });
      pose(p.querySelector('.wag'), p === mouse ? { x: -15, y: -10, r: 12 * Math.sin(t * 9) } : { x: -26, y: -32, r: (p === pup ? 28 : 9) * Math.sin(t * (p === pup ? 30 : 7) + i) });
    }));

    // A perfectly ordinary present
    await sleep(650);
    sound.mew();
    await say(svg, 'mew?', 200, 400, { size: 24, ms: 450 });
    await glide(crate, { r: 4 }, 90); await glide(crate, { r: 0 }, 120);
    await sleep(350);

    // Never mind
    const brawl = loop(svg, t => {
      pose(lid, { y: -15 * Math.abs(Math.sin(t * 17)), r: 5 * Math.sin(t * 23) });
      paws.forEach((p, i) => pose(p, { x: (i ? 1 : -1) * (60 + 58 * Math.max(0, Math.sin(t * 15 + i * 2.600))), y: -112 + 7 * Math.sin(t * 31) }));
    });
    const hop = async (x, r, height) => {
      await glide(crate, { x, r }, 290, EASE.line, height);
      sound.clunk(); shake(svg, 5, 200);
      fire({ particleCount: 9, spread: 110, startVelocity: 20, ticks: 80, gravity: .5, scalar: .7, shapes: ['circle'], colors: ['#eb9a45', '#9aa5b8', '#f1ece4', '#4a4558'], origin: spot(svg, x, floor - 150) });
      await glide(crate, { sx: 1.1, sy: .86 }, 70); await glide(crate, { sx: 1, sy: 1 }, 90);
    };
    const words = [['MRROWWR!', 150, 345, -9], ['HISSSSS!', 285, 385, 8], ['REEEOW!', 145, 330, 6], ['PFFFT!', 280, 350, -8], ['YOWWWL!', 190, 320, -4]];
    const route = [[128, -9, 60], [262, 9, 80], [160, -7, 55], [285, 11, 95], [200, 0, 120]];
    for (let i = 0; i < route.length; i++) {
      if (i % 2) { sound.hiss(); sound.yowl(520, .1); } else { sound.yowl(430 + i * 40); sound.yowl(610 - i * 25, .12); }
      const [w, x, y, r] = words[i];
      say(svg, w, x, y, { size: 38, fill: i % 2 ? '#fff' : '#ffd65a', ms: 330, r });
      await hop(...route[i]);
      await sleep(90);
    }

    // One bark
    brawl();
    paws.forEach((p, i) => pose(p, { x: i ? 60 : -60 }));
    pose(lid, { y: 0, r: 0 });
    await sleep(260);
    sound.bark();
    say(svg, 'WOOF!', 200, 330, { size: 76, fill: '#ffd65a', ms: 550, r: -4 });
    shake(svg, 10, 350);
    show(gap);
    glide(lid, { y: -32 }, 130, EASE.out);
    await glide(crate, {}, 1); await glide(crate, { y: floor }, 260, EASE.line, 34);
    await sleep(600);
    const glance = x => svg.querySelectorAll('.glance').forEach(g => pose(g, { x }));
    for (const x of [-4, 4, 0]) { glance(x); await sleep(330); }

    // Timber
    for (const r of [5, -6, 9]) await glide(crate, { r }, 150);
    sound.fall();
    glide(crate, { x: 118, y: floor - 84, r: 90 }, 420, EASE.in);
    await sleep(250);
    show(gap, false); show(svg.get('opening'));
    glide(lid, { x: 150, y: -420, r: 300 }, 700, EASE.out);
    await sleep(170);
    sound.whump(); shake(svg, 10, 350);
    puff(svg, 250, floor - 20, '#e9dcc3', .9);
    await sleep(200);

    // Every pet for itself
    const bolt = async (pet, path) => {
      show(pet); sound.mew(rand(.85, 1.3));
      for (const [target, ms, ease, arc] of path) await glide(pet, target, ms, ease, arc);
      show(pet, false);
    };
    const exits = [
      bolt(grey, [[{ x: 320, s: 1.1 }, 200, EASE.line, 20], [{ x: 520 }, 420, EASE.line, 45]]),
      sleep(230).then(() => { pose(ginger, { sx: -.4 }); return bolt(ginger, [[{ x: 215, y: floor + 34, sx: -1.25, sy: 1.25 }, 230, EASE.line, 20], [{ x: -110 }, 620, EASE.line, 30]]); }),
      sleep(520).then(() => { sleep(300).then(() => show(svg.get('claws'))); return bolt(snowy, [[{ x: 330, y: floor - 60, s: 1.1, r: -50 }, 240, EASE.line], [{ x: 372, y: 400, r: -90 }, 260, EASE.line], [{ y: -160 }, 620, EASE.line]]); }),
      sleep(800).then(() => { pose(shadow, { sx: -.4 }); return bolt(shadow, [[{ x: 225, y: floor - 20, sx: -1.1, sy: 1.1 }, 200, EASE.line], [{ x: 95, y: floor - 168 }, 330, EASE.line, 50], [{ x: -120, y: floor }, 430, EASE.line, 60]]); }),
      // The puppy is just delighted to be here, and runs straight at you
      sleep(1150).then(async () => {
        show(pup); sound.bark(1.5);
        await glide(pup, { x: 255, y: floor + 20, s: 1.4 }, 330, EASE.line, 40);
        await glide(pup, { x: 130, y: 760, s: 3.6 }, 520, EASE.in, 60);
        await glide(pup, { x: 60, y: 1500, s: 6 }, 420, EASE.in);
        show(pup, false);
      })
    ];
    await Promise.all(exits);

    // The box goes quiet for a good long while… and then, one more
    await sleep(1600);
    hurry = .35;
    pose(mouse, { x: 250, y: floor + 4, s: .5 });
    show(mouse);
    const squeak = (at = 0) => { tone(2300, 3300, .06, { type: 'triangle', vol: .07, at }); tone(3300, 2600, .08, { type: 'triangle', vol: .07, at: at + .06 }); };
    await glide(mouse, { x: 290, s: 1 }, 600, EASE.out);
    squeak(); squeak(.2);
    await say(svg, 'squeak!', 310, floor - 62, { size: 26, ms: 700 });
    hurry = 1.6;
    pose(mouse, { sx: -1 });
    await glide(mouse, { x: 200, y: floor + 24 }, 600, EASE.both, 14);
    hurry = 0;
    // …and it thinks this is the funniest thing that has ever happened
    for (let i = 0; i < 7; i++) tone(rand(1900, 2300), rand(1500, 1700), .07, { type: 'triangle', vol: .06, at: i * .12 });
    say(svg, 'hee hee hee!', 200, floor - 70, { size: 28, fill: '#ffd65a', ms: 900, r: -4 });
    await tween(1000, t => pose(mouse, { y: floor + 24 - 6 * Math.abs(Math.sin(t * Math.PI * 6)), r: 6 * Math.sin(t * Math.PI * 12) }));
    pose(mouse, { r: 0 });
    await sleep(300);
    return handOver(svg.get('mini'));
  },

  // Nobody ever thinks about the people who live in the snow globe
  async snow() {
    snow.level = 0;
    const svg = cartoon(`<defs><clipPath id="dome"><circle r="172"/></clipPath><radialGradient id="dusk" cx=".4" cy=".3"><stop stop-color="#86aeea"/><stop offset="1" stop-color="#2c4c98"/></radialGradient></defs>
      ${room('#6b4a6e', '#745277')}<rect x="-2000" y="612" width="4400" height="30" fill="#a8713a"/><rect x="-2000" y="642" width="4400" height="2000" fill="#8a5a2c"/>
      <g class="globeAll"><path d="M-128 158H128L150 262Q0 290-150 262Z" fill="#b3122b"/><path d="M-137 200H137L142 222H-142Z" fill="#f5c542"/>
        <circle r="176" fill="url(#dusk)"/>
        <g clip-path="url(#dome)"><path d="M-200 60Q-100 34 0 56T200 48V200H-200Z" fill="#dbe7fb"/>
          <rect x="104" y="-128" width="24" height="60" fill="#8f3b34"/><rect x="-124" y="-52" width="248" height="140" fill="#c48a4c"/><path d="M-124-24H124M-124 4H124M-124 32H124M-124 60H124" stroke="#ad763c" stroke-width="3"/>
          <path d="M-156-44L0-132L156-44Z" fill="#8a4b2a"/><path d="M-166-38Q-160-56-146-62L-8-140Q0-146 8-140L146-62Q160-56 166-38Q152-30 140-42L0-118L-140-42Q-152-30-166-38Z" fill="#fff"/>
          <rect x="-104" y="-34" width="42" height="42" fill="#14224f" stroke="#fff8e7" stroke-width="5"/><rect x="62" y="-34" width="42" height="42" fill="#14224f" stroke="#fff8e7" stroke-width="5"/>
          ${miniTag()}
          ${person('mom', { coat: '#7a3fb0', hat: '#f5c542', skin: '#c98a5e' })}
          <g class="papa">${person('papaBody', { coat: '#b3472b', hat: '#14603a', skin: '#f6c9a4' })}<circle class="rage" cy="-94" r="21" fill="#e11d3f" opacity="0"/><path d="M-8-90Q0-95 8-90" stroke="#5a3018" stroke-width="5" fill="none"/><path class="brows" style="display:none" d="M-14-107L-3-101M14-107L3-101" stroke="#2b1a17" stroke-width="4"/></g>
          ${person('tot', { coat: '#1f9d55', hat: '#e11d3f', skin: '#dba67c', arms: 'up' })}
          <g class="board"><path d="M-72 0V-38M72 0V-38" stroke="#6b3f22" stroke-width="9"/><rect x="-92" y="-48" width="184" height="12" rx="4" fill="#8a5a2c"/><path d="M-84-48H84L76-26L50-34L24-26L0-34L-24-26L-50-34L-76-26Z" fill="#fff8e7"/></g>
          <g class="pud"><ellipse cy="0" rx="20" ry="4" fill="#e8eef8"/><path d="M-15-2Q-16-24 0-24Q16-24 15-2Z" fill="#5a3018"/><path d="M-13-15Q-8-27 0-26Q8-27 13-15Q6-11 4-16Q0-9-4-16Q-8-10-13-15Z" fill="#fff"/><circle cy="-28" r="4" fill="#e11d3f"/></g>
          <g class="bird"><ellipse rx="32" ry="5" fill="#e8eef8"/><path d="M18-10L34-20" stroke="#a8622a" stroke-width="10"/><circle cx="36" cy="-22" r="4.500" fill="#fff8e7"/><ellipse cy="-13" rx="25" ry="14" fill="#c27a35"/><path d="M-16-20Q-4-28 8-22" stroke="#e0a45c" stroke-width="4" fill="none"/></g>
          <g class="notice" style="display:none"><path d="M0 0V-60" stroke="#6b3f22" stroke-width="9"/><rect x="-64" y="-112" width="128" height="60" rx="5" fill="#fff8e7" stroke="#b3122b" stroke-width="5"/><g text-anchor="middle" font-weight="bold" font-size="23" fill="#b3122b"><text y="-85">STOP</text><text y="-61">SHAKING!</text></g></g>
          <path d="M-200 92Q-90 76 0 90T200 84V200H-200Z" fill="#fff"/><path class="flurry" fill="none" stroke="#fff" stroke-width="5.500"/></g>
        <circle r="174" fill="none" stroke="#ffffffb0" stroke-width="5"/><path d="M-142-58Q-118-118-62-146" fill="none" stroke="#fff" stroke-width="13" opacity=".6"/><path d="M128 84Q114 108 94 124" fill="none" stroke="#fff" stroke-width="8" opacity=".35"/>
        <path class="fracture" style="display:none" d="M0-10L-46-70L-38-112M0-10L60-62L112-58M0-10L72 44L88 98M0-10L-30 62L-84 92M0-10L-96 2L-140-24M-46-70L-92-82M60-62L64-112M72 44L128 36M-30 62L4 112" fill="none" stroke="#fff" stroke-width="4"/></g>
      <g class="fist"><rect x="44" y="-62" width="700" height="116" fill="#1f9d55"/><path d="M96-62V54M136-62V54M176-62V54" stroke="#17804a" stroke-width="10"/><rect x="28" y="-70" width="36" height="132" rx="14" fill="#fff"/><path d="M34-52H-20Q-52-52-52-4Q-52 44-20 46H34Z" fill="#f0b98f"/>${[0, 1, 2, 3].map(i => `<rect x="-92" y="${-46 + i * 23}" width="80" height="21" rx="10.500" fill="#f6c9a4" stroke="#dba67c" stroke-width="2"/>`).join('')}<path d="M-6-44Q-34-84-62-82" fill="none" stroke="#f6c9a4" stroke-width="24"/></g>`);
    const [globe, fist, mom, dad, kid, table, pudding, turkey, sign, tag] = ['globeAll', 'fist', 'mom', 'papa', 'tot', 'board', 'pud', 'bird', 'notice', 'mini'].map(svg.get);
    const everyone = [mom, dad, kid];
    pose(globe, { x: 200, y: 345 }); pose(fist, { x: 620, y: 560 });
    pose(tag, { x: 0, y: -14, s: .8 });                  // hung up like a picture
    pose(mom, { x: -84, y: 88, s: .68 }); pose(dad, { x: 84, y: 88, s: .72 }); pose(kid, { x: 0, y: 84, s: .5 });
    pose(table, { x: 0, y: 104 }); pose(turkey, { x: -22, y: 54 }); pose(pudding, { x: 42, y: 55 });

    // Snow inside the glass: a gentle drift, or a whirlwind when storm is 1
    let storm = 0, swirl = 0, then = 0;
    const specks = Array.from({ length: 60 }, () => ({ a: rand(0, 6.28), d: rand(10, 168), x: rand(-165, 165), y: rand(-170, 100), v: rand(9, 24) }));
    loop(svg, t => {
      const dt = Math.min(.05, t - then); then = t; swirl += dt * storm * 9;
      svg.get('flurry').setAttribute('d', specks.map(s => {
        s.y += s.v * dt * (1 + 2 * storm); if (s.y > 100) s.y = -170;
        const x = s.x + (Math.cos(s.a + swirl * (20 / s.v)) * s.d - s.x) * storm, y = s.y + (Math.sin(s.a + swirl * (20 / s.v)) * s.d - s.y) * storm;
        return `M${x.toFixed(1)} ${y.toFixed(1)}h.1`;
      }).join(''));
    });

    // Everything loose tumbles round the globe, then drops wherever `landing` says
    const rattle = async (ms, power, landing) => {
      const things = landing.map(([el], i) => ({ el, a: i * 2.200, d: rand(60, 105), spin: (i % 2 ? 1 : -1) * rand(500, 800), from: Object.assign({}, el.pose) }));
      everyone.forEach(p => talk(p, true));
      await tween(ms, t => {
        const grip = Math.min(1, t * 5), s = t * ms / 1000;
        storm = grip;
        const x = Math.sin(s * 21) * 30 * power * grip, r = Math.sin(s * 21 + .6) * 9 * power * grip;
        pose(globe, { x: 200 + x, r }); pose(fist, { x: 306 + x, r });
        things.forEach(o => {
          const a = o.a + s * 7;
          pose(o.el, { x: o.from.x + (Math.cos(a) * o.d - o.from.x) * grip, y: o.from.y + (-18 + Math.sin(a) * o.d * .9 - o.from.y) * grip, r: o.from.r + o.spin * s * grip });
        });
      });
      pose(globe, { x: 200, r: 0 }); pose(fist, { x: 306, r: 0 });
      tween(1400, t => { storm = 1 - t; });       // the snow settles in its own time
      await Promise.all(landing.map(([el, p], i) => { pose(el, { r: el.pose.r % 360 }); return sleep(i * 60).then(() => glide(el, p, 330, EASE.in)).then(() => sound.clunk()); }));
      sound.whump();
    };
    const rumble = ms => { for (let i = 0; i < ms / 95; i++) noise(.09, { pitch: 500 + i % 2 * 500, vol: .35, at: i * .095 }); };

    // Dinner is served
    talk(dad, true);
    tone(523, 523, .25, { type: 'triangle' }); tone(659, 659, .35, { type: 'triangle', at: .2 });
    await say(svg, 'Dinner’s ready!', 200, 130, { size: 30, ms: 950 });
    talk(dad, false);
    await sleep(350);
    await glide(fist, { x: 306 }, 420, EASE.out);
    sound.clunk(); shake(svg, 4, 200);
    say(svg, '…?', 200, 130, { size: 36, ms: 450 });
    await sleep(650);
    rumble(1500);
    say(svg, 'AAAAAAAH!', 200, 122, { size: 46, fill: '#ffd65a', ms: 1200, r: -4 });
    await rattle(1600, 1, [[table, { x: -30, y: 62, r: 176 }], [pudding, { x: 134, y: 78, r: 100 }], [mom, { x: -104, y: 22, r: 180 }], [dad, { x: 104, y: 88, r: 0 }], [kid, { x: 6, y: 86, r: 0, s: .55 }], [turkey, { x: 104, y: 2, r: -8 }]]);
    pose(tag, { r: 16 });
    everyone.forEach(p => talk(p, false));
    glide(fist, { x: 560 }, 500);
    await sleep(350);
    talk(kid, true); sound.boing();
    await say(svg, 'AGAIN!', 200, 130, { size: 36, ms: 650 });
    talk(kid, false);

    // Dad has had enough
    show(svg.get('brows'));
    tone(90, 190, .9, { type: 'sawtooth', vol: .08 });
    await tween(650, t => { svg.get('rage').setAttribute('opacity', .6 * t); pose(dad, { x: 104 + 3 * Math.sin(t * 60) }); pose(turkey, { x: 104 + 3 * Math.sin(t * 60) }); });
    puff(svg, 272, 340, '#ffffff', .3); puff(svg, 336, 340, '#ffffff', .3); noise(.4, { pitch: 5000, vol: .2 });
    glide(kid, { x: -66 }, 300);
    show(sign); pose(sign, { x: 60, y: -30, r: 25 });
    await glide(sign, { x: 18, y: 98, r: 0 }, 300, EASE.in);
    sound.whump(); shake(svg, 6, 250);
    for (let i = 0; i < 2; i++) { await sleep(230); pose(sign, { y: 98 + i * 3 + 5 }); sound.clunk(); }
    await say(svg, 'Hmph!', 290, 130, { size: 34, ms: 550, r: 5 });

    // The hand has read the sign. The hand does not care.
    await glide(fist, { x: 400 }, 700);
    await say(svg, 'Don’t. You. Dare.', 200, 130, { size: 32, ms: 900 });
    await sleep(250);
    await glide(fist, { x: 306 }, 130, EASE.in);
    sound.clunk();
    await sleep(380);
    rumble(1900);
    say(svg, 'NOOOOOO!', 200, 122, { size: 50, fill: '#ffd65a', ms: 1300, r: 4 });
    svg.get('rage').setAttribute('opacity', 0); show(svg.get('brows'), false);
    tag.parentNode.appendChild(tag);      // in front of everyone, ready to hit the glass
    const settled = rattle(1900, 1.500, [[table, { x: 60, y: 92, r: 70 }], [pudding, { x: -8, y: 88, r: 0 }], [sign, { x: -120, y: 96, r: -24 }], [dad, { x: 96, y: 20, r: 180 }], [mom, { x: -60, y: 92, r: -12 }], [turkey, { x: -62, y: 4, r: 6 }], [kid, { x: 22, y: 88, r: 0 }]]);
    await tween(1900, t => pose(tag, { x: 95 * Math.sin(t * 14) * t, y: -14 - 70 * Math.sin(t * 19) * t, r: 900 * t * t, s: .8 + .6 * t }));
    pose(tag, { r: 180 });
    await glide(tag, { x: 0, y: -10, r: 372, s: 3 }, 420, EASE.in);
    show(svg.get('fracture')); sound.glass(); sound.click(); shake(svg, 12, 400);
    say(svg, 'TINK!', 200, 130, { size: 52, fill: '#ffd65a', ms: 450, r: -5 });
    await settled; await sleep(400);
    everyone.forEach(p => talk(p, p === kid));
    glide(fist, { x: 640 }, 500);
    await say(svg, 'AGAIN! AGAIN!', 200, 130, { size: 36, ms: 750 });
    sound.pop(); sound.splash();
    fire({ particleCount: 110, spread: 360, startVelocity: 32, ticks: 130, shapes: ['circle'], colors: ['#ffffff', '#cfe4ff', '#9cc8ff'], origin: spot(svg, 200, 335) });
    return handOver(tag);
  },

  // Dad's fireworks are a dud. Until they aren't.
  async fireworks() {
    const dots = (color, d, gap = 9.500, width = 7) => `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-dasharray=".1 ${gap}" fill="none"/>`;
    const ring = (x, y, rx, ry = rx) => `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}`;
    const heart = (x, y) => `M${x} ${y + 8}L${x - 9} ${y - 2}Q${x - 8} ${y - 10} ${x} ${y - 4}Q${x + 8} ${y - 10} ${x + 9} ${y - 2}Z`;
    const shapes = {
      snowman: dots('#e8f4ff', ring(0, -44, 25) + ring(0, 12, 35) + ring(0, 84, 46)) + dots('#ffd65a', 'M-30-68H30M-19-70V-104H19V-70') + dots('#ff9340', 'M0-44L30-38L0-36', 6) + dots('#c98a4b', 'M-34 0L-78-34M-62-21L-80-14M34 0L78-34M62-21L80-14') + dots('#ff4d6d', 'M0 0V30') + '<g fill="#fff"><circle cx="-9" cy="-52" r="4"/><circle cx="9" cy="-52" r="4"/></g>',
      splat: dots('#ffa53d', ring(0, -44, 34, 29) + 'M-31-56L-34-94L-10-73M31-56L34-94L10-73' + ring(0, 26, 29, 40)) + dots('#ffc27a', 'M-24 6L-84-30M24 6L84-30M-20 56L-70 98M20 56L70 98M-84-30L-98-28M-84-30L-92-42M84-30L98-28M84-30L92-42M-70 98L-84 98M-70 98L-72 112M70 98L84 98M70 98L72 112M0 66Q4 104 34 110') + dots('#8ff5ff', ring(-13, -50, 9) + ring(13, -50, 9), 5, 4) + dots('#ff8cc6', ring(0, -28, 7, 8), 5, 4) + dots('#fff', 'M-20-34L-52-40M-20-29L-50-24M20-34L52-40M20-29L50-24', 7, 3) + '<g fill="#8ff5ff"><circle cx="-13" cy="-50" r="3"/><circle cx="13" cy="-50" r="3"/></g>',
      undies: dots('#fff', 'M-72-52H72V-28H-72Z', 7.500) + dots('#ffb3d1', 'M-72-24L-84 46L-28 62Q0 14 28 62L84 46L72-24M0-24V30') + dots('#ff3d6e', heart(-44, 8) + heart(44, 8) + heart(-58, 36) + heart(58, 36) + heart(-22, -8) + heart(22, -8), 5, 4),
      elfie: dots('#ffd9b0', ring(0, -38, 25) + 'M-25-42L-50-52L-24-28M25-42L50-52L24-28') + dots('#ff4d5e', 'M-27-50Q-12-96 34-114Q14-84 27-50Z') + dots('#ffd65a', ring(36, -116, 6), 5) + dots('#39d98a', 'M-22-8L-32 54L-16 44L0 56L16 44L32 54L22-8ZM-24 2L-66-28M24 2L66-28') + dots('#39d98a', 'M-13 54V92H-34Q-44 90-40 78M13 54V92H34Q44 90 40 78', 7) + dots('#ff8cc6', 'M-10-30Q0-18 10-30', 5, 4) + '<g fill="#fff"><circle cx="-8" cy="-43" r="3.500"/><circle cx="8" cy="-43" r="3.500"/></g>',
      prize: dots('#ffd65a', 'M-66-46L0-104L66-46V92H-66Z', 8) + dots('#ff4d6d', 'M-78-52L0-120L78-52V104H-78Z', 12)
    };
    const kinds = Object.keys(shapes);
    const kidLooks = [{ coat: '#1f9d55', hat: '#e11d3f', skin: '#8d5a3a' }, { coat: '#7a3fb0', hat: '#4aa8ff', skin: '#f6c9a4' }, { coat: '#e11d3f', hat: '#f5c542', skin: '#c98a5e' }];
    const pine = (x, h) => `<path d="M${x} ${596 - h}L${x + h * .28} 596H${x - h * .28}Z" fill="#14285c"/>`;
    const rocket = '<path d="M-2 22V44" stroke="#c98a4b" stroke-width="3"/><path d="M-8-14H8V22H-8Z" fill="#e11d3f"/><path d="M-8-4H8M-8 8H8" stroke="#fff" stroke-width="4"/><path d="M-11-14L0-32L11-14Z" fill="#f5c542"/>';
    const svg = cartoon(`${[[-60, 150], [10, 110], [70, 170], [140, 120], [330, 160], [392, 115], [450, 170]].map(p => pine(...p)).join('')}${ground(588)}
      ${kinds.map(k => `<g class="${k}" style="display:none">${shapes[k]}</g>`).join('')}${miniTag()}
      <path class="trail" fill="none" stroke="#ffe89a" stroke-width="5" stroke-dasharray=".1 11"/>
      ${kinds.map((k, i) => `<g class="rocket${i}">${rocket}</g>`).join('')}
      <path class="fuse" d="M246 612Q226 640 208 622T172 630" fill="none" stroke="#6b5a48" stroke-width="4"/>
      <g class="battery"><rect x="240" y="562" width="124" height="60" rx="4" fill="#c48a4c"/><path d="M240 582H364M240 602H364" stroke="#ad763c" stroke-width="3"/><g text-anchor="middle" font-weight="bold" fill="#8f0d22"><text x="302" y="584" font-size="17">FIREWORKS</text><text x="302" y="608" font-size="14" fill="#2b1a17">100% safe!</text></g></g>
      <g class="ember" style="display:none"><circle r="15" fill="#ffd65a" opacity=".4"/><path d="M0-13V13M-13 0H13M-9-9L9 9M-9 9L9-9" stroke="#fff3bb" stroke-width="3"/></g>
      ${kidLooks.map((look, i) => `<g class="brat${i}"><g class="braced">${person('b', Object.assign({ arms: 'ears' }, look))}</g><g class="free">${person('f', look)}<path class="squeeze" style="display:none" d="M-12-95L-7-100L-2-95M2-95L7-100L12-95" fill="none" stroke="#2b1a17" stroke-width="2.800"/></g></g>`).join('')}
      <g class="dad"><g class="braced">${theDad('ears')}</g><g class="free">${theDad('down')}</g>
        <g class="soot" style="display:none" fill="#1c1414" opacity=".6"><circle cx="-13" cy="-84" r="7"/><circle cx="15" cy="-102" r="8"/><circle cx="4" cy="-120" r="7"/><circle cx="-12" cy="-52" r="10"/><circle cx="13" cy="-38" r="8"/></g>
        <g class="gawk" style="display:none"><g fill="#fff" stroke="#2b1a17"><circle cx="-8" cy="-98" r="6.500"/><circle cx="8" cy="-98" r="6.500"/></g><circle cx="-8" cy="-98" r="2"/><circle cx="8" cy="-98" r="2"/></g></g>`);
    const dad = svg.get('dad'), ember = svg.get('ember'), fuse = svg.get('fuse'), trail = svg.get('trail'), tag = svg.get('mini');
    const brats = [0, 1, 2].map(i => svg.get('brat' + i)), all = brats.concat(dad);
    const brace = on => all.forEach(p => { show(p.querySelector('.braced'), on); show(p.querySelector('.free'), !on); });
    brats.forEach((b, i) => pose(b, { x: 36 + i * 47, y: [614, 628, 612][i], s: [.78, .66, .84][i] }));
    pose(dad, { x: 184, y: 626, s: 1.15 }); pose(tag, { x: 200, y: 222, s: 2.700 }); show(tag, false);
    kinds.forEach((k, i) => pose(svg.get('rocket' + i), { x: 258 + i * 22, y: 545 }));
    brace(false);

    // Light the fuse and stand well back
    talk(dad, true);
    await say(svg, 'Stand back, kids!', 175, 440, { size: 29, ms: 800 });
    talk(dad, false);
    await glide(dad, { r: 14 }, 250);
    sound.click(); noise(1.5, { pitch: 6500, vol: .14 });
    show(ember); brace(true);
    glide(dad, { r: -5, x: 178 }, 250);
    const burn = fuse.getTotalLength();
    fuse.setAttribute('stroke-dasharray', burn);
    all.forEach((p, i) => loop(svg, t => { if (ember.style.display !== 'none') pose(p, { r: 2.500 * Math.sin(t * 34 + i) }); }));
    await tween(1400, t => {
      const p = fuse.getPointAtLength(burn * (1 - t));
      pose(ember, { x: p.x, y: p.y, r: t * 900, s: 1 + .3 * Math.sin(t * 90) });
      fuse.setAttribute('stroke-dasharray', `${burn * (1 - t)} ${burn}`);
    });
    show(ember, false); show(fuse, false);
    all.forEach(p => pose(p, { r: 0 }));
    noise(.35, { pitch: 3000, vol: .2 }); puff(svg, 250, 600, '#b9c0cf', .35);
    await say(svg, 'fzzzt…', 265, 500, { size: 28, ms: 600 });
    await sleep(350);
    brace(false);
    await say(svg, '…huh.', 180, 440, { size: 27, ms: 450 });

    // Famous last steps
    for (let i = 0; i < 4; i++) { tone(700 + i * 60, 700 + i * 60, .06, { type: 'triangle', vol: .08 }); await glide(dad, { x: 178 + (i + 1) * 12, r: i % 2 ? 5 : -5 }, 190, EASE.both, 13); await sleep(110); }
    await glide(dad, { r: 17 }, 350);
    await say(svg, 'Hello?', 205, 420, { size: 26, ms: 450 });
    await sleep(300);

    const colors = [['#e8f4ff', '#9cc8ff', '#ffd65a'], ['#ffa53d', '#ffc27a', '#8ff5ff'], ['#ffffff', '#ffb3d1', '#ff3d6e'], ['#39d98a', '#ff4d5e', '#ffd65a'], ['#ffd65a', '#ff4d6d', '#ffffff']];
    const places = [[104, 190, .95], [296, 178, .92], [108, 372, .95], [300, 372, .88], [200, 222, 1]];
    const giggle = n => { for (let i = 0; i < n; i++) voice([rand(620, 760), rand(420, 500)], .1, { vol: .3, at: i * .13, throat: 1600 }); };
    const launch = async i => {
      const missile = svg.get('rocket' + i), [x, y, size] = places[i], from = missile.pose.x, shape = svg.get(kinds[i]);
      noise(.4, { pitch: 3500, vol: .3 }); tone(500, 2300, .42, { vol: .07 });
      puff(svg, from, 555, '#c9cfdb', .45);
      show(svg.get('soot'));
      glide(dad, { r: i % 2 ? -14 : -22, x: 206 - i * 4 }, 110, EASE.out).then(() => glide(dad, { r: -4 }, 260));
      pose(missile, { r: Math.atan2(x - from, 545 - y) * 57.3 });
      await Promise.all([glide(missile, { x, y }, 430, EASE.out), tween(430, t => { trail.setAttribute('d', `M${from} 545L${from + (x - from) * t} ${545 + (y - 545) * t}`); trail.setAttribute('opacity', 1 - t * .6); })]);
      show(missile, false); trail.setAttribute('d', '');
      sound.whump(); noise(.5, { pitch: 6000, vol: .16, at: .08 });
      fire({ particleCount: 75, spread: 360, startVelocity: 26, ticks: 75, decay: .91, gravity: .6, scalar: .75, shapes: ['circle'], colors: colors[i], origin: spot(svg, x, y) });
      show(shape); pose(shape, { x, y, s: .1, r: rand(-12, 12) });
      await glide(shape, { s: size, r: 0 }, 330, EASE.back);
      const twinkle = loop(svg, t => shape.setAttribute('opacity', .94 + .06 * Math.sin(t * 22)));
      if (i === 4) return;
      sleep(1150).then(async () => {
        twinkle();
        await tween(650, t => { shape.setAttribute('opacity', 1 - t); pose(shape, { y: y + 45 * t * t }); });
        show(shape, false);
      });
    };
    talk(dad, true);
    await launch(0);
    say(svg, 'A snowman?', 108, 480, { size: 25, ms: 500 });
    await sleep(200);
    await launch(1);
    sound.yowl(520);
    say(svg, 'MEEEOOOW!', 285, 60, { size: 32, fill: '#ffa53d', ms: 600, r: 5 });
    await sleep(300);
    brats.forEach(b => talk(b.querySelector('.free'), true));
    await launch(2);
    tone(900, 260, .4, { type: 'triangle', vol: .1 }); giggle(6);
    say(svg, 'UNDERPANTS!', 150, 490, { size: 34, fill: '#ffb3d1', ms: 700, r: -5 });
    const tickled = loop(svg, t => brats.forEach((b, i) => pose(b, { r: 7 * Math.sin(t * 21 + i * 2) })));
    await sleep(350);
    await launch(3);
    [1300, 1600, 1400, 1800].forEach((f, i) => tone(f, f * 1.1, .07, { type: 'triangle', vol: .07, at: i * .1 }));
    say(svg, 'hee hee!', 305, 490, { size: 24, ms: 550 });
    await sleep(650);
    await launch(4);
    show(tag); pose(tag, { s: .3 }); glide(tag, { s: 2.700 }, 300, EASE.back);
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, .35, { at: i * .07, vol: .07 }));
    tickled();

    // The audience review
    talk(dad, false);
    brats.forEach((b, i) => {
      const body = b.querySelector('.free'); show(body.querySelector('.eyes'), false); show(b.querySelector('.squeeze'));
      const down = [-88, 84, -80][i];
      glide(b, { r: down, x: [92, 26, 172][i], y: [604, 690, 648][i] }, 350, EASE.in, 25).then(() => {
        sound.clunk();
        loop(svg, t => pose(b, { r: down + 9 * Math.sin(t * 17 + i * 2), y: [604, 690, 648][i] - 5 * Math.abs(Math.sin(t * 13 + i)) }));
      });
    });
    giggle(13); sleep(700).then(() => giggle(13));
    say(svg, 'HA HA HA!', 112, 520, { size: 30, fill: '#ffd65a', ms: 1900, r: -5 });
    await sleep(350);
    svg.get('world').appendChild(dad);
    const face = dad.querySelector('.free');
    show(face.querySelector('.eyes'), false); show(face.querySelector('.grin'), false); show(svg.get('gawk'));
    await glide(dad, { x: 292, y: 765, r: 0, s: 2.300 }, 650);
    await sleep(700);
    for (let i = 0; i < 2; i++) { show(svg.get('gawk'), false); tone(1900, 1700, .03, { vol: .05 }); await sleep(120); show(svg.get('gawk')); await sleep(420); }
    show(svg.get('prize'), false);
    return handOver(tag);
  },

  // An unexpected guest of honour
  async santa() {
    const cloud = name => `<g class="${name}" fill="#e8eefb"><circle cx="-70" r="34"/><circle cx="-28" cy="-20" r="44"/><circle cx="28" cy="-12" r="48"/><circle cx="76" cy="4" r="32"/><circle cx="0" cy="18" r="40"/></g>`;
    const svg = cartoon(`<defs><radialGradient id="holy"><stop stop-color="#fff6c9" stop-opacity=".95"/><stop offset=".45" stop-color="#ffe27a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>
        <linearGradient id="beam" x2="0" y2="1"><stop stop-color="#fff3bb" stop-opacity=".75"/><stop offset="1" stop-color="#fff3bb" stop-opacity="0"/></linearGradient></defs>
      ${[[-40, 60], [60, 84], [150, 64], [262, 88], [356, 66]].map(([x, h]) => `<rect x="${x}" y="${668 - h * .6}" width="62" height="100" fill="#1a2a5e"/><path d="M${x - 8} ${670 - h * .6}L${x + 31} ${640 - h}L${x + 70} ${670 - h * .6}Z" fill="#dfe8fb"/><rect x="${x + 12}" y="${678 - h * .6}" width="13" height="14" fill="#ffd97a"/><rect x="${x + 37}" y="${678 - h * .6}" width="13" height="14" fill="#ffd97a"/>`).join('')}${ground(672)}
      <g class="lune"><circle r="128" fill="#fff3bb" opacity=".16"/><circle r="100" fill="#f8edc0"/><g fill="#eadb9f"><circle cx="-58" cy="-34" r="13"/><circle cx="60" cy="38" r="17"/><circle cx="46" cy="-58" r="10"/><circle cx="-34" cy="62" r="11"/></g>
        <g class="dozing" fill="none" stroke="#8a7a45" stroke-width="5"><path d="M-40-8Q-28 4-16-8M16-8Q28 4 40-8"/><path d="M-9 28Q0 35 9 28"/></g>
        <g class="awoken" style="display:none"><circle cx="-28" cy="-10" r="15" fill="#fff" stroke="#8a7a45" stroke-width="3"/><circle cx="28" cy="-10" r="15" fill="#fff" stroke="#8a7a45" stroke-width="3"/><circle cx="-26" cy="-15" r="4.500"/><circle cx="26" cy="-15" r="4.500"/><ellipse cy="32" rx="10" ry="13" fill="#6b5a2c"/><path d="M-6-99L6-74L-9-60L4-42" fill="none" stroke="#8a7a45" stroke-width="4"/></g></g>
      <g class="rays" opacity="0"><path d="M-26 0L-150 620H-40Z" fill="url(#beam)"/><path d="M-12 0L-34 660H60L12 0Z" fill="url(#beam)"/><path d="M22 0L70 640H170Z" fill="url(#beam)"/></g>
      <g class="savior"><circle class="glory" cy="-82" r="135" fill="url(#holy)"/>
        <path d="M-9-6V2M9-6V2" stroke="#b07a4e" stroke-width="10"/><path d="M-16 4H-3M3 4H16" stroke="#6b3f22" stroke-width="5"/>
        <path d="M-25-128Q-34-84-27-72H27Q34-84 25-128Z" fill="#5a3520"/>
        <path d="M-24-92Q0-104 24-92Q30-40 36-5Q0 7-36-5Q-30-40-24-92Z" fill="#fff"/><path d="M-12-50L-16-4M10-44L13-3M0-30V0" stroke="#dfe3ee" stroke-width="2.500"/><path d="M-22-93Q8-66 25-36L30-14Q8-50-25-76Z" fill="#c22f3d"/><path d="M-29-50Q0-42 29-50" fill="none" stroke="#d9b45a" stroke-width="5"/>
        <g class="near"><path d="M0 0L-34 30" stroke="#fff" stroke-width="19"/><circle cx="-41" cy="36" r="8.500" fill="#c08a5e"/></g>
        <g class="throwing"><path d="M0 0L34 30" stroke="#fff" stroke-width="19"/><circle cx="41" cy="36" r="8.500" fill="#c08a5e"/><g class="palm" style="display:none" transform="translate(48 50) rotate(150)">${miniTag('held2')}</g></g>
        <ellipse cy="-117" rx="20" ry="23" fill="#c08a5e"/><path d="M-20-116Q-21-86 0-84Q21-86 20-116Q15-102 0-104Q-15-102-20-116Z" fill="#5a3520"/><path d="M-22-110Q-27-143 0-143Q27-143 22-110Q20-130 0-135Q-20-130-22-110Z" fill="#5a3520"/>
        <path class="warm" d="M-7-99Q0-93 7-99" fill="none" stroke="#fff" stroke-width="3"/><g class="beaming" style="display:none"><path d="M-10-101Q0-86 10-101Z" fill="#fff" stroke="#8a4a3a" stroke-width="1.500"/></g>
        <circle cx="-8" cy="-118" r="2.800"/><circle class="openEye" cx="8" cy="-118" r="2.800"/><path class="wink" style="display:none" d="M3-117Q8-122 13-117" fill="none" stroke="#000" stroke-width="2.800"/><path d="M-12-125H-4M4-125H12" stroke="#5a3520" stroke-width="2.500"/>
        <ellipse cy="-150" rx="25" ry="7" fill="none" stroke="#ffd65a" stroke-width="5"/></g>
      ${cloud('puffL')}${cloud('puffR')}
      <g class="team"><path d="M-128-2Q-20-22 160-28" fill="none" stroke="#f5c542" stroke-width="2"/>${[['t1', -50, 4], ['t2', 45, -2], ['t3', 140, -8]].map(([n, x, y], i) => `<g transform="translate(${x} ${y})">${reindeer(n, i === 2 ? '#ff304f' : undefined)}</g>`).join('')}
        <g transform="translate(-166 30) scale(.62)">${santaWhole('pilot')}</g><g transform="translate(-172 12)">${sleighArt('ride')}</g></g>
      <g class="wreck" style="display:none">${sleighArt('flipped')}${reindeer('d1')}${reindeer('d2')}${reindeer('d3', '#ff304f')}${santaWhole('dangler')}</g>${miniTag()}`);
    const team = svg.get('team'), jesus = svg.get('savior'), moon = svg.get('lune'), rays = svg.get('rays'), arm = svg.get('throwing'), near = svg.get('near'), tag = svg.get('mini');
    const L = svg.get('puffL'), R = svg.get('puffR');
    pose(moon, { x: 268, y: 462 }); pose(jesus, { x: 205, y: -150 }); pose(rays, { x: 205, y: -30 }); show(tag, false);
    pose(near, { x: -20, y: -86 }); pose(arm, { x: 20, y: -86 });
    pose(L, { x: 160, y: 62 }); pose(R, { x: 250, y: 66 });
    const gallop = name => loop(svg, t => pose(svg.get(name).querySelector('.hooves'), { x: 4 * Math.sin(t * 16 + name.charCodeAt(1)), y: 3 * Math.cos(t * 16 + name.charCodeAt(1)) }));
    ['t1', 't2', 't3', 'd1', 'd2', 'd3'].forEach(gallop);
    const jingling = setInterval(() => svg.isConnected ? sound.bells() : clearInterval(jingling), 210);

    // A perfectly normal Christmas Eve
    say(svg, 'zzz…', 330, 340, { size: 25, ms: 1300 });
    pose(team, { x: 520, y: 250, sx: -.34, sy: .34 });
    sleep(450).then(() => { [0, .24, .48].forEach(at => voice([210, 240, 170], .2, { vol: .6, at, throat: 600 })); say(svg, 'Ho ho ho!', 200, 180, { size: 32, ms: 800, r: -4 }); });
    await glide(team, { x: -120, y: 205 }, 1900, EASE.line);

    // Do not be afraid
    pose(team, { x: -130, y: 258, s: .43, r: -4 });
    [262, 330, 392, 523].forEach((f, i) => { voice([f, f, f], 2.600, { vol: .1, at: i * .09, throat: 900 }); tone(f * 2, f * 2, 2.400, { vol: .03, at: i * .09 }); });
    glide(L, { x: 52 }, 1300); glide(R, { x: 358 }, 1300);
    tween(1200, t => rays.setAttribute('opacity', t));
    loop(svg, t => { pose(rays, { r: 3 * Math.sin(t * .9) }); svg.get('glory').setAttribute('r', 135 + 9 * Math.sin(t * 4)); });
    glide(jesus, { y: 325 }, 2100, EASE.out);
    await sleep(700);
    await glide(team, { x: 80, y: 240 }, 1150, EASE.line);

    // Swerve!
    clearInterval(jingling);
    talk(svg.get('pilot'), true);
    say(svg, 'WHOA WHOA WHOA!', 200, 400, { size: 31, fill: '#ffd65a', ms: 850, r: -4 });
    tone(900, 1900, .3, { type: 'sawtooth', vol: .05 }); tone(1900, 500, .8, { type: 'sawtooth', vol: .05, at: .3 });
    await glide(team, { r: -32, x: 88 }, 220);
    const path = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c;
    await tween(950, t => { const k = EASE.in(t) * .6 + t * .4; pose(team, { x: path(88, 215, 275, k), y: path(240, -90, 420, k), r: -32 + 112 * k, s: .43 + .05 * k }); });
    show(team, false);
    sound.whump(); sound.glass(); sound.pop();
    show(svg.get('dozing'), false); show(svg.get('awoken')); show(svg.get('wreck'));
    puff(svg, 268, 400, '#f8edc0', 1.4); shake(svg, 14, 600);
    say(svg, 'CRUNCH!', 225, 385, { size: 62, fill: '#ffd65a', ms: 650, r: -6 });
    tween(1300, t => pose(moon, { r: 16 * Math.sin(t * 22) * (1 - t) }));

    // Hanging on for dear life
    const spots = [['flipped', 190, 388, -48, .72, 5], ['d1', 285, 345, 8, .78, 4], ['d2', 366, 428, 78, .78, 7], ['d3', 172, 505, -112, .78, 6], ['dangler', 290, 640, 0, .86, 9]];
    spots.forEach(([name, x, y, r, s, sway], i) => {
      const el = svg.get(name);
      pose(el, { x: 268, y: 420, r: r + 200, s: s * .4 });
      glide(el, { x, y, r, s }, 450, EASE.back).then(() => loop(svg, t => pose(el, { r: r + sway * Math.sin(t * 7 + i * 1.700), y: y + 2 * Math.sin(t * 9 + i) })));
    });
    talk(svg.get('dangler'), true);
    await sleep(1150);
    tone(170, 130, .4, { type: 'triangle', vol: .12 });
    say(svg, 'ow.', 235, 535, { size: 24, ms: 700 });
    await sleep(550);
    say(svg, 'A little help?!', 135, 622, { size: 27, ms: 900 });
    await sleep(900);

    // Nothing but grace, and a very good arm
    show(svg.get('world').appendChild(jesus)); svg.get('world').appendChild(tag);
    await glide(jesus, { x: 112, y: 330, s: 1.500 }, 800);
    await sleep(250);
    show(svg.get('warm'), false); show(svg.get('beaming'));
    await sleep(500);
    show(svg.get('openEye'), false); show(svg.get('wink'));
    tone(2100, 2100, .5, { vol: .08 }); tone(3150, 3150, .7, { vol: .05, at: .06 });
    const glint = draw(svg, '<path d="M0-22L4-4L22 0L4 4L0 22L-4 4L-22 0L-4-4Z" fill="#fff"/>');
    pose(glint, { x: 134, y: 146, s: .1 });
    glide(glint, { s: 1.200, r: 90 }, 260, EASE.out).then(() => glide(glint, { s: .01, r: 180 }, 260)).then(() => glint.remove());
    await sleep(750);
    show(svg.get('openEye')); show(svg.get('wink'), false);
    show(svg.get('palm')); sound.boing();
    await glide(arm, { r: -60 }, 300, EASE.back);
    await sleep(250);
    await glide(arm, { r: -150 }, 380);
    noise(.3, { pitch: 2500, vol: .3 });
    await glide(arm, { r: 10 }, 130, EASE.in);
    show(svg.get('palm'), false); show(tag);
    pose(tag, { x: 190, y: 245, r: 0, s: 1.200 });
    tone(400, 1500, .42, { vol: .08 });
    await glide(tag, { x: 200, y: 345, r: 710, s: 6.500 }, 480, EASE.in);
    sound.whump(); shake(svg, 12, 400);
    return handOver(tag);
  },

  // Candles, dry pine needles, and a cat nobody has seen since breakfast
  async tree() {
    snow.level = 0;
    const wicks = [[-92, -72], [-36, -58], [34, -58], [90, -72], [-66, -166], [8, -154], [66, -168], [-42, -262], [34, -264]];
    const flame = (s = 1) => `<path d="M0 0Q${-6 * s} ${-5 * s} 0 ${-17 * s}Q${6 * s} ${-5 * s} 0 0Z" fill="#ffb52e"/><path d="M0 ${-1 * s}Q${-3 * s} ${-4 * s} 0 ${-10 * s}Q${3 * s} ${-4 * s} 0 ${-1 * s}Z" fill="#fff6c9"/>`;
    const twigs = [[-60, 84], [-105, 92], [-150, 76], [-200, 66], [-245, 52], [-290, 38], [-330, 22]].map(([y, w], i) => `M0 ${y}L${-w * .55} ${y - 16}L${-w} ${y + 4}M${-w * .5} ${y - 14}L${-w * .7} ${y - 34}M0 ${y - 14}L${w * .5} ${y - 26}L${w * .92} ${y - (i % 2 ? 22 : 4)}M${w * .5} ${y - 26}L${w * .72} ${y - 46}`).join('');
    const black = '#231b1c';
    const svg = cartoon(`<defs><radialGradient id="cosy"><stop stop-color="#ffd65a" stop-opacity=".6"/><stop offset="1" stop-color="#ffd65a" stop-opacity="0"/></radialGradient></defs>${room('#9a7d58', '#a38661')}
      <g><rect x="28" y="170" width="96" height="116" fill="#6b4226"/><rect x="38" y="180" width="76" height="96" fill="#dbe7fb"/><circle cx="76" cy="222" r="20" fill="#f6c9a4"/><path d="M50 276Q54 244 76 244Q98 244 102 276Z" fill="#33415c"/><path d="M62 230Q76 222 90 230Q84 238 76 232Q68 238 62 230Z" fill="#8a8a96"/></g>
      <ellipse cx="210" cy="640" rx="240" ry="34" fill="#3f5f4d"/><ellipse cx="210" cy="640" rx="214" ry="26" fill="none" stroke="#f5c542" stroke-width="3"/>
      <circle class="aura" cx="245" cy="430" r="260" fill="url(#cosy)" opacity="0"/>
      <g class="pinewood"><g class="burnt" style="display:none"><path d="M-34 0H34L26-26H-26Z" fill="${black}"/><path d="M0-20V-372" stroke="${black}" stroke-width="13"/><path d="${twigs}" stroke="${black}" stroke-width="5.500" fill="none"/><g transform="translate(5 -378) rotate(24) scale(.9) translate(0 378)"><path d="M0-402L7-385L25-384L11-372L16-354L0-364L-16-354L-11-372L-25-384L-7-385Z" fill="#4a3a2a" stroke="${black}" stroke-width="3"/></g>
          <g class="embers" fill="#ff7a1a">${[[-84, -56], [77, -82], [-48, -205], [60, -226], [-20, -290], [34, -312]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.500"/>`).join('')}</g></g>
        <g class="alive">${firTree}<g class="lurking" style="display:none"><ellipse cx="4" cy="-190" rx="30" ry="18" fill="#072b1b"/><g fill="#d9f27a"><circle cx="-7" cy="-190" r="7"/><circle cx="15" cy="-190" r="7"/></g><ellipse cx="-7" cy="-190" rx="2.500" ry="6"/><ellipse cx="15" cy="-190" rx="2.500" ry="6"/></g>
          ${wicks.map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="taper${i}"><path d="M-9 0H9" stroke="#f5c542" stroke-width="5"/><path d="M0-2V-18" stroke="#fff8e7" stroke-width="8"/><g class="spark" style="display:none" transform="translate(0 -22)"><circle cy="-8" r="16" fill="#ffd65a" opacity=".25"/>${flame()}</g></g></g>`).join('')}</g>
        <g class="singed" style="display:none"><g class="curl"><path d="M0 0Q44 8 44-26Q44-46 30-44" fill="none" stroke="${black}" stroke-width="10"/><path d="M34-50L24-44L34-38" stroke="${black}" stroke-width="5" fill="none"/></g>
          <path d="M-20-12Q-40-20-12-34M20-12Q40-20 12-34M-18 30Q-42 34-12 46M18 30Q42 34 12 46" fill="none" stroke="${black}" stroke-width="14"/><path d="${frizz(0, 12, 27, 36, 17, .2)}" fill="${black}" stroke="#4a3d3f" stroke-width="2"/>
          <g class="earsL"><path d="M-9 0L-15-27L9-9Z" fill="${black}" stroke="#4a3d3f" stroke-width="2"/></g><g class="earsR"><path d="M9 0L15-27L-9-9Z" fill="${black}" stroke="#4a3d3f" stroke-width="2"/></g><path d="${frizz(0, -44, 30, 26, 19, .18)}" fill="${black}" stroke="#4a3d3f" stroke-width="2"/>
          <g class="peeking" style="display:none"><circle cx="-12" cy="-47" r="9.500" fill="#fff"/><circle cx="12" cy="-47" r="9.500" fill="#fff"/><circle cx="-11" cy="-45" r="5.500"/><circle cx="13" cy="-45" r="5.500"/><circle cx="-13" cy="-48" r="1.800" fill="#fff"/><circle cx="11" cy="-48" r="1.800" fill="#fff"/></g><path class="sorry" style="display:none" d="M-22-58L-7-64M22-58L7-64" stroke="#8a7a7c" stroke-width="3.500"/>
          <path d="M-4-35H4L0-31Z" fill="#e8745f"/><path class="pout" d="M-6-24Q0-29 6-24" fill="none" stroke="#b8a6a8" stroke-width="2.500"/><path d="M-28-36L-46-42M-28-31L-45-28M28-36L46-40L50-46M28-31L44-26" stroke="#8a7a7c" stroke-width="1.800" fill="none"/>
          <g class="offering" style="display:none"><path d="M0 0L46 8" stroke="${black}" stroke-width="13"/><g transform="translate(58 34) rotate(8) scale(1.100)">${miniTag()}</g></g></g>
        <path class="blazeA" fill="#ff6a1a"/><path class="blazeB" fill="#ffae2b"/><path class="blazeC" fill="#fff0a0"/></g>
      <g class="gran">${granny}<g class="sooted" style="display:none" fill="#1c1414" opacity=".55"><circle cx="-12" cy="-82" r="7"/><circle cx="14" cy="-106" r="8"/><circle cx="-6" cy="-128" r="7"/><circle cx="12" cy="-50" r="11"/><circle cx="-14" cy="-32" r="9"/></g></g>
      <path class="pole" fill="none" stroke="#c98a4b" stroke-width="4.500"/><path class="forearm" fill="none" stroke="#7a5aa8" stroke-width="13"/><g class="lighter">${flame(1.100)}</g><circle class="knuckles" r="8" fill="#f6c9a4"/>
      <g class="smoke" fill="#55494a" opacity=".5"></g><rect class="heat" x="-2000" y="-1500" width="4400" height="4000" fill="#ff7a1a" opacity="0"/>`);
    const tree = svg.get('pinewood'), gran = svg.get('gran'), tip = svg.get('lighter'), cat = svg.get('singed'), aura = svg.get('aura');
    const size = .95;
    pose(tree, { x: 250, y: 618, s: size }); pose(gran, { x: 62, y: 640, s: 1.150 }); pose(tip, { x: 120, y: 470 });
    pose(cat, { x: 0, y: -186, s: 1.200 }); pose(svg.get('curl'), { x: 8, y: 40 }); pose(svg.get('earsL'), { x: -16, y: -60 }); pose(svg.get('earsR'), { x: 16, y: -60 }); pose(svg.get('offering'), { x: 18, y: -6, sx: .05, sy: 1 });
    const holding = loop(svg, () => {
      const g = gran.pose, sx = g.x + 20, sy = g.y - 80, hx = g.x + 44, hy = g.y - 92;
      svg.get('forearm').setAttribute('d', `M${sx} ${sy}L${hx} ${hy}`);
      svg.get('knuckles').setAttribute('cx', hx); svg.get('knuckles').setAttribute('cy', hy);
      svg.get('pole').setAttribute('d', `M${hx - 10} ${hy + 12}L${tip.pose.x} ${tip.pose.y}`);
    });
    loop(svg, t => svg.querySelectorAll('.spark').forEach((s, i) => s.setAttribute('transform', `translate(0 -22) scale(${1 + .12 * Math.sin(t * 13 + i * 2)} ${1 + .18 * Math.sin(t * 17 + i)})`)));

    // Humming "O Christmas Tree", one candle per note
    const tune = [392, 523, 523, 523, 587, 659, 659, 659, 587];
    const order = [0, 4, 7, 8, 5, 1, 2, 6, 3];
    sleep(150).then(() => say(svg, '♪ hmm hm-hm hmmm ♪', 190, 130, { size: 25, ms: 2100, r: -3 }));
    for (let i = 0; i < order.length; i++) {
      const [x, y] = wicks[order[i]];
      await glide(tip, { x: 250 + x * size, y: 618 + (y - 24) * size }, 215);
      show(svg.get('taper' + order[i]).querySelector('.spark'));
      aura.setAttribute('opacity', (i + 1) / 9);
      tone(tune[i], tune[i], .42, { type: 'triangle', vol: .11 });
      await sleep(65);
    }
    await glide(tip, { x: 132, y: 470 }, 300);
    say(svg, 'Lovely.', 85, 440, { size: 27, ms: 650 });
    await sleep(950);

    // Something in there would like to be out of there
    const rustle = async (ms, power) => {
      for (let i = 0; i < ms / 90; i++) noise(.08, { pitch: 3200, vol: .22, at: i * .09 });
      await tween(ms, t => pose(tree, { r: power * Math.sin(t * ms / 17) * Math.sin(t * Math.PI) }));
    };
    say(svg, '*rustle*', 285, 190, { size: 25, ms: 450, r: 7 });
    await rustle(600, 3);
    talk(gran, true);
    await say(svg, 'Hm?', 80, 440, { size: 27, ms: 400 });
    talk(gran, false);
    show(svg.get('lurking')); sound.click();
    await sleep(650);
    show(svg.get('lurking'), false);
    await sleep(150);
    say(svg, '*RUSTLE RUSTLE*', 215, 190, { size: 33, ms: 700, r: -5 });
    const rogue = svg.get('taper7');
    rustle(1000, 7);
    await sleep(500);
    await glide(rogue, { r: -28 }, 200); await glide(rogue, { r: -12 }, 160);
    await glide(rogue, { r: -100, x: -6, y: 5 }, 320, EASE.in);
    sound.clunk();
    say(svg, 'Oh dear.', 85, 440, { size: 27, ms: 700 });

    // Whoomph
    let spread = 0, strength = 1;
    const tongues = [];
    for (const [y, half, n] of [[-30, 60, 4], [-66, 104, 7], [-130, 74, 5], [-170, 82, 6], [-235, 50, 4], [-265, 56, 4], [-320, 26, 3], [-355, 8, 2]]) for (let i = 0; i < n; i++) { const x = -half + 2 * half * i / (n - 1); tongues.push({ x, y, h: rand(62, 104), w: rand(19, 29), p: rand(0, 6), far: Math.hypot(x + 60, y + 262) / 300 }); }
    const layers = [['blazeA', 1], ['blazeB', .68], ['blazeC', .36]].map(([n, k]) => [svg.get(n), k]);
    const burning = loop(svg, t => {
      layers.forEach(([el, k]) => el.setAttribute('d', tongues.map(f => {
        const on = Math.max(0, Math.min(1, (spread - f.far) * 4)) * strength;
        if (!on) return '';
        const h = f.h * k * on * (1 + .35 * Math.sin(t * 15 + f.p)), w = f.w * k * on, lean = 11 * Math.sin(t * 9 + f.p * 2);
        return `M${(f.x - w).toFixed(1)} ${f.y}Q${(f.x - w).toFixed(1)} ${(f.y - h * .55).toFixed(1)} ${(f.x + lean).toFixed(1)} ${(f.y - h).toFixed(1)}Q${(f.x + w).toFixed(1)} ${(f.y - h * .55).toFixed(1)} ${(f.x + w).toFixed(1)} ${f.y}Q${f.x.toFixed(1)} ${(f.y + w * .9).toFixed(1)} ${(f.x - w).toFixed(1)} ${f.y}Z`;
      }).join('')));
      svg.get('heat').setAttribute('opacity', Math.min(1, spread) * strength * (.17 + .04 * Math.sin(t * 8)));
    });
    for (let i = 0; i < 30; i++) noise(.04, { pitch: 4500, vol: rand(.08, .25), at: rand(0, 3.200) });
    await tween(850, t => { spread = .04 + .3 * t; });
    talk(gran, true);
    noise(1.800, { pitch: 650, vol: .8 }); tone(70, 190, .7, { type: 'sawtooth', vol: .08 });
    say(svg, 'WHOOMPH!', 200, 130, { size: 60, fill: '#ffd65a', ms: 800, r: -4 });
    glide(gran, { x: 42, r: -9 }, 300, EASE.out); glide(tip, { x: 92, y: 440 }, 300);
    shake(svg, 8, 700);
    await tween(550, t => { spread = .34 + 1.200 * t; });
    sound.yowl(560); sound.yowl(700, .35);
    say(svg, 'MRRROWWW!', 255, 190, { size: 33, ms: 650, r: 6 });
    await sleep(600);
    show(svg.get('alive'), false); show(svg.get('burnt')); show(cat); pose(tree, { r: 0 });
    aura.setAttribute('opacity', 0);
    await sleep(550);
    show(svg.get('sooted'));
    await tween(650, t => { strength = 1 - t; });
    burning(); layers.forEach(([el]) => el.setAttribute('d', ''));
    show(svg.get('heat'), false);
    noise(.9, { pitch: 5500, vol: .16 });
    puff(svg, 250, 400, '#3a3032', 1.500);

    // Wisps of smoke, and a long silence
    const smoke = svg.get('smoke'), wisps = [[250, 246], [172, 530], [330, 470], [218, 360], [300, 330], [62, 486]];
    smoke.innerHTML = wisps.map(() => '<circle/><circle/><circle/>').join('');
    loop(svg, t => Array.from(smoke.children).forEach((c, i) => {
      const [x, y] = wisps[Math.floor(i / 3)], k = (t * .5 + i * .37) % 1;
      c.setAttribute('cx', x + 9 * Math.sin(k * 7 + i)); c.setAttribute('cy', y - 85 * k); c.setAttribute('r', 3 + 9 * k); c.setAttribute('opacity', 1 - k);
    }));
    loop(svg, t => { svg.get('embers').setAttribute('opacity', .5 + .5 * Math.sin(t * 5)); pose(svg.get('curl'), { r: 8 * Math.sin(t * 2) }); });
    talk(gran, false);
    glide(gran, { x: 58, r: 0 }, 500); glide(tip, { x: 122, y: 470 }, 500);
    await sleep(1100);
    const eyes = svg.get('peeking');
    for (const [on, ms] of [[true, 620], [false, 130], [true, 420], [false, 130], [true, 500]]) { show(eyes, on); if (on) tone(1500, 1350, .04, { type: 'triangle', vol: .07 }); await sleep(ms); }

    // Sorry about the tree
    show(svg.get('sorry'));
    glide(svg.get('earsL'), { r: -62, x: -20, y: -52 }, 400); glide(svg.get('earsR'), { r: 62, x: 20, y: -52 }, 400);
    await sleep(350);
    tone(620, 780, .16, { type: 'triangle', vol: .12 }); tone(780, 330, .75, { type: 'triangle', vol: .12, at: .16 });
    await say(svg, '…meow?', 265, 310, { size: 30, ms: 1000 });
    show(svg.get('offering')); sound.boing();
    await glide(svg.get('offering'), { sx: 1 }, 380, EASE.back);
    await sleep(750);
    holding();
    return handOver(svg.get('mini'));
  },

  // He ate the last cookie. She has a broom. There are a lot of doors.
  async chase() {
    snow.level = 0;
    const spots = [[70, 345], [200, 345], [330, 345], [70, 628], [200, 628], [330, 628]];
    const paint = ['#14603a', '#b3122b', '#33518f', '#7a3fb0', '#14603a', '#b3122b'];
    const doorway = ([x, y], i) => `<g transform="translate(${x} ${y})"><rect x="-47" y="-158" width="94" height="158" fill="#fff8e7"/><rect x="-39" y="-150" width="78" height="150" fill="#24161a"/><g transform="translate(-39 0)"><g class="leaf${i}"><rect y="-150" width="78" height="150" fill="${paint[i]}"/><path d="M12-136H66V-88H12ZM12-72H66V-14H12Z" fill="none" stroke="#0003" stroke-width="4"/><circle cx="67" cy="-76" r="4.500" fill="#f5c542"/>${i % 2 ? '' : '<circle cx="39" cy="-112" r="13" fill="none" stroke="#1f9d55" stroke-width="8"/><path d="M39-99L33-90M39-99L45-90" stroke="#f5c542" stroke-width="4"/>'}</g></g></g>`;
    const lastCookie = '<circle r="17" fill="#c98d4b" stroke="#a86d30" stroke-width="3"/><g fill="#4a2a14"><circle cx="-6" cy="-5" r="3"/><circle cx="6" cy="-7" r="2.500"/><circle cx="7" cy="5" r="3"/><circle cx="-4" cy="7" r="3"/></g>';
    const svg = cartoon(`<g class="pantry">${room('#3b6a78', '#437484')}
        <path d="M20 250H170" stroke="#8a5a2c" stroke-width="11"/><rect x="36" y="196" width="36" height="48" rx="6" fill="#e9dcc3"/><rect x="84" y="206" width="32" height="38" rx="6" fill="#e11d3f"/><path d="M128 244V214Q143 200 158 214V244Z" fill="#f5c542"/>
        <rect x="262" y="180" width="106" height="96" fill="#fff8e7" stroke="#b3122b" stroke-width="5"/><g text-anchor="middle" font-weight="bold" fill="#b3122b"><text x="315" y="204" font-size="11.500">FOR THE ELVES</text><text x="315" y="235" font-size="22">HANDS</text><text x="315" y="259" font-size="22">OFF!</text></g>
        <path d="M300 520V632M384 520V632" stroke="#8a5a2c" stroke-width="13"/><rect x="284" y="506" width="180" height="17" rx="5" fill="#a8713a"/><ellipse cx="342" cy="504" rx="46" ry="6" fill="#e8eef8"/><g fill="#a86d30"><circle cx="318" cy="501" r="3"/><circle cx="364" cy="502" r="2.500"/><circle cx="372" cy="500" r="3"/></g></g>
      <g class="landingHall" style="display:none"><rect x="-2000" y="-1500" width="4400" height="4000" fill="#c9a36a"/><path d="${Array.from({ length: 56 }, (_, i) => `M${-1000 + i * 44}-1500V640`).join('')}" stroke="#c09a60" stroke-width="10"/>
        <rect x="-2000" y="345" width="4400" height="20" fill="#7a4b2a"/><rect x="-2000" y="365" width="4400" height="9" fill="#5d371d"/><rect x="-2000" y="628" width="4400" height="2000" fill="#7a4b2a"/><path d="M-2000 662H2400" stroke="#693e21" stroke-width="3"/>
        ${spots.map(doorway).join('')}</g>
      <g class="crumb">${lastCookie}</g>
      ${reindeer('moose', '#ff304f')}${person('helper', { coat: '#1f9d55', hat: '#e11d3f', elf: true, arms: 'up' })}${santaRunning('crook')}${mrsRunning('missus')}
      <g class="loot" style="display:none"><path d="M-19-74Q-50-48-46-18Q-44 2 0 2T46-18Q50-48 19-74Z" fill="#14603a"/><path d="M-30-46Q-38-28-32-12" fill="none" stroke="#1f8a55" stroke-width="5"/><g class="tied"><path d="M-15-72Q-27-92-18-96Q0-90 18-96Q27-92 15-72Z" fill="#1a7a4a"/></g><g class="untied" style="display:none"><ellipse cy="-74" rx="30" ry="12" fill="#1a7a4a"/><ellipse cy="-75" rx="23" ry="8" fill="#ffe89a"/></g><path d="M-18-72H18" stroke="#f5c542" stroke-width="6"/></g>
      ${miniTag()}<g class="dizzy" style="display:none" fill="#ffd65a">${[0, 1, 2, 3].map(() => '<path d="M0-9L2.500-3L9-3L4 1L6 8L0 4L-6 8L-4 1L-9-3L-2.500-3Z"/>').join('')}</g>`);
    const santa = svg.get('crook'), mrs = svg.get('missus'), elf = svg.get('helper'), deer = svg.get('moose'), cookie = svg.get('crumb'), tag = svg.get('mini'), loot = svg.get('loot');
    const broom = mrs.querySelector('.broom'), arm = santa.querySelector('.arm'), cast = [santa, mrs, elf, deer];
    show(elf, false); show(deer, false); show(tag, false);
    pose(elf, {}); pose(deer, {}); pose(broom, {}); pose(arm, {});
    const size = new Map([[santa, .66], [mrs, .66], [elf, .74], [deer, 1.050]]);
    const moving = new Set();
    let waving = true;
    loop(svg, t => {
      [santa, mrs].forEach((p, i) => ['a', 'b'].forEach((side, j) => pose(p.querySelector('.gait' + side), { r: moving.has(p) ? 40 * Math.sin(t * 25 + i + j * 3.140) : 0 })));
      if (moving.has(santa)) pose(arm, { r: 35 * Math.sin(t * 25) });
      if (waving && moving.has(mrs)) pose(broom, { r: -4 + 11 * Math.sin(t * 28) });
      if (moving.has(elf)) pose(elf, { r: 9 * Math.sin(t * 27) });
      if (moving.has(deer)) pose(deer.querySelector('.hooves'), { x: 6 * Math.sin(t * 25), y: 3 * Math.cos(t * 25) });
    });
    const patter = setInterval(() => { if (!svg.isConnected) clearInterval(patter); else if (moving.size) tone(420, 260, .045, { type: 'square', vol: .03 }); }, 110);

    // Exhibit A
    pose(santa, { x: 228, y: 626, s: 1.120 }); pose(mrs, { x: -110, y: 626, s: 1.120 }); pose(cookie, { x: 342, y: 486 });
    await sleep(350);
    pose(arm, { r: -25 });
    await say(svg, 'Just one more…', 190, 360, { size: 28, ms: 650 });
    await glide(cookie, { x: 258, y: 500 }, 350, EASE.both, 24);
    for (let i = 0; i < 3; i++) {
      sound.munch(); pose(cookie, { s: .7 - i * .28 });
      fire({ particleCount: 14, spread: 120, startVelocity: 17, ticks: 60, scalar: .7, shapes: ['circle'], colors: ['#c98d4b', '#a86d30', '#4a2a14'], origin: spot(svg, 258, 500) });
      await sleep(190);
    }
    show(cookie, false); pose(arm, { r: 0 });
    await sleep(250);
    await glide(mrs, { x: 62 }, 260, EASE.out);
    sound.clunk();
    await say(svg, 'AHEM.', 80, 350, { size: 36, ms: 550 });
    pose(santa, { sx: -1.120 });
    await sleep(350);
    say(svg, '…hi, dear.', 262, 350, { size: 25, ms: 500 });
    await sleep(750);
    sound.yowl(330);
    say(svg, 'ALL the cookies?!', 200, 130, { size: 41, fill: '#ffd65a', ms: 800, r: -4 });
    pose(broom, { r: -14 }); shake(svg, 6, 400);
    await glide(mrs, {}, 1); await glide(mrs, { y: 626 }, 260, EASE.line, 32);
    sound.boing();
    pose(santa, { sx: 1.120 }); moving.add(santa); moving.add(mrs);
    sleep(220).then(() => glide(mrs, { x: 520 }, 800, EASE.in));
    await glide(santa, { x: 560 }, 750, EASE.in);
    await sleep(170);

    // So. Many. Doors.
    show(svg.get('pantry'), false); show(svg.get('landingHall')); show(santa, false); show(mrs, false);
    moving.clear();
    const doors = spots.map((_, i) => ({ el: svg.get('leaf' + i), open: 0, until: 0 }));
    loop(svg, t => doors.forEach(d => {
      const want = t < d.until ? 1 : 0, was = d.open;
      d.now = t;
      d.open += Math.max(-.2, Math.min(.2, want - d.open));
      if (was > .1 && d.open <= .1) { sound.clunk(); noise(.08, { pitch: 700, vol: .3 }); }
      pose(d.el, { sx: 1 - .86 * d.open });
    }));
    const swing = (i, hold = .42) => { doors[i].until = doors[i].now + hold; };
    const dash = async (who, a, b, ms = 620, backwards = false) => {
      const s = size.get(who), way = (spots[b][0] > spots[a][0] ? 1 : -1) * (backwards ? -1 : 1);
      swing(a);
      pose(who, { x: spots[a][0], y: spots[a][1] - (who === deer ? 34 : 0), sx: way * s, sy: s, r: 0 });
      show(who); moving.add(who);
      sleep(ms - 170).then(() => swing(b));
      await glide(who, { x: spots[b][0] }, ms, EASE.line);
      show(who, false); moving.delete(who);
    };
    const after = (ms, ...run) => sleep(ms).then(() => dash(...run));
    await sleep(250);
    await Promise.all([dash(santa, 0, 2), after(330, mrs, 0, 2)]);
    await Promise.all([dash(santa, 5, 3), after(300, mrs, 5, 3)]);
    sleep(150).then(() => say(svg, 'Wrong guy!', 200, 440, { size: 28, ms: 650, r: 4 }));
    await Promise.all([dash(elf, 3, 5, 700), after(300, mrs, 3, 5, 650)]);
    sleep(200).then(() => say(svg, 'Giddyup!', 200, 150, { size: 30, ms: 600, r: -4 }));
    const riding = loop(svg, () => { if (moving.has(deer)) { show(santa); pose(santa, { x: deer.pose.x - 6, y: deer.pose.y + 12, sx: -.5, sy: .5 }); } });
    await dash(deer, 2, 0, 800);
    riding(); show(santa, false);

    // Hang on
    swing(0); swing(2);
    waving = false; pose(broom, { r: 20 });
    sleep(300).then(() => say(svg, '?!', 130, 150, { size: 34, ms: 350 }));
    pose(mrs, { x: 70, y: 345, sx: .66, sy: .66 }); show(mrs); moving.add(mrs);
    const fleeing = glide(mrs, { x: 262 }, 620, EASE.line);
    await sleep(260);
    swing(0); pose(santa, { x: 70, y: 345, sx: .66, sy: .66 }); show(santa); moving.add(santa);
    await Promise.all([fleeing, glide(santa, { x: 150 }, 420, EASE.out)]);
    moving.clear();
    await sleep(350);
    pose(mrs, { sx: -.66 });
    await say(svg, '…wait.', 225, 150, { size: 30, ms: 500 });
    waving = true; moving.add(mrs); moving.add(santa); pose(santa, { sx: -.66 });
    sleep(80).then(() => swing(0, .75));
    await Promise.all([glide(santa, { x: 70 }, 260, EASE.line).then(() => { show(santa, false); moving.delete(santa); }), sleep(90).then(() => glide(mrs, { x: 70 }, 520, EASE.line)).then(() => { show(mrs, false); moving.delete(mrs); })]);

    // Everyone, everywhere
    await Promise.all([dash(santa, 3, 5, 480), after(120, elf, 2, 0, 480), after(240, mrs, 3, 5, 480), after(330, deer, 0, 2, 480)]);
    await Promise.all([dash(elf, 0, 2, 430), after(80, deer, 5, 3, 430), after(170, santa, 2, 0, 430), after(300, mrs, 2, 0, 430)]);
    await sleep(250);

    // Back to back
    swing(3, 1.200); swing(5, 1.200); waving = false; pose(broom, { r: 0 });
    pose(santa, { x: 70, y: 634, sx: -.8, sy: .8 }); pose(mrs, { x: 330, y: 634, sx: .8, sy: .8 }); show(santa); show(mrs);
    for (let i = 1; i <= 4; i++) {
      tone(600 + i * 40, 600 + i * 40, .05, { type: 'triangle', vol: .07 });
      glide(santa, { x: 70 + i * 21 }, 190, EASE.both, 7); await glide(mrs, { x: 330 - i * 21 }, 190, EASE.both, 7);
      await sleep(90);
    }
    await Promise.all([glide(santa, { x: 166 }, 130), glide(mrs, { x: 232 }, 130)]);
    sound.click();
    say(svg, '!', 168, 440, { size: 50, fill: '#ffd65a', ms: 380 }); say(svg, '!', 232, 440, { size: 50, fill: '#ffd65a', ms: 380 });
    await sleep(520);
    pose(mrs, { sx: -.8 }); pose(santa, { sx: .8 });
    await glide(broom, { r: -48 }, 190, EASE.out);
    await sleep(130);
    await glide(broom, { r: 52 }, 95, EASE.in);
    sound.whump(); sound.boing(); shake(svg, 12, 450);
    say(svg, 'BONK!', 200, 425, { size: 68, fill: '#ffd65a', ms: 750, r: -6 });
    show(santa.querySelector('.sack'), false); show(loot);
    pose(loot, { x: 130, y: 560, r: -20 });
    glide(loot, { x: 278, y: 676, r: 0, s: 1.150 }, 480, EASE.in, 60).then(() => sound.clunk());
    await glide(santa, { x: 186, y: 654, r: -84 }, 420, EASE.in);
    const stars = svg.get('dizzy'); show(stars);
    loop(svg, t => Array.from(stars.children).forEach((s, i) => { const a = t * 4 + i * 1.570; pose(s, { x: 74 + 34 * Math.cos(a), y: 598 + 10 * Math.sin(a), s: .8 + .25 * Math.sin(a) }); }));
    await glide(broom, { r: 0 }, 250);
    await sleep(350);
    say(svg, '…so worth it.', 115, 560, { size: 24, ms: 900 });
    await sleep(500);
    for (const r of [-9, 9, -6, 0]) await glide(loot, { r }, 85);
    show(svg.get('tied'), false); show(svg.get('untied')); show(tag); sound.pop();
    pose(tag, { x: 278, y: 589, s: .6 });
    svg.get('world').insertBefore(tag, loot);
    await glide(tag, { x: 205, y: 455, s: 1.900, r: 360 }, 650, EASE.back);
    return handOver(tag);
  },

  // Two false alarms, and then the real thing
  async rudolph() {
    const both = part => part + `<g transform="scale(-1 1)">${part}</g>`;
    // Drawn around his nose, which sits at 0,0 with a radius of 17, so that is what he grows around
    const svg = cartoon(`<defs>
        <radialGradient id="glow"><stop stop-color="#ff3040" stop-opacity=".75"/><stop offset="1" stop-color="#ff3040" stop-opacity="0"/></radialGradient>
        <radialGradient id="nose" cx=".36" cy=".3" r=".75"><stop stop-color="#ff7a80"/><stop offset=".35" stop-color="#f5182f"/><stop offset="1" stop-color="#a80720"/></radialGradient></defs><g class="beyond"></g>
      <path d="M-2000 372H-200Q0 336 200 356T600 350H2400V2500H-2000Z" fill="#7f9bd6"/>${ground(588)}
      <g class="deer">
        ${both('<path d="M29 95V148" stroke="#6f4322" stroke-width="13"/><path d="M22 146H36V155H22Z" fill="#2b1a17"/>')}
        <ellipse cy="76" rx="40" ry="48" fill="#9a6034"/><ellipse cy="84" rx="23" ry="32" fill="#d9ae7c"/>
        ${['l', 'r'].map(side => `<g class="${side}"><path d="M${side === 'l' ? -17 : 17} 100V162" stroke="#86522b" stroke-width="15"/><path d="M${side === 'l' ? -25 : 9} 158H${side === 'l' ? -9 : 25}V169H${side === 'l' ? -25 : 9}Z" fill="#2b1a17"/></g>`).join('')}
        <path d="M-26 34Q0 52 26 34" fill="none" stroke="#14603a" stroke-width="9"/><circle cy="49" r="7" fill="#f5c542" stroke="#c8921a"/><path d="M0 49V55" stroke="#7a5510" stroke-width="2"/>
        ${both('<path d="M15 -56Q20 -84 38 -100M21 -76Q12 -86 13 -100M28 -88Q42 -84 50 -92" fill="none" stroke="#e9cf9f" stroke-width="6"/><g transform="rotate(-24 40 -46)"><ellipse cx="40" cy="-46" rx="18" ry="9" fill="#86522b"/><ellipse cx="41" cy="-45" rx="11" ry="5" fill="#e8b09a"/></g>')}
        <ellipse cy="-30" rx="31" ry="35" fill="#a86b3c"/><ellipse cy="5" rx="30" ry="27" fill="#d9ae7c"/>
        <g class="awake">${both('<ellipse cx="11" cy="-34" rx="8" ry="10" fill="#fff"/>')}<g class="pupils"><circle cx="-11" cy="-33" r="4.500"/><circle cx="11" cy="-33" r="4.500"/><circle cx="-9.500" cy="-35" r="1.500" fill="#fff"/><circle cx="12.500" cy="-35" r="1.500" fill="#fff"/></g></g>
        <g class="squint" style="display:none">${both('<path d="M4 -37L16 -32L4 -28" fill="none" stroke="#2b1a17" stroke-width="3"/>')}</g>
        <path class="smile" d="M-12 21Q0 29 12 21" fill="none" stroke="#5a3018" stroke-width="2.500"/><ellipse class="gasp" style="display:none" cy="24" rx="9" ry="6" fill="#5a1a1a"/>
        <circle r="42" fill="url(#glow)"/>
        <g class="nose"><circle r="17" fill="url(#nose)"/><ellipse cx="-7" cy="-9" rx="4.500" ry="2.800" fill="#fff" opacity=".75" transform="rotate(-35 -7 -9)"/>
          <text class="ah" y="2.500" text-anchor="middle" font-size="7" font-weight="bold" fill="#fff"></text></g>
      </g>${miniTag()}
      <path class="fog" fill="#e6eef9" opacity="0"/><g class="splats"></g><g class="wiper" style="display:none"><path d="M0 0V-520" stroke="#2b2f3a" stroke-width="13"/><path d="M0-230V-860" stroke="#14171f" stroke-width="24"/><path d="M9-230V-860" stroke="#5a6070" stroke-width="5"/></g>`);
    const rudy = svg.get('deer'), nose = svg.get('nose'), ah = svg.get('ah'), pupils = svg.get('pupils'), tag = svg.get('mini'), fog = svg.get('fog');
    show(tag, false);
    const face = mood => {          // calm, gasping or squeezed shut
      show(svg.get('awake'), mood !== 'shut'); show(svg.get('squint'), mood === 'shut');
      show(svg.get('smile'), mood === 'calm'); show(svg.get('gasp'), mood !== 'calm');
    };
    const clop = high => { tone(high ? 950 : 720, 380, .05, { type: 'triangle', vol: .13 }); noise(.03, { pitch: 1800, vol: .12 }); };
    const sniff = () => noise(.16, { pitch: 5200, vol: .3 });
    const inhale = (from, until, seconds) => voice([from, until], seconds, { vol: .35, throat: 900 });

    // Clip, clop, closer and closer
    const far = .37, near = 3.100, middle = 350;       // near: his whole head, ears and all, just fits across the screen
    let last = 0;
    await tween(3900, t => {
      const s = far * Math.pow(near / far, t), k = (s - far) / (near - far), beat = t * 9, step = Math.sin(beat * Math.PI), steady = 1 - t * t;
      pose(rudy, { x: 200 + step * 5 * s * steady, y: 338 + (middle - 338) * k - Math.abs(step) * 5 * s * steady, r: step * 4 * steady, s });
      pose(svg.get('l'), { y: -16 * Math.max(0, step) }); pose(svg.get('r'), { y: -16 * Math.max(0, -step) });
      if (Math.floor(beat) !== last) { last = Math.floor(beat); clop(last % 2); }
    });
    const twitch = ms => tween(ms, t => pose(nose, { x: Math.sin(t * 25) * (1 - t), s: 1 + .07 * Math.sin(t * Math.PI) }));
    const words = text => { ah.textContent = text; };

    // Once…
    pose(pupils, { y: 4 });
    sniff(); await twitch(260); sniff(); await twitch(380);
    face('gasping');
    words('Ah…'); inhale(230, 290, .4); await twitch(480);
    words('Aaah…'); inhale(260, 350, .5); await twitch(560);
    face('shut'); words('AAAH…'); inhale(300, 480, .7);
    const rearBack = ms => tween(ms, t => pose(rudy, { s: near * (1 - .2 * EASE.out(t)), y: middle - 28 * t, r: 1.300 * Math.sin(t * 40) }));
    await rearBack(650);
    words('');
    await sleep(650);
    show(svg.get('awake')); show(svg.get('squint'), false); show(svg.get('gasp'), false); show(svg.get('smile'));
    pose(pupils, { x: -3, y: 0 }); await sleep(260); pose(pupils, { x: 3 }); await sleep(260); pose(pupils, { x: 0 });
    words('…nope.');
    await glide(rudy, { s: near, y: middle, r: 0 }, 420);
    await sleep(450);

    // …twice…
    words(''); sniff(); await twitch(240);
    pose(pupils, { y: 4 }); face('gasping');
    words('Ah—'); inhale(250, 330, .3); await twitch(300);
    face('shut'); words('AAAAH…'); inhale(300, 520, .6);
    await rearBack(520);
    words('');
    await sleep(850);
    face('calm'); pose(pupils, { y: 0 });
    words('…phew.'); noise(.7, { pitch: 1300, vol: .18 });
    await glide(rudy, { s: near, y: middle, r: 0 }, 600);
    await sleep(700);
    words('');
    await sleep(500);

    // …gone
    svg.querySelectorAll('.pupils circle').forEach((c, i) => c.setAttribute('r', i < 2 ? 2 : .8));
    tone(900, 1300, .08, { vol: .08 });
    await sleep(330);
    face('shut'); inhale(320, 620, .25);
    await glide(rudy, { s: near * .84, y: middle - 20 }, 190, EASE.out);
    face('gasping'); show(svg.get('awake'), false); show(svg.get('squint'));
    words('CHOOO!');
    voice([620, 380, 160], .55, { vol: .9, throat: 1100 }); noise(.75, { pitch: 3800, vol: .75 }); sound.whump(); tone(90, 35, .7, { vol: .3 });
    snow.level = .95;
    shake(svg, 20, 800);
    fire({ particleCount: 150, spread: 360, startVelocity: 52, ticks: 150, scalar: 1.200, shapes: ['circle'], colors: ['#ffffff', '#cfe4ff', '#d7f2df'], origin: spot(svg, 200, 350) });
    await glide(rudy, { s: near * 1.220, y: middle }, 110, EASE.out);

    // The glass fogs over and gets thoroughly splattered
    const all = [-100, 100], sector = (a, b) => 'M200 900' + Array.from({ length: 9 }, (_, i) => { const r = (a + (b - a) * i / 8) / 57.3; return `L${(200 + 2600 * Math.sin(r)).toFixed(0)} ${(900 - 2600 * Math.cos(r)).toFixed(0)}`; }).join('') + 'Z';
    fog.setAttribute('d', sector(...all));
    const drops = Array.from({ length: 34 }, () => ({ x: rand(-10, 410), y: rand(20, 660), r: rand(5, 19), v: Math.random() < .4 ? rand(8, 30) : 0 }));
    svg.get('splats').innerHTML = drops.map(d => `<g><path d="M0 0v0" stroke="#c4e6d2" stroke-width="${(d.r * .9).toFixed(1)}" opacity=".7"/><circle r="${d.r.toFixed(1)}" fill="#c4e6d2" stroke="#9fcdb4" stroke-width="1.500"/><circle cx="${(-d.r * .3).toFixed(1)}" cy="${(-d.r * .35).toFixed(1)}" r="${(d.r * .25).toFixed(1)}" fill="#fff"/></g>`).join('');
    const blobs = Array.from(svg.get('splats').children);
    blobs.forEach((b, i) => pose(b, { x: drops[i].x, y: drops[i].y, s: .1 }));
    blobs.forEach((b, i) => sleep(rand(0, 260)).then(() => { glide(b, { s: 1 }, 170, EASE.back); if (i % 5 === 0) noise(.06, { pitch: 900, vol: .3 }); }));
    let fallen = 0, before = 0;
    loop(svg, t => { const dt = Math.min(.05, t - before); before = t; fallen += dt; blobs.forEach((b, i) => { if (drops[i].v) { pose(b, { y: drops[i].y + drops[i].v * fallen }); b.firstChild.setAttribute('d', `M0 0v${(-drops[i].v * fallen).toFixed(1)}`); } }); });
    tween(420, t => fog.setAttribute('opacity', .84 * t));

    // Meanwhile, Newton's third law
    words('');
    sound.fall();
    let over = false;
    await tween(1150, t => {
      const s = near * 1.200 * Math.pow(.3 / (near * 1.200), EASE.out(t));
      if (t > .62 && !over) { over = true; svg.get('beyond').appendChild(rudy); }
      pose(rudy, { s, x: 200 + 70 * t, y: middle - 250 * Math.sin(t * 2.700) * Math.min(1, t * 1.600) + 130 * t * t * t, r: 900 * t });
    });
    show(rudy, false);
    sound.clunk(); puff(svg, 272, 350, '#ffffff', .45);
    (async () => { while (snow.level > .12 && svg.isConnected) { snow.level = Math.max(.12, snow.level - .06); await sleep(80); } })();
    pose(tag, { x: 200, y: 330, r: -11, s: 3.300 }); show(tag);
    await sleep(750);

    // Squeeeak
    const wiper = svg.get('wiper');
    show(wiper); pose(wiper, { x: 200, y: 900, r: -70 });
    const sweep = async (a, b, ms, clears) => {
      tone(clears ? 1250 : 1700, clears ? 1900 : 1150, ms / 1000, { type: 'triangle', vol: .07 }); noise(ms / 1000, { pitch: 2500, vol: .1 });
      await tween(ms, t => {
        const r = a + (b - a) * EASE.both(t);
        pose(wiper, { r });
        if (clears) { fog.setAttribute('d', sector(r, 100)); blobs.forEach(g => show(g, Math.atan2(g.pose.x - 200, 900 - g.pose.y) * 57.3 > r)); }
      });
    };
    await sleep(200);
    await sweep(-70, 70, 950, true);
    show(fog, false); blobs.forEach(g => show(g, false));
    await sleep(120);
    glide(tag, { r: 3, y: 345 }, 500);
    await sweep(70, -75, 650, false);
    show(wiper, false);

    // A small red light comes up over the hill
    face('calm'); svg.querySelectorAll('.pupils circle').forEach((c, i) => c.setAttribute('r', i < 2 ? 4.500 : 1.500));
    show(rudy); pose(rudy, { x: 318, y: 440, r: 0, s: .62 });
    svg.get('beyond').appendChild(rudy);
    await glide(rudy, { y: 331 }, 450, EASE.back);
    await say(svg, 'sorry!', 318, 225, { size: 25, ms: 850 });
    return handOver(tag);
  },

  // Santa is caught with the cookies, and gives up all pretence
  async cookies() {
    snow.level = 0;
    const places = [[-56, 0], [56, 0], [-28, 0], [28, 0], [0, 0], [-42, -22], [42, -22], [-14, -22], [14, -22], [-16, -43], [16, -43]];
    const cookie = `<circle r="19" fill="#c98d4b" stroke="#a86d30" stroke-width="3"/><g fill="#4a2a14"><circle cx="-7" cy="-6" r="3.500"/><circle cx="6" cy="-8" r="3"/><circle cx="9" cy="5" r="3.500"/><circle cx="-4" cy="8" r="3.500"/><circle cx="1" cy="-1" r="2.500"/></g>`;
    const hand = side => `<path class="sleeve${side}" stroke="#b3122b" stroke-width="34" fill="none"/><g class="hand${side}"><g class="held">${cookie}</g><circle r="18" fill="#fff"/></g>`;
    const svg = cartoon(`${room('#5d2a3c', '#66304420')}
      <rect x="20" y="150" width="90" height="120" rx="6" fill="#14224f" stroke="#e9dcc3" stroke-width="9"/><path d="M65 150V270M20 210H110" stroke="#e9dcc3" stroke-width="5"/>
      <g fill="none" stroke="#14603a" stroke-width="15"><circle cx="335" cy="205" r="32"/></g><path d="M335 238L320 254M335 238L350 254" stroke="#e11d3f" stroke-width="10"/>
      <g class="santaC">${santaBust}</g>
      <rect x="-30" y="470" width="460" height="22" rx="6" fill="#a8713a"/><path d="M0 492V700M400 492V700" stroke="#8a5a2c" stroke-width="22"/><path d="M70 470H330L312 530L282 506L252 530L226 506L200 530L174 506L148 530L118 506L88 530Z" fill="#fff8e7"/>
      <path d="M322 408H362L357 470H327Z" fill="#ffffff66"/><path d="M323 425H361L357 470H327Z" fill="#fff"/><path d="M30 424H92V470H30Z" fill="#fff8e7"/><g text-anchor="middle" font-size="16" font-weight="bold" fill="#b3122b"><text x="61" y="443">For</text><text x="61" y="461">Santa</text></g>
      <ellipse cx="200" cy="466" rx="94" ry="9" fill="#cfe0f5"/>${miniTag()}
      ${places.map(p => `<g class="pile" transform="translate(${200 + p[0]} ${446 + p[1]})">${cookie}</g>`).join('')}
      ${hand('L')}${hand('R')}
      <rect class="dark" x="-2000" y="-1500" width="4400" height="4000" fill="#05060f" opacity=".94"/><g class="peepers" fill="#fff"><circle cx="182" cy="322" r="9"/><circle cx="218" cy="322" r="9"/></g>`);
    pose(svg.get('santaC'), { x: 200, y: 470 });
    pose(svg.get('mini'), { x: 200, y: 436, s: .9 });
    const left = svg.get('handL'), right = svg.get('handR'), jaw = svg.get('jaw'), cheeks = svg.get('cheeks'), pupils = svg.get('pupils');
    pose(left, { x: 118, y: 440 }); pose(right, { x: 226, y: 392 });
    show(left.querySelector('.held'), false);
    loop(svg, () => [['L', left, 118], ['R', right, 282]].forEach(([side, h, shoulder]) =>
      svg.get('sleeve' + side).setAttribute('d', `M${shoulder} 418Q${shoulder + (side === 'L' ? -34 : 34)} ${(418 + h.pose.y) / 2 + 24} ${h.pose.x} ${h.pose.y}`)));
    pose(cheeks, { s: 1 });

    for (let i = 0; i < 3; i++) {
      say(svg, 'munch', [130, 275, 190][i], [250, 285, 235][i], { size: 25, ms: 450, r: [-10, 9, -4][i] });
      for (let j = 0; j < 3; j++) { sound.munch(); await sleep(130); }
      show(svg.get('peepers'), i === 1);
    }
    await sleep(250);
    show(svg.get('peepers'), false); show(svg.get('dark'), false);       // lights on!
    sound.click();
    pose(cheeks, { y: 34, sx: 1.25, sy: 1.3 });
    say(svg, '!', 320, 290, { size: 80, fill: '#ffd65a', ms: 700 });
    await sleep(1100);
    await glide(pupils, { x: -6 }, 160); await sleep(420);
    await glide(pupils, { x: 6 }, 160); await sleep(420);
    await glide(pupils, { x: 0, y: 5 }, 160); await sleep(350);

    // No point stopping now
    const chewing = loop(svg, t => {
      jaw.setAttribute('ry', 13 + 11 * Math.sin(t * 38));
      pupils.setAttribute('transform', `translate(${4 * Math.sin(t * 31)} ${4 * Math.cos(t * 27)})`);
      pose(svg.get('santaC'), { x: 200 + 4 * Math.sin(t * 40), r: 2.500 * Math.sin(t * 23) });
    });
    const pile = Array.from(svg.querySelectorAll('.pile')).reverse();
    for (let i = 0; i < pile.length; i++) {
      const h = i % 2 ? left : right, held = h.querySelector('.held'), [px, py] = places[places.length - 1 - i];
      await glide(h, { x: 200 + px, y: 446 + py }, 75, EASE.line);
      show(pile[i], false); show(held);
      glide(h, { x: 200 + (i % 2 ? -24 : 24), y: 372 }, 100, EASE.line).then(() => show(held, false));
      sound.munch();
      fire({ particleCount: 16, spread: 130, startVelocity: 24, ticks: 70, scalar: .7, shapes: ['circle'], colors: ['#c98d4b', '#a86d30', '#4a2a14'], origin: spot(svg, 200, 370) });
      if (i % 2 === 0) say(svg, ['NOM', 'OM', 'NOM NOM'][i / 2 % 3], rand(90, 310), rand(170, 280), { size: 34, fill: '#ffd65a', ms: 260, r: rand(-18, 18) });
      await sleep(95);
    }
    await sleep(200);
    chewing();
    jaw.setAttribute('ry', 5); pupils.setAttribute('transform', 'translate(0 6)');
    glide(left, { x: 112, y: 440 }, 300); glide(right, { x: 288, y: 440 }, 300);
    await sleep(500);
    tone(130, 70, .35, { type: 'sawtooth' });
    say(svg, 'burp', 290, 330, { size: 22, ms: 500 });
    await glide(svg.get('mini'), { y: 330, s: 1.8 }, 700, EASE.back);
    return handOver(svg.get('mini'));
  },

  // Three kids, one sled, and a much bigger jump than anyone expected
  async sled() {
    const track = 'M-60 170Q60 325 130 515Q180 595 250 555Q300 525 335 480';
    const legUp = (x, r, color) => `<g transform="translate(${x} 20) rotate(${r})"><path d="M0 0V-62" stroke="${color}" stroke-width="15"/><path d="M-9-58H9V-80H-20Q-22-68-9-67Z" fill="#c98a4b"/></g>`;
    const svg = cartoon(`<circle cx="200" cy="-290" r="125" fill="#f8edc0"/><g fill="#eadb9f"><circle cx="150" cy="-330" r="18"/><circle cx="245" cy="-240" r="25"/><circle cx="235" cy="-350" r="11"/></g>
      <g class="launch">${ground(625, '#dfe8fb')}<path d="M-2000 120L-60 170Q60 325 130 515Q180 595 250 555Q300 525 335 480L350 700V2500H-2000Z" fill="#f4f8ff"/><path class="track" d="${track}" fill="none" stroke="#d3e0f7" stroke-width="5"/>
        <path d="M318 470V415" stroke="#8a5a2c" stroke-width="6"/><path d="M280 392H356V424H280Z" fill="#f5c542"/><text x="318" y="414" text-anchor="middle" font-size="17" font-weight="bold" fill="#2b1a17">BUMP</text></g>
      <g class="sledge"><g class="kids">${[[-36, '#1f9d55', '#e11d3f', '#8d5a3a'], [0, '#7a3fb0', '#4aa8ff', '#f6c9a4'], [36, '#e11d3f', '#f5c542', '#c98a5e']].map(([x, coat, hat, skin], i) => `<g transform="translate(${x} -6) scale(.66)">${person('kid' + i, { coat, hat, skin, arms: 'up' })}</g>`).join('')}</g>
        <path d="M-64-28H58Q78-28 78-48" fill="none" stroke="#a8713a" stroke-width="9"/><rect x="-64" y="-28" width="122" height="18" fill="#c48a4c"/><path d="M-66-3H60Q76-5 78-18M-44-10V-4M36-10V-4" fill="none" stroke="#b3122b" stroke-width="6"/></g>
      <g class="landing" style="display:none"><g class="limbs">${legUp(120, -22, '#4aa8ff')}${legUp(148, 8, '#4aa8ff')}${legUp(256, -8, '#c77dff')}${legUp(284, 20, '#c77dff')}</g>
        <g class="rescue"><path d="M0 60V-34" stroke="#e11d3f" stroke-width="18"/><circle cy="-42" r="13" fill="#fff"/><g transform="translate(0 -78) rotate(8)">${miniTag()}</g></g>
        <path d="M-2000 590H-20Q60 580 100 535Q200 465 300 535Q340 580 420 590H2400V2500H-2000Z" fill="#f4f8ff"/><path d="M130 545Q200 500 270 545" fill="none" stroke="#d3e0f7" stroke-width="6"/></g>`);
    const world = svg.get('world'), sled = svg.get('sledge'), path = svg.get('track'), kids = [0, 1, 2].map(i => svg.get('kid' + i));
    const length = path.getTotalLength();
    const ride = d => {
      const a = path.getPointAtLength(Math.max(0, d - 3)), b = path.getPointAtLength(Math.min(length, d + 3));
      pose(sled, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: Math.atan2(b.y - a.y, b.x - a.x) * 57.3 });
    };
    pose(world, {}); ride(0);
    say(svg, 'Wheeee!', 250, 250, { size: 40, ms: 800 });
    tone(400, 900, .9, { vol: .05 });
    await tween(1500, t => ride(length * EASE.in(t)));
    kids.forEach(k => talk(k, true));
    sound.boing();
    say(svg, 'AAAAAAH!', 200, 150, { size: 46, fill: '#ffd65a', ms: 900, r: -6 });
    glide(world, { y: 620 }, 1200, EASE.out);
    await glide(sled, { x: 200, y: -260, r: -8 }, 1200, EASE.out);
    show(svg.get('launch'), false); show(svg.get('landing'));
    pose(svg.get('limbs'), { y: 680 }); pose(svg.get('rescue'), { x: 200, y: 640 });

    // That moment when gravity remembers you
    kids.forEach(k => talk(k, false));
    glide(sled, { r: 4, y: -268 }, 900);
    await sleep(600);
    await say(svg, 'uh-oh', 200, 180, { size: 30, ms: 650 });
    kids.forEach(k => talk(k, true));
    sound.fall();
    glide(world, { y: 0 }, 850, EASE.in);
    await glide(sled, { y: 560, r: 175 }, 850, EASE.in);
    show(sled, false);
    sound.whump();
    puff(svg, 200, 510, '#ffffff', 1.5);
    shake(svg, 14, 600);
    say(svg, 'WHUMP!', 200, 330, { size: 62, fill: '#ffd65a', ms: 700, r: -5 });
    await sleep(900);
    await glide(svg.get('limbs'), { y: 510 }, 450, EASE.back);
    svg.querySelectorAll('.limbs > g').forEach((leg, i) => {
      const base = leg.getAttribute('transform');
      loop(svg, t => leg.setAttribute('transform', `${base} rotate(${12 * Math.sin(t * 9 + i * 2)})`));
    });
    await sleep(650);
    sound.pop();
    await glide(svg.get('rescue'), { y: 480 }, 450, EASE.back);
    await say(svg, 'We’re OK!', 200, 340, { size: 30, ms: 700 });
    return handOver(svg.get('mini'));
  },

  // He was warned about the lamp post
  async tongue() {
    const svg = cartoon(`<defs><radialGradient id="lamp"><stop stop-color="#ffd65a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd65a" stop-opacity="0"/></radialGradient></defs>${ground(560, '#c9d8f5')}
      <g class="post"><path d="M0 0V-420" stroke="#33415c" stroke-width="15"/><path d="M-22 0H22L14-34H-14Z" fill="#33415c"/><path d="M0-392H-54V-380" fill="none" stroke="#33415c" stroke-width="7"/>
        <circle cy="-455" r="120" fill="url(#lamp)"/><path d="M-24-420H24L32-486H-32Z" fill="#ffe89a" stroke="#33415c" stroke-width="6"/><path d="M-40-486H40L0-518Z" fill="#33415c"/>
        <path class="cap" d="M-42-488Q-30-530 0-528Q30-530 42-488Z" fill="#fff"/><path d="M-8-330L8-342M-8-290L8-302M-8-210L8-222M-8-120L8-132" stroke="#e11d3f" stroke-width="6"/></g>
      ${miniTag()}
      <path class="lick" fill="none" stroke="#f0647a"/>
      <g class="kidT"><path d="M-12-52V-10M14-52V-10" stroke="#33415c" stroke-width="24"/><path d="M-26-14H2V0H-26ZM2-14H30Q38-10 36 0H2Z" fill="#2b1a17"/>
        <path d="M-42-44Q-46-142 0-150Q44-142 42-44Q0-32-42-44Z" fill="#1f9d55"/><path d="M-6-118L-26-72" stroke="#17804a" stroke-width="22"/><circle cx="-28" cy="-66" r="12" fill="#e11d3f"/>
        <circle cy="-188" r="40" fill="#f6c9a4"/><circle cx="41" cy="-178" r="7" fill="#f0b08c"/><circle cx="10" cy="-174" r="9" fill="#e8745f" opacity=".55"/>
        <circle cx="20" cy="-186" r="9" fill="#fff"/><circle class="iris" cx="23" cy="-186" r="4.500"/><path class="maw" d="M20-166Q28-158 36-166" fill="#5a1a1a" stroke="#5a1a1a" stroke-width="4"/>
        <path d="M-26-150Q0-138 26-150" fill="none" stroke="#f5c542" stroke-width="16"/><path d="M-24-148L-46-118" stroke="#f5c542" stroke-width="14"/>
        <path d="M-40-202Q-38-246 0-246Q38-246 40-202Z" fill="#e11d3f"/><path d="M-38-203H38" stroke="#fff" stroke-width="13"/><circle cy="-248" r="11" fill="#fff"/></g>
      <path d="M-2000 618Q60 586 200 612T400 606H2400V2500H-2000Z" fill="#f4f8ff"/>`);
    const kid = svg.get('kidT'), post = svg.get('post'), lick = svg.get('lick'), iris = svg.get('iris'), tag = svg.get('mini');
    pose(post, { x: 300, y: 600 }); pose(kid, { x: 95, y: 600 }); pose(tag, { x: 246, y: 245 });
    const stuck = { x: 293, y: 432 };
    const mouth = () => { const a = kid.pose.r / 57.3; return { x: kid.pose.x + 30 * Math.cos(a) + 165 * Math.sin(a), y: kid.pose.y - 165 * Math.cos(a) + 30 * Math.sin(a) }; };
    let state = 'in';
    loop(svg, t => {
      const m = mouth(), end = state === 'stuck' ? stuck : { x: m.x + 10, y: m.y + 24 + 4 * Math.sin(t * 8) };
      show(lick, state !== 'in');
      const far = Math.hypot(end.x - m.x, end.y - m.y);
      lick.setAttribute('stroke-width', state === 'stuck' ? Math.max(7, 17 - far * .06) : 14);
      lick.setAttribute('d', `M${m.x} ${m.y}Q${(m.x + end.x) / 2} ${(m.y + end.y) / 2 + Math.max(0, 20 - far * .15) + (far > 90 ? 3 * Math.sin(t * 50) : 0)} ${end.x} ${end.y}`);
    });
    await glide(kid, { x: 130 }, 600);
    await say(svg, 'I wonder…', 130, 300, { size: 28, ms: 750 });
    await glide(kid, { x: 218, r: 8 }, 900);
    state = 'stuck';
    tone(1800, 2600, .12, { vol: .06 });
    say(svg, '*schlip*', 215, 330, { size: 26, ms: 600, r: -8 });
    await sleep(800);
    iris.setAttribute('r', 2.500);
    [2400, 3100, 2700].forEach((f, i) => tone(f, f, .07, { vol: .05, at: i * .08 }));
    say(svg, '…thtuck.', 130, 310, { size: 32, ms: 900 });
    await sleep(1150);
    for (const [x, r] of [[165, -5], [125, -12]]) {
      tone(140, 300, .45, { type: 'triangle' });
      await glide(kid, { x, r }, 480, EASE.out);
      await glide(kid, { x: x + 45, r: 2 }, 260);
    }
    say(svg, 'NNNNGH!', 150, 280, { size: 42, fill: '#ffd65a', ms: 900, r: -6 });
    tone(140, 620, 1.1, { type: 'triangle' });
    await glide(kid, { x: 62, r: -20 }, 1150, EASE.out);

    // Twang!
    state = 'loose';
    sound.twang();
    say(svg, 'TWANG!', 215, 400, { size: 56, fill: '#ffd65a', ms: 700, r: 6 });
    glide(kid, { x: 92, y: 665, r: -10 }, 600, EASE.in, 90).then(() => {
      sound.whump(); puff(svg, 92, 600);
      say(svg, 'Owwww.', 110, 340, { size: 26, ms: 1500 });
      pose(kid, { y: 665 });
    });
    tween(1900, t => pose(post, { r: 13 * Math.sin(t * 34) * (1 - t) }));
    await sleep(450);
    show(svg.get('cap'), false);
    puff(svg, 290, 90, '#ffffff', .6);
    await tween(1300, t => pose(tag, { x: 246 - 40 * t + 34 * Math.sin(t * 10), y: 245 + 190 * t, r: 32 * Math.cos(t * 10), s: 1 + .5 * t }));
    return handOver(tag);
  },

  // Run, run, as fast as you can
  async ginger() {
    snow.level = 0;
    const svg = cartoon(`${room('#2f6f73', '#37797d')}
      <path d="M30 190H370" stroke="#8a5a2c" stroke-width="12"/><g><rect x="60" y="128" width="46" height="56" rx="7" fill="#e9dcc3"/><text x="83" y="163" text-anchor="middle" font-size="15" font-weight="bold" fill="#5a3018">flour</text><rect x="122" y="140" width="38" height="44" rx="6" fill="#e11d3f"/><path d="M250 184V150Q278 126 306 150V184Z" fill="#f5c542"/><circle cx="278" cy="134" r="6" fill="#c8921a"/></g>
      <rect x="-2000" y="556" width="4400" height="26" fill="#e9dcc3"/><rect x="-2000" y="582" width="4400" height="2000" fill="#b98a5c"/><path d="M60 620H180V800H60ZM220 620H340V800H220Z" fill="#a87a4d"/>
      <g class="cane"><path d="M-26 0H20Q36 0 36-14T22-28" fill="none" stroke="#fff" stroke-width="11"/><path d="M-26 0H20Q36 0 36-14T22-28" fill="none" stroke="#e11d3f" stroke-width="11" stroke-dasharray="9 12"/></g>
      <g class="glassBack"><path d="M-40-126H40L32-14H-32Z" fill="#dff1ff55"/></g>
      <g class="cookieMan"><g class="strideA"><path d="M-12-34L-16-8" stroke="#b5703a" stroke-width="22"/><path d="M-27-10H-6" stroke="#fff" stroke-width="3"/></g><g class="strideB"><path d="M12-34L16-8" stroke="#b5703a" stroke-width="22"/><path d="M6-10H27" stroke="#fff" stroke-width="3"/></g>
        <path d="M-40-64H40" stroke="#b5703a" stroke-width="21"/><path d="M-37-72V-56M37-72V-56" stroke="#fff" stroke-width="3"/><ellipse cy="-50" rx="23" ry="28" fill="#b5703a"/><circle cy="-94" r="25" fill="#b5703a"/>
        <circle cy="-56" r="4.500" fill="#e11d3f"/><circle cy="-42" r="4.500" fill="#1f9d55"/><circle cx="-8" cy="-98" r="3.500" fill="#fff"/><circle cx="8" cy="-98" r="3.500" fill="#fff"/>
        <path class="grin" d="M-10-86Q0-76 10-86" fill="none" stroke="#fff" stroke-width="3"/><ellipse class="yell" style="display:none" cy="-83" rx="6" ry="7" fill="#5a3018" stroke="#fff" stroke-width="2"/>
        <g class="prize" style="display:none" transform="translate(44 -88) rotate(12)">${miniTag()}</g></g>
      <g class="glassFront"><g class="trot"><path d="M-14-14V0H-22M14-14V0H22" fill="none" stroke="#2b1a17" stroke-width="6"/></g><path d="M-38-104H38L32-14H-32Z" fill="#fff"/><ellipse cy="-104" rx="38" ry="6" fill="#eef4fb"/><path d="M-40-126L-32-14H32L40-126" fill="none" stroke="#cfe6f7" stroke-width="4"/>
        <circle cx="-12" cy="-68" r="4.500"/><circle cx="12" cy="-68" r="4.500"/><path d="M-20-80L-6-74M20-80L6-74" stroke="#000" stroke-width="3.500"/><path d="M-9-48Q0-56 9-48" fill="none" stroke="#000" stroke-width="3.500"/>
        <g class="splash" style="display:none" fill="#fff"><path class="crown" transform="translate(0 -104) scale(1 0)" d="M-38 2L-37-12L-31-3L-25-24L-17-5L-9-30L-2-7L6-31L14-6L22-25L29-4L36-14L38 2Z"/>
          <g fill="none" stroke="#fff" stroke-linecap="round"><path class="spill" pathLength="1" stroke-dasharray=".4 3" stroke-dashoffset=".4" stroke-width="7" d="M-30-122Q-40-131-43-123L-37-48"/><path class="spill" pathLength="1" stroke-dasharray=".4 3" stroke-dashoffset=".4" stroke-width="6" d="M30-122Q40-131 43-123L38-68"/>
            <path class="spill" pathLength="1" stroke-dasharray=".4 3" stroke-dashoffset=".4" stroke-width="5" d="M-18-124Q-36-133-42-125L-40-98"/><path class="spill" pathLength="1" stroke-dasharray=".4 3" stroke-dashoffset=".4" stroke-width="5" d="M18-124Q36-133 42-125L40-106"/></g>
          <circle class="drop" r="5"/><circle class="drop" r="4"/><circle class="drop" r="4.5"/><circle class="drop" r="3"/><circle class="drop" r="3.5"/><circle class="drop" r="4"/><circle class="drop" r="3"/><circle class="drop" r="5"/><circle class="drop" r="3.5"/><circle class="drop" r="4"/><circle class="drop" r="3"/><circle class="drop" r="4.5"/></g></g>`);
    const man = svg.get('cookieMan'), glass = [svg.get('glassBack'), svg.get('glassFront')], strides = [svg.get('strideA'), svg.get('strideB')];
    const both = (p, ms, ease) => Promise.all(glass.map(g => glide(g, p, ms, ease)));
    const y = 556;
    pose(man, { x: -70, y }); glass.forEach(g => pose(g, { x: -250, y })); pose(svg.get('cane'), { x: 600, y: y - 6 });
    const running = loop(svg, t => {
      strides.forEach((s, i) => pose(s, { y: -10 * Math.max(0, Math.sin(t * 24 + i * 3.140)), x: 7 * Math.cos(t * 24 + i * 3.140) }));
      pose(man, { r: 6 * Math.sin(t * 12) });
      pose(svg.get('trot'), { x: 6 * Math.sin(t * 30) });
      glass.forEach(g => pose(g, { r: 5 * Math.sin(t * 15) }));
    });
    const pitter = setInterval(() => svg.isConnected ? tone(500, 350, .04, { type: 'square', vol: .025 }) : clearInterval(pitter), 130);
    const dash = (from, gap, dir, ms) => {
      pose(man, { x: from, sx: dir }); glass.forEach(g => pose(g, { x: from - dir * gap, sx: dir }));
      both({ x: from - dir * gap + dir * (470 + gap) }, ms, EASE.line);
      return glide(man, { x: from + dir * (470 + gap) }, ms, EASE.line);
    };
    sleep(250).then(() => say(svg, 'Can’t catch me!', 200, 360, { size: 38, ms: 1100, r: -4 }));
    await dash(-60, 190, 1, 1700);
    sleep(200).then(() => say(svg, 'Nyah nyah!', 200, 340, { size: 38, ms: 900, r: 5 }));
    await dash(460, 130, -1, 1500);

    // Pride comes before a candy cane
    pose(svg.get('cane'), { x: 205 }); pose(man, { x: -60, sx: 1 }); glass.forEach(g => pose(g, { x: -190, sx: 1 }));
    both({ x: 40 }, 800, EASE.line);
    await glide(man, { x: 172 }, 800, EASE.line);
    running(); clearInterval(pitter);
    talk(man, true);
    sound.boing();
    say(svg, 'Whoops!', 250, 400, { size: 34, ms: 600, r: 8 });
    glide(svg.get('cane'), { x: 620, r: 500 }, 900, EASE.out, 120).then(() => show(svg.get('cane'), false));
    glass.forEach(g => pose(g, { r: 0 }));
    both({ x: 200, y: 590, s: 1.9 }, 900);
    await glide(man, { x: 200, y: 310, r: 360, s: 1.15 }, 900, EASE.out, 60);
    // Straight down, upright, deep enough that the milk hides every bit of him
    pose(man, { r: 0 });
    sound.fall();
    await glide(man, { y: 550 }, 480, EASE.in);
    sound.splash();
    show(man, false);
    // The milk jumps up in a crown, flings drops out over the rim and spills down the outside of the glass
    const splash = svg.get('splash'), crown = svg.get('crown'), spills = [...splash.querySelectorAll('.spill')];
    const drops = [...splash.querySelectorAll('.drop')].map((el, i) => { const x = rand(-30, 30); return { el, x, vx: (i % 2 ? 1 : -1) * rand(40, 100), vy: -rand(140, 240) }; });
    show(splash);
    tween(1200, t => {
      const sec = t * 1.2;
      crown.setAttribute('transform', `translate(0 -104) scale(${1 + .2 * t} ${Math.sin(Math.min(1, t / .5) * Math.PI)})`);
      drops.forEach(d => {
        const x = d.x + d.vx * sec, y = -104 + d.vy * sec + 300 * sec * sec;
        d.el.setAttribute('cx', x.toFixed(1)); d.el.setAttribute('cy', y.toFixed(1));
        d.el.style.opacity = y > -4 || (sec > .1 && y > -104 && Math.abs(x) < 38) ? 0 : 1;     // gone into the milk, or reached the table
      });
    });
    // Each spill is a short stream that slides over the rim, runs down the outside of the glass and is gone
    tween(2000, t => spills.forEach((p, i) => {
      const k = Math.max(0, Math.min(1, (t - .06 - i * .05) / .8));
      p.style.strokeDashoffset = .4 - 1.4 * EASE.in(k);
      p.style.opacity = 1 - Math.max(0, (k - .7) / .3);
    }));
    say(svg, 'SPLOOSH!', 200, 240, { size: 52, fill: '#ffd65a', ms: 700, r: -5 });
    shake(svg, 7);
    await sleep(1000);
    tone(200, 500, .15, { vol: .12 }); tone(260, 600, .15, { vol: .12, at: .2 });
    talk(man, false);
    show(man); show(svg.get('prize'));
    pose(man, { r: 0, y: 550 });     // still hidden in the milk
    await glide(man, { y: 462, r: 8 }, 700, EASE.back);
    loop(svg, t => pose(man, { y: 462 + 6 * Math.sin(t * 3), r: 8 * Math.cos(t * 2) }));
    await say(svg, 'Worth it.', 200, 250, { size: 30, ms: 800 });
    return handOver(svg.get('mini'));
  },

  // Wassailers, and one very ambitious soprano
  async carol() {
    const pane = x => `<rect x="${x}" y="300" width="66" height="76" fill="#ffd97a" stroke="#fff8e7" stroke-width="7"/><path d="M${x + 33} 300V376M${x} 338H${x + 66}" stroke="#fff8e7" stroke-width="4"/>`;
    const crack = x => `<path d="M${x + 33} 338L${x + 8} 308M${x + 33} 338L${x + 58} 306M${x + 33} 338L${x + 62} 360M${x + 33} 338L${x + 26} 372M${x + 33} 338L${x + 4} 352M${x + 18} 320L${x + 30} 312M${x + 48} 349L${x + 42} 366" stroke="#1c2f6b" stroke-width="3" fill="none"/>`;
    const cast = [['bass', 62, 1.12, '#33518f', '#e11d3f', '#8d5a3a'], ['alto', 152, 1, '#b3122b', '#1f9d55', '#f6c9a4'], ['star1', 246, .78, '#7a3fb0', '#f5c542', '#f6c9a4'], ['tenor', 338, 1.06, '#14603a', '#e11d3f', '#c98a5e']];
    const svg = cartoon(`${ground(540, '#c9d8f5')}
      <rect x="55" y="245" width="290" height="310" fill="#8f3b34"/><path d="M15 250L200 120L385 250Z" fill="#5a2a2a"/><rect x="270" y="130" width="36" height="75" fill="#6e2f2b"/>
      ${pane(82)}${pane(252)}<g class="cracks" style="display:none">${crack(82)}${crack(252)}</g>
      <path d="M172 555V400Q200 372 228 400V555Z" fill="#14603a"/><circle cx="200" cy="432" r="15" fill="none" stroke="#1f9d55" stroke-width="9"/><circle cx="219" cy="482" r="4" fill="#f5c542"/>
      <path class="slab" d="M0 262Q4 238 24 230L188 110Q200 102 212 110L376 230Q396 238 400 262Q380 276 362 258L200 146L38 258Q20 276 0 262Z" fill="#fff"/>
      ${cast.map(([name, , , coat, hat, skin]) => person(name, { coat, hat, skin, arms: 'book' })).join('')}
      <g class="heap"><path d="M-240 60Q-210-70-120-84Q-60-120 0-96Q70-124 130-84Q215-66 240 60Z" fill="#fff"/><path d="M-110-50Q-40-84 30-58M60-40Q100-60 150-30" fill="none" stroke="#d3e0f7" stroke-width="6"/></g>
      ${ground(636)}${miniTag()}`);
    const singers = cast.map(([name, x, s]) => { const el = svg.get(name); pose(el, { x, y: 630, s }); return el; });
    const star = singers[2], heap = svg.get('heap'), tag = svg.get('mini');
    pose(heap, { x: 200, y: 650, sx: 1.4, sy: .01 }); show(heap, false); pose(tag, { x: 200, y: -300 });
    const sway = loop(svg, t => singers.forEach((s, i) => pose(s, { r: 4 * Math.sin(t * 4 + i) })));

    // "We wish you a merry Christmas, we wish you a merry Christmas, we…"
    const notes = [[392, 1], [523, 1], [523, .5], [587, .5], [523, .5], [494, .5], [440, 1], [440, 1], [440, 1], [587, 1], [587, .5], [659, .5], [587, .5], [523, .5], [494, 1], [392, 1], [392, 1]];
    let n = 0;
    for (const [freq, beats] of notes) {
      const ms = beats * 270;
      tone(freq, freq, ms / 1000 * 1.1, { type: 'triangle', vol: .09 }); tone(freq / 2, freq / 2, ms / 1000 * 1.1, { vol: .06 });
      singers.forEach(s => talk(s, true));
      if (n++ % 3 === 0) say(svg, n % 2 ? '♪' : '♫', rand(60, 340), rand(420, 470), { size: 34, fill: '#ffd65a', ms: 450, r: rand(-15, 15) });
      await sleep(ms * .7);
      singers.forEach(s => talk(s, false));
      await sleep(ms * .3);
    }

    // "…WIIIIISH": everyone starts the word, and only one of them finishes it
    singers.forEach(s => talk(s, true));
    tone(659, 659, .3, { type: 'triangle', vol: .09 }); tone(329.6, 329.6, .3, { vol: .06 });
    tone(659, 2300, 1.9, { type: 'sawtooth', vol: .06 }); tone(664, 2340, 1.9, { type: 'triangle', vol: .08 });
    await sleep(270);
    sway();
    singers.forEach((s, i) => { if (s !== star) { talk(s, false); glide(s, { r: i < 2 ? -13 : 13, x: s.pose.x + (i < 2 ? -8 : 10) }, 400); } });
    const belt = loop(svg, t => pose(star, { s: .78 + .28 * Math.min(1, t) + .02 * Math.sin(t * 60), r: 3 * Math.sin(t * 50) }));
    say(svg, 'LAAAAAAA!', 200, 445, { size: 56, fill: '#ffd65a', ms: 1500, r: -5 });
    shake(svg, 5, 1800);
    await sleep(900);
    show(svg.get('cracks')); sound.glass();
    await sleep(900);
    belt(); talk(star, false);
    await glide(star, { s: .8, r: 0 }, 150);
    await sleep(350);
    say(svg, '*creeeak*', 200, 90, { size: 26, ms: 700 });
    tone(210, 130, .7, { type: 'sawtooth', vol: .05 });
    await glide(svg.get('slab'), { y: 26 }, 750);
    singers.forEach(s => talk(s, true));
    sound.fall();
    await glide(svg.get('slab'), { y: 400 }, 420, EASE.in);
    sound.whump();
    show(svg.get('slab'), false); show(heap);
    puff(svg, 200, 570, '#ffffff', 1.5);
    shake(svg, 12);
    say(svg, 'FWUMP!', 200, 390, { size: 60, fill: '#ffd65a', ms: 600, r: 4 });
    await glide(heap, { sy: 1 }, 160, EASE.out);
    await sleep(900);
    await Promise.all([
      tween(1500, t => pose(tag, { x: 200 + 60 * Math.sin(t * 9) * (1 - t), y: 60 + 455 * t, r: 35 * Math.cos(t * 9) * (1 - t), s: 1.3 })),
      sleep(250).then(() => say(svg, '♪ …la?', 120, 490, { size: 26, ms: 900 }))
    ]);
    return handOver(tag);
  },

  // The oldest Christmas rivalry there is
  async cat() {
    snow.level = 0;
    const svg = cartoon(`${room('#3f4f7d', '#465788')}
      <rect x="34" y="150" width="120" height="140" rx="6" fill="#14224f" stroke="#e9dcc3" stroke-width="10"/><path d="M94 150V290M34 220H154" stroke="#e9dcc3" stroke-width="5"/><circle cx="125" cy="182" r="13" fill="#f8edc0"/>
      <ellipse cx="200" cy="640" rx="250" ry="34" fill="#8f2b3b"/><ellipse cx="200" cy="640" rx="222" ry="26" fill="none" stroke="#f5c542" stroke-width="3"/>
      <g class="fir">${firTree}</g>
      <g class="rolling" style="display:none">${BAUBLES.slice(0, 5).map(b => `<g class="roller"><circle r="${b[2]}" fill="${b[3]}"/><circle cx="-4" cy="-4" r="3" fill="#fff"/></g>`).join('')}</g>
      <g class="kitty"><g class="tail"><path d="M0 0Q-34-6-34-40Q-34-58-20-60" fill="none" stroke="#e58a2f" stroke-width="12"/></g>
        <g class="pawA"><path d="M-26-24V-4M34-26V-4" stroke="#c97220" stroke-width="12"/></g><g class="pawB"><path d="M-12-24V-4M22-26V-4" stroke="#e58a2f" stroke-width="12"/></g>
        <g class="rump"><ellipse cx="-14" cy="-38" rx="30" ry="24" fill="#e58a2f"/></g><ellipse cx="6" cy="-40" rx="38" ry="20" fill="#e58a2f"/><path d="M-8-59V-46M6-60V-46M20-58V-46" stroke="#b9621a" stroke-width="5"/>
        <path d="M24-84L26-108L42-94ZM52-94L68-106L68-82Z" fill="#e58a2f"/><circle cx="46" cy="-74" r="24" fill="#e58a2f"/><ellipse cx="52" cy="-64" rx="12" ry="9" fill="#fff8e7"/><path d="M49-69H56L52-65Z" fill="#e8745f"/><path d="M62-64L80-68M62-60L80-58M42-64L28-68M42-60L28-58" stroke="#fff" stroke-width="1.500"/>
        <g fill="#d9f27a"><circle cx="39" cy="-79" r="7"/><circle cx="58" cy="-79" r="7"/></g><g class="slits"><ellipse cx="40" cy="-79" rx="2" ry="6"/><ellipse cx="59" cy="-79" rx="2" ry="6"/></g>
        <g class="collar" style="display:none"><path d="M28-56Q42-44 58-52" fill="none" stroke="#e11d3f" stroke-width="6"/><g transform="translate(42 -22) scale(.85)">${miniTag()}</g></g></g>`);
    const cat = svg.get('kitty'), tree = svg.get('fir'), slits = svg.querySelectorAll('.slits ellipse');
    pose(tree, { x: 285, y: 612 }); pose(cat, { x: 78, y: 640, s: 1.15 }); pose(svg.get('tail'), { x: -40, y: -42 });
    loop(svg, t => pose(svg.get('tail'), { r: 18 * Math.sin(t * 5) }));
    const pupils = size => slits.forEach(s => s.setAttribute('rx', size));
    await sleep(900);
    await say(svg, '…', 130, 490, { size: 50, ms: 450 });
    pupils(6);
    tone(300, 340, .5, { vol: .06 });
    await glide(cat, { sy: .95, y: 644 }, 300);
    say(svg, '*wiggle wiggle*', 135, 500, { size: 25, ms: 900 });
    await tween(1200, t => { pose(svg.get('rump'), { x: 5 * Math.sin(t * 50), r: 6 * Math.sin(t * 50) }); pose(cat, { r: 2 * Math.sin(t * 50) }); });
    await sleep(250);
    sound.boing();
    await glide(cat, { x: 215, y: 405, r: -35, sy: 1.15 }, 420, EASE.line, 60);
    shake(svg, 5, 250);
    sound.clunk();

    // It sways. It considers its options. It chooses violence.
    const ride = r => {
      const a = r / 57.3, dx = -66, dy = -200;
      pose(tree, { r });
      pose(cat, { x: 285 + dx * Math.cos(a) - dy * Math.sin(a), y: 612 + dx * Math.sin(a) + dy * Math.cos(a), r: r - 35 });
    };
    say(svg, 'mrrow?', 150, 250, { size: 30, ms: 800 });
    tone(160, 120, 1.2, { type: 'sawtooth', vol: .04 });
    await tween(1700, t => ride(13 * Math.sin(t * 15.700) * (.4 + t * .6)));
    await glide(cat, {}, 1);
    sound.fall();
    await tween(750, t => ride(-86 * EASE.in(t)));
    show(cat, false);
    sound.whump(); sound.glass();
    puff(svg, 110, 590, '#cfe8d6', 1.5);
    shake(svg, 14, 600);
    say(svg, 'CRASH!', 200, 330, { size: 66, fill: '#ffd65a', ms: 700, r: -6 });
    show(svg.get('rolling'));
    svg.querySelectorAll('.roller').forEach((ball, i) => {
      pose(ball, { x: 120, y: 560 });
      glide(ball, { x: [40, 100, 250, 320, 365][i], y: [668, 684, 676, 664, 682][i], r: 500 }, 900 + i * 120, EASE.out, 90);
    });
    await sleep(1500);

    // No regrets
    pupils(2); show(cat); show(svg.get('collar'));
    pose(svg.get('rump'), { x: 0, r: 0 });
    pose(cat, { x: 480, y: 660, r: 0, sx: -1.4, sy: 1.4 });
    const walking = loop(svg, t => { pose(svg.get('pawA'), { x: 5 * Math.sin(t * 9) }); pose(svg.get('pawB'), { x: -5 * Math.sin(t * 9) }); });
    await glide(cat, { x: 235 }, 1700, EASE.out);
    walking();
    sound.meow();
    await say(svg, 'meow.', 170, 480, { size: 34, ms: 800 });
    return handOver(svg.get('mini'));
  },

  // Too many cookies, one narrow chimney
  async chimney() {
    snow.level = 0;
    const bricks = [];
    for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) bricks.push(`M${88 + x * 40 - (y % 2) * 20} ${286 + y * 31}v31`);
    const boot = (x, flip) => `<g transform="translate(${x} 0) scale(${flip} 1)"><path d="M0-190V-40" stroke="#d3172f" stroke-width="40"/><path d="M-21-46H21" stroke="#fff" stroke-width="17"/><path d="M-19-36H19V-4Q44-2 42 16H-19Z" fill="#2b1a17"/></g>`;
    const svg = cartoon(`<defs><clipPath id="hearth"><path d="M128 350Q200 320 272 350V572H128Z"/></clipPath></defs>${room('#7a3b3b', '#823f3f')}
      <rect x="68" y="286" width="264" height="286" fill="#a5483a"/><path d="M68 317H332M68 348H332M68 379H332M68 410H332M68 441H332M68 472H332M68 503H332M68 534H332${bricks.join('')}" stroke="#8a382c" stroke-width="3"/>
      <rect x="48" y="256" width="304" height="32" rx="5" fill="#8a5a2c"/><path d="M90 288V322Q90 350 64 346Q54 340 62 330Q70 326 70 310V288ZM352 288V322Q352 350 326 346Q316 340 324 330Q332 326 332 310V288Z" fill="#1f9d55"/><path d="M68 291H92M330 291H354" stroke="#fff" stroke-width="10"/>
      <g fill="#fff8e7"><rect x="120" y="222" width="13" height="34"/><rect x="268" y="222" width="13" height="34"/></g><g fill="#ffd65a"><ellipse cx="126" cy="212" rx="5" ry="9"/><ellipse cx="274" cy="212" rx="5" ry="9"/></g>
      <path d="M128 350Q200 320 272 350V572H128Z" fill="#70493a"/><g clip-path="url(#hearth)"><g class="stuckLegs">${boot(172, -1)}${boot(228, 1)}</g></g>
      <path class="ropes" fill="none" stroke="#e9cf9f" stroke-width="6"/>
      ${person('elfA', { coat: '#1f9d55', hat: '#e11d3f', elf: true, arms: 'up' })}${person('elfB', { coat: '#e11d3f', hat: '#1f9d55', skin: '#8d5a3a', elf: true, arms: 'up' })}
      <g class="sooty">${santaBust}<g fill="#1c1414" opacity=".62"><circle cx="-38" cy="-60" r="26"/><circle cx="46" cy="-30" r="30"/><circle cx="22" cy="-92" r="17"/><circle cx="-30" cy="-170" r="15"/><circle cx="36" cy="-200" r="19"/><circle cx="-36" cy="-112" r="13"/><circle cx="36" cy="-128" r="10"/></g>
        <path d="M-40 10L-74 34M40 10L74 34" stroke="#d3172f" stroke-width="42"/><g fill="#2b1a17"><ellipse cx="-84" cy="32" rx="31" ry="41"/><ellipse cx="84" cy="32" rx="31" ry="41"/></g><g fill="#4a3430"><ellipse cx="-84" cy="32" rx="20" ry="29"/><ellipse cx="84" cy="32" rx="20" ry="29"/></g><g transform="translate(84 26) rotate(14) scale(1.150)">${miniTag()}</g></g>`);
    const legs = svg.get('stuckLegs'), a = svg.get('elfA'), b = svg.get('elfB'), santa = svg.get('sooty'), ropes = svg.get('ropes');
    pose(legs, { y: 455 }); pose(a, { x: 62, y: 640, s: 1.1 }); pose(b, { x: 338, y: 640, s: 1.1 }); pose(santa, { x: 200, y: 590, s: .9 }); show(santa, false);
    const kick = loop(svg, t => Array.from(legs.children).forEach((leg, i) =>
      leg.setAttribute('transform', `translate(${i ? 228 : 172} 0) rotate(${11 * Math.sin(t * 13 + i * 2.500)}) scale(${i ? 1 : -1} 1)`)));
    const pulling = loop(svg, () => ropes.setAttribute('d', [[a, 166, 37], [b, 234, -37]].map(([elf, x, hand]) => {
      const r = elf.pose.r / 57.3;
      return `M${x} ${legs.pose.y - 8}L${elf.pose.x + 1.100 * (hand * Math.cos(r) + 96 * Math.sin(r))} ${elf.pose.y - 1.100 * (96 * Math.cos(r) - hand * Math.sin(r))}`;
    }).join('')));
    say(svg, 'Mmmph! Hmmph!', 200, 180, { size: 28, ms: 1100 });
    tone(170, 140, .3, { type: 'sawtooth', vol: .05 }); tone(190, 130, .4, { type: 'sawtooth', vol: .05, at: .4 });
    await sleep(1400);
    for (const [i, word] of ['Heave…', 'HO!', 'Heave…', 'HOOO!'].entries()) {
      const hard = i % 2, last = i === 3;
      say(svg, word, 200, 180, { size: hard ? 50 : 32, fill: hard ? '#ffd65a' : '#fff', ms: 480 });
      if (hard) tone(120, 240, .4, { type: 'triangle', vol: .14 });
      glide(a, { r: hard ? -22 : 4, x: hard ? 52 : 66 }, 380, EASE.out); glide(b, { r: hard ? 22 : -4, x: hard ? 348 : 334 }, 380, EASE.out);
      await glide(legs, { y: hard ? (last ? 530 : 500) : 455 }, 420, hard ? EASE.out : EASE.back);
      await sleep(last ? 150 : 260);
    }
    kick(); pulling();
    show(legs, false); show(ropes, false);
    sound.pop(); sound.whump();
    puff(svg, 200, 480, '#231a1a', 2.2);
    puff(svg, 200, 500, '#4a3d3d', 1.6);
    shake(svg, 12, 600);
    say(svg, 'POP!', 200, 220, { size: 84, fill: '#ffd65a', ms: 700, r: -6 });
    glide(a, { x: -110, y: 560, r: -400 }, 900, EASE.line, 170); glide(b, { x: 510, y: 560, r: 400 }, 900, EASE.line, 170);
    show(santa);
    pose(santa, { s: .5 });
    await glide(santa, { s: .9 }, 400, EASE.back);
    const looking = svg.get('looking');
    await sleep(500);
    for (let i = 0; i < 2; i++) { show(looking, false); await sleep(110); show(looking); await sleep(240); }
    noise(.25, { pitch: 1200, vol: .3 });
    puff(svg, 200, 490, '#4a3d3d', .5);
    await say(svg, '*cough* …ho ho ho', 200, 300, { size: 28, ms: 900 });
    return handOver(svg.get('mini'));
  },

  // Dad versus the lights. The power grid loses.
  async lights() {
    const colors = ['#ff304f', '#ffd65a', '#39d98a', '#4aa8ff', '#ff9ff3'];
    const houses = [[-190, 130], [-50, 105], [62, 140], [208, 110], [326, 135], [466, 120]].map(([x, h], i) => `<g><rect x="${x}" y="${520 - h}" width="105" height="${h + 20}" fill="${['#54406b', '#6b3b46', '#3d5570'][i % 3]}"/><path d="M${x - 10} ${522 - h}L${x + 52} ${470 - h}L${x + 115} ${522 - h}Z" fill="#eef3fd"/>
      <g class="power"><rect x="${x + 16}" y="${540 - h}" width="26" height="28" fill="#ffd97a"/><rect x="${x + 62}" y="${540 - h}" width="26" height="28" fill="#ffd97a"/>${colors.map((c, j) => `<circle cx="${x + 2 + j * 25}" cy="${526 - h}" r="5" fill="${c}"/>`).join('')}</g></g>`).join('');
    const strands = Array.from({ length: 11 }, (_, i) => `<ellipse rx="${48 + i * 37 % 30}" ry="${22 + i * 23 % 45}" transform="rotate(${i * 33})" fill="none" stroke="#0f5132" stroke-width="4"/>`).join('');
    const bulbs = Array.from({ length: 26 }, (_, i) => { const a = i * 2.400, d = 14 + i * 2.500; return `<circle cx="${Math.cos(a) * d}" cy="${Math.sin(a) * d}" r="6.500" fill="${colors[i % 5]}"/>`; }).join('');
    const svg = cartoon(`${houses}${ground(535)}
      <path d="M352 606V536" stroke="#8a5a2c" stroke-width="9"/><rect x="332" y="500" width="40" height="44" rx="6" fill="#dfe3ee" stroke="#8a93a8" stroke-width="3"/><path d="M345 514V522M358 514V522" stroke="#33415c" stroke-width="4"/>
      <g class="dad">${theDad('up')}</g>
      <path class="cord" fill="none" stroke="#0f5132" stroke-width="5"/><g class="knot">${strands}<circle class="halo2" r="125" fill="#ffe89a" opacity="0"/><g class="twinkle" opacity=".55">${bulbs}</g></g>
      <g class="plug"><rect x="-13" y="-9" width="22" height="18" rx="4" fill="#2b1a17"/><path d="M9-4H19M9 4H19" stroke="#c9ced9" stroke-width="3"/></g>
      <rect class="night" x="-2000" y="-1500" width="4400" height="4000" fill="#03040c" opacity="0"/>
      <g class="blinkers" fill="#fff" style="display:none"><circle cx="-7" cy="-97" r="4.500"/><circle cx="7" cy="-97" r="4.500"/><circle cx="-7" cy="-97" r="1.600" fill="#000"/><circle cx="7" cy="-97" r="1.600" fill="#000"/></g>
      <g class="neon" style="display:none" fill="none"><g stroke="#ff3d9a" opacity=".3" stroke-width="20"><path d="M-70-50L0-105L70-50V105H-70Z"/></g><path d="M-70-50L0-105L70-50V105H-70Z" stroke="#ff8cc6" stroke-width="7"/><circle cy="-62" r="10" stroke="#ffe066" stroke-width="5"/>
        <g text-anchor="middle" font-weight="bold" font-size="38" fill="#8ff5ff" stroke="#1fb6d9" stroke-width="1.500"><text y="10">FOR</text><text y="58">YOU</text></g></g>`);
    const dad = svg.get('dad'), knot = svg.get('knot'), plug = svg.get('plug'), night = svg.get('night'), twinkle = svg.get('twinkle'), neon = svg.get('neon');
    pose(dad, { x: 116, y: 630, s: 1.6 }); pose(knot, { x: 205, y: 545 }); pose(plug, { x: 285, y: 618 }); pose(neon, { x: 200, y: 260 });
    loop(svg, () => svg.get('cord').setAttribute('d', `M${knot.pose.x + 40} ${knot.pose.y + 40}Q${(knot.pose.x + plug.pose.x) / 2 + 20} ${Math.max(knot.pose.y, plug.pose.y) + 70} ${plug.pose.x - 12} ${plug.pose.y}`));
    const wrestle = loop(svg, t => {
      pose(knot, { x: 190 + 28 * Math.sin(t * 9), y: 535 + 18 * Math.sin(t * 13), r: 50 * Math.sin(t * 6) });
      pose(dad, { r: 11 * Math.sin(t * 9 + 1), x: 112 + 12 * Math.sin(t * 9) });
    });
    talk(dad, true);
    for (const [words, x, r] of [['Grrr!', 130, -8], ['Who packed these?!', 200, 4], ['Almost…', 260, -5]]) {
      noise(.2, { pitch: 1500, vol: .15 });
      say(svg, words, x, 330, { size: 31, ms: 650, r });
      await sleep(950);
    }
    wrestle();
    talk(dad, false);
    glide(dad, { x: 100, r: 0 }, 250); await glide(knot, { x: 225, y: 548, r: 10 }, 250);
    await say(svg, 'Good enough!', 160, 340, { size: 33, ms: 650 });
    await glide(plug, { x: 322, y: 518 }, 500);
    sound.click();
    await glide(plug, { x: 330 }, 80);

    // For one glorious moment, it works
    twinkle.setAttribute('opacity', 1); svg.get('halo2').setAttribute('opacity', .5);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .3, { at: i * .07 }));
    say(svg, 'Ta-daaa!', 200, 330, { size: 46, fill: '#ffd65a', ms: 650 });
    await sleep(900);
    sound.zap();
    fire({ particleCount: 60, spread: 360, startVelocity: 26, ticks: 60, scalar: .7, colors: ['#ffffff', '#ffe066', '#8ff5ff'], origin: spot(svg, 350, 518) });
    say(svg, 'BZZZT!', 285, 440, { size: 46, fill: '#8ff5ff', ms: 450, r: 7 });
    shake(svg, 8, 400);
    await sleep(500);
    twinkle.setAttribute('opacity', .25); svg.get('halo2').setAttribute('opacity', 0);
    for (const house of svg.querySelectorAll('.power')) { show(house, false); sound.clunk(); await sleep(130); }
    snow.level = 0;
    tone(300, 40, .8, { type: 'triangle' });
    await tween(350, t => night.setAttribute('opacity', .95 * t));
    await sleep(600);
    const eyes = svg.get('blinkers');
    pose(eyes, dad.pose);       // drawn in Dad's own space, so they always line up with his face
    for (let i = 0; i < 3; i++) { show(eyes); await sleep(260); show(eyes, i === 2); await sleep(110); }
    await say(svg, '…oops.', 110, 410, { size: 28, ms: 800 });
    for (const ms of [70, 130, 50, 200, 60]) { show(neon); tone(120, 118, .06, { type: 'sawtooth', vol: .06 }); await sleep(ms); show(neon, false); await sleep(90); }
    show(neon);
    tone(120, 120, .9, { type: 'sawtooth', vol: .04 });
    await sleep(1000);
    return handOver(neon);
  },

  // Yippee Ki…ristmas! Somebody crawls up the air duct with a lit lighter to deliver a present, deadpan and sarcastic
  async duct() {
    snow.level = 0;
    // A low, wide duct in one-point perspective, seen from inside it near the ceiling. The world is in
    // duct units (W wide, H high, z = distance from us); P() turns a point into screen coordinates.
    const F = 400, VY = 190, CY = 265, W = 600, H = 300, ZF = 4000, A = .67, X0 = 18, HY = 69;     // HY: his chin rests on the floor
    const P = (x, y, z) => [200 + x * F / z, VY + (CY - y) * F / z];
    const f1 = n => n.toFixed(1);
    const box = z => { const [l, t] = P(-W / 2, H, z), [r, b] = P(W / 2, 0, z); return [l, t, r, b]; };
    const [fl, ft, fr, fb] = box(ZF), [nl, nt, nr, nb] = box(5);
    const seams = [520, 720, 980, 1320, 1800, 2450, 3200].map(z => { const [l, t, r, b] = box(z); return `M${f1(l)} ${f1(t)}H${f1(r)}V${f1(b)}H${f1(l)}Z`; }).join('');
    const rivets = [520, 720, 980, 1320].map(z => {
      const size = 5 * F / z;
      return [-225, -75, 75, 225].map(x => [P(x, H - 8, z + 20), P(x, 8, z + 20)]).concat([90, 180].map(y => [P(-W / 2 + 8, y, z + 20), P(W / 2 - 8, y, z + 20)]))
        .flat().map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(size)}"/>`).join('');
    }).join('');
    const grate = [1, 2, 3].map(i => `M${f1(fl)} ${f1(ft + (fb - ft) * i / 4)}H${f1(fr)}`).join('') + [1, 2, 3, 4, 5].map(i => `M${f1(fl + (fr - fl) * i / 6)} ${f1(ft)}V${f1(fb)}`).join('');
    const svg = cartoon(`<defs>
        <linearGradient id="dctFloor" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(fb)}" x2="0" y2="760"><stop stop-color="#c9d8e6"/><stop offset="1" stop-color="#7f90a4"/></linearGradient>
        <linearGradient id="dctTop" gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="${f1(ft)}"><stop stop-color="#2f3b4a"/><stop offset="1" stop-color="#9fb2c6"/></linearGradient>
        <linearGradient id="dctSide" gradientUnits="userSpaceOnUse" x1="-60" y1="0" x2="${f1(fl)}" y2="0"><stop stop-color="#4b5c70"/><stop offset="1" stop-color="#b5c6d6"/></linearGradient>
        <linearGradient id="dctSideR" gradientUnits="userSpaceOnUse" x1="460" y1="0" x2="${f1(fr)}" y2="0"><stop stop-color="#4b5c70"/><stop offset="1" stop-color="#b5c6d6"/></linearGradient>
        <radialGradient id="dctGlow"><stop stop-color="#f4fbff"/><stop offset=".35" stop-color="#cfe6ff" stop-opacity=".7"/><stop offset="1" stop-color="#cfe6ff" stop-opacity="0"/></radialGradient>
        <radialGradient id="dctFire"><stop stop-color="#ffd27a" stop-opacity=".75"/><stop offset=".45" stop-color="#ff9a3c" stop-opacity=".28"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
        <linearGradient id="dctChrome" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#8d949e"/><stop offset=".35" stop-color="#f1f4f7"/><stop offset=".6" stop-color="#b9c0c9"/><stop offset="1" stop-color="#7d848e"/></linearGradient>
        <pattern id="dctPlaidB" href="#dctPlaid"/><pattern id="dctPlaid" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#b3262e"/><path d="M0 11H44M0 33H44" stroke="#1f5a2e" stroke-width="10" opacity=".75"/><path d="M11 0V44M33 0V44" stroke="#1f5a2e" stroke-width="10" opacity=".6"/><path d="M0 22H44M22 0V44" stroke="#2b1a17" stroke-width="2" opacity=".5"/></pattern></defs>
      <path d="M${f1(nl)} ${f1(nt)}H${f1(nr)}L${f1(fr)} ${f1(ft)}H${f1(fl)}Z" fill="url(#dctTop)"/><path d="M${f1(nl)} ${f1(nb)}H${f1(nr)}L${f1(fr)} ${f1(fb)}H${f1(fl)}Z" fill="url(#dctFloor)"/>
      <path d="M${f1(nl)} ${f1(nt)}L${f1(fl)} ${f1(ft)}V${f1(fb)}L${f1(nl)} ${f1(nb)}Z" fill="url(#dctSide)"/><path d="M${f1(nr)} ${f1(nt)}L${f1(fr)} ${f1(ft)}V${f1(fb)}L${f1(nr)} ${f1(nb)}Z" fill="url(#dctSideR)"/>
      <path d="M${f1(nl)} ${f1(nt)}L${f1(fl)} ${f1(ft)}M${f1(nr)} ${f1(nt)}L${f1(fr)} ${f1(ft)}M${f1(nl)} ${f1(nb)}L${f1(fl)} ${f1(fb)}M${f1(nr)} ${f1(nb)}L${f1(fr)} ${f1(fb)}" stroke="#33404e" stroke-width="3"/>
      <path d="${seams}" fill="none" stroke="#5f7084" stroke-width="3"/><g fill="#55657a">${rivets}</g>
      <rect x="${f1(fl)}" y="${f1(ft)}" width="${f1(fr - fl)}" height="${f1(fb - ft)}" fill="#eef7ff"/><path d="${grate}" stroke="#9fb2c6" stroke-width="2"/>
      <ellipse cx="200" cy="${f1((ft + fb) / 2)}" rx="150" ry="90" fill="url(#dctGlow)" opacity=".8"/>
      <g class="body"></g>
      <g class="hero">
        <g class="uarmL"><path d="M0 0L28-165" stroke="url(#dctPlaid)" stroke-width="64"/></g><g class="uarmR"><path d="M0 0L-28-165" stroke="url(#dctPlaid)" stroke-width="64"/></g>
        <path class="cordBack" d="M-190-92Q-170-168-90-160Q-20-152 0-150Q60-150 110-166Q178-176 192-96" fill="none" stroke="#1d3a22" stroke-width="5"/>
        <rect x="-38" y="-210" width="76" height="70" fill="#d99c72"/><path d="M-52-150Q0-128 52-150L56-130Q0-108-56-130Z" fill="#8f1d24" stroke="#6e151b" stroke-width="5"/>
        <g class="head" transform="rotate(-30 0 -150)">
        <circle cx="-92" cy="-210" r="22" fill="#eab48a"/><circle cx="92" cy="-210" r="22" fill="#eab48a"/><circle cx="-92" cy="-210" r="11" fill="#d99c72"/><circle cx="92" cy="-210" r="11" fill="#d99c72"/>
        <ellipse cy="-215" rx="92" ry="105" fill="#eab48a"/>
        <ellipse cy="-150" rx="74" ry="46" fill="#5a3a2a" opacity=".2"/><ellipse cx="-50" cy="-168" rx="20" ry="10" fill="#4a4f57" opacity=".35"/><ellipse cx="56" cy="-282" rx="16" ry="7" fill="#4a4f57" opacity=".3"/>
        <path d="M-96-236Q-104-290-70-312L-78-336-44-318-36-350-8-322 10-356 26-320 52-346 58-314 88-330 80-300Q104-270 96-236Q88-276 60-290Q0-300-60-290Q-88-276-96-236Z" fill="#6b4226"/>
        <g class="hat"><path d="M-100-286Q-92-380 10-392Q104-398 150-338Q170-306 178-270Q150-318 104-318L100-296Z" fill="#d3172f"/><path d="M-110-300Q0-330 112-300L108-270Q0-298-104-270Z" fill="#fff" stroke="#e8e0d0" stroke-width="3"/><circle cx="180" cy="-262" r="21" fill="#fff"/></g>
        <path class="browL" d="M-72-262L-18-252" stroke="#4a2c18" stroke-width="10"/><path class="browR" d="M20-254L74-270" stroke="#4a2c18" stroke-width="10"/>
        <g class="eyes"><ellipse cx="-42" cy="-228" rx="19" ry="15" fill="#fff"/><ellipse cx="42" cy="-228" rx="19" ry="15" fill="#fff"/><g class="look"><g fill="#4d7aa0"><circle cx="-40" cy="-227" r="9"/><circle class="irisR" cx="40" cy="-227" r="9"/></g><g fill="#1c1410"><circle cx="-40" cy="-227" r="4.500"/><circle class="pupilR" cx="40" cy="-227" r="4.500"/></g><circle cx="-37" cy="-231" r="2.500" fill="#fff"/><circle class="glintR" cx="43" cy="-231" r="2.500" fill="#fff"/></g></g>
        <g class="lids" style="display:none"><path d="M-62-225A20 17 0 0 1-22-225Q-42-220-62-225Z" fill="#eab48a"/><path d="M-63-225Q-42-219-21-225" fill="none" stroke="#3a2414" stroke-width="4"/><g class="lidR"><path d="M22-225A20 17 0 0 1 62-225Q42-220 22-225Z" fill="#eab48a"/><path d="M21-225Q42-219 63-225" fill="none" stroke="#3a2414" stroke-width="4"/></g></g>
        <path class="wink" style="display:none" d="M22-226Q42-238 62-226" fill="none" stroke="#3a2414" stroke-width="5"/>
        <path class="squint" style="display:none" d="M-60-236L-28-228L-60-220M60-236L28-228L60-220" fill="none" stroke="#3a2414" stroke-width="5"/>
        <path d="M0-214Q-14-180-4-170Q8-164 18-176" fill="none" stroke="#c4835a" stroke-width="5"/>
        <path class="grin" d="M-42-140Q0-118 46-152" fill="none" stroke="#5a2a1a" stroke-width="6"/>
        <g class="yell" style="display:none"><path d="M-50-152Q0-90 52-152Z" fill="#5a1a1a"/><path d="M-46-150H48L42-138H-40Z" fill="#fff"/></g>
        <path class="smirk" style="display:none" d="M-40-146Q-6-136 22-144Q40-150 50-166" fill="none" stroke="#5a2a1a" stroke-width="6"/>
        <path class="mutter" style="display:none" d="M-34-148Q2-118 46-160Q14-142-34-148Z" fill="#5a1a1a" stroke="#5a2a1a" stroke-width="4"/>
        </g>
        <!-- Propped up on his elbows: each arm's origin is its elbow, resting on the duct floor -->
        <!-- Lying on his front: forearms flat on the floor, elbows out, hands in front of his chin -->
        <g class="armL"><path d="M0 0L42 42" stroke="url(#dctPlaid)" stroke-width="58"/><path d="M34 60L60 34" stroke="#7d1a20" stroke-width="12"/>
          <path d="M50 50L80 70" stroke="#eab48a" stroke-width="40"/><circle cx="88" cy="75" r="26" fill="#eab48a"/>
          <path class="cordFront" d="M-6-40Q-20 20 22 30Q56 40 54 62Q52 84 76 82Q94 82 92 82" fill="none" stroke="#1d3a22" stroke-width="5"/>
          <g class="tagHang">${miniTag()}</g></g>
        <g class="armR"><path d="M0 0L-42 42" stroke="url(#dctPlaid)" stroke-width="58"/><path d="M-34 60L-60 34" stroke="#7d1a20" stroke-width="12"/>
          <path d="M-50 50L-80 70" stroke="#eab48a" stroke-width="40"/>
          <g transform="translate(-18 -48)"><g class="fireGlow"><circle r="95" fill="url(#dctFire)"/></g>
          <g class="lighter"><rect x="-49" y="22" width="15" height="42" rx="4" fill="url(#dctChrome)" stroke="#5d646e" stroke-width="3" transform="rotate(16 -49 64)"/>
            <rect x="-84" y="46" width="26" height="20" rx="2" fill="#dde2e8" stroke="#5d646e" stroke-width="3"/><path d="M-78 52V60M-71 52V60M-64 52V60" stroke="#5d646e" stroke-width="2.500"/>
            <rect x="-90" y="64" width="38" height="56" rx="6" fill="url(#dctChrome)" stroke="#5d646e" stroke-width="3"/><path d="M-90 72H-52" stroke="#5d646e" stroke-width="2"/>
            <g class="flame"><path d="M0 0C-15-5-16-27 0-56C16-27 15-5 0 0Z" fill="#ff9d2e"/><path d="M0 0C-8-3-8-17 0-33C8-17 8-3 0 0Z" fill="#fff1a8"/><ellipse cy="-3" rx="4" ry="5" fill="#4aa8ff" opacity=".75"/></g></g>
          <circle cx="-70" cy="123" r="27" fill="#eab48a"/><path d="M-90 108Q-80 100-66 104" fill="none" stroke="#c4835a" stroke-width="4"/></g></g>
      </g>`);
    const hero = svg.get('hero'), armL = svg.get('armL'), armR = svg.get('armR'), uarmL = svg.get('uarmL'), uarmR = svg.get('uarmR'), tag = svg.get('tagHang');
    const flame = svg.get('flame'), glow = svg.get('fireGlow'), look = svg.get('look'), browL = svg.get('browL');
    let flare = 0, flapping = false;
    // String the bulbs along both runs of wire, hanging down from it
    const colors = ['#ff304f', '#3ddc84', '#ffd65a', '#4aa8ff', '#c77dff'];
    const bulbs = [];
    for (const [cord, n, from] of [[svg.get('cordBack'), 8, .04], [svg.get('cordFront'), 5, .06]]) {
      const length = cord.getTotalLength(), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      for (let i = 0; i < n; i++) {
        const at = cord.getPointAtLength(length * (from + (1 - from * 2) * i / (n - 1))), color = colors[(bulbs.length + i) % colors.length];
        g.innerHTML += `<g transform="translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${(i % 2 ? 18 : -18)})"><rect x="-4" y="-2" width="8" height="8" fill="#1d3a22"/><ellipse class="bulb" cy="13" rx="7" ry="10" fill="${color}" style="filter:drop-shadow(0 0 5px ${color})"/></g>`;
      }
      cord.after(g);
      bulbs.push(...g.querySelectorAll('.bulb'));
    }
    pose(tag, { x: 92, y: 118, r: 8, s: 1.500 });

    // His body lies flat along the duct floor behind his head: boots, legs, seat and sweater, each built
    // from slices across the body at its distance behind his head (dz), drawn far to near.
    // Each slice is the arch of the body's cross-section there: w wide and h high, off the floor.
    const parts = [
      ['#3b2a20', [-1, 1].flatMap(side => Array.from({ length: 7 }, (_, i) => { const dz = 1090 - i * 15; return { dz, x: 165 * side, w: 78, h: 55 + 45 * (dz - 1000) / 90, leg: side }; }))],
      ['#34507a', [-1, 1].flatMap(side => Array.from({ length: 25 }, (_, i) => { const dz = 990 - i * 15; return { dz, x: (60 + (dz - 620) * .28) * side, w: 104 - (dz - 620) * .07, h: 78 - (dz - 620) * .07, leg: side }; }))],
      ['#34507a', Array.from({ length: 10 }, (_, i) => { const dz = 610 - i * 15; return { dz, x: 0, w: 232, h: 96 + 18 * Math.sin(Math.PI * (dz - 470) / 140) }; })],
      ['url(#dctPlaidB)', Array.from({ length: 30 }, (_, i) => { const dz = 470 - i * 15; return { dz, x: 0, w: dz < 90 ? 200 + (dz - 30) * 1.3 : 280 - (dz - 90) * .12, h: dz < 90 ? 110 + (dz - 30) * .4 : 134 - (dz - 90) * .1, chest: 1 }; })]
    ];
    const NS = 'http://www.w3.org/2000/svg', body = svg.get('body'), plaidB = svg.querySelector('#dctPlaidB');
    for (const [fill, slices] of parts) {
      // An outline layer under a fill layer, so each part has one outline round its whole shape
      const under = document.createElementNS(NS, 'g'), over = document.createElementNS(NS, 'g');
      under.setAttribute('fill', '#2b1a17'); under.setAttribute('stroke', '#2b1a17'); under.setAttribute('stroke-width', '5'); over.setAttribute('fill', fill);
      body.append(under, over);
      for (const s of slices) { s.a = under.appendChild(document.createElementNS(NS, 'path')); s.b = over.appendChild(document.createElementNS(NS, 'path')); }
    }
    let zh = 750, sway = 0, kick = [0, 0];
    const drawBody = () => {
      plaidB.setAttribute('patternTransform', `translate(${f1(hero.pose.x)} ${f1(hero.pose.y)}) scale(${(hero.pose.sx).toFixed(3)})`);
      for (const [, slices] of parts) for (const s of slices) {
        const z = zh + s.dz, k = F / z;
        // the shoulders roll as he crawls, and a knee comes up on each pull
        const knee = s.leg ? kick[s.leg < 0 ? 0 : 1] * Math.exp(-Math.pow((s.dz - 820) / 90, 2)) : 0;
        const x = X0 + s.x + sway * (s.chest ? (500 - s.dz) / 500 : s.leg ? -.5 : -.3) + knee * (s.leg || 0) * .4;
        const cx = 200 + x * k, fy = VY + CY * k, rx = s.w / 2 * k, ry = (s.h + knee) * k;
        const dd = `M${f1(cx - rx)} ${f1(fy)}A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(cx + rx)} ${f1(fy)}Z`;
        s.a.setAttribute('d', dd); s.b.setAttribute('d', dd);
      }
    };

    // Elbow over elbow toward us; every pull goes bonk on the sheet metal.
    // He starts part way down the duct and ends so close that his head and shoulders fill it.
    let p = 0, phase = 0, pace = 0, then = 0, bob = 0;
    const near = 290, far = 750;
    const place = () => { zh = 1 / (1 / far + (1 / near - 1 / far) * p); pose(hero, { x: 200 + X0 * F / zh, y: VY + (CY + HY - bob) * F / zh, s: A * F / zh }); };
    const bonk = () => { const v = .3 + .7 * p; tone(150, 70, .14, { type: 'square', vol: .06 * v }); noise(.1, { pitch: 600, vol: .35 * v }); if (Math.random() < .5) sound.bells(); };
    place(); drawBody();
    loop(svg, t => {
      const dt = Math.min(.05, t - then); then = t;
      const before = Math.floor(phase); phase += dt * pace;
      if (pace && Math.floor(phase) !== before) bonk();
      const k = phase * Math.PI, l = Math.max(0, Math.sin(k)), r = Math.max(0, -Math.sin(k)), moving = Math.min(1, pace);
      for (const [arm, side, up] of [[armL, -1, l], [armR, 1, r], [uarmL, -1, l], [uarmR, 1, r]]) pose(arm, { x: 185 * side, y: -125 - 30 * up * moving, r: 8 * side * up * moving });
      sway = 22 * Math.sin(k) * moving; kick = [40 * r * moving, 40 * l * moving]; bob = 8 * Math.abs(Math.sin(k)) * moving;
      if (moving) place();
      pose(hero, { r: 2.500 * Math.sin(k) * moving });
      drawBody();
      // The flame dances and stays upright however the arm tips
      pose(flame, { x: -71, y: 46, sx: 1 + .07 * Math.sin(t * 23) + flare * .3, sy: 1 + .1 * Math.sin(t * 17) + .06 * Math.sin(t * 41) + flare, r: 5 * Math.sin(t * 7) - armR.pose.r });
      pose(glow, { x: -71, y: 22, s: .9 + .08 * Math.sin(t * 19) + flare * .5 });
      if (flapping) { const open = Math.sin(t * 15) > 0; show(svg.get('mutter'), open); show(svg.get('smirk'), !open); }
      bulbs.forEach((b, i) => { if (!b.dataset.dead) b.style.opacity = Math.sin(t * 5 + i * 2.300) > -.3 ? 1 : .35; });
    });
    const crawl = (to, ms) => { pace = 2.600; const from = p; return tween(ms, t => { p = from + (to - from) * t; place(); }).then(() => { pace = 0; bob = 0; place(); }); };

    await sleep(300);
    await crawl(.45, 2200);

    // A bulb catches on a seam and pops. He winces, shrugs, and keeps going.
    const dead = bulbs[bulbs.length - 4];
    dead.dataset.dead = 1; dead.style.opacity = 1; dead.setAttribute('fill', '#6b6f75'); dead.style.filter = 'none';
    sound.pop();
    const spark = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    spark.setAttribute('d', 'M0 13L-16 0M0 13L16 0M0 13V34M0 13L-18 20M0 13L18 20'); spark.setAttribute('stroke', '#ffd65a'); spark.setAttribute('stroke-width', '4');
    dead.after(spark);
    show(svg.get('eyes'), false); show(svg.get('squint'));
    await sleep(250); spark.remove();
    await sleep(350);
    show(svg.get('squint'), false); show(svg.get('eyes'));
    await glide(hero, { y: hero.pose.y - 10 }, 160); await glide(hero, { y: hero.pose.y + 10 }, 200);
    await sleep(250);
    await crawl(1, 2200);
    await sleep(300);

    // Made it. Heavy lids, one brow up and a smirk: he could not sound less impressed.
    show(svg.get('lids')); show(svg.get('grin'), false); show(svg.get('smirk'));
    glide(browL, { y: -12, r: -6 }, 300);
    await sleep(500);
    // A flat, dry drawl. Each note is [starting pitch, ending pitch, seconds]; returns how long it takes in ms.
    const drawl = notes => { let at = 0; for (const [a, b, d] of notes) { voice([a, (a + b) / 2, b], d, { vol: .45, throat: 900, at }); at += d + .05; } return at * 1000; };
    const caption = async (words, y, { size = 25, fill = '#fff', r = 0 } = {}) => {
      const g = draw(svg, `<text text-anchor="middle" font-size="${size}" font-weight="bold" font-style="italic" fill="${fill}" stroke="#2b1a17" stroke-width="${size / 5}" paint-order="stroke">${words}</text>`);
      pose(g, { x: 200, y, r, s: .2 });
      await glide(g, { s: 1 }, 180, EASE.back);
      return g;
    };
    const hush = () => { flapping = false; show(svg.get('mutter'), false); show(svg.get('smirk')); };
    const lines = [];
    flapping = true;
    lines.push(await caption('Come out to the coast,', 70, { r: -3 }));
    await sleep(drawl([[150, 146, .17], [148, 146, .15], [146, 144, .13], [145, 143, .13], [150, 115, .45]]));
    lines.push(await caption('we’ll get together,', 108, { r: -3 }));
    await sleep(drawl([[146, 143, .15], [147, 145, .15], [146, 144, .13], [152, 150, .17], [145, 118, .4]]));
    lines.push(await caption('have a few laughs…', 146, { r: -3 }));
    glide(look, { x: 3, y: -8 }, 350);     // rolls his eyes
    drawl([[142, 140, .18], [140, 138, .13], [148, 146, .2]]);
    voice([150, 205, 175, 105], .9, { vol: .45, throat: 900, at: .6 });
    await sleep(1550);
    hush();
    glide(look, { x: 0, y: 0 }, 300);
    await sleep(500);
    lines.forEach(g => g.remove());

    // "Yippee Ki..." then a flick of the lighter, then the rest of it
    flapping = true;
    const yip = await caption('Yippee Ki…', 92, { size: 34, fill: '#ffd65a', r: -4 });
    await sleep(drawl([[150, 152, .2], [148, 145, .22], [146, 122, .5]]));
    hush();
    await sleep(250);
    sound.click(); noise(.35, { pitch: 1500, vol: .25, at: .05 });
    tween(500, t => { flare = .9 * Math.sin(t * Math.PI); });
    glide(browL, { y: -20, r: -10 }, 200);
    await sleep(650);
    flapping = true;
    const ris = await caption('…ristmas!', 146, { size: 42, fill: '#ffd65a', r: 3 });
    await sleep(drawl([[185, 228, .28], [170, 105, .7]]));
    hush();
    sound.bells();
    await sleep(700);
    yip.remove(); ris.remove();

    // He tugs the tag off the lights, winks, and flicks it to you
    sound.click();
    await glide(tag, { y: 136, r: -6 }, 110); await glide(tag, { y: 118, r: 4 }, 140);
    show(svg.get('eyes').querySelector('.irisR'), false); show(svg.get('eyes').querySelector('.pupilR'), false); show(svg.get('eyes').querySelector('.glintR'), false);
    svg.get('eyes').children[1].style.display = 'none'; show(svg.get('lidR'), false);
    show(svg.get('wink')); pose(svg.get('browR'), { y: 8 });
    await sleep(500);
    sound.twang();
    await glide(tag, { x: 120, y: -100, r: -30, s: 2.400 }, 260, EASE.out);
    return handOver(svg.get('mini'));
  }
});
