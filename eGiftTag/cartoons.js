'use strict';
/* Eight short cartoons, added to the scenes in index.html (which must load first).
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
  return `translate(${x - innerWidth / 2}px, ${y - innerHeight / 2}px) scale(.1) rotate(-25deg)`;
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
const sound = {
  munch: () => noise(.09, { pitch: 2200, vol: .3 }),
  whump: () => { noise(.5, { pitch: 350, vol: .9 }); tone(120, 40, .4, { vol: .3 }); },
  twang: () => { tone(180, 520, .12, { type: 'sawtooth' }); tone(520, 130, .6, { type: 'triangle', vol: .16, at: .12 }); },
  splash: () => noise(.6, { pitch: 2600, vol: .4 }),
  boing: () => tone(180, 620, .3, { type: 'triangle', vol: .15 }),
  fall: () => tone(1100, 180, .85, { vol: .07 }),
  pop: () => { tone(300, 1200, .08, { type: 'square', vol: .08 }); noise(.3, { pitch: 900, vol: .5 }); },
  zap: () => { tone(90, 70, .45, { type: 'sawtooth', vol: .14 }); noise(.4, { pitch: 5000, vol: .2 }); },
  click: () => noise(.03, { pitch: 5000, vol: .4 }),
  clunk: () => tone(150, 60, .18, { type: 'square', vol: .07 }),
  glass: () => [2100, 2800, 3500, 2500].forEach((f, i) => tone(f, f * .9, .25, { vol: .05, at: i * .05 })),
  meow: () => { tone(500, 850, .2, { type: 'triangle' }); tone(850, 420, .4, { type: 'triangle', at: .2 }); }
};

/* ---------- Props and characters, mostly drawn with their feet at 0,0 ---------- */
const miniTag = (name = 'mini') => `<g class="${name}"><path d="M-16-12L0-27L16-12V26H-16Z" fill="#fff8e7" stroke="#b3122b" stroke-width="4"/><circle cy="-13" r="4" fill="#f5c542"/><path d="M-8 3H8M-8 12H8" stroke="#b3122b" stroke-width="3"/></g>`;
const ground = (y, color = '#f4f8ff') => `<path d="M-2000 ${y}H-100Q50 ${y - 18} 200 ${y}T500 ${y}H2400V2500H-2000Z" fill="${color}"/>`;
const room = (wall, stripe) => `<rect x="-2000" y="-1500" width="4400" height="2060" fill="${wall}"/><path d="${Array.from({ length: 45 }, (_, i) => `M${-1980 + i * 100}-1500V550`).join('')}" stroke="${stripe}" stroke-width="22"/>
  <rect x="-2000" y="548" width="4400" height="16" fill="#e9dcc3"/><rect x="-2000" y="564" width="4400" height="2000" fill="#7a4b2a"/><path d="M-2000 610H2400M-2000 670H2400" stroke="#693e21" stroke-width="3"/>`;

function person(name, { coat, hat, skin = '#f6c9a4', arms = 'down', elf = false }) {
  const reach = { down: 'M-19-64L-30-38M19-64L30-38', up: 'M-19-64L-36-94M19-64L36-94', book: 'M-19-62L-13-42M19-62L13-42' }[arms];
  const hands = { down: [30, -36], up: [37, -96], book: [13, -42] }[arms];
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
        <circle cx="-12" cy="-68" r="4.500"/><circle cx="12" cy="-68" r="4.500"/><path d="M-20-80L-6-74M20-80L6-74" stroke="#000" stroke-width="3.500"/><path d="M-9-48Q0-56 9-48" fill="none" stroke="#000" stroke-width="3.500"/></g>`);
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
    await glide(man, { x: 200, y: 310, r: 360, s: 1.25 }, 900, EASE.out, 60);
    sound.fall();
    await glide(man, { y: 575, r: 540 }, 480, EASE.in);
    sound.splash();
    show(man, false);
    fire({ particleCount: 90, spread: 80, startVelocity: 34, ticks: 110, shapes: ['circle'], colors: ['#ffffff', '#f1f6fc', '#dfe9f5'], origin: spot(svg, 200, 390) });
    say(svg, 'SPLOOSH!', 200, 240, { size: 52, fill: '#ffd65a', ms: 700, r: -5 });
    shake(svg, 7);
    await sleep(1000);
    tone(200, 500, .15, { vol: .12 }); tone(260, 600, .15, { vol: .12, at: .2 });
    talk(man, false);
    show(man); show(svg.get('prize'));
    pose(man, { r: 0, y: 590 });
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

    // "We wish you a merry Christmas"
    const notes = [[392, 1], [523, 1], [523, .5], [587, .5], [523, .5], [494, .5], [440, 1], [440, 1], [440, 1], [587, 1], [587, .5], [659, .5], [587, .5], [523, .5], [494, 1]];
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

    // The high note nobody asked for
    sway();
    talk(star, true);
    tone(700, 2300, 1.9, { type: 'sawtooth', vol: .06 }); tone(710, 2340, 1.9, { type: 'triangle', vol: .08 });
    singers.forEach((s, i) => { if (s !== star) glide(s, { r: i < 2 ? -13 : 13, x: s.pose.x + (i < 2 ? -8 : 10) }, 400); });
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
    const balls = [[-58, -232, 15, '#ff304f'], [44, -262, 10, '#4aa8ff'], [10, -205, 10, '#f5c542'], [-70, -118, 11, '#c77dff'], [68, -128, 11, '#ff304f'], [0, -110, 10, '#4aa8ff'], [-8, -305, 8, '#f5c542']];
    const svg = cartoon(`${room('#3f4f7d', '#465788')}
      <rect x="34" y="150" width="120" height="140" rx="6" fill="#14224f" stroke="#e9dcc3" stroke-width="10"/><path d="M94 150V290M34 220H154" stroke="#e9dcc3" stroke-width="5"/><circle cx="125" cy="182" r="13" fill="#f8edc0"/>
      <ellipse cx="200" cy="640" rx="250" ry="34" fill="#8f2b3b"/><ellipse cx="200" cy="640" rx="222" ry="26" fill="none" stroke="#f5c542" stroke-width="3"/>
      <g class="fir"><path d="M-34 0H34L26-26H-26Z" fill="#b3122b"/><path d="M0-20V-70" stroke="#6b3f22" stroke-width="20"/><path d="M0-230L112-58Q0-36-112-58Z" fill="#0f5132"/><path d="M0-310L88-156Q0-136-88-156Z" fill="#14693f"/><path d="M0-378L62-252Q0-234-62-252Z" fill="#1b7f4d"/>
        ${balls.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 4}" fill="#fff"/>`).join('')}<path d="M0-402L7-385L25-384L11-372L16-354L0-364L-16-354L-11-372L-25-384L-7-385Z" fill="#ffd65a"/></g>
      <g class="rolling" style="display:none">${balls.slice(0, 5).map(b => `<g class="roller"><circle r="${b[2]}" fill="${b[3]}"/><circle cx="-4" cy="-4" r="3" fill="#fff"/></g>`).join('')}</g>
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
      <g class="dad">${person('dadBody', { coat: '#b3472b', hat: '#33518f', skin: '#f6c9a4', arms: 'up' })}<path d="M-8-91Q0-96 8-91" stroke="#5a3018" stroke-width="5" fill="none"/></g>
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
  }
});
