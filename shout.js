'use strict';
// Big moments: level announcements, sweeps between screens, the winners' curtain. In the style of Blots Live (big screen)
// and Letter Drops (phones). Everything here sits on top of the game and never catches a tap.
let shouts = localStorage.getItem('shouts') !== '0';
const layer = (id, ...kids) => { document.getElementById(id)?.remove(); const e = h('div', { id, 'aria-hidden': 'true' }, ...kids); document.body.append(e); return e; };
const each = (n, make) => Array.from({ length: n }, (_, i) => make(i));

/* ---------- Sound: see fx.js ---------- */
const loud = () => typeof muted !== 'undefined' && !muted && shouts;
const HITS = {
  level: () => { SFX.braam(.13, .8); SFX.rise(0, .16); SFX.boom(.13); SFX.thunder(.2, .7); SFX.brass(.16, .25, [196, 294, 392], 1.3); SFX.brass(.42, 1.4, [262, 392, 523, 659], 1.3); SFX.bell(.5, [1047, 1319, 1568, 2093]); },
  hot: () => { SFX.braam(.1); SFX.heart(1.1, 1); SFX.boom(.1, 1.2); SFX.thunder(.18); SFX.brass(.14, .4, [98, 147, 175], 1.5); SFX.boom(.55); SFX.brass(.55, 1.2, [92, 139, 175], 1.5); },
  gold: () => { SFX.timpani(.08, 131); SFX.cheer(.35, 1.5, .7); SFX.boom(.08, .8); SFX.brass(.1, 1, [262, 330, 392, 523], 1.2); SFX.bell(.1, [1047, 1319, 1568, 2093, 2637], 1.4); },
  whoosh: () => SFX.whoosh(0, 1.2),
  curtain: () => { SFX.whoosh(0, 1.3); SFX.boom(.62); SFX.heart(.7, 1); SFX.drums(.8, 1.05); SFX.braam(1.85, .9); SFX.brass(1.85, 1.6, [196, 294, 392, 494, 587], 1.3); SFX.boom(1.85); },
};


/* ---------- The big screen ---------- */
let shoutNow, shoutTimer;
function hush() { shoutTimer?.(); shoutNow = null; document.documentElement.classList.remove('covered'); document.getElementById('shout')?.remove(); document.getElementById('glow')?.remove(); }
// k: level, hot or gold. top: the small sign. big: the words that slam in. sub: one line under them. face: a picture.
function shout({ k = 'level', n = 1, top, big, sub, face, ms = 1700, vista }) {
  if (!shouts) return;
  hush();
  const letters = [...String(say(big)).toUpperCase()], words = [[]];
  letters.forEach((c, i) => (c === ' ' ? words.push([]) : words.at(-1).push([c, i])));
  const text = h('div.huge', { style: `--long:${Math.max(6, letters.length)}` }, words.map(w => h('span.w', {}, w.map(([c, i]) => h('b', { style: `--i:${i}` }, raw(c))))));
  const el = layer('shout', vista && worlds && h('div.vista', {}, worldArt(vista)), h('div.dim'), h('div.rays'), h('div.boomring'), h('div.boomring.two'),
    h(`div.core${face ? '.faced' : ''}`, {}, h('div.wing'), h('div.wing.r'), h('div.rim', {}, h('i')), h('div.band', {}, h('div.shine')), h('div.sparks', {}, calm ? [] : each(12, i => h('i', { style: `left:${4 + i * 8}%;--x:${i * 53 % 50 - 25}px;--y:${-(60 + i * 37 % 70)}px;animation-delay:${.15 + (i * 29 % 100) / 90}s` }))),
      top && h('div.top', {}, top), face && h('div.facebox', {}, face), h('div.txt', {}, text, sub && h('div.sub', {}, sub))));
  el.className = `${k} lv${n} prep`; // everything waits at its first step until the heavy first picture is drawn
  // Long words and names shrink until they fit on one line.
  const box = text.parentNode, wide = Math.max(...[...text.children].map(w => w.offsetWidth));
  if (wide > box.clientWidth) text.style.fontSize = `${parseFloat(getComputedStyle(text).fontSize) * box.clientWidth / wide * .98}px`;
  layer('glow').className = `${k} lv${n}`;
  shoutNow = el;
  const begin = () => {
    if (shoutNow !== el) return;
    el.classList.remove('prep'); document.documentElement.classList.toggle('covered', !!vista && worlds);
    if (loud()) HITS[k]();
    if (!calm) setTimeout(() => {
      if (shoutNow !== el) return;
      if (k === 'gold') { quake(1); party(110); burst(innerWidth / 2, innerHeight / 2, { n: 70, speed: 1, life: 1100 }); return; }
      const hue = k === 'hot' ? '255,140,90' : '255,255,255';
      thunder(innerWidth * .16, innerHeight * .52, { power: 2, hue, quiet: true }); thunder(innerWidth * .84, innerHeight * .52, { power: 2, hue, quiet: true, wait: 160 });
      party(k === 'hot' ? 40 : 100); burst(innerWidth / 2, innerHeight / 2, { n: 60, speed: 1.2, life: 900 });
    }, 150);
    shoutTimer = onScreen(ms, () => { document.documentElement.classList.remove('covered'); el.classList.add('out'); shoutTimer = onScreen(260, () => shoutNow === el && hush(), 300); }, 1000);
  };
  shoutTimer = onScreen(calm ? 0 : 60, begin, 500);
}
// Light sweeping across while one screen changes into the next.
function wipe(k = 'level', n = 1) {
  if (!shouts || calm) return;
  const el = layer('wipe', h('i'), h('i'), h('i')); el.className = `${k} lv${n}`; if (loud()) HITS.whoosh();
  onScreen(950, () => el.remove());
}
// The curtain closes, the results are put behind it, and it opens.
function curtain(words, behind) {
  if (!shouts || calm) return behind();
  hush(); document.getElementById('wipe')?.remove();
  const el = layer('curtain', h('i'), h('i'), h('b', {}, words)); if (loud()) HITS.curtain();
  onScreen(1850, () => { behind(); onScreen(60, () => { el.classList.add('open'); onScreen(1300, () => el.remove()); }, 500); });
}

/* ---------- Levels ---------- */
// The same five steps that Battle and Boss use for their points, in every way of playing. For show only: no points change here.
function levelOf(s) {
  if (s.index < 0 || s.total < 4 || s.mode === 'board') return null;
  const of = Math.min(5, 1 + Math.floor((s.total - 1) / 3)), at = i => 1 + Math.floor(i * of / s.total), n = at(s.index);
  return { n, of, first: s.index === 0 || at(s.index - 1) !== n };
}
const levelDots = l => l && h('div.lvdots', { role: 'img', 'aria-label': `Level ${l.n} of ${l.of}` }, each(l.of, i => h(`i${i + 1 < l.n ? '.done' : i + 1 === l.n ? '.now' : ''}`)));

/* ---------- What the big screen calls out, as one screen changes into the next ---------- */
let leader, before;
function callOut(s) {
  const was = before, l = levelOf(s), n = l?.n ?? 1; before = s.phase;
  document.documentElement.dataset.phase = s.phase;
  if (s.phase === 'lobby') { leader = undefined; callOut.won = false; }
  if (s.phase === 'question' || s.phase === 'lobby') return hush();
  if (!was) return; // this page was just opened in the middle of a game
  if (s.phase === 'ready') {
    if (was !== 'lobby') wipe('level', n);
    const event = s.event && EVENTS[s.event][1], last = l && l.n === l.of;
    if (s.boss && !s.boss.beaten && s.index === 0) return shout({ k: 'hot', top: 'Here it comes', big: BOSSES[s.boss.kind], sub: 'Answer together to win it over', ms: 1900 });
    if (l?.first) return shout({ k: last ? 'hot' : 'level', n, vista: WORLDS[n].key, ms: 2400, top: s.index === 0 ? 'Get ready' : last ? 'Final level' : 'Level up', big: `Level ${n}`, sub: event || (s.stage?.times > 1 ? `${WORLDS[n].name}: ${s.stage.times}× points` : last ? 'Everything to play for!' : WORLDS[n].name) });
    if (s.second?.n === 1) return shout({ k: 'gold', top: 'The hardest questions are back', big: 'Second chance', ms: 1900 });
    if (event) return shout({ k: 'gold', top: 'Surprise!', big: event, sub: eventText(s) });
    if (s.boss?.special) return;
    if (s.index === s.total - 1) return shout({ k: 'hot', top: 'This is it', big: 'Last question', ms: 1400 });
    if (s.question?.double) return shout({ k: 'gold', big: 'Double points', ms: 1300 });
    return s.index === 0 ? shout({ top: s.title, big: 'Get ready', ms: 1400 }) : undefined;
  }
  if (s.phase === 'battle' && l && !l.first) return wipe('hot'); // the big one only at the start of each level
  if (s.phase === 'battle') return shout({ k: s.boss ? 'level' : 'hot', n, top: 'Pick a weapon', big: s.boss ? 'Team turn!' : 'Battle!', ms: 1300 });
  if (s.phase === 'wager') return shout({ k: 'gold', top: 'One question left', big: 'Final wager', ms: 1500 });
  if (s.phase === 'leaderboard') {
    wipe('level', n);
    if (s.boss || s.map || s.mode === 'survival' || s.mode === 'bingo') return s.boss?.beaten && !callOut.won ? (callOut.won = true, shout({ k: 'gold', top: 'You did it', big: 'We won!' })) : undefined;
    const first = (s.teams ? teamRows(s.teams) : s.players)[0], id = first && (s.teams ? `t${first.index}` : first.id), old = leader;
    if (!first || !(first.score > 0)) return;
    leader = id;
    if (old !== undefined && old !== id) shout({ k: 'gold', top: 'New leader', big: first.name, face: !s.teams && first.avatar && avatar(first.avatar), ms: 1600 });
  }
}
// The last seconds: the edge of the screen glows.
const hurry = () => { if (shouts && !document.getElementById('shout')) { layer('glow').className = 'hot slow'; setTimeout(() => document.querySelector('#glow.slow')?.remove(), 5200); } };

/* ---------- Phones: the softer Letter Drops way ---------- */
// A sign, big words and a line stack up while coloured bubbles rise behind them.
function pop3(top, big, sub, ms = 1700) {
  document.getElementById('banner')?.remove();
  const el = layer('banner', calm ? null : h('div.bubbles', {}, each(12, i => h('i', { style: `left:${i * 8.4}%;--s:${1.6 + (i * 37 % 10) / 4}rem;--c:var(--c${i % 5 + 1});animation-delay:${(i * 29 % 40) / 100}s` }))), h('span', {}, top), h('h2', {}, big), sub && h('p', {}, sub));
  onScreen(ms, () => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, 800);
}
function phoneCall(s) {
  const l = levelOf(s), r = s.result, key = `${s.phase}${s.index}`;
  if (['question', 'battle', 'wager', 'lobby'].includes(s.phase)) document.getElementById('banner')?.remove(); // never in the way of an answer
  if (phoneCall.last === key) return;
  const was = phoneCall.last; phoneCall.last = key;
  if (!was) return;
  if (s.phase === 'ready' && l?.first) pop3(s.index === 0 ? 'Get ready' : l.n === l.of ? 'Final level' : 'Level up', `Level ${l.n}`, null, 1500);
  else if (s.phase === 'reveal' && r?.correct && [3, 5, 10, 15, 20].includes(r.streak)) pop3('Amazing!', `${r.streak} in a row`, null, 1400);
}
