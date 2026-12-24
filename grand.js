'use strict';
// The big set pieces: the welcome page, the instant replay, the winners' stage and the class trophies.

/* ---------- Welcome page ---------- */
const CREST = 'M50 4l38 14v30c0 24-15 39-38 48C27 87 12 72 12 48V18z';
const crest = () => drawing1('div.crest', '0 0 100 100', `<defs>${grad('crA', [[0, '#fff'], [1, '#ffe3f3']])}${grad('crB', [[0, '#ff4fb0'], [1, '#7b1fe0']])}</defs><path d="${CREST}" fill="url(#crA)"/><path d="M50 11l31 11v26c0 20-12 33-31 41-19-8-31-21-31-41V22z" fill="url(#crB)"/><path d="M57 18L30 54h16l-7 28 32-40H54l14-24z" fill="url(#crA)"/>`);
function welcomeScreen(box, more) {
  setWorld('hall');
  const guard = (kind, cls) => { const b = bossArt({ kind, hp: 1, max: 1 }, 'calm'); b.classList.add('guard', cls); return b; };
  setTimeout(() => { if (document.querySelector('.welcome1')) thunder(innerWidth / 2, innerHeight * .3, { power: 2, hue: '255,140,230', quiet: true }); }, 650);
  return h('div.welcome1', {}, h('div.guards', { 'aria-hidden': 'true' }, guard('shadowmaw', 'g-a'), guard('glacior', 'g-b'), guard('inkzilla', 'g-c'), guard('grumblor', 'g-d'), guard('scorchwing', 'g-e')),
    h('div.hero', {}, brandLogo() || crest(), h('h1.metal', {}, raw(gameName())), h('p.lead', {}, brand.welcome ? raw(brand.welcome) : 'Answer fast. Play fair. Take the crown.')),
    h('div.gate', {}, box), h('div.gatemore', {}, more));
}

/* ---------- Instant replay ---------- */
// Shows the best moment of the game again, then carries on.
function replay(m, after) {
  if (!m || !fxOn()) return after();
  hush();
  let over = false; const done = () => { if (over) return; over = true; clearTimeout(timer1); el.classList.add('out'); setTimeout(() => el.remove(), 350); after(); };
  const face = (a, big) => { const e = avatar(a); if (big) e.classList.add('bigface'); return e; };
  const title = { climb: m.to === 1 ? 'From behind to first place!' : 'The biggest climb!', fast: 'The fastest answer!', streak: 'The hottest streak!', hit: 'The biggest hit!' }[m.kind];
  const line = { climb: () => `${m.name}: ${ordinal(m.from)} to ${ordinal(m.to)}`, fast: () => `${m.name}: ${m.time} seconds`, streak: () => `${m.name}: ${m.streak} in a row`, hit: () => (m.target ? `${m.name} hit ${m.target.name} for ${num(m.loss)}` : `${m.name} hit the boss for ${num(m.loss)}`) }[m.kind]();
  const scene = h(`div.scene.s-${m.kind}`);
  if (m.kind === 'climb') {
    const rows = [...m.rows].sort((a, b) => a.to - b.to), was = [...rows].sort((a, b) => a.from - b.from).map(r => r.id);
    scene.append(...rows.map((r, i) => { const e = h(`div.rrow${r.id === m.id ? '.star' : ''}`, {}, h('b', {}, r.to), face(r.avatar), h('span', {}, raw(r.name))), gap = (was.indexOf(r.id) - i) * 112; e.animate([{ transform: `translateY(${gap}%)` }, { transform: `translateY(${gap}%)`, offset: .25 }, { transform: 'none' }], { duration: 2600, easing: 'cubic-bezier(.6,0,.2,1)' }); return e; }));
  } else if (m.kind === 'hit') scene.append(face(m.avatar, true), weaponArt(m.item, '.shotwep'), m.target ? face(m.target.avatar, true) : bossArt(state.boss));
  else scene.append(face(m.avatar, true), h('p.metal.readout', {}, m.kind === 'fast' ? '0.0' : '1'));
  const el = h('div', { id: 'replay' }, h('div.lb.t', {}, h('span.rec', {}, 'Instant replay'), h('button', { id: 'next', onclick: () => done() }, 'Skip')), h('div.inner', {}, h('h1.metal', {}, title), scene, h('h2', {}, line)), h('div.lb.b', {}, h('span', {}, `Question ${m.index + 1}`)));
  document.getElementById('next')?.removeAttribute('id'); document.body.append(el);
  SFX.whoosh(0, 1.3); SFX.drums(.35, 1.7); setTimeout(() => { if (over) return; const r = scene.lastElementChild.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; SFX.win(); if (m.kind === 'hit') { const a = scene.firstElementChild.getBoundingClientRect(); strikeWith(m.item, a.left + a.width / 2, a.top + a.height / 2, x, y); } else { const s = (scene.querySelector('.star') ?? scene).getBoundingClientRect(); hit(s.left + s.width / 2, s.top + s.height / 2, GLOW.shield, 2); } }, 2100);
  const out = scene.querySelector('.readout'), goal = m.kind === 'fast' ? m.time : m.streak, t0 = performance.now();
  if (out) requestAnimationFrame(function run(t) { const k = Math.min(1, Math.max(0, (t - t0 - 300) / 1750)); out.textContent = m.kind === 'fast' ? (goal * k).toFixed(1) : Math.max(1, Math.round(goal * k)); if (k < 1 && !over) requestAnimationFrame(run); });
  const timer1 = setTimeout(done, 4700);
}

/* ---------- The winners' stage ---------- */
const crown = () => drawing1('span.crown', '0 0 64 48', `<defs>${grad(`cn${++artNo}`, GOLD)}</defs><path d="M6 42L2 12l16 12L32 2l14 22 16-12-4 30z" fill="url(#cn${artNo})" stroke="#7a0a8c" stroke-width="2" stroke-linejoin="round"/><path d="M7 38h50" stroke="#fff3c4" stroke-width="2"/><circle cx="32" cy="29" r="4.500" fill="#ff1f87" stroke="#fff" stroke-width="1.500"/><circle cx="17" cy="32" r="3" fill="#3f8cff"/><circle cx="47" cy="32" r="3" fill="#3f8cff"/>`);
const CUPS = { gold: [[0, '#fff3c4'], [.4, '#ffd23d'], [.6, '#e89a00'], [1, '#a85a00']], silver: STEEL, bronze: [[0, '#ffdcb8'], [.45, '#d38b52'], [.6, '#8f4f22'], [1, '#43200a']] };
const cupArt = kind => { const u = `cu${++artNo}`; return drawing1(`span.cupart.c-${kind}`, '0 0 64 64', `<defs>${grad(u, CUPS[kind], 'x1="0" y1="0" x2="1" y2="1"')}</defs><path d="M14 12H4c0 14 6 22 16 23M50 12h10c0 14-6 22-16 23" fill="none" stroke="url(#${u})" stroke-width="5"/><path d="M12 5h40c0 22-6 36-20 38C18 41 12 27 12 5z" fill="url(#${u})" stroke="#1a1206" stroke-width="1.600"/><path d="M28 42h8v9h-8zM18 51h28v8H18z" fill="url(#${u})" stroke="#1a1206" stroke-width="1.600"/><path d="M19 9c0 14 3 23 8 28" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/><path d="M32 13l2.600 5.600 6 .7-4.500 4.100 1.300 6L32 26.400l-5.400 3 1.300-6-4.500-4.100 6-.7z" fill="#fff" opacity=".85"/>`); };
// Before the podium: third place, then the last two face to face, then the champion.
function ceremony(s, after) {
  const all = s.teams ?? s.players, [first, second, third] = all, timers = [], el = h('div', { id: 'cere' }); let over = false;
  const done = () => { if (over) return; over = true; timers.forEach(clearTimeout); speechSynthesis?.cancel(); el.classList.add('bye'); setTimeout(() => el.remove(), 420); after(); };
  if (!first || !fxOn() || s.players.length < 2) return after();
  const at = (ms, go) => timers.push(setTimeout(() => { if (state?.phase !== 'podium') return done(); go(); }, ms)), crew = p => (p.avatars ? h('div.crew', {}, p.avatars.slice(0, 4).map(avatar)) : avatar(p.avatar));
  const pts = p => (p.away === undefined ? `${num(p.score)} points` : p.place ? 'Bingo!' : `${p.away} to go`), stage1 = h('div.act'), cx = innerWidth / 2, cy = innerHeight * .42, tie = second && second.rank === first.rank;
  const sign = n => ({ 1: 'Champion', 2: 'Second place', 3: 'Third place' })[n];
  const set = (n, ...kids) => { el.className = `p${n}`; stage1.replaceChildren(...kids.filter(Boolean)); };
  const letters = name => h('div.name1', { style: `--long:${Math.max(7, [...name].reduce((n, c) => n + (c > '\u2e80' ? 1.6 : 1), 0))}` }, [...name].map((c, i) => h('b', { style: `--i:${i}` }, raw(c === ' ' ? '\u00a0' : c))));
  const hidden1 = (n, p) => set(n, h('div.place1', {}, sign(n)), h('div.star1.hid', {}, crew(p), h('div.q', {}, '?')));
  const show1 = (n, p) => { set(n, h('div.place1', {}, sign(n)), h('div.star1.reveal1', {}, n === 1 && crown(), crew(p), h('div.badge1', {}, h('b', {}, p.rank))), letters(p.name), h('div.score1', {}, pts(p))); };
  el.append(h('div.halo'), h('div.lamps', {}, [8, 30, 70, 92].map((x, i) => h('i', { style: `--x:${x}%;--d:-${i * .6}s` }))), stage1, h('button.skip1', { id: 'next', onclick: done }, 'Skip'));
  document.getElementById('next')?.removeAttribute('id'); document.body.append(el);
  let t = 0;
  if (third) {
    at(t, () => { hidden1(3, third); SFX.whoosh(0, 1.2); SFX.drums(.1, 1.5); });
    at(t += 1650, () => { show1(3, third); SFX.boom(0, 1); SFX.gong(0, .8); SFX.cheer(.15, 1.8, .7); hit(cx, cy, '90,255,160', 2); party(40); }); t += 2900;
  }
  if (second) {
    const top = Math.max(1, first.score), sides = [second, first].sort(() => Math.random() - .5), bars = new Map();
    at(t, () => {
      const card = (p, i) => { const bar = h('i'), n = h('b', {}, '0'); bars.set(p, [bar, n]); return h('div.duelist', { style: `--m1:${i ? 'linear-gradient(90deg,#ff1f87,#ff8a1f)' : 'linear-gradient(90deg,#1a6dff,#00d5ff)'}` }, crew(p), h('strong', {}, raw(p.name)), h('div.meter1', {}, bar), first.away === undefined && n); };
      set(1, h('div.place1', {}, tie ? 'It is a tie!' : 'Who takes the crown?'), h('div.face2', {}, card(sides[0], 0), h('div.vs1', {}, 'VS'), card(sides[1], 1)));
      SFX.braam(); SFX.heart(.6, 4); thunder(cx, innerHeight * .5, { power: 2, hue: '255,140,230', quiet: true, wait: 450 });
      // The two bars race: level for a long time, and only the last moment tells.
      const t0 = performance.now(), len = 3900, low = tie ? 1 : Math.min(.96, second.score / top), wob = p => (p === sides[0] ? 1 : -1);
      requestAnimationFrame(function run(now) { if (over || !el.querySelector('.face2')) return; const k = Math.min(1, Math.max(0, (now - t0 - 700) / (len - 700))); for (const p of sides) { const goal = p === first ? 1 : low, near = Math.min(k * 1.12, 1) * low * .92 + Math.sin(k * 17) * .035 * wob(p) * (1 - k), last = Math.max(0, (k - .86) / .14), v = near + (goal - near) * last; const [bar, n] = bars.get(p); bar.style.width = `${Math.max(0, v) * 100}%`; n.textContent = num(Math.round(Math.max(0, Math.min(k < 1 ? p.score : Infinity, k < 1 ? v * top : p.score)))); } if (k < 1) requestAnimationFrame(run); });
    });
    at(t + 2400, () => SFX.drums(0, 1.7));
    t += 4200;
    if (!tie) { at(t, () => { const d = [...el.querySelectorAll('.duelist')][sides.indexOf(second)]; d.classList.add('lost2'); SFX.boom(0, .8); }); t += 350; at(t, () => { show1(2, second); SFX.gong(0, .7); SFX.cheer(.1, 1.6, .6); hit(cx, cy, '60,190,255', 2); }); t += 2700; }
  }
  const champ = () => { set(1, h('div.place1', {}, tie ? 'Champions' : 'Champion'), h('div.star1.reveal1', {}, crown(), crew(first)), letters(tie ? `${first.name} & ${second.name}` : first.name), h('div.score1', {}, pts(first))); };
  at(t, () => { hidden1(1, first); SFX.rise(0, 1.3, 1.6); SFX.heart(0, 2, .6); SFX.drums(.2, 1.15); }); t += 1450;
  at(t, () => { champ(); SFX.braam(0, 1.1); SFX.thunder(.02, 1); SFX.win(.25); flash('255,200,240', .5); quake(3, 800); thunder(cx, cy, { power: 3, hue: '255,120,210', quiet: true }); hit(cx, cy, GLOW.shield, 3); party(200); fireworks(12); });
  at(t + 1900, () => { party(160); thunder(innerWidth * .2, innerHeight * .5, { power: 2, hue: '255,170,240', quiet: true }); thunder(innerWidth * .8, innerHeight * .5, { power: 2, hue: '255,170,240', quiet: true, wait: 200 }); });
  at(t + 5600, done);
}
function winnersStage(s, quiet) {
  const all = s.teams ?? s.players, step = (p, n) => p && h(`div.gp.g${n}${quiet || !fxOn() ? '.still' : ''}`, {}, h('div.who1', {}, n === 1 && crown(), p.avatars ? h('div.crew', {}, p.avatars.slice(0, 4).map(avatar)) : dancer(p), h('strong', {}, raw(p.name)), h('span.pts', {}, p.away === undefined ? num(p.score) : p.place ? 'Bingo!' : `${p.away} to go`)), h('div.plinth', {}, h('b', {}, p.rank)));
  if (!quiet && fxOn()) {
    SFX.boom(.45, .8); SFX.brass(.7, 1.6, [262, 330, 392, 523], 1.2); SFX.cheer(.8, 3); setTimeout(() => { if (state?.phase === 'podium') { quake(1.5); party(160); fireworks(12); } }, 850);
  } else if (!quiet) SFX.win();
  return h('div.grand', {}, h('div.spots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('div.steps3', {}, [step(all[1], 2), step(all[0], 1), step(all[2], 3)].filter(Boolean)), !s.teams && all.length > 3 && h('div.runners', {}, all.slice(3, 8).map(p => h('span', {}, h('b', {}, p.rank), avatar(p.avatar), raw(p.name)))));
}

/* ---------- Class trophies ---------- */
const TROPHY = { gold: 'Gold trophy', silver: 'Silver trophy', bronze: 'Bronze trophy' };
function trophyLine(t) {
  if (!t) return null;
  const next = t.next && `${say(TROPHY[t.next[1]])}: ${t.next[0]}%`;
  return h(`div.trophy${t.medal ? `.t-${t.medal}` : ''}`, {}, t.medal && cupArt(t.medal), h('div', {}, h('strong', {}, t.medal ? TROPHY[t.medal] : 'Class score'), h('span', {}, raw([t.name, say(`${t.pct}% right`), t.record && t.before !== null ? say('New class record!') : t.name && next].filter(Boolean).join('  ·  ')))));
}
const trophiesPage = attempt(async () => {
  const back = h('button', { onclick: home }, 'Back'), draw = list => show(h('div.bar', {}, h('h1', {}, 'Class trophies'), back), h('div.wrap', {}, h('p.soft', {}, 'Pick a class in the waiting room before you start. Gold is 85% right, silver 70%, bronze 50%. Only each class\'s best score counts.'),
    list.length ? list.map(c => h('section.panel.stack', {}, h('div.row', {}, h('h2.grow', {}, raw(c.name)), h('span.pill', {}, `${c.games} ${c.games === 1 ? 'game' : 'games'}`), h('button', { 'aria-label': `Remove ${c.name}`, onclick: attempt(async () => { if (confirm(`Remove ${c.name} and its trophies?`)) draw(await api('/api/classes/remove', { name: c.name })); }) }, 'Remove')),
      h('div.shelf', {}, c.best.map(b => h('div.cupbox', {}, b.medal ? cupArt(b.medal) : h('span.nocup', {}, '–'), h('strong', {}, `${b.pct}%`), h('span.soft', {}, raw(b.quiz))))))) : h('div.panel.mid', {}, h('h2', {}, 'No trophies yet'), h('p.soft', {}, 'Play a game with a class picked, and its first trophy lands here.'))));
  draw(await api('/api/classes'));
});
