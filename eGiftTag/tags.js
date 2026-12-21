'use strict';
/* A gift tag design for each animation. index.html calls dressCard() with the animation's
   name before it plays. Each design has:
     css:  styles for the card, where & stands for the card in that design
     art:  decorations drawn behind the writing (inside .look, which fills the card)
     mini: the small tag drawn in the cartoon, in a 32 x 53 space centered on 0,0
   An animation without a design here ends on the plain red and cream tag. */

const HAND = '"Marker Felt", "Chalkboard SE", "Comic Sans MS", "Segoe Print", casual, cursive';
const CRAYON = '"Chalkboard SE", "Comic Sans MS", "Segoe Print", casual, cursive';
const BOLD = 'Impact, Haettenschweiler, "Arial Narrow Bold", "Roboto Condensed", sans-serif-condensed, "Arial Black", sans-serif';
const TYPED = '"Courier New", Courier, monospace';
const svgUrl = (size, inner) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' ${size}>${inner}</svg>`)}")`;

// Holly in cross-stitch, as a frame: each letter is one stitch, 3 units square
const STITCH = { G: '#2f8a3e', g: '#1f6a2e', D: '#2a5a2a', R: '#c8102e' };
const stitches = (rows, x0, y0, turned) => rows.map((row, r) => [...row].map((ch, c) => ch === '.' ? '' :
  `<rect x='${x0 + 3 * (turned ? r : c) + .3}' y='${y0 + 3 * (turned ? c : r) + .3}' width='2.4' height='2.4' fill='${STITCH[ch]}'/>`).join('')).join('');
const SPRIG = ['..........', '..GG......', '.GGGG..RR.', 'GGgGGG.RR.', 'DDDDDDDDDD', 'GGgGGG....', '.GGGG.....', '..GG......', '..........', '..........'];
const CLUSTER = ['....D.....', '..RRD.....', '.RRRD.GG..', '..RRDGGG..', 'DDDDDDDDDD', '..GGD.....', '.GGGD.....', '..G.D.....', '....D.....', '....D.....'];
const HOLLY = svgUrl("width='90' height='90'", [0, 60].map(x => [0, 60].map(y => stitches(CLUSTER, x, y)).join('')).join('') +
  stitches(SPRIG, 30, 0) + stitches(SPRIG, 30, 60) + stitches(SPRIG, 0, 30, true) + stitches(SPRIG, 60, 30, true));

// The same ragged edge every time, for anything that has been on fire or torn from a pad
const ragged = (top, sides, depth) => {
  const bump = i => (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * depth;
  const across = (y, flip) => Array.from({ length: 17 }, (_, i) => `${flip ? 100 - i * 6.25 : i * 6.25}% ${y(bump(i + (flip ? 40 : 0)))}`);
  const down = (x, flip) => Array.from({ length: 13 }, (_, i) => `${x(bump(i + (flip ? 60 : 20)))} ${flip ? 100 - i * 8.33 : i * 8.33}%`);
  const pts = [...across(d => `${(top ? d : 0).toFixed(1)}px`), ...down(d => `calc(100% - ${(sides ? d : 0).toFixed(1)}px)`),
    ...across(d => `calc(100% - ${(sides ? d : 0).toFixed(1)}px)`, true), ...down(d => `${(sides ? d : 0).toFixed(1)}px`, true)];
  return `polygon(${pts.join(',')})`;
};

// A sagging string of five lights along a curve, from start through bend to end, in a 150 x 150 box.
// The bulbs always hang downward.
const lightString = (cls, [x0, y0], [cx, cy], [x1, y1]) => {
  const colors = ['#ff4060', '#ffd23f', '#3ad1ff', '#5ef08a', '#ff8cc6'];
  const at = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1].map(v => v.toFixed(1));
  return `<svg class="string ${cls}" viewBox="0 0 150 150"><path d="M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}" fill="none" stroke="#1d3a22" stroke-width="2.500"/>${colors.map((c, i) => {
    const [x, y] = at(.14 + i * .18);
    return `<g transform="translate(${x} ${y}) rotate(${i % 2 ? 8 : -8})"><rect x="-3" y="-2" width="6" height="6" fill="#1d3a22"/><circle cy="9" r="6" fill="${c}" style="filter:drop-shadow(0 0 5px ${c})"/></g>`;
  }).join('')}</svg>`;
};

// A line of music for the carol tag: treble clef at the left, notes in the middle and a barline at the right,
// so it fits any width. Notes are [x, y, stem top, hollow], beams are [x, y, width], all in the notes' own space.
const staff = (notes, beams, last) => [
  `${svgUrl("viewBox='0 -18 38 78' width='38' height='78'", "<g fill='none' stroke='#2a2118' stroke-linecap='round'><path stroke-width='2.400' d='M11 63C11 71 23 71 22 62L18 4C17 -7 27 -9 27 1C27 12 10 18 6 31C2 44 10 57 22 57C33 57 37 46 32 38C28 31 15 32 15 43C15 49 20 51 23 49'/><path stroke-width='4.200' d='M24 11C18 17 9 22 6 31C3 41 7 52 15 55'/><path stroke-width='3.600' d='M32 45C32 51 28 56 21 57'/></g><circle cx='11' cy='63' r='3.400' fill='#2a2118'/>")} left center / auto 100% no-repeat`,
  `${svgUrl("viewBox='0 -18 160 78' width='160' height='78'", "<g fill='#2a2118'>" +
    notes.map(([x, y, top, hollow]) => `<ellipse cx='${x}' cy='${y}' rx='6.500' ry='4.800' transform='rotate(-20 ${x} ${y})'${hollow ? " fill='none' stroke='#2a2118' stroke-width='2.200'" : ''}/><rect x='${x + 4.500}' y='${top}' width='2' height='${y - top - 1}'/>`).join('') +
    beams.map(([x, y, w]) => `<rect x='${x}' y='${y}' width='${w}' height='5.500'/>`).join('') + "</g>")} calc(50% + 19px) center / auto 100% no-repeat`,
  `${svgUrl("viewBox='0 -18 14 78' width='14' height='78'", last ? "<path d='M3 8V56' stroke='#2a2118' stroke-width='2'/><path d='M10 8V56' stroke='#2a2118' stroke-width='4.500'/>" : "<path d='M10 8V56' stroke='#2a2118' stroke-width='2'/>")} right center / auto 100% no-repeat`,
  `${svgUrl("viewBox='0 0 100 60' preserveAspectRatio='none'", "<path d='M0 8H100M0 20H100M0 32H100M0 44H100M0 56H100' stroke='#3a2f25' stroke-width='1.200'/>")} 0 18px / 100% 60px no-repeat`
].join(', ');

// The tongue: 80px wide where it leaves the mouth, widening gently at first, then out to the full card over 130px
const TONGUE = (() => {
  const top = Array.from({ length: 9 }, (_, k) => `calc(50% + ${-40 + 10 * k}px) ${(7 * (1 - Math.sin(Math.PI * k / 8))).toFixed(1)}px`);
  const side = Array.from({ length: 11 }, (_, j) => { const t = j / 10, f = (t * t * (3 - 2 * t)).toFixed(3); return [`calc(50% + 40px + (50% - 40px) * ${f}) ${(130 * t).toFixed(0)}px`, `calc((50% - 40px) * ${(1 - f).toFixed(3)}) ${(130 * t).toFixed(0)}px`]; });
  return `polygon(${[...top, ...side.slice(1).map(p => p[0]), '100% 100%', '0 100%', ...side.slice(1).reverse().map(p => p[1])].join(', ')})`;
})();

// Knitting for the sweater tag: each letter is one V-shaped stitch in that colour
const YARN = { W: '#f3ecd8', R: '#d0213a', G: '#2f9a4a', B: '#8a5a2c', D: '#26302a' };
const knit = (rows, cell) => svgUrl(`width='${rows[0].length * cell}' height='${rows.length * cell}'`, rows.map((row, r) => [...row].map((ch, c) => {
  if (ch === '.') return '';
  const y = (r + .5) * cell, a = (c + .3) * cell, b = (c + .7) * cell, rx = cell * .26, ry = cell * .46;
  return `<g fill='${YARN[ch]}'><ellipse cx='${a}' cy='${y}' rx='${rx}' ry='${ry}' transform='rotate(-28 ${a} ${y})'/><ellipse cx='${b}' cy='${y}' rx='${rx}' ry='${ry}' transform='rotate(28 ${b} ${y})'/></g>`;
}).join('')).join(''));
const KNIT_LETTERS = { H: ['W...W', 'W...W', 'W...W', 'WWWWW', 'W...W', 'W...W', 'W...W'], O: ['.WWW.', 'W...W', 'W...W', 'W...W', 'W...W', 'W...W', '.WWW.'], ' ': ['..', '..', '..', '..', '..', '..', '..'] };
const knitWords = words => Array.from({ length: 7 }, (_, r) => [...words].map(ch => KNIT_LETTERS[ch][r]).join('.'));
const SWEATER = {
  ground: knit(['D.', '.D'], 6),
  band: knit(['GGGGGG', 'W.....', '.W...W', '..W.W.', '...W..', 'RRRRRR'], 5),
  words: knit(knitWords('HO HO HO'), 6),
  flake: knit(['...W...', '.W.W.W.', '..WWW..', 'WWW.WWW', '..WWW..', '.W.W.W.', '...W...', '.......', '.......', '.......', '.......'], 4),
  trees: knit(['...G.....', '..GGG....', '.GGGGG...', '..GGG....', '.GGGGG...', 'GGGGGGG..', '...B.....'], 4),
  feet: knit(['.RR.........', 'RRRR....RR..', 'RRRR...RRRR.', '.RR....RRRR.', '........RR..', '.RR.........', '.RR.....RR..', '........RR..'], 3)
};

const LOOKS = {
  // A parcel that should never have been posted
  box: {
    css: `& { padding: 104px 28px 30px; color: #3b2a1a; }
      & .body { background: radial-gradient(circle, #2a1a0c 0 6px, #8a5a2c 6px 8px, #0000 9px) 0 12px / 38px 22px space no-repeat,
        repeating-linear-gradient(97deg, #0000 0 7px, #0000000a 7px 9px), linear-gradient(#cfa56f, #bd9058);
        border-radius: 6px; box-shadow: inset 0 0 0 2px #a77b45, inset 0 0 34px #8a5a2c66; }
      & .stamp { top: 38px; right: 10px; transform: rotate(-9deg); padding: 3px 8px; border: 3px double #c8102e; color: #c8102e;
        font: bold 12px/1.25 ${TYPED}; letter-spacing: .06em; text-align: center; opacity: .85; }
      & .tape { bottom: 8px; right: -20px; width: 110px; height: 28px; transform: rotate(-38deg); background: #e9dcb6cc; box-shadow: 0 1px 2px #0003; }
      & .label { font: bold .95rem ${TYPED}; color: #6b3f1a; text-transform: uppercase; letter-spacing: .08em; }
      & .msg { border-style: dashed; border-color: #8a5a2c; }
      & #again { background: #6b3f1a; }`,
    art: `<div class="body"></div><div class="tape"></div><div class="stamp">HANDLE WITH CARE<br><b style="font-size:15px">LIVE ANIMALS</b></div>`,
    mini: `<path d="M-16-12L0-27L16-12V26H-16Z" fill="#cda46e" stroke="#8a5a2c" stroke-width="3"/><g fill="#3a2410"><circle cx="-7" cy="-9" r="2"/><circle cy="-9" r="2"/><circle cx="7" cy="-9" r="2"/></g>
      <g transform="rotate(-14 0 9)"><rect x="-12" y="2" width="24" height="13" fill="none" stroke="#c8102e" stroke-width="2"/><path d="M-8 6.500H8M-8 10.500H5" stroke="#c8102e" stroke-width="1.600"/></g>`
  },

  // The whole tag is the snow globe from the cartoon: a glass sphere with the house and the family inside,
  // seen through the snow, on its red base. The From name goes on the base's plaque.
  snow: {
    css: `& { padding: var(--pt, 120px) 42px 24px; overflow: hidden; color: #1d2f4f; }
      & .globe { top: 12px; left: 50%; width: var(--d, 300px); height: var(--d, 300px); margin-left: calc(var(--d, 300px) / -2); border-radius: 50%; overflow: hidden;
        background: radial-gradient(circle at 40% 30%, #dde9fc, #8fb0e6); box-shadow: 0 8px 20px #0005; }
      & .globe > * { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
      & .haze { background: radial-gradient(ellipse 62% 48% at 50% 46%, #ffffffd8 30%, #ffffff70 72%, #ffffff30); }
      & .flakes { animation: globeFlurry 7s linear infinite;
        background: radial-gradient(circle, #fff 0 2.200px, #0000 3px) 0 0 / 34px 41px, radial-gradient(circle, #fff 0 1.500px, #0000 2.300px) 13px 20px / 27px 29px; }
      @keyframes globeFlurry { to { background-position: 0 410px, 13px 310px; } }
      & .glass { border-radius: 50%; box-shadow: inset 0 0 0 4px #ffffffc0, inset -22px -18px 44px #2c4c9860; }
      & .globe .shine { top: 9%; left: 10%; width: 30%; height: 50%; border-radius: 50%; border-left: 8px solid #ffffffa0; transform: rotate(28deg); }
      & .msg { border-color: #ffffffd0; }
      & .label { color: #2a5a8a; }
      & #fromBlock { position: relative; z-index: 0; margin: var(--gap, 24px) -42px 0; padding: 40px 62px 14px; }
      & #fromBlock::before { content: ''; position: absolute; z-index: -2; left: 0; right: 0; top: 0; bottom: -400px; border-radius: 16px 16px 0 0;
        background: linear-gradient(#f5c542, #d4a73a) 0 0 / 100% 11px no-repeat, linear-gradient(#8f0d22, #8f0d22) 0 11px / 100% 3px no-repeat,
          linear-gradient(90deg, #ffffff18, #0000 30% 70%, #00000030), linear-gradient(#c41a35, #9a1027); }
      & #fromBlock::after { content: ''; position: absolute; z-index: -1; left: 42px; right: 42px; top: 28px; bottom: 0; border-radius: 6px;
        background: linear-gradient(160deg, #f6e08a, #d4a73a 45%, #b8861f 60%, #f0d478); box-shadow: inset 0 0 0 2px #8a6a1e, 0 2px 5px #0006; }
      & #fromBlock .label { color: #5a4510; }
      & #fromBlock .from { color: #3a2a08; }
      & #demo { color: #ffe6b8; }
      & #again { background: #f5c542; color: #3a2a08; }`,
    // The house and family as they are in the cartoon, in its globe's own space (a circle of radius 176)
    art: `<div class="globe"><svg viewBox="-176 -176 352 352"><g opacity=".62">
        <path d="M-200 60Q-100 34 0 56T200 48V200H-200Z" fill="#dbe7fb"/>
        <rect x="104" y="-128" width="24" height="60" fill="#8f3b34"/><rect x="-124" y="-52" width="248" height="140" fill="#c48a4c"/><path d="M-124-24H124M-124 4H124M-124 32H124M-124 60H124" stroke="#ad763c" stroke-width="3"/>
        <path d="M-156-44L0-132L156-44Z" fill="#8a4b2a"/><path d="M-166-38Q-160-56-146-62L-8-140Q0-146 8-140L146-62Q160-56 166-38Q152-30 140-42L0-118L-140-42Q-152-30-166-38Z" fill="#fff"/>
        <rect x="-104" y="-34" width="42" height="42" fill="#14224f" stroke="#fff8e7" stroke-width="5"/><rect x="62" y="-34" width="42" height="42" fill="#14224f" stroke="#fff8e7" stroke-width="5"/>
        <g transform="translate(-84 88) scale(.68)">${person('gMom', { coat: '#7a3fb0', hat: '#f5c542', skin: '#c98a5e' })}</g>
        <g transform="translate(84 88) scale(.72)">${person('gDad', { coat: '#b3472b', hat: '#14603a', skin: '#f6c9a4' })}</g>
        <g transform="translate(0 84) scale(.5)">${person('gTot', { coat: '#1f9d55', hat: '#e11d3f', skin: '#dba67c', arms: 'up' })}</g>
        <path d="M-200 92Q-90 76 0 90T200 84V200H-200Z" fill="#fff"/></g></svg>
      <div class="haze"></div><div class="flakes"></div><div class="glass"></div><div class="shine"></div></div>`,
    // Sizes the sphere to the card, or to the writing if that is taller, and sits it on the base with the writing inside
    fit() {
      const card = $('card'), to = $('toBlock'), from = $('fromBlock'), set = (k, v) => card.style.setProperty(k, v + 'px');
      set('--pt', 0); set('--gap', 0);
      const w = card.clientWidth, h = from.offsetTop - to.offsetTop, d = Math.max(w - 24, h + 120), top = 12;
      const pt = Math.max(24, top + d / 2 - 4 - h / 2);
      set('--d', d); set('--pt', pt); set('--gap', Math.max(0, top + d - 40 - pt - h));
    },
    mini: `<circle cy="-6" r="17" fill="#b9cff2" stroke="#fff" stroke-width="2.500"/><path d="M-8-6L0-13L8-6V2H-8Z" fill="#c48a4c" opacity=".7"/><g fill="#fff"><circle cx="-6" cy="-10" r="1.800"/><circle cx="5" cy="-15" r="1.500"/><circle cx="8" cy="-3" r="1.800"/><circle cx="-3" cy="1" r="1.400"/></g>
      <path d="M-19 8H19L15 26H-15Z" fill="#b3122b"/><rect x="-19" y="8" width="38" height="3" fill="#f5c542"/><rect x="-8" y="14" width="16" height="7" rx="1.500" fill="#e3b94a"/>`
  },

  // Straight out of Dad's fireworks box
  fireworks: {
    css: `& { padding: 82px 38px 30px; color: #161616; }
      & .body { top: 38px; border-radius: 6px; background: repeating-linear-gradient(-45deg, #161616 0 16px, #ffd23f 16px 32px); }
      & .panel { top: 52px; left: 14px; right: 14px; bottom: 14px; background: #ffd23f; border: 3px solid #161616; border-radius: 3px; }
      & .fuse { top: 0; left: 50%; margin-left: -20px; }
      & .label { font: 1.15rem ${BOLD}; color: #161616; text-transform: uppercase; letter-spacing: .1em; font-style: normal; }
      & .to { font-family: ${BOLD}; color: #d0141f; letter-spacing: .02em; }
      & .from { font-family: ${BOLD}; font-weight: normal; letter-spacing: .03em; }
      & .msg { border-color: #161616; border-width: 3px 0; }
      &::after { content: '⚠ WARNING: LIGHT FUSE AND STAND WELL BACK'; display: block; margin: 18px -8px 2px; padding: 5px;
        background: #161616; color: #ffd23f; font: bold 11px/1.3 ${TYPED}; letter-spacing: .04em; }
      & #again { background: #d0141f; }`,
    art: `<div class="body"></div><div class="panel"></div>
      <svg class="fuse" width="40" height="44" viewBox="-20 -44 40 44"><path d="M0 0Q-6-10 2-18Q9-26 1-33" fill="none" stroke="#7d7a62" stroke-width="5" stroke-dasharray="3 2"/><circle cx="1" cy="-34" r="4" fill="#1a1414"/>
        <path d="M2-38Q-6-42 0-48" fill="none" stroke="#9a9a9a" stroke-width="2.500" opacity=".6"/></svg>`,
    mini: `<rect x="-16" y="-20" width="32" height="46" fill="#161616"/><rect x="-12" y="-16" width="24" height="38" fill="#ffd23f"/><path d="M-16-12L-12-16M-16 2L-2-12M-2 26L12 12M12 26L16 22" stroke="#ffd23f" stroke-width="3"/>
      <path d="M0-20Q4-26-2-32" stroke="#7d7a62" stroke-width="2.500" fill="none"/><circle cx="-2" cy="-33" r="2.200" fill="#1a1414"/><path d="M-7-4H7M-7 4H7" stroke="#d0141f" stroke-width="3"/><path d="M-7 13H7" stroke="#161616" stroke-width="2"/>`
  },

  // Heaven-sent, with stained glass down both sides
  santa: {
    css: `& { padding: 66px 62px 30px; color: #2a2340; }
      & .body { border-radius: 14px; background: radial-gradient(circle at 50% 128px, #fffdf600 0 36px, #fffdf6 240px),
          repeating-conic-gradient(from 0deg at 50% 128px, #f3dc8f 0 5deg, #fffdf6 5deg 13deg);
        box-shadow: inset 0 0 0 3px #d4af37, inset 0 0 0 7px #fffdf6, inset 0 0 0 9px #d4af37; }
      & .glass { top: 54px; bottom: 22px; width: 30px; border: 3px solid #3a2f4f; border-radius: 15px 15px 3px 3px; opacity: .92; box-shadow: 0 0 10px #f3dc8f;
        background: ${svgUrl("width='30' height='40'", "<rect width='30' height='40' fill='#2a4fa8'/><path d='M0 0H15L0 20ZM30 40H15L30 20Z' fill='#2f8f5b'/><path d='M15 0L30 20L15 40L0 20Z' fill='#c8283c'/><path d='M15 9L23 20L15 31L7 20Z' fill='#f2b632'/><g fill='none' stroke='#3a2f4f' stroke-width='2'><path d='M15 0L30 20L15 40L0 20Z'/><path d='M15 9L23 20L15 31L7 20Z'/></g>")} 0 0 / 24px 32px; }
      & .left { left: 16px; } & .right { right: 16px; }
      & .halo { top: 10px; left: 50%; margin-left: -22px; filter: drop-shadow(0 0 6px #f5c542); }
      & .label { color: #a8841f; }
      & .to { color: #1c2f6b; }
      & .msg { border-color: #d4af37; }
      & #again { background: #b8901f; }`,
    art: `<div class="body"></div><div class="glass left"></div><div class="glass right"></div>
      <svg class="halo" width="44" height="44" viewBox="-22 -22 44 44"><path d="M0-20L5.900-8.100L19-6.200L9.500 3.100L11.800 16.200L0 10L-11.800 16.200L-9.500 3.100L-19-6.200L-5.900-8.100Z" fill="#f5c542" stroke="#b8901f" stroke-width="1.500"/></svg>`,
    mini: `<rect x="-16" y="-18" width="32" height="44" rx="3" fill="#fffdf6" stroke="#d4af37" stroke-width="3"/><path d="M-11-12V21M11-12V21" stroke="#c8283c" stroke-width="4"/><path d="M-11-4V5M11 4V13" stroke="#2a4fa8" stroke-width="4"/>
      <path d="M0-31L2.500-25L9-25L4-21L6-15L0-19L-6-15L-4-21L-9-25L-2.500-25Z" fill="#f5c542"/><path d="M-5 0H5M-5 8H5" stroke="#d4af37" stroke-width="2.500"/>`
  },

  // Granny's needlework, which was hanging rather close to the tree
  tree: {
    css: `& { padding: 62px 50px 50px; color: #3a2a1a; }
      & .body { -webkit-clip-path: ${ragged(true, true, 9)}; clip-path: ${ragged(true, true, 9)};
        background: radial-gradient(circle at 100% 0, #2a1a0c 0 30px, #5a3a1a99 60px, #0000 120px),
          repeating-linear-gradient(0deg, #0000 0 3px, #a8916a26 3px 4px), repeating-linear-gradient(90deg, #0000 0 3px, #a8916a26 3px 4px), #efe4cc;
        box-shadow: inset 0 0 18px 7px #2a1a0c, inset 0 0 46px #5a3a1a88; }
      & .holly { top: 20px; left: 20px; right: 20px; bottom: 20px; border: 18px solid transparent; border-image: ${HOLLY} 30 round; }
      & .ash { top: 0; left: 0; right: 0; bottom: 0; background: radial-gradient(circle at 12% 34%, #3a32308a, #0000 46px),
        radial-gradient(circle at 80% 62%, #3a323066, #0000 38px), radial-gradient(circle at 30% 96%, #2a1a0c88, #0000 50px); }
      & .paw { bottom: 26px; left: 30px; transform: rotate(-24deg); opacity: .6; }
      & .label { color: #1f6a2e; }
      & .to { color: #b3122b; }
      & .msg { border-style: dashed; border-color: #b3122b; }
      & #again { background: #1f6a2e; }`,
    art: `<div class="body"><div class="ash"></div></div><div class="holly"></div>
      <svg class="paw" width="44" height="44" viewBox="-22 -22 44 44" fill="#231b1c"><ellipse cy="7" rx="10" ry="8.500"/><ellipse cx="-11" cy="-5" rx="4" ry="5"/><ellipse cx="-4" cy="-12" rx="4" ry="5.500"/><ellipse cx="4.500" cy="-12" rx="4" ry="5.500"/><ellipse cx="11.500" cy="-5" rx="4" ry="5"/></svg>`,
    mini: `<path d="M-16-20L-10-22L-4-19L2-22L8-20L16-21L15-10L17 0L15 12L16 26L6 24L0 27L-8 24L-16 26L-15 12L-17 0L-15-10Z" fill="#efe4cc" stroke="#3a2416" stroke-width="2.500"/><rect x="-11" y="-15" width="22" height="34" fill="none" stroke="#2f8a3e" stroke-width="3" stroke-dasharray="3 1.500"/>
      <circle cx="-9" cy="-13" r="2" fill="#c8102e"/><circle cx="9" cy="17" r="2" fill="#c8102e"/><path d="M-6-2H6M-6 6H6" stroke="#b3122b" stroke-width="2.500"/><circle cx="11" cy="-16" r="7" fill="#2a1a0c" opacity=".5"/>`
  },

  // The kitchen notice, now with a new name on it
  chase: {
    css: `& { padding: 66px 30px 34px; color: #1f1f1f; }
      & .body { top: 22px; background: linear-gradient(#fffdf4, #f4eed8); border-radius: 3px; box-shadow: inset 0 0 0 1px #d9cfb0;
        -webkit-clip-path: polygon(0 0, 100% 0, 100% calc(100% - 40px), calc(100% - 40px) 100%, 0 100%); clip-path: polygon(0 0, 100% 0, 100% calc(100% - 40px), calc(100% - 40px) 100%, 0 100%); }
      & .fold { right: 0; bottom: 0; width: 40px; height: 40px; background: linear-gradient(315deg, #0000 50%, #d8cdaa 50%, #f4eed8 90%); }
      & .pin { top: 6px; left: 50%; margin-left: -18px; }
      & #toBlock .label { display: none; }
      & #toBlock::before { content: 'FOR THE ELVES'; display: block; font: 1.5rem ${BOLD}; color: #b3122b; letter-spacing: .06em;
        text-decoration: line-through wavy #161616; text-decoration-thickness: 3px; }
      & .to { font-family: ${HAND}; color: #1f4fb5; transform: rotate(-3deg); margin-top: 4px; }
      & .msg { font-family: ${HAND}; border-color: #b3122b55; }
      & .from { font-family: ${HAND}; font-weight: normal; color: #1f4fb5; }
      & #again { background: #b3122b; }`,
    art: `<div class="body"></div><div class="fold"></div>
      <svg class="pin" width="36" height="36" viewBox="-18 -18 36 36"><ellipse cx="3" cy="6" rx="11" ry="6" fill="#0003"/><circle r="12" fill="#d3172f"/><circle cx="-4" cy="-4" r="4" fill="#fff" opacity=".7"/></svg>`,
    mini: `<rect x="-16" y="-20" width="32" height="46" fill="#fffdf4" stroke="#d9cfb0" stroke-width="2"/><path d="M-11-8H11" stroke="#b3122b" stroke-width="3"/><path d="M-12-8Q-6-11 0-7T12-8" stroke="#161616" stroke-width="1.800" fill="none"/>
      <path d="M-9 4Q0 0 9 3M-9 13H6" stroke="#1f4fb5" stroke-width="2.500" fill="none"/><circle cy="-19" r="5" fill="#d3172f"/><circle cx="-1.500" cy="-20.500" r="1.500" fill="#fff"/>`
  },

  // Rudolph himself, nose and all
  rudolph: {
    css: `& { padding: 128px 30px 32px; color: #fff3df; }
      & .body { top: 66px; border-radius: 34px 34px 28px 28px; background: radial-gradient(ellipse at 50% 0, #c27a45, #8a4f2a 75%); box-shadow: inset 0 -12px 30px #5a2f1555; }
      & .head { top: 0; left: 50%; margin-left: -150px; }
      & .hole { display: block; position: relative; width: 50px; height: 50px; margin: 0 auto 12px; border-radius: 50%;
        background: radial-gradient(circle at 34% 30%, #fff 0 4px, #ff7a88 7px, #e0102e 58%, #9a0a1e); animation: glowing 1.400s ease-in-out infinite alternate; }
      @keyframes glowing { from { box-shadow: 0 0 10px 3px #ff304f88; } to { box-shadow: 0 0 22px 9px #ff304fbb; } }
      & .label { color: #ffd9a8; }
      & .to { color: #fff; }
      & .msg { border-color: #f3d3a088; }
      & #again { background: #e0102e; }`,
    art: `<div class="body"></div>
      <svg class="head" width="300" height="122" viewBox="-150 0 300 122">
        <g fill="none" stroke="#e9d5ae" stroke-width="9" stroke-linecap="round"><path d="M-30 74Q-50 40-86 10M-56 40L-96 38M-70 24L-74 2M-44 54L-72 66"/><path d="M30 74Q50 40 86 10M56 40L96 38M70 24L74 2M44 54L72 66"/></g>
        <g transform="rotate(-28 -96 84)"><ellipse cx="-96" cy="84" rx="30" ry="14" fill="#8a4f2a"/><ellipse cx="-96" cy="84" rx="19" ry="7" fill="#e8a98a"/></g>
        <g transform="rotate(28 96 84)"><ellipse cx="96" cy="84" rx="30" ry="14" fill="#8a4f2a"/><ellipse cx="96" cy="84" rx="19" ry="7" fill="#e8a98a"/></g>
        <g fill="#fff"><ellipse cx="-24" cy="100" rx="10" ry="12"/><ellipse cx="24" cy="100" rx="10" ry="12"/></g><g fill="#2b1a17"><circle cx="-22" cy="102" r="6"/><circle cx="22" cy="102" r="6"/></g><g fill="#fff"><circle cx="-20" cy="99" r="2"/><circle cx="24" cy="99" r="2"/></g></svg>`,
    mini: `<path d="M-6-18L-10-30M-9-25L-15-27M6-18L10-30M9-25L15-27" stroke="#e9d5ae" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="-16" y="-20" width="32" height="46" rx="7" fill="#a0623a"/>
      <circle cx="-6" cy="-12" r="2.500" fill="#fff"/><circle cx="6" cy="-12" r="2.500" fill="#fff"/><circle cy="-3" r="5" fill="#e0102e"/><path d="M-8 9H8M-8 16H8" stroke="#ffe3c0" stroke-width="2.500"/>`
  },

  // A child's note to Santa, which he read after the cookies
  cookies: {
    css: `& { padding: 34px 24px 34px 62px; color: #2b4fb5; text-align: left; font-family: ${CRAYON}; }
      & .body { -webkit-clip-path: ${ragged(true, false, 6)}; clip-path: ${ragged(true, false, 6)};
        background: radial-gradient(circle, #1b1b2a 0 7px, #0000 8px) 13px 18% / 16px 16px no-repeat, radial-gradient(circle, #1b1b2a 0 7px, #0000 8px) 13px 50% / 16px 16px no-repeat,
          radial-gradient(circle, #1b1b2a 0 7px, #0000 8px) 13px 82% / 16px 16px no-repeat, linear-gradient(90deg, #0000 44px, #e85050aa 44px 46px, #0000 46px),
          repeating-linear-gradient(#fefefe 0 31px, #9cc3e6 31px 32px) 0 14px, #fefefe; }
      & .milk { bottom: 46px; right: 14px; width: 92px; height: 92px; border-radius: 50%; box-shadow: inset 0 0 0 5px #e4dcc4b0, inset 0 0 0 9px #f1ecdd80; }
      & .crumbs { top: 0; left: 0; right: 0; bottom: 0; background: radial-gradient(circle at 78% 70%, #a86d30 0 2.500px, #0000 3.500px), radial-gradient(circle at 86% 60%, #c98d4b 0 2px, #0000 3px),
        radial-gradient(circle at 70% 78%, #8a5a2c 0 3px, #0000 4px), radial-gradient(circle at 91% 83%, #c98d4b 0 2px, #0000 3px), radial-gradient(circle at 64% 66%, #a86d30 0 1.500px, #0000 2.500px); }
      & .doodle { top: 18px; right: 18px; }
      &::before { content: 'Dear Santa…'; display: block; color: #d6262e; font-size: 1.3rem; margin-bottom: 8px; }
      & * { font-family: ${CRAYON}; text-shadow: 0 0 1px currentColor; }
      & .label { color: #2a8a3a; font-style: normal; }
      & .to { color: #d6262e; }
      & .msg { border-color: #0000; padding: 6px 0; }
      & .from { color: #7a3fb0; font-weight: normal; }
      & #again { display: block; margin: 20px auto 0; background: #2b4fb5; text-shadow: none; }`,
    art: `<div class="body"></div><div class="milk"></div><div class="crumbs"></div>
      <svg class="doodle" width="40" height="52" viewBox="-20 -26 40 52" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0-20L-13 4H13ZM0-8L-16 16H16Z" stroke="#2a8a3a" stroke-width="3"/><path d="M0 16V24" stroke="#8a5a2c" stroke-width="4"/><path d="M0-25L2-20L-2-20Z" stroke="#f5b800" stroke-width="3"/></svg>`,
    mini: `<path d="M-16-20L-12-22L-8-20L-4-22L0-20L4-22L8-20L12-22L16-20V26H-16Z" fill="#fefefe"/><path d="M-16-10H16M-16-2H16M-16 6H16M-16 14H16M-16 22H16" stroke="#9cc3e6" stroke-width="1"/><path d="M-9-20V26" stroke="#e85050" stroke-width="1.200"/>
      <path d="M-6-7Q0-10 10-6M-6 3Q2 0 10 3" stroke="#d6262e" stroke-width="2.200" fill="none"/><circle cx="8" cy="17" r="6" fill="none" stroke="#d8cfb6" stroke-width="2"/>`
  },

  // An old wooden toboggan, seen from above
  sled: {
    css: `& { padding: 92px 50px 46px; color: #3b2412; }
      & .body { top: 30px; left: 20px; right: 20px; border-radius: 70px 70px 10px 10px / 46px 46px 10px 10px;
        background: linear-gradient(#7a4b22, #c99254 45%, #e8c48a 70%, #0000 71%) 0 0 / 100% 44px no-repeat,
          linear-gradient(#a8743c, #8a5a2c) 0 52px / 100% 12px no-repeat, linear-gradient(#a8743c, #8a5a2c) 0 calc(100% - 14px) / 100% 12px no-repeat,
          repeating-linear-gradient(90deg, #d9a866 0, #ebc890 20px, #d9a866 41px, #8a5a2c 41px 44px); box-shadow: inset 0 0 0 2px #8a5a2c; }
      & .runner { top: 36px; bottom: 6px; width: 12px; border-radius: 0 0 6px 6px; background: linear-gradient(90deg, #8a0f1f, #e11d3f, #8a0f1f); }
      & .runner svg { position: absolute; top: -34px; left: -2px; overflow: visible; }
      & .west { left: 6px; } & .east { right: 6px; } & .east svg { transform: scaleX(-1); }
      & .rope { top: 0; left: 50%; margin-left: -50px; }
      & .label { color: #5a3415; }
      & .to { color: #b3122b; }
      & .msg { border-color: #8a5a2c; }
      & #again { background: #b3122b; }`,
    art: `<div class="body"></div>
      <div class="runner west"><svg width="16" height="34" viewBox="0 0 16 34"><path d="M8 36V14A9 9 0 1 1 22 6" fill="none" stroke="#c4152b" stroke-width="12" stroke-linecap="round"/></svg></div>
      <div class="runner east"><svg width="16" height="34" viewBox="0 0 16 34"><path d="M8 36V14A9 9 0 1 1 22 6" fill="none" stroke="#c4152b" stroke-width="12" stroke-linecap="round"/></svg></div>
      <svg class="rope" width="100" height="48" viewBox="-50 0 100 48"><path d="M-30 44Q-36 4 0 4Q36 4 30 44" fill="none" stroke="#8a6a3a" stroke-width="7" stroke-linecap="round"/><path d="M-30 44Q-36 4 0 4Q36 4 30 44" fill="none" stroke="#c9a46a" stroke-width="3" stroke-dasharray="4 4"/></svg>`,
    mini: `<path d="M-13 26V-14Q-13-24-3-24H3Q13-24 13-14V26Z" fill="#e2b97a" stroke="#8a5a2c" stroke-width="2"/><path d="M-4-22V26M4-22V26" stroke="#8a5a2c" stroke-width="1.500"/><path d="M-17 26V-14Q-17-26-9-27M17 26V-14Q17-26 9-27" stroke="#e11d3f" stroke-width="3.500" fill="none"/>
      <path d="M-6-24Q0-34 6-24" stroke="#c98a4b" stroke-width="2" fill="none"/><path d="M-7 2H7M-7 10H7" stroke="#b3122b" stroke-width="2.500"/>`
  },

  // What the lamp post saw
  tongue: {
    css: `& { padding: 236px 46px 70px; color: #5a0f1e; }
      & .face { top: 52px; left: 0; right: 0; height: 190px; border-radius: 50%; background: radial-gradient(ellipse at 50% 40%, #fbd6b6, #f0b08c 80%); }
      & .hat { top: 30px; left: 9%; right: 9%; height: 70px; border-radius: 50% 50% 10px 10px / 100% 100% 10px 10px;
        background: linear-gradient(#0000 calc(100% - 18px), #fff calc(100% - 18px)), repeating-linear-gradient(90deg, #e11d3f 0 9px, #c4152b 9px 12px); }
      & .bobble { top: 8px; left: 50%; margin-left: -22px; width: 44px; height: 44px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #fff, #e3e8f0); }
      & .features { top: 92px; left: 50%; margin-left: -120px; }
      & .tongue { top: 178px; left: 24px; right: 24px; bottom: 0; border-radius: 0 0 50% 50% / 0 0 80px 80px; -webkit-clip-path: ${TONGUE}; clip-path: ${TONGUE};
        background: linear-gradient(90deg, #e8607a, #f78a9c 28%, #fba3b1 50%, #f78a9c 72%, #e8607a); box-shadow: inset 0 -16px 24px #ffffff55, inset 0 26px 20px -14px #8a1a2ab0; }     /* shadow where it leaves the mouth */
      & .groove { top: 200px; bottom: 60px; left: 50%; width: 4px; margin-left: -2px; border-radius: 2px; background: #d4506a30; }
      & .frost { left: 34px; right: 34px; bottom: 6px; height: 46px; background: radial-gradient(circle, #fff 0 2px, #0000 3px) 0 0 / 22px 17px, radial-gradient(circle, #ffffffaa 0 1.500px, #0000 2.500px) 9px 8px / 15px 13px;
        -webkit-mask: radial-gradient(ellipse 50% 100% at 50% 100%, #000 60%, #0000); mask: radial-gradient(ellipse 50% 100% at 50% 100%, #000 60%, #0000); }
      & .label { color: #8a2236; }
      & .to { color: #7a0f22; }
      & .msg { border-color: #c94a6288; }
      & .from { color: #5a0f1e; }
      & #again { background: #b3122b; }`,
    art: `<div class="face"></div><div class="hat"></div><div class="bobble"></div>
      <svg class="features" width="240" height="120" viewBox="-120 0 240 120">
        <g fill="#f08a8a" opacity=".55"><circle cx="-76" cy="64" r="15"/><circle cx="76" cy="64" r="15"/></g>
        <path d="M-56 4Q-38-6-20 4M20 4Q38-6 56 4" fill="none" stroke="#7a4a2a" stroke-width="4" stroke-linecap="round"/>
        <g fill="#fff" stroke="#2b1a17" stroke-width="2"><ellipse cx="-38" cy="32" rx="19" ry="22"/><ellipse cx="38" cy="32" rx="19" ry="22"/></g>
        <g fill="#2b1a17"><circle cx="-28" cy="36" r="7"/><circle cx="28" cy="36" r="7"/></g><g fill="#fff"><circle cx="-26" cy="33" r="2.200"/><circle cx="30" cy="33" r="2.200"/></g>
        <circle cy="64" r="14" fill="#e11d3f"/><circle cx="-4" cy="59" r="4" fill="#fff" opacity=".6"/>
        <defs><clipPath id="gape"><ellipse cy="100" rx="70" ry="30"/></clipPath></defs><ellipse cy="100" rx="70" ry="30" fill="#4a1018"/><g clip-path="url(#gape)"><ellipse cy="128" rx="58" ry="24" fill="#7a2230"/><rect x="-48" y="64" width="96" height="16" rx="5" fill="#fff"/></g><ellipse cy="100" rx="70" ry="30" fill="none" stroke="#d07a74" stroke-width="5"/></svg>
      <div class="tongue"></div><div class="groove"></div><div class="frost"></div>`,
    mini: `<circle cy="-13" r="15" fill="#f6c9a4"/><path d="M-15-16Q-15-31 0-31Q15-31 15-16Z" fill="#e11d3f"/><circle cx="-5" cy="-12" r="3.500" fill="#fff"/><circle cx="5" cy="-12" r="3.500" fill="#fff"/><circle cx="-3.600" cy="-11.500" r="1.600"/><circle cx="3.600" cy="-11.500" r="1.600"/>
      <circle cy="-6" r="2.400" fill="#e11d3f"/><ellipse cy="-1" rx="9" ry="3" fill="#5a1a1a"/><path d="M-10-1H10V19Q10 27 0 27Q-10 27-10 19Z" fill="#f78a9c"/><path d="M-5 7H5M-5 14H5" stroke="#7a0f22" stroke-width="2"/>`
  },

  // Gingerbread, after an unplanned swim
  ginger: {
    css: `& { padding: 82px 42px 44px; color: #fff6e8; }
      & .body { border-radius: 34px; overflow: hidden; background: radial-gradient(ellipse at 40% 30%, #c98446, #a8622c 70%, #8f5022); box-shadow: inset 0 0 0 4px #8a4a1e, inset 0 -6px 18px #5a2f1544; }
      & .icing { top: 10px; left: 10px; right: 10px; bottom: 10px; border: 14px solid transparent;
        border-image: ${svgUrl("width='60' height='60'", "<path d='M20 10Q25 4 30 10Q35 16 40 10Q50 10 50 20Q56 25 50 30Q44 35 50 40Q50 50 40 50Q35 56 30 50Q25 44 20 50Q10 50 10 40Q4 35 10 30Q16 25 10 20Q10 10 20 10Z' fill='none' stroke='#fffaf0' stroke-width='5' stroke-linecap='round'/>")} 20 round; }
      & .soggy { left: 0; right: 0; bottom: 0; height: 34%; background: linear-gradient(#6b3a1ac0, #55290fe8); border-top: 2px solid #f4efe680; }
      & .soggy::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 16px; background: radial-gradient(circle at 50% 0, #f4efe680 0 5px, #0000 6px) 0 0 / 38px 16px repeat-x; }
      & .soggy i { position: absolute; top: 0; width: 6px; border-radius: 0 0 4px 4px; background: #f4efe666; }
      & .drops { top: 32px; left: 50%; margin-left: -60px; }
      & .label { color: #ffe0b5; }
      & .to { color: #fff; text-shadow: 0 2px 0 #7a3f18; }
      & .msg { border-style: dotted; border-width: 4px 0; border-color: #fffaf0cc; }
      & #again { background: #d3172f; }`,
    art: `<div class="body"><div class="soggy"><i style="left:9%;height:24px"></i><i style="left:86%;height:30px"></i><i style="left:93%;height:14px"></i></div></div><div class="icing"></div>
      <svg class="drops" width="120" height="34" viewBox="0 0 120 34">${['#d3172f', '#1f9d55', '#f5c542'].map((c, i) => `<g transform="translate(${20 + i * 40} 30)"><path d="M-14 0Q-14-26 0-26Q14-26 14 0Z" fill="${c}"/><g fill="#fff" opacity=".7"><circle cx="-5" cy="-17" r="1.600"/><circle cx="4" cy="-12" r="1.300"/><circle cx="-2" cy="-6" r="1.300"/><circle cx="7" cy="-20" r="1.100"/></g></g>`).join('')}</svg>`,
    mini: `<rect x="-16" y="-20" width="32" height="46" rx="7" fill="#b06a32"/><rect x="-12" y="-16" width="24" height="38" rx="4" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 2"/><circle cx="-6" cy="-10" r="3" fill="#d3172f"/><circle cy="-10" r="3" fill="#1f9d55"/><circle cx="6" cy="-10" r="3" fill="#f5c542"/>
      <path d="M-16 10H16V19Q16 26 9 26H-9Q-16 26-16 19Z" fill="#4a2410" opacity=".6"/><path d="M-6 1H6M-6 9H6" stroke="#fff6e8" stroke-width="2.200"/>`
  },

  // The carol, with your names as the words
  carol: {
    css: `& { padding: 90px 30px 24px; color: #2a2118; }
      & .body { top: 30px; border-radius: 4px; background: linear-gradient(#fbf6e6, #f1e7cc); box-shadow: inset 0 0 0 1px #d9cba6, inset 0 0 40px #d9c79f66; }
      & .escape { top: 34px; right: 12px; width: 72px; height: 59px; }     /* on the paper, above the first staff */
      & #toBlock::before, & #fromBlock::before { content: ''; display: block; height: 78px; margin: 0 -10px 4px; }
      & #toBlock::before { background: ${staff([[8, 32, 2], [34, 26, -4], [60, 14, -16], [86, 26, -12], [112, 38, -12], [138, 32, 2]], [[90.500, -12, 28]], false)}; }
      /* "…and a happy new year", to the final barline */
      & #fromBlock::before { margin-top: 4px; background: ${staff([[8, 44, 14], [34, 44, 14], [60, 38, 8], [86, 20, -10], [112, 32, 2], [144, 26, -4, true]], [[12.500, 14, 28]], true)}; }
      & .label { color: #7a6a55; font-variant: small-caps; letter-spacing: .06em; }
      & .to, & .from { font-style: italic; }
      & .msg { border-color: #c8b78f; }
      & #again { background: #2a2118; }`,
    art: `<div class="body"></div>
      <svg class="escape" width="90" height="74" viewBox="0 0 90 74"><path d="M6 70Q20 40 52 36" fill="none" stroke="#7a6a55" stroke-width="2" stroke-dasharray="4 5"/><path d="M40 52L30 46M44 44L34 34" stroke="#7a6a55" stroke-width="2" stroke-linecap="round"/>
        <g transform="translate(64 30) rotate(24)" fill="#2a2118"><ellipse rx="8" ry="6" transform="rotate(-20)"/><rect x="6" y="-30" width="2.500" height="30"/><path d="M8.500-30Q20-22 16-10Q16-20 8.500-22Z"/></g></svg>`,
    mini: `<rect x="-16" y="-20" width="32" height="46" fill="#fbf6e6" stroke="#d9cba6" stroke-width="1.500"/><path d="M-13-12H13M-13-8H13M-13-4H13M-13 0H13M-13 4H13" stroke="#3a2f25" stroke-width=".8"/><ellipse cx="-4" cy="-2" rx="2.600" ry="1.900" transform="rotate(-20 -4 -2)" fill="#2a2118"/><path d="M-1.600-2.500V-13" stroke="#2a2118" stroke-width="1.200"/>
      <g transform="translate(9 -22) rotate(20)"><ellipse rx="2.800" ry="2" fill="#2a2118"/><path d="M2.500-.5V-10" stroke="#2a2118" stroke-width="1.300"/></g><path d="M-8 12H8M-8 19H8" stroke="#7a6a55" stroke-width="2"/>`
  },

  // The bauble the cat knocked off
  cat: {
    css: `& { padding: 122px 44px 78px; color: #fff3d6; }
      & .body { top: 66px; border-radius: 50% / 140px; background: radial-gradient(ellipse at 34% 22%, #ff8a9a 0, #d3172f 22%, #8a0a1c 70%, #5a0612);
        box-shadow: inset 0 -14px 30px #0006, inset 0 6px 16px #fff3; }
      & .shine { top: 104px; left: 15%; width: 22%; height: 74px; border-radius: 50%; background: radial-gradient(ellipse, #ffffffaa, #fff0 70%); transform: rotate(-28deg); }
      & .glint { bottom: 60px; right: 16%; width: 14%; height: 30px; border-radius: 50%; background: radial-gradient(ellipse, #ffffff55, #fff0 70%); transform: rotate(-28deg); }
      & .cap { top: 40px; left: 50%; margin-left: -36px; width: 72px; height: 32px; border-radius: 8px 8px 4px 4px; box-shadow: 0 3px 4px #0004;
        background: linear-gradient(#0000 0 4px, #8a6a1e33 4px 6px, #0000 6px), repeating-linear-gradient(90deg, #f6e08a 0 5px, #c9a227 5px 9px, #f0d478 9px 12px); }
      & .hook { top: 0; left: 50%; margin-left: -20px; }
      & .crack { top: 190px; left: 10px; }
      & .label { color: #ffd0d6; }
      & .to { color: #ffe7a3; }
      & .msg { border-color: #f5c54288; }
      & #again { background: #e3b94a; color: #4a2a08; }`,
    art: `<div class="body"></div><div class="shine"></div><div class="glint"></div><div class="cap"></div>
      <svg class="hook" width="40" height="44" viewBox="-20 0 40 44"><path d="M-8 44V30Q-8 16 2 12Q14 8 12 20Q10 30 0 24" fill="none" stroke="#c9a227" stroke-width="3.500" stroke-linecap="round"/></svg>
      <svg class="crack" width="50" height="170" viewBox="0 0 50 170" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4 0L18 30L8 56L26 92L14 124L30 170M18 30L36 40M26 92L42 98M8 56L2 70" stroke="#5a0612" stroke-width="4"/>
        <path d="M4 0L18 30L8 56L26 92L14 124L30 170M18 30L36 40M26 92L42 98M8 56L2 70" stroke="#ffe5ea" stroke-width="1.600"/></svg>`,
    mini: `<path d="M-6-27Q0-34 6-27" stroke="#c9a227" stroke-width="2" fill="none"/><rect x="-6" y="-27" width="12" height="7" rx="1.500" fill="#d9b23a"/><ellipse cy="2" rx="15" ry="22" fill="#c4152b"/><ellipse cx="-6" cy="-8" rx="4" ry="6" transform="rotate(-25 -6 -8)" fill="#fff" opacity=".45"/>
      <path d="M-13-2L-9 3L-12 8L-8 12" stroke="#fff" stroke-width="1.200" fill="none"/><path d="M-6 4H8M-5 11H7" stroke="#ffe7a3" stroke-width="2.200"/>`
  },

  // Santa's suit, after the cookies
  chimney: {
    css: `& { padding: 84px 34px 66px; color: #fff; }
      & .body { border-radius: 18px; overflow: hidden; background: radial-gradient(ellipse at 30% 25%, #e33a4c, #c0182b 45%, #8e0f1f); box-shadow: inset 0 0 0 1px #6a0a16, inset 0 -10px 30px #0004; }
      & .fur { left: 0; right: 0; }
      & .collar { top: 0; height: 64px; background: radial-gradient(circle at 12px 0, #fff 11px, #0000 12px) 0 100% / 24px 12px repeat-x, linear-gradient(#fff, #efebf0) 0 0 / 100% calc(100% - 10px) no-repeat; }
      & .hem { bottom: 0; height: 42px; background: radial-gradient(circle at 12px 100%, #fff 11px, #0000 12px) 0 0 / 24px 12px repeat-x, linear-gradient(#efebf0, #fff) 0 100% / 100% calc(100% - 10px) no-repeat; }
      & .fur::after { content: ''; position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: radial-gradient(circle, #d9d4dc 0 1.200px, #0000 2px) 0 0 / 7px 9px, radial-gradient(circle, #d9d4dc 0 1px, #0000 1.800px) 3px 4px / 11px 7px; }
      & .ping { top: 46%; right: -18px; }
      & #fromBlock::before { content: ''; display: block; height: 56px; margin: 6px -34px 14px;
        background: ${svgUrl("viewBox='0 0 200 56'", "<g fill='none' stroke='#6a0a16' stroke-width='2' stroke-linecap='round'><path d='M60 6Q70 0 82 4M118 4Q130 0 140 6M60 50Q70 56 82 52M118 52Q130 56 140 50M48 10Q54 4 62 2M138 2Q146 4 152 10'/></g><rect x='72' y='8' width='56' height='40' rx='5' fill='none' stroke='#f5c542' stroke-width='7'/><rect x='72' y='8' width='56' height='40' rx='5' fill='none' stroke='#b8901f' stroke-width='1.500'/><path d='M100 28H134' stroke='#e8eaee' stroke-width='4' stroke-linecap='round'/><g fill='#000'><circle cx='146' cy='28' r='3.500'/><circle cx='162' cy='28' r='3.500'/><circle cx='178' cy='28' r='3.500'/></g>")} center / auto 100% no-repeat,
          linear-gradient(#0000 12px, #1a1414 12px 44px, #0000 44px); }
      & .label { color: #ffd0d6; }
      & .to { color: #fff; text-shadow: 0 2px 0 #6a0a16; }
      & .msg { border-color: #ffffff66; }
      & #again { background: #fff; color: #b3122b; }`,
    art: `<div class="body"><div class="fur collar"></div><div class="fur hem"></div></div>
      <svg class="ping" width="64" height="60" viewBox="-32 -30 64 60"><path d="M-30 8Q-20 6-12 2" fill="none" stroke="#2b1a17" stroke-width="1.500" stroke-dasharray="3 3"/><g stroke="#fff" stroke-width="2.500" stroke-linecap="round"><path d="M-6-14L-12-22M4-16L6-26M12-8L20-12"/></g>
        <circle r="11" fill="#1a1414" stroke="#f5c542" stroke-width="2.500"/><g fill="#f5c542"><circle cx="-3.500" cy="-3.500" r="1.800"/><circle cx="3.500" cy="-3.500" r="1.800"/><circle cx="-3.500" cy="3.500" r="1.800"/><circle cx="3.500" cy="3.500" r="1.800"/></g></svg>`,
    mini: `<rect x="-16" y="-20" width="32" height="46" rx="4" fill="#c0182b"/><path d="M-17-21H17V-12Q12-9 8-12Q4-9 0-12Q-4-9-8-12Q-12-9-17-12Z" fill="#fff"/><rect x="-16" y="7" width="32" height="7" fill="#1a1414"/><rect x="-5" y="5.500" width="10" height="10" fill="none" stroke="#f5c542" stroke-width="2"/>
      <circle cx="21" cy="-2" r="3" fill="#1a1414" stroke="#f5c542" stroke-width="1"/><path d="M-6-4H6M-6 0H4" stroke="#ffd0d6" stroke-width="1.800"/>`
  },

  // The neon sign from the cartoon, with the lights that survived
  lights: {
    css: `& { padding: 42px 36px 36px; color: #ffe9f5; }
      & .roof { top: 0; left: 0; right: 0; height: 48px; background: #170f24; -webkit-clip-path: polygon(50% 0, 100% 100%, 0 100%); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
      & .body { top: 46px; background: #170f24; border: 5px solid #ff8cc6; border-top: 0; border-radius: 0 0 16px 16px; box-shadow: 0 0 14px #ff3d9a, inset 0 0 14px #ff3d9a88; }
      & .edges { top: 0; left: 2.500px; width: calc(100% - 5px); height: 48px; overflow: visible; filter: drop-shadow(0 0 5px #ff3d9a); }
      & .string { width: 150px; height: 150px; }
      & .ne { top: 15px; right: -16px; }     /* hangs from the roofline */ & .sw { bottom: -16px; left: -16px; }     /* from the left wall to the bottom edge */
      & .string circle { animation: glimmer 1.600s ease-in-out infinite alternate; }
      & .string circle:nth-of-type(2n) { animation-delay: -.8s; }
      & .hole { display: block; width: 26px; height: 26px; margin: 0 auto 14px; border-radius: 50%; border: 4px solid #ffe066; box-shadow: 0 0 10px #ffd000, inset 0 0 6px #ffd000; }
      & .label { font-style: normal; font-family: "Trebuchet MS", "Avenir Next", sans-serif; font-weight: bold; color: #ff9ad0; text-shadow: 0 0 6px #ff3d9a; }
      & #toBlock .label { font-size: 0; }
      & #toBlock .label::before { content: 'FOR'; font-size: 1.6rem; letter-spacing: .1em; color: #c9fbff; text-shadow: 0 0 4px #8ff5ff, 0 0 12px #1fb6d9; }
      & .to { font-family: "Trebuchet MS", "Avenir Next", sans-serif; color: #e6fdff; text-shadow: 0 0 4px #8ff5ff, 0 0 12px #1fb6d9, 0 0 26px #1fb6d9; animation: buzz 1.300s 1; }
      @keyframes buzz { 0%, 18%, 30% { opacity: 1; } 10%, 24% { opacity: .25; } }
      & .msg { color: #fff0f8; text-shadow: 0 0 8px #ff3d9a88; border-color: #ff8cc666; }
      & .from { color: #fff6c2; text-shadow: 0 0 4px #ffe066, 0 0 14px #ffb000; }
      & #again { background: none; border: 2px solid #ff8cc6; color: #ffd6ec; box-shadow: 0 0 10px #ff3d9a, inset 0 0 8px #ff3d9a88; }`,
    art: `<div class="roof"></div><div class="body"></div>
      <svg class="edges" width="100%" height="48"><line x1="50%" y1="2.500" x2="0" y2="48" stroke="#ff8cc6" stroke-width="5" stroke-linecap="round"/><line x1="50%" y1="2.500" x2="100%" y2="48" stroke="#ff8cc6" stroke-width="5" stroke-linecap="round"/></svg>
      ${lightString('ne', [10, 0], [70, 80], [150, 120])}${lightString('sw', [18, 6], [66, 116], [150, 134])}`,
    mini: `<path d="M-16-12L0-27L16-12V26H-16Z" fill="#170f24" stroke="#ff8cc6" stroke-width="3"/><circle cy="-13" r="3.500" fill="none" stroke="#ffe066" stroke-width="2"/><path d="M-8 2H8M-8 10H8" stroke="#8ff5ff" stroke-width="2.500"/>`
  },
  // An ugly Christmas sweater, knitted with HO HO HO, snowflakes, trees and crawling footprints
  duct: {
    css: `& { padding: 124px clamp(48px, 14vw, 58px) 132px; color: #f3ecd8; }
      & .body { border-radius: 18px; background: ${SWEATER.ground} 0 0 / 12px 12px, #18211c; box-shadow: inset 0 0 34px #000a; }
      & .band { left: 0; right: 0; height: 30px; background: ${SWEATER.band} 0 0 / 30px 30px repeat-x; }
      & .bandTop { top: 12px; }
      & .bandBottom { bottom: 12px; transform: scaleY(-1); }
      & .words { top: 54px; left: 26px; right: 26px; height: 44px; background: ${SWEATER.words} center / contain no-repeat; }
      & .flakes { top: 112px; bottom: 116px; width: 28px; background: ${SWEATER.flake} center top / 28px 44px repeat-y; }
      & .flakesL { left: 12px; }
      & .flakesR { right: 12px; }
      & .trees { bottom: 78px; left: 22px; right: 22px; height: 28px; background: ${SWEATER.trees} center / 36px 28px repeat-x; }
      & .feet { bottom: 48px; left: 22px; right: 22px; height: 24px; background: ${SWEATER.feet} center / 36px 24px repeat-x; }
      & .panel { top: 108px; bottom: 112px; left: 46px; right: 46px; border: 2px dashed #f3ecd870; border-radius: 12px; background: #0000002a; }
      & .label { color: #d8cfb4; }
      & .to, & .from { color: #fff6df; font-family: ${BOLD}; letter-spacing: .03em; }
      & .msg { border-color: #d0213a; border-style: dashed; }
      & #again { background: #d0213a; }
      & #demo { color: #f3ecd8; }`,
    art: `<div class="body"></div><div class="band bandTop"></div><div class="words"></div><div class="flakes flakesL"></div><div class="flakes flakesR"></div>
      <div class="panel"></div><div class="trees"></div><div class="feet"></div><div class="band bandBottom"></div>`,
    mini: `<rect x="-16" y="-24" width="32" height="50" rx="4" fill="#18211c" stroke="#f3ecd8" stroke-width="1.500"/><circle cy="-17" r="3" fill="none" stroke="#f3ecd8" stroke-width="1.500"/>
      <path d="M-14-6l3.500 3.500 3.500-3.500 3.500 3.500 3.500-3.500 3.500 3.500 3.500-3.500 3.500 3.500 3.500-3.500" fill="none" stroke="#f3ecd8" stroke-width="1.800"/><rect x="-14" y="0" width="28" height="2.500" fill="#d0213a"/>
      <path d="M0 4L7 15H-7Z" fill="#2f9a4a"/><path d="M-14 22l3.500-3.500 3.500 3.500 3.500-3.500 3.500 3.500 3.500-3.500 3.500 3.500 3.500-3.500 3.500 3.500" fill="none" stroke="#f3ecd8" stroke-width="1.800"/>`
  }
};

(function () {
  const style = document.createElement('style');
  style.textContent = `.card.dressed { background: none; border: 0; outline: 0; border-radius: 0; box-shadow: none; filter: drop-shadow(0 14px 22px #0009); }
    .dressed .hole { display: none; }
    .dressed #again, .dressed #demo { position: relative; z-index: 1; }     /* always above the decorations */
    .dressed .to { font-size: clamp(2rem, 11vw, 3rem); }
    .look { position: absolute; top: 0; left: 0; right: 0; bottom: 0; z-index: -1; pointer-events: none; }
    .look > * { position: absolute; }
    .look svg { width: auto; }
    .look .body { top: 0; left: 0; right: 0; bottom: 0; }
    .look .body > * { position: absolute; }
    @keyframes glimmer { from { opacity: .55; } to { opacity: 1; } }
    ${Object.keys(LOOKS).map(name => LOOKS[name].css.replace(/&/g, `.card.look-${name}`)).join('\n')}`;
  document.head.appendChild(style);
})();

let lookNow = '';
// Puts the card in the design for this animation, or back to plain for anything else
function dressCard(name) {
  lookNow = LOOKS[name] ? name : '';
  $('card').className = lookNow ? `card dressed look-${lookNow}` : 'card';
  $('look').innerHTML = lookNow ? LOOKS[lookNow].art : '';
}
// Shrinks the To and From names until every word fits on a line, so long names don't split
// mid-word. Call it once the card is showing.
function fitNames() {
  for (const el of [$('to'), $('from')]) {
    el.style.fontSize = '';
    el.style.overflowWrap = el.style.wordBreak = 'normal';
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth + 1 && size > 18) el.style.fontSize = (size -= 2) + 'px';
    el.style.overflowWrap = el.style.wordBreak = '';
  }
  if (lookNow && LOOKS[lookNow].fit) LOOKS[lookNow].fit();     // a design that fits itself to the writing
}
addEventListener('resize', () => { if (lookNow && LOOKS[lookNow].fit && !$('reveal').hidden) LOOKS[lookNow].fit(); });

// The small tag for the cartoons to draw, or nothing for the plain one
const miniArt = () => lookNow ? LOOKS[lookNow].mini : '';
