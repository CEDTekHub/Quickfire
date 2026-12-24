'use strict';
// The effects engine: lightning, explosions, weapon attacks, shaking, and the sound that goes with them.
// Used on the big screen and on phones. Sound only comes from the big screen.
const fxOn = () => !calm && (typeof shouts === 'undefined' || shouts);
const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;

/* ---------- Sound desk: everything runs through one limiter, with a hall echo, so loud moments hit hard without crackling ---------- */
let desk;
function bus(kind = 'dry') {
  if (!desk || desk.audio !== audio) {
    const out = audio.createDynamicsCompressor(), dry = audio.createGain(), hall = audio.createConvolver(), wet = audio.createGain(), tune = audio.createGain();
    out.threshold.value = -14; out.knee.value = 8; out.ratio.value = 9; out.attack.value = .002; out.release.value = .22; dry.gain.value = 1.5; wet.gain.value = .85; tune.gain.value = .8;
    const n = audio.sampleRate * 2.4, b = audio.createBuffer(2, n, audio.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    hall.buffer = b;
    // A little warmth: rounds off peaks, so small classroom speakers sound bigger.
    const warm = audio.createWaveShaper(), curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 1.7) / Math.tanh(1.7); } warm.curve = curve; warm.oversample = '2x';
    dry.connect(warm).connect(out); hall.connect(wet).connect(out); tune.connect(out); out.connect(audio.destination);
    desk = { audio, dry, hall, tune };
  }
  return desk[kind];
}
// Music steps back for a moment, so a hit is felt.
function duck(s = .9) { if (!desk) return; const g = desk.tune.gain, t = audio.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(.12, t); g.linearRampToValueAtTime(.8, t + s); }
const hearing = () => typeof muted !== 'undefined' && !muted;
let static1;
// One sound: a tone or a hiss, that can slide in pitch and brightness. echo: how much goes to the hall.
function tone({ w = 0, d = .4, v = .1, f = 220, to, type = 'sine', cut, cto, q = 1, echo = 0, pan = 0, into = 'dry' }) {
  if (!hearing()) return;
  audio ||= new AudioContext();
  const t = audio.currentTime + w, g = audio.createGain(), hiss = type === 'noise', o = hiss ? audio.createBufferSource() : audio.createOscillator(); let x = o;
  if (hiss) {
    if (!static1) { static1 = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const b = static1.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
    o.buffer = static1; o.loop = true;
  } else { o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); }
  if (cut) { const b = audio.createBiquadFilter(); b.Q.value = q; b.frequency.setValueAtTime(cut, t); if (cto) b.frequency.exponentialRampToValueAtTime(cto, t + d); x = x.connect(b); }
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  x = x.connect(g);
  if (pan) { const p = audio.createStereoPanner(); p.pan.value = pan; x = x.connect(p); }
  x.connect(bus(into)); if (echo) { const e = audio.createGain(); e.gain.value = echo; x.connect(e).connect(bus('hall')); }
  o.start(t, hiss ? Math.random() : undefined); o.stop(t + d + .05);
}
const SFX = {
  boom: (w = 0, v = 1) => { duck(); tone({ w, d: 1.7, v: .55 * v, f: 58, to: 22 }); tone({ w, d: .035, v: .5 * v, type: 'noise', cut: 6000, cto: 2000 }); tone({ w: w + .03, d: .9, v: .16 * v, type: 'sawtooth', f: 92, to: 38, cut: 700, cto: 120, echo: .5 }); tone({ w, d: 1.1, v: .8 * v, f: 130, to: 26, echo: .5 }); tone({ w, d: .5, v: .5 * v, type: 'noise', cut: 1800, cto: 90, echo: .6 }); tone({ w, d: .08, v: .5 * v, type: 'square', f: 90, to: 40 }); },
  crack: (w = 0, v = 1) => { for (let i = 0; i < 5; i++) tone({ w: w + i * rnd(.02, .05), d: .1, v: .5 * v, type: 'noise', cut: rnd(3000, 9000), cto: 900 }); },
  thunder: (w = 0, v = 1) => { SFX.crack(w, v); duck(1.6); tone({ w: w + .05, d: 2.6, v: .75 * v, type: 'noise', cut: 700, cto: 45, echo: 1 }); tone({ w: w + .1, d: 1.8, v: .6 * v, f: 74, to: 24, echo: .5 }); tone({ w: w + .5, d: 1.7, v: .35 * v, type: 'noise', cut: 260, cto: 40, pan: rnd(-.7, .7) }); },
  rise: (w = 0, d = .8, v = 1) => { tone({ w, d, v: .22 * v, type: 'noise', cut: 300, cto: 8000, q: 3, echo: .3 }); tone({ w, d, v: .12 * v, type: 'sawtooth', f: 90, to: 720, cut: 500, cto: 4000 }); },
  // The deep film-trailer blast.
  braam: (w = 0, v = 1) => { duck(1.8); for (const f of [36.7, 55, 73.4, 110.5, 146.2]) tone({ w, d: 2.3, v: .15 * v, type: 'sawtooth', f, to: f * .985, cut: 1600, cto: 180, q: 2, echo: .5 }); tone({ w, d: 2, v: .5 * v, f: 55, to: 34 }); tone({ w, d: .5, v: .3 * v, type: 'noise', cut: 900, cto: 120, echo: .7 }); },
  timpani: (w = 0, f = 98, v = 1) => { tone({ w, d: .9, v: .6 * v, f, to: f * .8, echo: .5 }); tone({ w, d: .06, v: .3 * v, type: 'noise', cut: 1200, cto: 300 }); },
  heart: (w = 0, n = 3, gap = .82) => { for (let i = 0; i < n; i++) { tone({ w: w + i * gap, d: .2, v: .8, f: 74, to: 38 }); tone({ w: w + i * gap + .19, d: .22, v: .55, f: 62, to: 32 }); } },
  gong: (w = 0, v = 1) => [87, 131, 164, 233, 311, 466, 622].forEach((f, i) => tone({ w, d: 3.4 - i * .3, v: .13 * v / (1 + i * .3), f, to: f * .992, echo: .9 })),
  // A hall full of children: many little voices plus clapping.
  cheer: (w = 0, d = 2.6, v = 1) => { for (let i = 0; i < 9; i++) { const f = rnd(420, 900); tone({ w: w + rnd(0, .3), d: d * rnd(.6, 1), v: .035 * v, type: 'sawtooth', f, to: f * rnd(1.05, 1.4), cut: rnd(900, 1900), q: 4, pan: rnd(-.9, .9), echo: .5 }); } tone({ w, d, v: .22 * v, type: 'noise', cut: 1100, cto: 1700, q: 1.2, echo: .5 }); tone({ w, d: d * .9, v: .1 * v, type: 'noise', cut: 2900, cto: 2100, q: 2, pan: .5 }); for (let i = 0; i < d * 16; i++) tone({ w: w + .15 + rnd(0, d * .85), d: .03, v: .12 * v, type: 'noise', cut: rnd(1200, 2600), q: 2, pan: rnd(-.9, .9), echo: .3 }); },
  whoosh: (w = 0, v = 1) => tone({ w, d: .5, v: .4 * v, type: 'noise', cut: 300, cto: 4200, q: 1.5, echo: .2, pan: rnd(-.5, .5) }),
  brass: (w, d, notes, v = 1) => notes.forEach(f => { tone({ w, d, v: .11 * v, type: 'sawtooth', f, cut: 3400, cto: 700, echo: .4 }); tone({ w, d, v: .07 * v, type: 'sawtooth', f: f * 1.006, cut: 2400, cto: 500 }); }),
  bell: (w, notes, v = 1) => notes.forEach((f, i) => tone({ w: w + i * .07, d: 1.2, v: .08 * v, f, echo: .8 })),
  laser: (w = 0) => { tone({ w, d: .35, v: .25, type: 'sawtooth', f: 1900, to: 120, cut: 6000, cto: 500, echo: .3 }); tone({ w, d: .3, v: .2, type: 'square', f: 950, to: 60 }); },
  ice: (w = 0) => { SFX.bell(w, [2093, 2637, 3136, 3951], 1.3); tone({ w, d: .6, v: .2, type: 'noise', cut: 9000, cto: 3000, q: 4, echo: .7 }); },
  fire: (w = 0) => { tone({ w, d: 1.1, v: .45, type: 'noise', cut: 400, cto: 2600, echo: .3 }); tone({ w, d: 1, v: .3, type: 'sawtooth', f: 70, to: 150, cut: 600 }); },
  dark: (w = 0) => { tone({ w, d: 1.2, v: .3, type: 'sawtooth', f: 150, to: 42, cut: 900, cto: 120, echo: .8 }); tone({ w, d: 1, v: .2, f: 300, to: 70, echo: .8 }); },
  drums: (w, d) => { const n = Math.floor(d / .075); for (let i = 0; i < n; i++) { const k = i / n; tone({ w: w + i * .075, d: .11, v: .1 + .34 * k, type: 'noise', cut: 1500, cto: 300 }); if (i % 2 === 0) tone({ w: w + i * .075, d: .14, v: .12 + .3 * k, f: 120, to: 60 }); } },
  roar: (w = 0) => { tone({ w, d: 1.3, v: .4, type: 'sawtooth', f: 110, to: 46, cut: 900, cto: 200, q: 5, echo: .7 }); tone({ w, d: 1.2, v: .3, type: 'square', f: 73, to: 38, cut: 500 }); tone({ w, d: 1.1, v: .3, type: 'noise', cut: 700, cto: 180, q: 3 }); },
  win: (w = 0) => { SFX.boom(w); SFX.timpani(w, 131); SFX.timpani(w + .24, 131); SFX.timpani(w + .48, 87, 1.2); SFX.cheer(w + .6, 3.4); SFX.brass(w, .22, [262, 330, 392]); SFX.brass(w + .24, .22, [262, 330, 392]); SFX.brass(w + .48, 1.8, [349, 440, 523, 698], 1.2); SFX.bell(w + .55, [1047, 1319, 1568, 2093, 2637, 3136], 1.2); },
};

/* ---------- Drawing on top of everything ---------- */
let sky, pen, things = [], drawing = 0, ratio = 1;
function canvas() {
  if (!sky?.isConnected) { sky = h('canvas', { id: 'fx', 'aria-hidden': 'true' }); document.body.append(sky); pen = sky.getContext('2d'); size(); }
}
// Drawn a little coarser on huge screens, so old classroom computers keep up.
function size() { if (!sky) return; ratio = Math.min(smooth ? .75 : 1.5, devicePixelRatio || 1, (smooth ? 960 : 1600) / innerWidth); sky.width = innerWidth * ratio; sky.height = innerHeight * ratio; }
addEventListener('resize', size); addEventListener('smooth', size);
function add(thing) {
  if (!fxOn()) return;
  canvas(); thing.born = performance.now() + (thing.wait ?? 0); things.push(thing);
  if (things.length > 60) things.splice(0, things.length - 60);
  drawing ||= requestAnimationFrame(frame);
}
function frame(now) {
  pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, innerWidth, innerHeight);
  things = things.filter(x => { const k = (now - x.born) / x.life; if (k < 0) return true; if (k >= 1) { x.end?.(); return false; } pen.save(); x.draw(k, now - x.born); pen.restore(); return true; });
  if (things.length) drawing = requestAnimationFrame(frame); else { drawing = 0; pen.clearRect(0, 0, innerWidth, innerHeight); }
}
const unit = () => Math.min(innerWidth, innerHeight) / 100;

function zigzag(x0, y0, x1, y1, rough) {
  let list = [[x0, y0], [x1, y1]];
  for (let spread = Math.hypot(x1 - x0, y1 - y0) * rough; spread > 4; spread /= 2) list = list.flatMap((p, i) => { const q = list[i + 1]; if (!q) return [p]; const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, d = rnd(-spread, spread); return [p, [(p[0] + q[0]) / 2 + Math.cos(a) * d, (p[1] + q[1]) / 2 + Math.sin(a) * d]]; });
  return list;
}
const trace = (list, w, style) => { pen.lineWidth = w; pen.strokeStyle = style; pen.beginPath(); list.forEach((p, i) => pen[i ? 'lineTo' : 'moveTo'](...p)); pen.stroke(); };
// One bolt, with side branches, that flickers and fades.
function bolt(x0, y0, x1, y1, { hue = '150,190,255', w = 1, life = 420, wait = 0 } = {}) {
  const make = () => { const main = zigzag(x0, y0, x1, y1, .16), out = [[main, 1]]; for (let i = 0; i < 5; i++) { const p = main[Math.floor(rnd(.1, .85) * main.length)], a = Math.atan2(y1 - y0, x1 - x0) + rnd(-.9, .9), l = Math.hypot(x1 - x0, y1 - y0) * rnd(.12, .32); out.push([zigzag(p[0], p[1], p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, .18), .45]); } return out; };
  let shapes = make(), at = 0;
  add({ life, wait, draw(k, ms) {
    if (ms - at > 90 && k < .6) { shapes = make(); at = ms; }
    const a = k < .5 ? 1 : (1 - k) * 2, u = unit() * w; pen.globalCompositeOperation = 'lighter'; pen.lineCap = pen.lineJoin = 'round';
    for (const [list, part] of shapes) { trace(list, u * 3.4 * part, `rgba(${hue},${.14 * a})`); trace(list, u * 1.3 * part, `rgba(${hue},${.5 * a})`); trace(list, u * .42 * part, `rgba(255,255,255,${a})`); }
  } });
}
// Sparks, embers, ice or smoke thrown out from one point.
function burst(x, y, { n = 40, hues = ['255,210,40', '255,70,160', '70,230,255', '255,255,255'], speed = 1, life = 900, fall = 1, big = 1, glow = true, wait = 0, up = 0, shape = 'dot' } = {}) {
  const u = unit(), bits = Array.from({ length: n }, (_, i) => { const a = rnd(0, TAU), v = rnd(.25, 1) ** 1.4 * 62 * speed * u; return { x: Math.cos(a) * v, y: Math.sin(a) * v - up * u * 40, r: rnd(.25, 1.1) * big * u, c: hues[i % hues.length], s: rnd(.6, 1), t: rnd(0, TAU) }; });
  add({ life, wait, draw(k) {
    if (glow) pen.globalCompositeOperation = 'lighter';
    const go = 1 - (1 - k) ** 3;
    for (const b of bits) {
      if (k > b.s) continue;
      const a = 1 - k / b.s, px = x + b.x * go, py = y + b.y * go + fall * u * 30 * k * k; pen.fillStyle = `rgba(${b.c},${a})`;
      if (shape === 'shard') { pen.save(); pen.translate(px, py); pen.rotate(b.t + k * 4); pen.beginPath(); pen.moveTo(0, -b.r * 3); pen.lineTo(b.r, 0); pen.lineTo(0, b.r * 3); pen.lineTo(-b.r, 0); pen.fill(); pen.restore(); }
      else { pen.beginPath(); pen.arc(px, py, b.r * (shape === 'smoke' ? 3 + k * 7 : 1), 0, TAU); pen.fill(); }
    }
  } });
}
const ring = (x, y, { hue = '255,150,220', to = 40, w = 2.4, life = 620, wait = 0 } = {}) => add({ life, wait, draw(k) { const go = 1 - (1 - k) ** 3, u = unit(); pen.globalCompositeOperation = 'lighter'; pen.lineWidth = w * u * (1 - k); pen.strokeStyle = `rgba(${hue},${1 - k})`; pen.beginPath(); pen.arc(x, y, to * u * go, 0, TAU); pen.stroke(); } });
const blaze = (x, y, { hue = '255,130,200', to = 22, life = 380, wait = 0 } = {}) => add({ life, wait, draw(k) { const r = to * unit() * (.4 + k * .6), g = pen.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${1 - k})`); g.addColorStop(.3, `rgba(${hue},${.85 * (1 - k)})`); g.addColorStop(1, `rgba(${hue},0)`); pen.globalCompositeOperation = 'lighter'; pen.fillStyle = g; pen.fillRect(x - r, y - r, r * 2, r * 2); } });
// One soft flash. Never more than about two in a second, so it stays safe for people who react to flashing light.
let flashed = 0;
function flash(hue = '190,215,255', strong = .34) {
  if (!fxOn() || performance.now() - flashed < 550) return;
  flashed = performance.now();
  const el = h('div', { id: 'flash', 'aria-hidden': 'true', style: `background:rgb(${hue})` }); document.body.append(el);
  el.animate([{ opacity: 0 }, { opacity: strong, offset: .12 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => el.remove();
}
// The whole screen shakes. power 1 is a nudge, 3 is an earthquake.
function quake(power = 1, ms = 380) {
  if (!fxOn()) return;
  const app = document.getElementById('app'), n = Math.round(ms / 45), steps = Array.from({ length: n }, (_, i) => { const k = (1 - i / n) * power; return { transform: `translate(${rnd(-.75, .75) * k}vmin,${rnd(-.75, .75) * k}vmin) rotate(${rnd(-.28, .28) * k}deg)` }; });
  app.animate([{ transform: 'none' }, ...steps, { transform: 'none' }], { duration: ms });
  if (typeof muted === 'undefined') navigator.vibrate?.(Math.min(220, 60 * power));
}
// Lightning from the sky to one spot, with thunder.
function thunder(x = innerWidth * rnd(.15, .85), y = innerHeight * rnd(.55, .95), { power = 2, hue, quiet, wait = 0 } = {}) {
  setTimeout(() => {
    if (fxOn()) { bolt(x + rnd(-.18, .18) * innerWidth, -20, x, y, { hue, w: .6 + power * .3 }); if (power > 2) bolt(x + rnd(-.3, .3) * innerWidth, -20, x, y, { hue, w: .6, wait: 90 }); blaze(x, y, { hue: hue ?? '170,200,255', to: 10 + power * 6 }); burst(x, y, { n: 14 * power, hues: ['255,255,255', hue ?? '150,190,255'], speed: .3 + power * .12, life: 700 }); flash(hue); quake(power, 260 + power * 120); }
    if (!quiet) SFX.thunder(0, .5 + power * .22);
  }, wait);
}

/* ---------- Weapon attacks ---------- */
const GLOW = { blaster: '255,120,60', swap: '120,220,255', meteor: '255,140,40', freeze: '150,225,255', fog: '190,195,225', leech: '190,110,255', shield: '255,90,190', turbo: '255,150,50', storm: '160,190,255', quake: '255,150,60', ink: '70,230,205', fire: '255,110,30', frost: '150,225,255', dark: '190,90,255' };
const hit = (x, y, hue, power = 1, shape) => { blaze(x, y, { hue, to: 16 + power * 7 }); ring(x, y, { hue, to: 18 + power * 9 }); ring(x, y, { hue: '255,255,255', to: 11 + power * 7, w: 1, wait: 70 }); burst(x, y, { n: 26 + power * 16, hues: [hue, '255,255,255', hue], speed: .4 + power * .16, big: .8 + power * .22, shape }); quake(power); };
// A blocked hit: a golden honeycomb flares up.
const dome = (x, y, hue = GLOW.shield) => { const r = 11; add({ life: 800, draw(k) { const u = unit(), a = Math.sin(Math.min(1, k * 1.2) * Math.PI); pen.globalCompositeOperation = 'lighter'; pen.translate(x, y); for (let ringN = 0; ringN < 3; ringN++) { pen.beginPath(); for (let i = 0; i <= 6; i++) pen[i ? 'lineTo' : 'moveTo'](Math.cos(i / 6 * TAU + .52) * r * u * (1 - ringN * .3), Math.sin(i / 6 * TAU + .52) * r * u * (1 - ringN * .3)); pen.fillStyle = `rgba(${hue},${.13 * a})`; pen.fill(); pen.lineWidth = u * .5; pen.strokeStyle = `rgba(${hue},${a})`; pen.stroke(); } } }); ring(x, y, { hue, to: 17 }); };
// A flying thing that leaves a trail. path: 0 to 1 -> [x, y].
function fly1(path, { hue, life = 520, r = 2, then, trail = 16, wait = 0 }) {
  const past = [];
  add({ life, wait, end: then, draw(k) {
    const at = path(k * k * (3 - 2 * k)), u = unit(); past.push(at); if (past.length > trail) past.shift();
    pen.globalCompositeOperation = 'lighter'; past.forEach((p, i) => { const f = i / past.length; pen.fillStyle = `rgba(${hue},${f * .55})`; pen.beginPath(); pen.arc(p[0], p[1], r * u * (.3 + f), 0, TAU); pen.fill(); });
    pen.fillStyle = '#fff'; pen.beginPath(); pen.arc(at[0], at[1], r * u * .6, 0, TAU); pen.fill();
  } });
}
// Plays one attack and calls land() when it hits. Without effects it lands at once.
function strikeWith(item, x0, y0, x1, y1, land = () => {}, blocked = false) {
  const hue = GLOW[item], done = (power, shape) => () => { if (blocked) { dome(x1, y1); SFX.bell(0, [784, 1175, 1568], 1.4); SFX.crack(0, .5); quake(.6); } else hit(x1, y1, hue, power, shape); land(); }, arc = (lift, side = 0) => k => [x0 + (x1 - x0) * k + Math.sin(k * Math.PI) * side, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * lift];
  if (!fxOn()) { ({ freeze: SFX.ice, leech: SFX.dark, fog: SFX.whoosh }[item] ?? SFX.boom)(); return land(); }
  if (item === 'blaster') {
    SFX.rise(0, .25, .7); SFX.laser(.24); if (!blocked) SFX.boom(.34, .8);
    add({ life: 260, draw(k) { pen.globalCompositeOperation = 'lighter'; const r = unit() * (1 + 5 * k), g = pen.createRadialGradient(x0, y0, 0, x0, y0, r); g.addColorStop(0, '#fff'); g.addColorStop(1, `rgba(${hue},0)`); pen.fillStyle = g; pen.fillRect(x0 - r, y0 - r, r * 2, r * 2); } });
    add({ life: 330, wait: 250, draw(k) { const u = unit() * (1 - k) * rnd(.85, 1.15), p = Math.min(1, k * 5), e = [[x0, y0], [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p]]; pen.globalCompositeOperation = 'lighter'; pen.lineCap = 'round'; trace(e, u * 6, `rgba(${hue},.3)`); trace(e, u * 2.8, `rgba(${hue},.9)`); trace(e, u * 1.1, '#fff'); } });
    setTimeout(done(1.5), 330);
  } else if (item === 'meteor') {
    SFX.whoosh(0, 1.4); SFX.fire(0); if (!blocked) SFX.boom(.58, 1.3);
    const sx = x1 + innerWidth * .32, sy = -80; fly1(k => [sx + (x1 - sx) * k, sy + (y1 - sy) * k], { hue, life: 600, r: 4.6, trail: 26, then: () => { done(3)(); if (!blocked) burst(x1, y1, { n: 26, hues: ['90,80,90', '60,50,60'], shape: 'smoke', glow: false, life: 1300, speed: .35, fall: -.4 }); } });
  } else if (item === 'freeze') { SFX.ice(); for (let i = 0; i < 5; i++) fly1(arc(0, (i - 2) * unit() * 5), { hue, life: 420, r: 1.1, wait: i * 45, then: i === 4 ? done(1, 'shard') : undefined }); }
  else if (item === 'fog') { SFX.whoosh(0, 1.2); fly1(arc(60), { hue, life: 480, r: 3, then: () => { land(); if (blocked) return dome(x1, y1); burst(x1, y1, { n: 22, hues: ['200,205,230', '150,155,190'], shape: 'smoke', glow: false, life: 1700, speed: .3, fall: -.2, big: 1.5 }); } }); }
  else if (item === 'leech') {
    SFX.dark(); add({ life: 760, draw(k) { const a = Math.sin(k * Math.PI), pts = zigzag(x0, y0, x1, y1, .07), u = unit(); pen.globalCompositeOperation = 'lighter'; trace(pts, u * 2.6 * a, `rgba(${hue},.4)`); trace(pts, u * .8 * a, `rgba(255,220,255,${a})`); for (let i = 0; i < 9; i++) { const f = (1 - k * 1.6 + i / 9 + 2) % 1; pen.fillStyle = `rgba(${hue},${a})`; pen.beginPath(); pen.arc(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, u * .9, 0, TAU); pen.fill(); } } });
    setTimeout(done(1), 300);
  } else if (item === 'swap') { SFX.whoosh(0, 1.2); SFX.bell(.1, [523, 784, 1047, 1568]); fly1(arc(0, unit() * 22), { hue, life: 560, r: 2.4, then: done(1) }); fly1(k => arc(0, -unit() * 22)(1 - k), { hue: '255,200,110', life: 560, r: 2.4, then: () => { ring(x0, y0, { hue: '255,200,110', to: 16 }); } }); }
  else if (item === 'storm') { setTimeout(() => { bolt(x1 + rnd(-.2, .2) * innerWidth, -20, x1, y1, { hue, w: 1.3 }); done(2)(); flash(hue); SFX.thunder(0, .9); }, 120); }
  else land();
}
// Shields and turbo work on the player who uses them.
function powerUp(item, x, y) {
  if (item === 'shield') { SFX.brass(0, .5, [392, 587, 784]); SFX.bell(.1, [1175, 1568]); if (fxOn()) dome(x, y); return; }
  SFX.fire(); SFX.rise(0, .6); if (fxOn()) { for (let i = 0; i < 3; i++) burst(x, y, { n: 20, hues: ['255,190,70', '255,110,30', '255,255,220'], up: 1.1, speed: .25, fall: -1, life: 700, wait: i * 110 }); ring(x, y, { hue: GLOW.turbo, to: 18 }); }
}
// The boss hits back: a full-screen attack of its own.
function bossBlast(move, x, y, hard = 1) {
  const hue = GLOW[move] ?? GLOW.quake, W = innerWidth, H = innerHeight;
  SFX.roar(); SFX.boom(.42, 1.2);
  if (!fxOn()) return;
  setTimeout(() => {
    if (move === 'fire') { SFX.fire(); for (let i = 0; i < 6; i++) burst(W * (i + .5) / 6, H, { n: 22, hues: ['255,200,80', '255,110,30', '255,50,20'], up: 1.5, speed: .4, fall: -.6, big: 1.7, life: 1200, wait: i * 60 }); }
    else if (move === 'frost') { SFX.ice(); for (let i = 0; i < 6; i++) burst(rnd(.05, .95) * W, rnd(.1, .9) * H, { n: 18, hues: ['190,235,255', '255,255,255'], shape: 'shard', speed: .4, big: 1.5, life: 1100, wait: i * 70 }); }
    else if (move === 'ink') { for (let i = 0; i < 7; i++) burst(rnd(.05, .95) * W, rnd(.1, .8) * H, { n: 9, hues: ['10,40,52', '14,66,72'], shape: 'smoke', glow: false, speed: .16, big: 1.9, life: 1500, wait: i * 60, fall: .7 }); }
    else if (move === 'dark') { SFX.dark(); for (let i = 0; i < 4; i++) ring(x, y, { hue, to: 110, w: 5, life: 1000, wait: i * 130 }); burst(x, y, { n: 60, hues: ['120,50,190', '40,10,80'], shape: 'smoke', glow: false, speed: 1.3, big: 1.6, life: 1300 }); }
    else for (let i = 0; i < 5; i++) bolt(x, y, W * i / 4, H, { hue, w: 1.5, life: 700 });
    hit(x, y, hue, 3); quake(2 + hard, 750); flash(hue, .28);
  }, 420);
}
// Paper confetti from both sides, tumbling down. Drawn in solid colours, so it shows on bright skies too.
const PARTY = ['255,31,135', '255,214,0', '0,214,255', '255,122,26', '60,255,150', '170,90,255'];
function party(n = 90) {
  if (!fxOn()) return;
  const u = unit(), W = innerWidth, H = innerHeight, bits = Array.from({ length: n }, (_, i) => { const left = i % 2; return { x: left ? -10 : W + 10, y: H * rnd(.55, 1), vx: (left ? 1 : -1) * rnd(.15, .95) * W * .62, vy: rnd(.6, 1.25) * H, w: rnd(.7, 1.5) * u, h: rnd(.4, .9) * u, t: rnd(0, TAU), s: rnd(5, 14), c: PARTY[i % PARTY.length] }; });
  add({ life: 3400, draw(k) { const t = k * 1.9; for (const b of bits) { const go = 1 - Math.exp(-2.6 * t), x = b.x + b.vx * go + Math.sin(t * 4 + b.t) * u * 2, y = b.y - b.vy * go * 1.05 + t * t * H * .36; pen.save(); pen.translate(x, y); pen.rotate(b.t + t * b.s * .4); pen.scale(1, Math.cos(t * b.s)); pen.fillStyle = `rgba(${b.c},${k > .8 ? (1 - k) * 5 : 1})`; pen.fillRect(-b.w, -b.h, b.w * 2, b.h * 2); pen.restore(); } } });
}
// Fireworks for the winners.
function fireworks(n = 7) { for (let i = 0; i < n; i++) { const x = rnd(.1, .9) * innerWidth, y = rnd(.08, .42) * innerHeight, hue = PARTY[i % PARTY.length]; setTimeout(() => { burst(x, y, { n: 80, hues: [hue, hue, '255,255,255'], speed: .7, life: 1500, fall: .9 }); blaze(x, y, { hue, to: 9 }); SFX.boom(0, .35); tone({ w: .12, d: .7, v: .09, type: 'noise', cut: 7000, cto: 2500, echo: .6 }); }, i * 330 + rnd(0, 140)); } }

// Tunes, one beat at a time. root: the lowest note. scale: its notes. beat: milliseconds.
const SONGS = {
  lobby: { root: 55, beat: 250, chords: [[0, 7, 12, 16], [-4, 3, 8, 15], [-2, 5, 10, 14], [3, 10, 15, 19]], kick: '1000100010001000', hat: '0010001000100011', lead: 'triangle' },
  garden: { root: 65.4, beat: 215, chords: [[0, 7, 12, 16], [5, 12, 17, 21], [-3, 4, 12, 16], [7, 14, 17, 23]], kick: '1000100010001000', hat: '0010001000100010', lead: 'triangle' },
  ocean: { root: 58.3, beat: 230, chords: [[0, 7, 14, 15], [-4, 8, 12, 15], [3, 10, 14, 19], [-2, 5, 14, 17]], kick: '1000001010000010', hat: '0010101000101010', lead: 'sine' },
  volcano: { root: 49, beat: 180, chords: [[0, 7, 12, 15], [0, 6, 12, 15], [-2, 5, 10, 13], [-4, 3, 8, 12]], kick: '1001001010010010', hat: '1010101010101010', lead: 'sawtooth' },
  storm: { root: 46.2, beat: 165, chords: [[0, 7, 12, 15], [-4, 3, 8, 12], [-5, 2, 7, 11], [0, 7, 15, 19]], kick: '1010001010100010', hat: '1011101110111011', lead: 'sawtooth' },
  space: { root: 55, beat: 150, chords: [[0, 12, 15, 19], [-4, 8, 15, 20], [3, 10, 15, 22], [-2, 10, 14, 17]], kick: '1000100010001010', hat: '0110011001100111', lead: 'square' },
  battle: { root: 49, beat: 135, chords: [[0, 7, 12, 15], [1, 8, 13, 16], [0, 7, 12, 15], [-2, 5, 10, 13]], kick: '1010100110101001', hat: '1010101010101011', lead: 'sawtooth' },
};
function playBeat(song, i) {
  const s = SONGS[song], chord = s.chords[Math.floor(i / 16) % 4], at = i % 16, f = n => s.root * 2 ** (n / 12), into = 'tune', d = s.beat / 1000;
  if (s.kick[at] === '1') tone({ d: .22, v: .34, f: 125, to: 42, into });
  if (at % 8 === 4) { tone({ d: .16, v: .13, type: 'noise', cut: 2600, cto: 700, into }); }
  if (s.hat[at] === '1') tone({ d: .045, v: .035, type: 'noise', cut: 9000, cto: 7000, q: 2, into });
  if (at % 4 === 0 || at === 14) tone({ d: d * 2.4, v: .15, type: 'sawtooth', f: f(chord[0]), cut: 520, cto: 160, into });
  tone({ d: d * 1.7, v: s.lead === 'triangle' || s.lead === 'sine' ? .055 : .026, type: s.lead, f: f(chord[[1, 2, 3, 2][at % 4]] + 24), cut: 3200, cto: 900, into });
  if (at === 0) chord.slice(1).forEach(n => tone({ d: d * 15, v: .018, type: 'sawtooth', f: f(n + 12), cut: 900, cto: 500, into }));
}
