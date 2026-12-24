'use strict';
const GAME_NAME = 'Quickfire'; // rename the game here

// On phones, lang.js swaps this for a translator. raw() marks words people wrote themselves, which are never translated.
let say = s => s;
const raw = s => document.createTextNode(String(s));
// Translations the host prepared for the question on screen, in known. Each page decides how to use them:
// plain() is the text to show, beside() is the same text in the other language, to go under it, and tongue() is what to read it aloud in.
let known = {}, plain = s => s, beside = () => null, tongue = () => '';
const under = s => beside(s) && h('small.orig', { dir: 'auto' }, raw(beside(s)));
const word = s => (plain(s) !== s || beside(s) ? h('span', { dir: 'auto' }, raw(plain(s)), under(s)) : raw(s));
const learn = words => { known = words ?? {}; };
const RTL = /^(ar|he|fa|ur|ps|yi|dv|ckb|sd|ug)\b/; // written from right to left

// Build an element. Strings always become text, so nicknames can never inject markup.
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (let [k, v] of Object.entries(props)) {
    if (k === 'placeholder' || k === 'title' || k === 'aria-label') v = say(v);
    if (k in el && k !== 'list') el[k] = v; else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false).map(k => (typeof k === 'string' ? say(k) : k)));
  return el;
}
/* ---------- The host's own look ---------- */
let brand = { name: '', welcome: '', logo: null, back: null, one: '', two: '', ...(typeof BRAND === 'undefined' ? {} : BRAND) };
const rgbOf = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hexOf = v => `#${v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
const light = c => { const [r, g, b] = rgbOf(c).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const blend = (a, b, k) => { const x = rgbOf(a), y = rgbOf(b); return hexOf(x.map((v, i) => v + (y[i] - v) * k)); };
// Dark brand colours are lightened for words and lines, so they stay readable on the dark background.
const lift = c => { let k = 0; while (light(blend(c, '#ffffff', k)) < .3 && k < 1) k += .05; return blend(c, '#ffffff', k); };
const webbed = typeof QFWEB !== 'undefined'; // the online edition, which has no installed app behind it
// Pictures come in while everyone waits in the lobby, so questions appear at once.
const fetched = new Set();
function preload(names) { for (const n of names ?? []) if (!fetched.has(n)) { fetched.add(n); const i = new Image(); i.decoding = 'async'; i.src = `media/${n}`; preload.kept.push(i); } }
preload.kept = [];
function applyBrand() {
  const el = document.documentElement, set = (k, v) => (v ? el.style.setProperty(k, v) : el.style.removeProperty(k)), one = brand.one || brand.two, two = brand.two || brand.one;
  const a = one && lift(one), b = two && lift(two), mid = one && blend(one, two, .5);
  set('--c1', a); set('--c5', b); set('--c4', one && lift(mid)); set('--spec', one && `linear-gradient(90deg,${a},${lift(mid)},${b})`); set('--hot', one && `linear-gradient(120deg,${one},${two})`);
  set('--press', one && `linear-gradient(120deg,${one},${two})`);
  set('--onhot', one && (Math.max(light(one), light(two)) > .3 ? '#120d2b' : '#fff')); set('--b1', one); set('--b2', two);
  set('--backpic', brand.back && `url(media/${brand.back})`);
  el.classList.toggle('branded', !!one); el.classList.toggle('pictured', !!brand.back);
}
applyBrand();
const brandLogo = () => brand.logo && h('img.blogo', { src: `media/${brand.logo}`, alt: brand.name || 'Logo' });
const aboutLink = () => h('a.about', { href: webbed ? 'about.html' : '/about', target: '_blank' }, '© 2026 CedTEKHub. About, privacy and copyright');
const gameName = () => brand.name || GAME_NAME;

const show = (...kids) => { document.documentElement.classList.remove('ingame'); document.getElementById('app').replaceChildren(...kids.flat().filter(Boolean)); };

let toastTimer;
function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = say(text); t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 3500);
}
async function api(path, body) {
  let res;
  try {
    res = await fetch(path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error("Can't reach the game. Check your Wi-Fi."); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
// Run an action and show its error, if any.
const attempt = fn => async (...args) => { try { return await fn(...args); } catch (e) { toast(e.message); } };

function listen(pin, token, onState) {
  let es, lost, shut = false;
  const open = () => {
  es = new EventSource(`/api/events?pin=${pin}&token=${token}`);
  es.onmessage = e => { clearTimeout(lost); lost = 0; const s = JSON.parse(e.data); if (s.phase === 'gone') { shut = true; es.close(); } onState(s); };
  es.onerror = () => { lost ||= setTimeout(() => toast('Reconnecting…'), 1500);
    // Some browsers give up after one refusal, for example while the computer restarts. Keep trying.
    if (es.readyState === 2 && !shut) { shut = true; setTimeout(() => { if (!stopped) { shut = false; open(); } }, 2000); }
  };
  };
  let stopped = false;
  open();
  return { close() { stopped = shut = true; clearTimeout(lost); es.close(); } };
}

// Each answer has a shape and a colour, so colour is never the only cue.
const SHAPES = [
  'M20 2l5.3 11.6 12.7 1.5-9.4 8.6 2.5 12.5L20 30 8.9 36.2l2.5-12.5L2 15.1l12.7-1.5z',
  'M27 3a17 17 0 1 0 10 25A15 15 0 0 1 27 3z',
  'M23 2L6 23h11l-3 15 19-22H21z',
  'M20 36C-6 19 4 4 13 4c4 0 6 3 7 5 1-2 3-5 7-5 9 0 19 15-7 32z',
];
const SHAPE_NAMES = ['Star', 'Moon', 'Bolt', 'Heart'];
function svg(viewBox, d, label) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', viewBox); p.setAttribute('d', d); p.setAttribute('fill', 'currentColor');
  if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true');
  s.append(p); return s;
}
const shape = i => svg('0 0 40 40', SHAPES[i], SHAPE_NAMES[i]);

let clock;
function timer(remaining, total, onTick) {
  const end = performance.now() + remaining, el = h('div.timer', { role: 'timer' });
  let was;
  const tick = () => {
    const left = Math.max(0, end - performance.now()), s = Math.ceil(left / 1000);
    el.style.setProperty('--p', `${left / total * 100}%`);
    if (s === was) return;
    el.textContent = s; el.classList.toggle('low', s <= 5);
    if (was !== undefined) onTick?.(s);
    was = s;
  };
  clearInterval(clock); clock = setInterval(tick, 100); tick();
  return el;
}
// A device can ask for less movement. The player can still turn the animations on here, and that choice is kept on the device.
const asksCalm = matchMedia('(prefers-reduced-motion: reduce)').matches, calm = asksCalm && localStorage.getItem('motion') !== '1';
if (asksCalm && !calm) for (const sheet of document.styleSheets) {
  let rules; try { rules = sheet.cssRules; } catch { continue; } // the fonts come from another site
  for (const r of rules) if (/prefers-reduced-motion/.test(r.media?.mediaText)) r.media.mediaText = /reduce\)/.test(r.media.mediaText) ? 'not all' : 'all';
}
const motionNote = () => asksCalm && (calm
  ? h('div.motion', {}, h('span', {}, 'Animations are off, because this device asks for less movement.'), h('button.hot', { type: 'button', id: 'moton', onclick: () => { localStorage.setItem('motion', '1'); location.reload(); } }, 'Turn on animations'))
  : h('div.motion.on', {}, h('button', { type: 'button', onclick: () => { localStorage.removeItem('motion'); location.reload(); } }, 'Turn off animations')));

/* ---------- Slow computers ---------- */
// Runs f after ms of pictures that were really drawn, so a title on a slow computer is never gone before it was seen.
// spare: the longest extra wait. It also keeps things going in a tab nobody is looking at.
function onScreen(ms, f, spare = 1200) {
  let left = ms, last = 0, over = false;
  const end = () => { if (over) return; over = true; clearTimeout(late); f(); }, late = setTimeout(end, ms + spare);
  requestAnimationFrame(function run(t) { if (over) return; if (last) left -= Math.min(t - last, 50); last = t; if (left <= 0) end(); else requestAnimationFrame(run); });
  return () => { over = true; clearTimeout(late); };
}
// Smooth mode leaves out blurred glass and soft shadows, which old computers draw very slowly. Every transition stays.
// It comes on by itself when the pictures come too slowly. The teacher can also choose: '1' on, '0' off.
let smooth = false;
const setSmooth = on => { smooth = on; document.documentElement.classList.toggle('smooth', on); dispatchEvent(new Event('smooth')); };
(() => {
  const chosen = localStorage.getItem('smooth');
  if (chosen) return setSmooth(chosen === '1');
  try { // no graphics card at all
    const gl = document.createElement('canvas').getContext('webgl'), info = gl?.getExtension('WEBGL_debug_renderer_info');
    if (!gl || /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) setSmooth(true);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* then the speed decides */ }
  let last = 0, sum = 0, n = 0, slow = 0;
  requestAnimationFrame(function look(t) {
    if (smooth || localStorage.getItem('smooth')) return;
    const d = t - last; last = t;
    if (document.hidden || d > 1500) sum = n = 0;
    else { sum += d; n++; if (sum > 2000) { slow = sum / n > 34 ? slow + 1 : 0; sum = n = 0; if (slow > 1) return setSmooth(true); } }
    requestAnimationFrame(look);
  });
})();
const picture = name => name && h('img.pic', { src: `media/${name}`, alt: '' });

// Weapons: [picture, name, what it does, needs a target]
const WEAPONS = {
  blaster: ['🎉', 'Party popper', 'Pop points off a rival and keep half', true],
  swap: ['🔀', 'Swap', 'Trade places with someone up to 3 ahead', true],
  meteor: ['☄️', 'Meteor', 'Smash the top three rivals at once', false],
  freeze: ['❄️', 'Freeze ray', "Lock a rival's answers for 4 seconds", true],
  fog: ['☁️', 'Fog', "Blur a rival's next question", true],
  leech: ['🧲', 'Leech', "Steal half a rival's next points", true],
  shield: ['🛡️', 'Shield', 'Blocks the next hit or obstacle', false],
  turbo: ['🚀', 'Turbo', 'Your next right answer is worth 1.5×', false],
  storm: ['⚡', 'Thunderstorm', 'Lightning strikes four rivals', false],
};
// Race tracks. Each has its own obstacles: [picture, name, what happened to you]
const SHIELDED = ['🛡️', 'Shield', 'Your shield cleared an obstacle'];
const THEMES = {
  road: { name: 'City road', icon: '🛣️', kinds: { wall: ['🧱', 'Wall', 'You hit a wall and stopped'], mud: ['🟤', 'Mud', 'Mud slowed you down'], oil: ['🛢️', 'Oil', 'You slipped back on oil'], boost: ['⚡', 'Boost', 'Boost pad! You shot ahead'] } },
  space: { name: 'Space', icon: '🚀', kinds: { wall: ['🪨', 'Asteroid', 'You bumped into an asteroid and stopped'], mud: ['🌌', 'Stardust', 'Thick stardust slowed you down'], hole: ['🕳️', 'Black hole', 'A black hole dragged you back'], boost: ['🌟', 'Star power', 'Star power! You shot ahead'] } },
  jungle: { name: 'Jungle', icon: '🌴', kinds: { wall: ['🪵', 'Fallen tree', 'A fallen tree stopped you'], mud: ['🐊', 'Swamp', 'You waded slowly past a crocodile'], monkey: ['🐒', 'Cheeky monkey', 'A monkey ran off with a weapon, or some of your points'], boost: ['🌿', 'Vine', 'You swung ahead on a vine'] } },
  ocean: { name: 'Underwater', icon: '🌊', kinds: { wall: ['🪸', 'Coral reef', 'A coral reef stopped you'], mud: ['🐙', 'Octopus', 'An octopus held you back'], current: ['🌀', 'Current', 'The current pushed you back'], currentup: ['🌀', 'Current', 'The current swept you forward'], boost: ['🐬', 'Dolphin', 'A dolphin gave you a ride'] } },
};
const obstacle = (track, kind) => (kind === 'shielded' ? SHIELDED : THEMES[track?.theme ?? 'road'].kinds[kind] ?? SHIELDED);
// Surprise rounds: [picture, name, what it means]
const EVENTS = {
  double: ['✨', 'Double points', 'Everything is worth twice as much'], lightning: ['⚡', 'Lightning round', 'Half the time'], comeback: ['📈', 'Comeback', 'The bottom half scores double'],
  jackpot: ['🌟', 'Jackpot', 'The first right answer wins 500 extra'], shields: ['🛡️', 'Shields for all', 'Everyone gets protection'], gift: ['🎁', 'Weapon drop', 'Everyone gets a free weapon'], heart: ['💖', 'Second chance', 'A right answer wins back a life'],
};
const eventText = s => (s.event === 'lightning' && s.mode !== 'survival' ? 'Half the time, 1.5× the points' : s.event === 'shields' && s.boss ? 'The team shield goes up' : EVENTS[s.event][2]);
const BADGES = {
  first: ['🎈', 'First game', 'Finish a game'], winner: ['🥇', 'Winner', 'Win a game'], perfect: ['💯', 'Perfect', 'Get every question right, at least 5'], streak: ['🔥', 'On fire', 'Get 5 right in a row'],
  boss: ['👾', 'Boss beater', 'Help beat a boss'], survivor: ['❤️', 'Survivor', 'Be the last one standing'], gambler: ['🎲', 'All in', 'Bet everything and win'], regular: ['📅', 'Regular', 'Play 10 games'],
  hundred: ['🧠', 'Brainbox', 'Get 100 right'], champion: ['🏆', 'Champion', 'Win 10 games'], veteran: ['🎖️', 'Veteran', 'Play 50 games'], thousand: ['🚀', 'Genius', 'Get 1,000 right'],
};
const hearts = p => h('span.hearts', { role: 'img', 'aria-label': p.out ? 'Out' : `${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left` }, p.out ? '💤' : '❤️'.repeat(p.lives) + '🖤'.repeat(3 - p.lives));
const starBar = p => h('div.starbar', { role: 'img', 'aria-label': `${p.total - p.from} of ${p.to - p.from} to the next star level` }, h('i', { style: `width:${(p.total - p.from) / (p.to - p.from) * 100}%` }));

/* ---------- Showing questions ---------- */
// A row of underscores is a gap. It's filled in once the answer is out.
const GAP = /_{3,}/;
const asked = (q, fill) => {
  if (!GAP.test(q.text) || q.type !== 'type') return [word(q.text)];
  const t = GAP.test(plain(q.text)) ? plain(q.text) : q.text, at = t.search(GAP);
  return [raw(t.slice(0, at)), h(`span.gap${fill ? '.filled' : ''}`, fill ? {} : { 'aria-label': 'blank' }, raw(fill ? plain(fill) : '\u2003\u2003\u2003')), raw(t.slice(at + GAP.exec(t)[0].length)), under(q.text)];
};
const solution = q => q.type === 'quiz' ? q.correct.map(i => plain(q.options[i])).join(' / ') : ['slider', 'duel'].includes(q.type) ? num(q.answer) : q.type === 'puzzle' ? q.options.map(plain).join(', ') : q.type === 'match' ? q.options.map((o, i) => `${plain(o)} = ${plain(q.pairs[i])}`).join(', ') : q.type === 'spot' ? say('the marked place') : plain(q.options[0]);
// Left out when it would only repeat the answer. A translation of it is still shown to players who asked for one.
const repeats = q => plain(q.why) === q.why && !beside(q.why) && (q.type === 'match' ? (q.pairs ?? []).every(p => q.why.includes(p.replace(/\.$/, ''))) : q.type === 'quiz' && (q.correct ?? []).some(i => simplify(q.options[i]) === simplify(q.why)));
const why = q => q.why && !repeats(q) && h('p.why', {}, h('span', { 'aria-hidden': 'true' }, '💡'), h('span', {}, word(q.why)));
// A picture with the right place ringed, and where people tapped.
const spotPicture = (q, taps = []) => h('div.spotpic', {}, h('img', { src: `media/${q.image}`, alt: '' }), q.x !== undefined && h('span.target', { style: `left:${q.x}%;top:${q.y}%;width:${q.r * 2}%` }), taps.map(t => h(`span.tap${t.ok ? '.ok' : ''}`, { style: `left:${t.x}%;top:${t.y}%` }, t.avatar ? avatar(t.avatar) : null)));
const aloud = q => [plain(q.text).replace(GAP, ` ${say('blank')} `), ...(['slider', 'duel'].includes(q.type) ? [] : q.options.map((o, i) => (q.type === 'match' ? plain(o) : `${i + 1}: ${plain(o)}`))), ...(q.type === 'match' ? [say('goes with one of'), ...q.pairs.map(plain)] : [])].join('. ');
function speak(text, inLang = tongue()) { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); if (inLang) u.lang = inLang; speechSynthesis.speak(u); }
function popup(title, ...body) {
  const d = h('dialog.panel', { 'aria-label': title });
  d.append(h('div.stack', {}, h('div.row', {}, h('h2.grow', {}, title), h('button', { type: 'button', onclick: () => d.close() }, 'Close')), ...body));
  d.onclose = () => { d.querySelectorAll('audio').forEach(a => a.pause()); d.remove(); };
  document.body.append(d); d.showModal();
  return d;
}
const LEVELS = ['', 'Rookie', 'Fighter', 'Hero', 'Champion', 'Legend'];
const status = p => [p.shield && '🛡️', p.turbo && '🚀', p.frozen && '❄️'].filter(Boolean).join('');

// Teams use the same ranking rows as players, with a coloured badge in place of an avatar.
const teamBadge = t => h(`span.tb.t${t.index}`, {}, [...t.name][0]);
const teamRows = teams => teams.map(t => ({ ...t, id: `t${t.index}`, badge: teamBadge(t) }));

// Ranking rows. With move on, they start in last round's order and race to the new one.
function race(players, { limit = 8, move = false, meter = false, lives = false } = {}) {
  const el = h('div.race'), top = Math.max(1, players[0]?.score ?? 1);
  const old = [...players].sort((a, b) => (a.before?.rank ?? 999) - (b.before?.rank ?? 999)).map(p => p.id);
  players.slice(0, limit).forEach((p, i) => {
    const was = p.before?.score ?? 0, change = move && p.before ? p.before.rank - p.rank : 0, score = h('b', {}, p.away === undefined ? num(move ? was : p.score) : p.place ? 'Bingo!' : `${p.away} to go`);
    const row = h('div.lane', { 'data-id': p.id ?? '' }, h('b', {}, p.rank), p.badge ?? avatar(p.avatar), h('span.who', {}, raw(p.name), p.level > 1 && h('span.lv', { title: LEVELS[p.level] }, `Lv ${p.level}`), p.level && status(p) ? h('span.st', {}, status(p)) : null, lives && hearts(p), change ? h(change > 0 ? 'small' : 'small.down', {}, change > 0 ? ` ▲${change}` : ` ▼${-change}`) : null), score);
    if (p.score > 0 && p.rank <= 3) row.classList.add(`r${p.rank}`);
    if (p.streak >= 3) row.querySelector('.who').append(h('span.flame', { title: `${p.streak} in a row` }, svg('0 0 24 24', 'M13 1c1 5 7 7 7 14a8 8 0 0 1-16 0c0-4 2-6 4-9 0 3 1 4 2 5 2-3 3-6 3-10z'), String(p.streak)));
    if (change > 0) row.classList.add('climb');
    if (p.me) row.classList.add('me');
    if ((lives && p.out) || p.tried) row.classList.add('gone');
    const fill = h('i', { style: `width:${p.score / top * 100}%` });
    if (meter) row.append(h('div.meter', {}, fill));
    el.append(row);
    if (!move || p.away !== undefined) return;
    if (calm) { score.textContent = num(p.score); return; }
    const t0 = performance.now() + 500;
    requestAnimationFrame(function count(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / 900));
      score.textContent = num(Math.round(was + (p.score - was) * k));
      if (k < 1 && row.isConnected) requestAnimationFrame(count); else score.textContent = num(p.score);
    });
    requestAnimationFrame(() => {
      const gap = row.offsetHeight + (parseFloat(getComputedStyle(el).rowGap) || 0), from = Math.min(limit, old.indexOf(p.id)) - i;
      row.animate([{ transform: `translateY(${from * gap}px)` }, { transform: 'none' }], { duration: 900, delay: 500, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'backwards' });
      if (meter) fill.animate([{ width: `${was / top * 100}%` }, { width: `${p.score / top * 100}%` }], { duration: 900, delay: 500, easing: 'ease-out', fill: 'backwards' });
    });
  });
  return el;
}
const num = n => n.toLocaleString();
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10] || 'th');
