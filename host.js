'use strict';
let game = JSON.parse(sessionStorage.getItem('host') || 'null');
let state, urls = [], net = {}, shown, stream, urlPick = 0;

/* ---------- Sound ---------- */
let muted = localStorage.getItem('muted') === '1', audio, loop, track, playing = '';
function beep(freq, at = 0, len = .12, vol = .16, type = 'triangle') {
  if (muted) return;
  audio ||= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(bus()); o.start(t); o.stop(t + len);
}
const tune = notes => notes.forEach((n, i) => beep(n, i * .12, .3));
const note = n => 220 * 2 ** (n / 12);
// What should be playing now: a song from fx.js, plus the host's own sound file if there is one.
function music(name, file, once) {
  const key = muted ? '' : `${name}|${file ?? ''}`;
  if (key === playing) return;
  playing = key; clearInterval(loop); track?.pause(); track = null;
  if (muted || (!name && !file)) return;
  if (file) { track = new Audio(`media/${file}`); track.loop = !once; track.volume = once ? 1 : .6; track.play().catch(() => { playing = ''; }); return; }
  let i = 0;
  loop = setInterval(() => { if (!document.hidden) playBeat(name, i++); }, SONGS[name].beat);
}

/* ---------- Quiz library ---------- */
const home = attempt(async () => {
  dirty = false; music(); hush(); setWorld(brand.back ? null : 'hall');
  const [list, stopped] = await Promise.all([api('/api/quizzes'), unfinished()]);
  const fromFile = () => importer((q, name) => { edit(null, q); document.getElementById('title').value = (name || '').replace(/\.\w+$/, ''); document.getElementById('title').dispatchEvent(new Event('input')); }, true);
  show(h('div.bar', {}, h('a.brand.grad', { href: './' }, gameName()), h('div.row', {}, h('button', { onclick: fromFile }, 'Upload questions'), !webbed && h('button', { id: 'ai', onclick: aiMaker }, 'Make with AI'), h('button.hot', { onclick: () => edit() }, 'New quiz'))),
    h('div.wrap', {}, motionNote(), ...stopped, h('div.row', {}, h('h1', { style: 'flex:1 0 100%' }, 'Your quizzes'), h('nav.row', { 'aria-label': 'Tools' }, [['Tournament', cupPage], ['Question bank', bankPage], ['Homework', () => homeworkPage()], ['Season', seasonPage], ['Class trophies', trophiesPage], ['Past reports', pastReports], ['Backup', backupMenu], ['Connection check', checkPage], ['Screen setup', screenSetup], ['Your event', brandPage]].filter(([t]) => !webbed || !['Homework', 'Connection check'].includes(t)).map(([t, go]) => h('button', { onclick: go }, t)))),
      list.length ? h('div.quizzes', {}, list.map((q, i) => h('article.panel.quiz', {},
        h('div.cover', q.cover ? { style: `background-image:url(media/${q.cover})` } : {}, q.cover ? null : avatar(`${AVATAR_NAMES[(i * 5 + 1) % AVATAR_NAMES.length]}-5-0`)),
        h('div.stack', {}, h('div', {}, h('h2', {}, q.title), h('span.soft', {}, `${q.questions.length} ${q.questions.length === 1 ? 'question' : 'questions'}${q.topic ? `  ·  ${q.topic}` : ''}`)),
          h('div.stack', {}, h('button.hot', { 'aria-label': `Host ${q.title}`, onclick: attempt(async () => host(await api('/api/host/create', { id: q.id }))) }, 'Host game'),
            h('div.row', {}, h('button', { 'aria-label': `Edit ${q.title}`, onclick: () => edit(q) }, 'Edit'), h('button', { 'aria-label': `More for ${q.title}`, onclick: () => quizMenu(q) }, 'More')))))))
        : h('div.panel.mid', {}, h('h2', {}, 'No quizzes yet'), h('p.soft', {}, 'Start a new quiz, or upload questions from a spreadsheet.'))), aboutLink());
});

/* ---------- Live game ---------- */
function host(g) {
  game = g; shown = null; state = null; urls = []; urlPick = 0; keptLang(g.pin);
  sessionStorage.setItem('host', JSON.stringify(g));
  stream = listen(g.pin, g.token, s => {
    if (s.urls) {
      if (s.urls.length !== urls.length) urlPick = 0;
      urls = s.urls; net = s.net;
      if (net.error) toast(net.error);
      const box = document.getElementById('join');
      if (box && state?.phase === 'lobby') box.replaceWith(joinCard(state));
      return;
    }
    if (s.react) return fly(s.react);
    if (s.remote) return remoteLinked();
    if (s.phase === 'gone') return leave();
    state = s; arrived = performance.now(); preload(s.art); render(); drawFaces();
  });
}
function leave() { stream?.close(); clearInterval(clock); sessionStorage.removeItem('host'); game = state = null; home(); }
const send = (path, body = {}) => api(`/api/host/${path}`, { pin: game.pin, token: game.token, ...body });
const next = attempt(() => send('next', { phase: state.phase, index: state.index }));
const end = attempt(async () => { if (state.phase === 'podium' || confirm('End this game for everyone?')) await send('end'); });

function fly(emoji) {
  if (document.querySelectorAll('.fly').length > 40) return;
  const el = h('div.fly', { style: `left:${5 + Math.random() * 85}vw` }, emoji);
  document.body.append(el);
  el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.random() * 120 - 60}px,-75vh) scale(1.5)`, opacity: 0 }], { duration: calm ? 600 : 3200, easing: 'ease-out' }).onfinish = () => el.remove();
}
function results() {
  const s = state;
  const rows = [['Rank', 'Player', 'Points', 'Correct answers', 'Team'], ...state.players.map(p => [p.rank, p.name, p.score, p.right, s.teams ? s.teamNames[p.team] : '']), ...(s.teams ? [[], ['Rank', 'Team', 'Average points', 'Players'], ...s.teams.map(t => [t.rank, t.name, t.score, t.size])] : []), [], ['Question', 'Correct', 'Players'], ...state.report.map(r => [r.text, r.right, r.of])];
  save('quiz-results.csv', rows.map(r => r.map(csvCell).join(',')).join('\r\n'));
}

// The address, PIN and QR code, plus the switch for the public link.
function joinCard(s) {
  const u = urls[urlPick];
  return h('div.panel', { id: 'join' }, h('p.soft', {}, u.anywhere || net.state === 'hosted' ? 'From anywhere, go to' : 'On the same Wi-Fi, go to'), h('p.url', {}, ...u.url.split(/(?<=\/)/).flatMap(t => [t, h('wbr')])), h('p.soft', {}, 'and enter the PIN'), h('p.pin.grad', {}, `${s.pin.slice(0, 3)} ${s.pin.slice(3)}`),
    u.qr && h('div.qr', {}, qrImage(u.qr)),
    net.state !== 'hosted' && h('button', { id: 'net', disabled: net.state === 'opening', 'aria-pressed': String(net.state === 'on'), onclick: attempt(() => send('internet', { on: net.state !== 'on' })) }, { off: 'Let people join from anywhere', opening: 'Opening a link…', on: 'Joining from anywhere is on' }[net.state]),
    net.state !== 'hosted' && h('p.credit', {}, net.state === 'on' ? 'Click to turn it off. It also closes when you end the game. Keep this computer awake.' : 'Makes a public link through localhost.run. Your quizzes and host controls stay private.'),
    net.state !== 'hosted' && h('button.plainlink', { onclick: checkPage }, "Phones can't join?"),
    urls.length > 1 && h('button', { onclick: () => { urlPick = (urlPick + 1) % urls.length; document.getElementById('join').replaceWith(joinCard(s)); } }, u.anywhere ? 'Show the Wi-Fi address' : 'Show another address'));
}

// The live ranking beside every question: who has answered, then who overtook whom.
function ranking(s, plain) { // plain: only the boss, when the ranking already fills the screen
  if (s.boss) return bossPanel(s, plain);
  const on = s.phase === 'question', buzzing = s.phase === 'buzz', el = h('aside.panel.rank', { id: 'rank' }, h('header', {}, liveTag(), h('h3', {}, 'Live ranking'), h('span.pill', { id: 'count' }, '')), powerTube(s.power), s.teams && race(teamRows(s.teams), { move: s.phase === 'reveal', meter: true }), h('div', { id: 'people-race' }, race(s.players, { limit: shownPlayers(s), move: s.phase === 'reveal', lives: s.mode === 'survival', meter: !s.teams && s.mode !== 'bingo' })), rivalryLine(s));
  if (on) queueMicrotask(() => updateRanking(s));
  else el.querySelector('#count').textContent = say(buzzing ? `${s.players.filter(p => !p.tried && p.online).length} still in` : tallied(s));
  return el;
}
const tallied = s => (s.question.type === 'draw' ? `${s.art?.length ?? 0} drawings` : s.question.type === 'cloud' ? `${s.answered} answered` : s.question.type === 'duel' ? 'Duel' : s.question.type === 'poll' ? `${s.answered} ${s.answered === 1 ? 'vote' : 'votes'}` : `${s.right} correct`);
const shownPlayers = s => (s.mixed ? 20 : s.boss ? 3 : s.teams ? 4 : 8);
function updateRanking(s) {
  document.getElementById('count').textContent = say(`${s.answered}/${s.duel ? s.duel.sides.length : s.players.length} in`);
  if (s.duel) document.querySelector('.duel')?.replaceWith(fighters(s)); else if (s.cloud) growCloud(s);
  const rows = document.querySelector('#people-race .race');
  if (rows.children.length !== Math.min(shownPlayers(s), s.players.length)) rows.replaceWith(race(s.players, { limit: shownPlayers(s), lives: s.mode === 'survival', meter: !s.teams && !s.boss && !s.mixed && s.mode !== 'bingo' }));
  for (const p of s.players) if (p.answered !== null) {
    const row = document.querySelector(`#rank [data-id="${p.id}"]`);
    if (row && !row.classList.contains('in')) { row.classList.add('in'); row.querySelector('.who').append(h('small', {}, ` ${p.answered}s`)); }
  }
}

/* ---------- Battle and race ---------- */
// The race track: one lane each, with the same obstacles for everybody.
function raceTrack(s) {
  const at = v => `${Math.min(100, Math.max(0, v / s.track.finish * 100))}%`;
  return h(`div.racetrack.on-${s.track.theme}`, {}, s.players.slice(0, 10).map(p => {
    const runner = h('div.runner', { 'data-id': p.id, style: `left:${at(p.score)}` }, avatar(p.avatar), p.place ? h('b.medal', {}, ordinal(p.place)) : null);
    return h('div.road', {}, h('span.rname', {}, p.name, status(p) && h('span.st', {}, status(p))), h('div.tarmac', {}, s.track.obstacles.map(o => h('span.block', { title: obstacle(s.track, o.kind)[1], style: `left:${at(o.at)}` }, obstacle(s.track, o.kind)[0])), runner, h('span.flag2', {}, '🏁')));
  }), s.players.length > 10 && h('p.soft', {}, `and ${s.players.length - 10} more chasing`));
}
// Where things were before a redraw, so they can glide to their new spots.
function glide(box, build) {
  const was = new Map([...document.querySelectorAll(`${box} [data-id]`)].map(e => [e.dataset.id, e.getBoundingClientRect()]));
  build();
  if (calm) return;
  document.querySelectorAll(`${box} [data-id]`).forEach(e => {
    const a = was.get(e.dataset.id), b = e.getBoundingClientRect();
    if (a && (a.left !== b.left || a.top !== b.top)) e.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 900, easing: 'cubic-bezier(.3,1.2,.5,1)' });
  });
}
const field = s => (s.boss ? bossField(s) : s.track ? raceTrack(s) : h('div.board', { style: 'text-align:left' }, race(s.players, { limit: 8, meter: true })));
// In a race the marks start where everyone was before the question, then move.
function raceOff(s) {
  const el = raceTrack(s);
  if (!calm) s.players.slice(0, 10).forEach(p => {
    const r = el.querySelector(`[data-id="${p.id}"]`), to = r.style.left, from = `${Math.min(100, (p.before?.score ?? 0) / s.track.finish * 100)}%`;
    r.animate([{ left: from }, { left: to }], { duration: 1800, delay: 300, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'backwards' });
  });
  return el;
}
const spot = id => { const e = document.querySelector(`#field [data-id="${id}"]`); if (!e) return null; const r = (e.querySelector('.av') ?? e).getBoundingClientRect(); return { e, x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
function puff(x, y, text, cls = '') {
  const el = h(`div.puff${cls}`, { style: `left:${x}px;top:${y}px` }, text);
  document.body.append(el);
  el.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-190%)', opacity: 0 }], { duration: 1700, easing: 'ease-out' }).onfinish = () => el.remove();
}
// Plays one shot: the weapon's own attack flies from the shooter to each target, then hits. See fx.js.
function playShot(shot) {
  const [, name] = WEAPONS[shot.item], from = spot(shot.from) ?? { x: innerWidth / 2, y: innerHeight - 60 };
  const feed = document.getElementById('feed');
  const helps = shot.heal ? ` and healed the team ${shot.heal}` : shot.chill ? ' and chilled the boss' : '';
  const line = shot.after ? (shot.hits.length ? `${shot.fromName} used ${num(shot.hits[0].loss)} power${helps}` : shot.guard ? `${shot.fromName} shielded the team` : `${shot.fromName} switched on turbo`) : !shot.hits.length ? `${shot.fromName} switched on ${name.toLowerCase()}` : shot.hits.map(t => say(t.blocked ? `${t.name} blocked ${shot.fromName}'s ${name.toLowerCase()}` : t.swapped ? `${shot.fromName} swapped places with ${t.name}` : t.loss ? `${shot.fromName} hit ${t.name} for ${num(t.loss)}` : `${shot.fromName} used ${name.toLowerCase()} on ${t.name}`)).join(', ');
  feed?.prepend(h('div.shot', {}, weaponArt(shot.item), h('span.line', {}, line)));
  while (feed?.children.length > 5) feed.lastChild.remove();
  if (!shot.hits.length) return powerUp(shot.item, from.x, from.y);
  shot.hits.forEach((t, i) => setTimeout(() => {
    const to = spot(t.to) ?? { x: innerWidth / 2, y: 90 };
    strikeWith(shot.item, from.x, from.y, to.x, to.y, () => {
      const row = to.e?.closest('.lane')?.getBoundingClientRect(); // beside the name, not over the face
      puff(row ? row.left + row.width * .55 : to.x, to.y, t.blocked ? 'Blocked' : t.loss ? `−${num(t.loss)}` : name, t.loss && !t.blocked ? '.ouch' : '');
      if (!calm && !t.blocked) to.e?.animate([{ transform: 'none' }, { transform: 'translateX(-14px) rotate(-3deg)', filter: 'brightness(2.2)' }, { transform: 'translateX(14px) rotate(3deg)' }, { transform: 'translateX(-7px)' }, { transform: 'none' }], { duration: 460 });
    }, t.blocked);
  }, calm ? 0 : i * 150));
}
let played = 0, waiting = [], busy;
function nextShot() {
  if (!waiting.length) { busy = 0; return; }
  const shot = waiting.shift();
  playShot(shot);
  if (shot.after) standing = shot.after;
  busy = setTimeout(() => { if (state?.phase === 'battle') drawField(); nextShot(); }, waiting.length > 12 ? 170 : waiting.length > 4 ? 420 : 850);
}
const drawField = () => glide('#field', () => document.getElementById('field')?.replaceChildren(field(state)));
function updateBattle(s) {
  const left = s.players.filter(p => !p.acted && p.online).length;
  document.getElementById('moves').textContent = say(left ? `${left} still choosing` : 'All moves are in');
  const fresh = s.shots.filter(x => x.id > played);
  if (fresh.length) { played = fresh.at(-1).id; waiting.push(...fresh); if (!busy) nextShot(); }
}

/* ---------- Boss ---------- */
const jolt = (el, big) => { if (!calm) el?.animate([{ transform: 'none' }, { transform: `translateX(-${big ? 20 : 11}px) rotate(-4deg)` }, { transform: `translateX(${big ? 20 : 11}px) rotate(4deg)` }, { transform: 'translateX(-6px)' }, { transform: 'none' }], { duration: big ? 560 : 400 }); };
// Beside each question: the boss, both health bars, and the damage once answers are in.
function bossPanel(s, plain) {
  const on = s.phase === 'question', art = bossArt(s.boss), hurt = s.boss.was - s.boss.hp;
  const el = h('aside.panel.rank.bosspanel', plain ? {} : { id: 'rank' }, h('header', {}, h('h3', {}, on ? 'Boss challenge' : hurt > 0 ? `${num(hurt)} power!` : 'Boss challenge'), !plain && h('span.pill', { id: 'count' }, on ? `${s.answered}/${s.players.length} in` : s.question.type === 'poll' ? 'Vote' : `${s.right} correct`)), art, bossBars(s.boss, !on), defences(s.boss), powerTube(s.power), !plain && [h('header.sub', {}, liveTag(), h('h3', {}, 'Live ranking')), h('div', { id: 'people-race' }, race(s.players, { limit: 3 }))]);
  if (!on && hurt > 0) setTimeout(() => { if (!art.isConnected) return; const r = art.getBoundingClientRect(); jolt(art, true); SFX.boom(); if (fxOn()) hit(r.left + r.width / 2, r.top + r.height / 2, GLOW.blaster, 2); puff(r.left + r.width / 2, r.top + r.height / 2, `−${num(hurt)}`, '.ouch'); }, 350);
  return el;
}
// The battle: the boss in the middle and the class lined up in front of it.
let standing; // health after the last shot that was shown, so the bars never run ahead of the weapons
function bossField(s) {
  const b = { ...s.boss, ...standing };
  return h('div.bossfield', {}, bossArt(b, b.hp <= 0 ? 'beaten' : undefined), bossBars(b), defences(b), h('div.squad', {}, s.players.slice(0, 24).map(p => h('span', { 'data-id': p.id }, avatar(p.avatar))), s.players.length > 24 && h('span.pill', {}, `+${s.players.length - 24}`)));
}
function bossStrikes(s) {
  const b = s.boss, a = b.attack, move = { grumblor: 'quake', inkzilla: 'ink', scorchwing: 'fire', glacior: 'frost', shadowmaw: 'dark' }[b.kind], [title, text] = bossTurn(b), art = bossArt(b), hurt = a?.damage > 0;
  const bars = bossBars({ ...b, was: b.hp - (a?.healed ?? 0), healthWas: a?.knockdown ? 0 : b.healthWas }, true);
  if (b.beaten && b.was > 0) { SFX.win(.2); setTimeout(() => { if (!art.isConnected || !fxOn()) return; const m = art.getBoundingClientRect(); hit(m.left + m.width / 2, m.top + m.height / 2, GLOW.shield, 3); fireworks(6); }, 500); } else if (hurt) setTimeout(() => {
    if (!art.isConnected) return;
    if (!calm) { art.animate([{ transform: 'none' }, { transform: 'scale(.86)' }, { transform: 'scale(1.35) translateY(26px)' }, { transform: 'none' }], { duration: 800, easing: 'ease-in-out' }); const m = art.getBoundingClientRect(); bossBlast(move, m.left + m.width / 2, m.top + m.height / 2, a.knockdown ? 2 : 1); } else SFX.boom();
    const r = bars.lastChild.getBoundingClientRect(); puff(r.left + r.width / 2, r.top, `−${a.damage}`, '.ouch');
  }, 250);
  return h('div.mid.bossturn', {}, h('h1.grad', {}, title), art, h('p', { style: 'font-size:1.375rem' }, text), bars,
    h('div.panel.card.stack', { style: 'margin:0;text-align:left' }, h('h3', {}, 'Most power so far'), race(s.players, { limit: 3 })));
}
// In the final wager, only how many bets are in. The amounts stay secret.
function wagered(s) { const here = s.players.filter(p => p.online); document.getElementById('bets').textContent = `${here.filter(p => p.bet).length} of ${here.length} bets in`; }
let worlds = localStorage.getItem('worlds') !== '0', lobbyTab = 'questions', classNames = [];
let readAloud = localStorage.getItem('aloud') === '1';
// Which class is playing, for its trophies.
function classPicker(s) {
  const list = h('datalist', { id: 'classlist' }, classNames.map(c => h('option', { value: c })));
  if (!classPicker.asked) { classPicker.asked = true; api('/api/classes').then(l => { classNames = l.map(c => c.name); document.getElementById('classlist')?.replaceChildren(...classNames.map(c => h('option', { value: c }))); }).catch(() => {}); }
  return h('label.check', {}, 'Class', h('input', { id: 'group', type: 'text', list: 'classlist', maxLength: 24, autocomplete: 'off', placeholder: 'For trophies, like 5A', value: s.settings.group ?? '', style: 'width:14rem', onchange: attempt(e => send('settings', { settings: { group: e.target.value } })) }), list);
}
// The class power meter is full: everyone gets points, and the screen says so.
function powerBlast() {
  if (state?.phase !== 'reveal') return;
  const tube = document.querySelector('.power'), r = tube?.getBoundingClientRect();
  if (r && fxOn()) { hit(r.left + r.width / 2, r.top + r.height / 2, GLOW.shield, 3); for (const x of [.2, .5, .8]) thunder(innerWidth * x, innerHeight * .8, { hue: '255,120,210', quiet: x !== .5, wait: x * 400 }); } else SFX.win();
  shout({ k: 'gold', top: 'Class power', big: `+${state.power.bonus}`, sub: `Power full! +${state.power.bonus} each`, ms: 1600 });
}
function playerMenu(p) {
  const d = popup(p.name, h('label.check', {}, h('input', { type: 'checkbox', checked: p.extra, onchange: attempt(e => send('extra', { id: p.id, on: e.target.checked })) }), h('span', {}, h('strong', {}, 'Extra time'), h('span.soft', { style: 'display:block' }, 'Half as long again on every question, and scored fairly. Only shown here and on their phone.'))),
    p.avatar.startsWith('face.') && h('button', { onclick: attempt(async () => { await send('face', { id: p.id, yes: false }); d.close(); }) }, 'Take their photo down'),
    h('button', { onclick: attempt(async () => { await send('kick', { id: p.id }); d.close(); }) }, `Remove ${p.name}`));
}
function bossEnd(s) {
  const b = s.boss, won = b.beaten, right = s.report.reduce((n, r) => n + r.right, 0);
  return h('div.mid.bossturn', {}, h('h1.grad', {}, won ? `${BOSSES[b.kind]} gives up!` : `${BOSSES[b.kind]} got away!`), bossArt(b), h('p', { style: 'font-size:1.375rem' }, won ? `${num(right)} right answers and one great team.` : `It escaped with ${Math.max(1, Math.round(b.hp / b.max * 100))}% health left. Want a rematch?`),
    h('div.panel.card.stack', { style: 'margin:0;text-align:left' }, h('h3', {}, 'Most power'), race(s.players, { limit: 5, meter: true })), trophyLine(s.trophy));
}

function mixedDone(s) { const el = mixedStage(s); el.querySelector('#count').textContent = say(`${s.right} correct`); return el; }
function outcome(s) {
  const q = s.question;
  if (s.counts) {
    const top = Math.max(1, ...s.counts);
    return [h('div.chart', {}, s.counts.map((c, i) => h('div', { 'aria-label': `${q.options[i]}: ${c}` }, c, h('i', { style: `height:${c / top * 75}%` })))),
      h('div.answers', {}, q.options.map((o, i) => { const right = q.correct?.includes(i); return h(`div.ans${q.correct && !right ? '.dim' : ''}`, {}, shape(i), h('span', {}, word(o)), right && h('span.tick', { 'aria-label': 'Correct' }, '✓')); }))];
  }
  if (q.type === 'slider') {
    const at = v => `left:${(v - q.min) / (q.max - q.min) * 100}%`;
    return [h('div.mid', { style: 'flex:none' }, h('p.big.grad', {}, num(q.answer))), h('div.panel', {}, h('div.track', {}, s.guesses.slice(0, 40).map(g => { const a = avatar(g.avatar); a.style.left = at(g.value).slice(5); return a; }), h('span.flag', { style: at(q.answer) }), h('b', { style: 'left:0' }, num(q.min)), h('b', { style: 'left:100%' }, num(q.max))))];
  }
  if (q.type === 'draw') return [galleryWall(s, true)];
  if (q.type === 'duel') return duelOutcome(s);
  if (q.type === 'cloud') return [wordCloud(s)];
  if (q.type === 'spot') return []; // the picture itself shows it
  if (q.type === 'match') return [h('div.pairs', {}, q.options.map((o, i) => h('div.ans', {}, h('span', {}, word(o)), h('b', { 'aria-hidden': 'true' }, '↔'), h('span', {}, word(q.pairs[i])))))];
  if (q.type === 'puzzle') return [h('div.answers', {}, q.options.map((o, i) => h('div.ans', {}, h('strong', {}, i + 1), h('span', {}, word(o)))))];
  return [h('div.mid', { style: 'flex:none' }, !GAP.test(q.text) && h('p.big.grad', { style: 'font-size:clamp(1.875rem,5vw,4rem)' }, word(q.options[0]))), h('div.tally', {}, s.typed.map(t => h(`span.pill${t.right ? '.ok' : ''}`, {}, `${t.text}  ${t.n}`)))];
}

// A game on the big screen always fills it exactly. See fit.js.
const filled = (...kids) => { show(...kids); document.documentElement.classList.add('ingame'); fill(); };
function render() { drawGame(); document.documentElement.classList.add('ingame'); fill(); }
function drawGame() {
  const s = state, q = s.question; learn(wordsNow(q));
  const key = s.phase + s.index + (s.phase === 'buzz' ? `${s.buzz.by?.id}${s.buzz.missed}` : s.gallery ? s.gallery.length : s.cup ? `r${s.cup.round}` : ''), fresh = key !== shown, again = drawGame.redraw && !['battle', 'wager', 'path', 'sides', 'vote'].includes(s.phase);
  if (again) drawGame.redraw = false;
  if (!fresh && !again && s.phase === 'question') return updateRanking(s);
  if (s.phase === 'battle' && !fresh) return updateBattle(s);
  if (s.phase === 'wager' && !fresh) return wagered(s);
  if (s.phase === 'path' && !fresh) return pathed(s);
  if (s.phase === 'sides' && !fresh) return sided(s);
  if (!fresh && !again && s.phase === 'reveal' && s.cloud) return growCloud(s);
  if (s.phase === 'vote' && !fresh) { document.getElementById('voted').textContent = `${s.players.filter(p => p.voted).length} votes in`; return; }
  if (!fresh && !again && s.phase !== 'lobby') return;
  // The results wait behind the curtain, once for each game.
  const finale = `${s.pin}${s.cup?.round ?? ''}`;
  if (s.phase === 'podium' && before && before !== 'podium' && drawGame.finale !== finale) {
    drawGame.finale = finale; before = 'podium'; music();
    drawGame.behind = true;
    return replay(s.moment, () => curtain(s.boss && !s.boss.beaten ? 'The end' : 'Time to crown the winners', () => { drawGame.behind = false; if (state?.phase === 'podium') { shown = null; render(); } }));
  }
  if (s.phase === 'podium' && drawGame.behind) return;
  shown = key;
  if (fresh) callOut(s);
  const level = levelOf(s), land = worlds && level && s.phase !== 'podium' ? WORLDS[level.n].key : 'hall';
  setWorld(brand.back ? null : land);
  clearInterval(clock);
  const score = () => {
    if (s.phase === 'lobby') music('lobby', s.lobbyMusic);
    else if (['battle', 'wager', 'path', 'pick', 'sides'].includes(s.phase)) music('battle');
    else if (s.phase === 'vote') music(land === 'hall' ? 'garden' : land, s.questionMusic);
    else if (s.phase === 'buzz' && s.buzz.by) music();
    else if (s.phase === 'question' || s.phase === 'buzz') s.audio ? music('clip', s.audio, true) : music(land === 'hall' ? 'garden' : land, s.questionMusic);
    else music();
  };
  if (fresh) document.querySelectorAll('.puff,.bullet').forEach(e => e.remove());
  if (fresh && readAloud && !muted && (s.phase === 'question' || (s.phase === 'buzz' && !s.buzz.by && !s.buzz.missed))) setTimeout(() => speak(aloud(q)), 400); else if (fresh && readAloud) speechSynthesis.cancel();
  if (fresh) ({ wager: () => tune([294, 349, 294, 440]), battle: () => SFX.brass(0, .5, [147, 175, 220], 1.2), question: () => { SFX.whoosh(); SFX.bell(.12, [660, 990]); }, path: () => tune([392, 494, 587]), pick: () => tune([392, 494, 587]), sides: () => tune([330, 440, 330, 554]), vote: () => tune([523, 659, 784]), buzz: () => (s.buzz.by ? tune([880, 1175]) : s.buzz.missed ? tune([262, 208]) : beep(660)), reveal: () => { SFX.boom(0, .6); SFX.brass(.05, .7, [262, 330, 392]); SFX.bell(.1, [784, 1047, 1319]); if (s.power?.full) setTimeout(powerBlast, 700); }, leaderboard: () => { SFX.whoosh(); SFX.brass(.1, .5, [196, 294, 392]); }, podium: () => {} })[s.phase]?.();
  score();

  const mute = h('button', { onclick: () => { muted = !muted; localStorage.setItem('muted', muted ? '1' : ''); mute.textContent = muted ? 'Sound off' : 'Sound on'; score(); } }, muted ? 'Sound off' : 'Sound on');
  const full = h('button', { onclick: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}) }, 'Full screen');
  const go = label => h('button.hot', { id: 'next', onclick: next }, raw(label)); // the teacher's button stays in English
  const remote = s.phase !== 'podium' && h('button', { onclick: remoteMenu }, 'Phone remote');
  const bar = (...buttons) => h('div.bar', {}, h('div.row', {}, brandLogo(), h('h3', {}, s.index < 0 || s.phase === 'podium' ? s.title : s.second ? `Second chance ${s.second.n} of ${s.second.of}` : `${s.index + 1} of ${s.total}`), s.index >= 0 && s.phase !== 'podium' && !s.settings.locked && h('span.pill', {}, `PIN ${s.pin.slice(0, 3)} ${s.pin.slice(3)}`), s.rehearsal && h('span.pill.spec', { title: 'Nothing from this game is saved' }, 'Rehearsal')), h('div.row', {}, mute, full, remote, h('button', { onclick: end }, s.phase === 'podium' ? 'Finish' : 'End game'), s.langs?.some(l => l.id === 'zh') && langTabs(s), ...buttons));

  if (s.phase === 'lobby') {
    const start = go('Start');
    start.disabled = !s.players.length;
    const kids = t => raw(say(t)), title2 = kids(s.players.length ? `${s.players.length} ${s.players.length === 1 ? 'player' : 'players'} in` : 'Waiting for players'), scan = kids('Scan the code with a phone camera to join.');
    say.off = true; // the settings are for the teacher
    const toggle = (k, label) => h('label.check', {}, h('input', { type: 'checkbox', checked: s.settings[k], onchange: attempt(e => send('settings', { settings: { [k]: e.target.checked } })) }), label);
    const choose = (k, label, options) => h('label.check', {}, label, h('select', { id: k, style: 'width:auto', onchange: attempt(e => send('settings', { settings: { [k]: e.target.value } })) }, options.map(([v, t]) => h('option', { value: v, selected: v === s.settings[k] }, t))));
    const mode = s.settings.mode, mine = (label, on, set) => h('label.check', {}, h('input', { type: 'checkbox', checked: on, onchange: e => set(e.target.checked) }), label); // kept on this computer
    const person = p => h(`button.name${p.online ? '' : '.off'}`, { 'data-id': p.id, title: 'Options', 'aria-label': `Options for ${p.name}`, onclick: () => playerMenu(p) }, avatar(p.avatar), p.name);
    // Redraw around the join card only, so people joining don't restart its animation.
    const MODES = [['classic', 'Classic', 'Fast answers win'], ['battle', 'Battle', 'Win weapons, hit rivals, level up'], ['race', 'Race', 'Dodge obstacles to the finish line'], ['boss', 'Boss', 'Beat the boss together'], ['survival', 'Last one standing', 'Three lives each'], ['buzzer', 'Buzzer', 'First to buzz answers'], ['map', 'Treasure map', 'Teams hunt for treasure'], ['bingo', 'Bingo', 'Right answers fill your card'], ['board', 'Quiz board', 'Teams pick topic and points']];
    const modes = h('div.modes', { role: 'group', 'aria-label': 'Game mode' }, MODES.map(([k, name, text]) => h('button', { 'aria-pressed': String(s.settings.mode === k), onclick: attempt(() => send('settings', { settings: { mode: k } })) }, h('span.mi', {}, { classic: '🏆', battle: '⚔️', race: '🏁', boss: '👾', survival: '❤️', buzzer: '🔔', map: '🗺️', bingo: '🔢', board: '🗂️' }[k]), h('span', {}, h('strong', {}, name), h('small', {}, text)))));
    const people = h('section.panel.stack', { id: 'people' }, modes, h('div.row.head2', {}, h('h2.grow', {}, title2), s.faces?.length > 0 && h('button.hot', { onclick: facesMenu }, `Check photos (${s.faces.length})`), rehearseRow(s),
        h('div.tabs3', { role: 'group', 'aria-label': 'Settings' }, [['questions', 'Questions'], ['play', 'Game'], ['screen', 'Screen and class']].map(([k, t]) => h('button', { 'aria-pressed': String(lobbyTab === k), onclick: () => { lobbyTab = k; render(); } }, t)))),
      h('div.row.opts', {}, lobbyTab === 'questions' ? [
        !['buzzer', 'board'].includes(mode) && toggle('mixq', 'Different questions for each player'), !['buzzer', 'board'].includes(mode) && toggle('mixa', 'Mix the choices on each phone'), toggle('shuffle', 'Mix up questions'), ['classic', 'battle', 'race', 'boss'].includes(mode) && toggle('second', 'Second chance round'), toggle('translate', 'Translation button'), mine('Read questions aloud', readAloud, on => { readAloud = on; localStorage.setItem('aloud', on ? '1' : ''); if (on) speak('Reading aloud is on.'); })]
      : lobbyTab === 'play' ? [
        !['buzzer', 'map', 'bingo', 'board'].includes(mode) && toggle('power', 'Class power meter'), mode !== 'buzzer' && toggle('powers', 'Power-ups'), !['buzzer', 'map', 'bingo', 'board'].includes(mode) && toggle('events', 'Mystery events'), ['battle', 'race', 'boss'].includes(mode) && toggle('shop', 'Weapons from the shop'), ['classic', 'battle'].includes(mode) && toggle('wager', 'Final wager'),
        s.settings.mode === 'race' && choose('theme', 'Track', Object.entries(THEMES).map(([k, t]) => [k, `${t.icon} ${t.name}`])), s.settings.mode === 'boss' && choose('boss', 'Boss', [['any', 'Surprise me'], ...Object.entries(BOSSES)]), s.settings.mode === 'boss' ? h('label.check', {}, 'Difficulty', h('select', { id: 'level', style: 'width:auto', onchange: attempt(e => send('settings', { settings: { level: e.target.value } })) }, [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']].map(([v, t]) => h('option', { value: v, selected: v === s.settings.level }, t)))) : !['survival', 'bingo'].includes(s.settings.mode) && h('label.check', {}, 'Teams', h('select', { id: 'teams', style: 'width:auto', onchange: attempt(e => send('settings', { settings: { teams: +e.target.value } })) }, [[0, 'Off'], [2, '2 teams'], [3, '3 teams'], [4, '4 teams']].filter(([v]) => v || s.settings.mode !== 'map').map(([v, t]) => h('option', { value: v, selected: v === s.settings.teams }, t))))]
      : [classPicker(s), toggle('auto', 'Move on by itself'), toggle('locked', 'Lock game'), toggle('photos', 'Photo avatars'), mine('Level worlds', worlds, on => { worlds = on; localStorage.setItem('worlds', on ? '1' : '0'); }), mine('Smooth mode, for slow computers', smooth, on => { localStorage.setItem('smooth', on ? '1' : '0'); setSmooth(on); }), mine('Thunder, shaking and big announcements', shouts, on => { shouts = on; localStorage.setItem('shouts', on ? '1' : '0'); if (on) shout({ top: 'Like this', big: 'Level 1' }); })]),
      lobbyTab === 'questions' && s.settings.translate && translationRow(s),
      s.settings.teams ? h('div.teams', {}, s.teamNames.slice(0, s.settings.teams).map((name, t) => h(`div.team.t${t}`, {},
        h('input.tname', { id: `team${t}`, value: name, maxLength: 20, 'aria-label': `Team ${t + 1} name`, onchange: attempt(e => { const teamNames = s.teamNames.map((n, i) => (i === t ? e.target.value : n)); return send('settings', { settings: { teamNames } }); }) }), h('div.names', {}, s.players.filter(p => p.team === t).map(person)))))
      : s.players.length ? h('div.names', {}, s.players.map(person)) : h('div.waiting', {}, h('p.boom', {}, '📱'), h('p', {}, scan)));
    say.off = false;
    const before = document.getElementById('people'), typing = document.activeElement?.closest('.tname');
    if (!fresh && before) {
      const known = new Set([...before.querySelectorAll('.name')].map(x => x.dataset.id));
      people.querySelectorAll('.name').forEach(x => { if (known.has(x.dataset.id)) x.style.animation = 'none'; });
      before.replaceWith(people);
      if (typing) { const box = document.getElementById(typing.id); if (box) { box.value = typing.value; box.focus(); box.setSelectionRange(typing.selectionStart, typing.selectionEnd); } }
      document.getElementById('next').disabled = !s.players.length;
      return;
    }
    return show(bar(start), h(`div.lobby${s.players.length >= 50 ? '.full' : ''}`, {}, h('div.ring', {}, joinCard(s)), h('div.stack', { style: 'align-content:start' }, cupBanner(s), brand.welcome && h('h2.welcome', {}, brand.welcome), people)));
  }
  if (s.phase === 'path') { show(bar(go('Set off')), pathScreen(s)); return pathed(s); }
  if (s.phase === 'pick') return show(bar(finishNow(s), go('Pick for them')), boardScreen(s));
  if (s.phase === 'clip') return show(bar(go('Skip the video')), clipScreen(s));
  if (s.phase === 'sides') { show(bar(go('Skip')), h('div.mid.duelscreen', {}, h('h1', {}, word(q.text)), fighters(s, true), h('div.row', {}, timer(s.remaining, 15000, n => n && n <= 5 && beep(880)), h('h2', {}, 'Who is closer? Bet on your phone.'), h('span.pill', { id: 'sided' }, '')))); return sided(s); }
  if (s.phase === 'ready') return show(bar(), h('div.mid', {}, s.video && h('video', { src: `media/${s.video.file}`, preload: 'auto', muted: true, style: 'display:none' }), s.board && h('span.pill.spec', {}, `${s.board.name} for ${num(s.board.value)}`), s.boss && !s.boss.beaten && s.index === 0 ? h('div.entrance', {}, bossArt(s.boss), h('p.big.grad', {}, BOSSES[s.boss.kind]), h('p', {}, 'Answer together to win it over')) : s.stage?.first && s.stage.of > 1 && h('div.levelcard', {}, h('p.big.grad', {}, `Level ${s.stage.n}`), h('p', {}, s.stage.n === s.stage.of ? 'Final level' : `of ${s.stage.of}`)), s.stage?.times > 1 && h('span.pill.spec', {}, `${s.stage.times}× points`), levelDots(levelOf(s)), h('span.pill', {}, s.second ? `Second chance ${s.second.n} of ${s.second.of}` : `Question ${s.index + 1} of ${s.total}`), h('h1', {}, ...(s.mixed ? ['Everyone gets a different question'] : s.boss?.special === 'dark' ? ['Who turned off the lights?'] : asked(q))), s.mixed && h('p', {}, 'Read yours on your phone'), q.double && h('span.pill.spec', {}, 'Double points'), q.clip && h('p.boom', {}, '🎧'), q.clip && h('p', {}, 'Listen carefully…'), q.type === 'draw' && h('p.boom', {}, '🎨'), news(s), h('div.row.readyfoot', {}, timer(s.remaining, s.remaining > 4000 ? 6000 : 4000, () => beep(440)), s.players.some(p => p.score > 0) && h('div.topthree', {}, liveTag(), race(s.players, { limit: 3 })))));
  const dark = s.phase === 'question' && s.boss?.special === 'dark';
  const ask = extra => h('div.panel.ask', {}, extra, h(dark ? 'div.night' : 'div', {}, dark ? [h('p.boom', {}, '🌑'), h('h1', {}, 'Lights out!'), h('p', {}, 'Read the question on your phone')] : [h('h1', {}, ...asked(q, s.phase === 'reveal' && q.options[0])), q.type === 'spot' ? spotPicture(q, s.spots) : q.slow && s.phase !== 'reveal' ? slowPicture(q, !!s.buzz?.by) : picture(q.image), q.clip && s.phase !== 'reveal' && listenUp()], s.phase === 'reveal' && q.credit && h('span.credit', {}, q.credit), s.phase === 'reveal' && why(q)));
  if (s.phase === 'buzz') return show(bar(go('Skip')), h('div.live.buzzing', {}, h('div.stage', {}, ask(timer(s.remaining, s.buzz.by ? 12000 : q.limit * 1000, n => n && n <= 5 && beep(880))), buzzLine(s), q.type === 'match' ? null : q.options.length > 0 && h('div.answers', {}, q.options.map((o, i) => h('div.ans', {}, shape(i), h('span', {}, word(o)))))), ranking(s)));
  if (s.phase === 'vote') return show(bar(go('Skip')), h('div.votes2', {}, h('div.row', {}, timer(s.remaining, 25000, n => n && n <= 5 && beep(880)), h('div.grow', {}, h('h1', {}, 'Vote for your favourite'), h('p.soft', {}, word(q.text))), h('span.pill', { id: 'voted' }, `${s.players.filter(p => p.voted).length} votes in`)), galleryWall(s)));
  if (s.phase === 'question') {
    const hint = { type: 'Type your answer on your phone', slider: `Pick a number from ${num(q.min ?? 0)} to ${num(q.max ?? 0)}`, puzzle: 'Put these in order on your phone', match: 'Match the pairs on your phone', spot: 'Tap the right place on your phone', draw: 'Draw it on your phone', cloud: 'Type up to three words on your phone', duel: s.duel && `Only ${s.duel.sides.map(d => d.name).join(' and ')} can guess now` }[q.type];
    const ticking = () => timer(s.remaining, q.limit * 1000, n => { if (n && n <= 5) { beep(880); tone({ d: .16, v: .4, f: 90, to: 45 }); } if (n === 5) hurry(); if (!n) document.getElementById('hint')?.replaceChildren(say('Last answers coming in…')); });
    if (s.mixed) { show(bar(go('Skip')), h(`div.live${s.boss ? '' : '.solo'}`, {}, mixedStage(s, ticking()), s.boss && ranking(s, true))); return updateRanking(s); }
    const inked = s.boss?.inked; if (inked != null) setTimeout(() => document.querySelector('.inked')?.classList.remove('inked'), 5000);
    return show(bar(go('Skip')), h('div.live', {}, h('div.stage', {}, ask(ticking()), h('h2', { id: 'hint', style: 'text-align:center' }, hint ?? (s.ownChoices && ['quiz', 'poll'].includes(q.type) ? 'The choices are in a different order on every phone' : '')), q.type === 'cloud' ? wordCloud(s) : q.type === 'duel' ? fighters(s) : null, dark ? null : q.type === 'match' ? h('div.matchgrid', {}, h('div.stack', {}, q.options.map((o, i) => h(`div.ans.m${i}`, {}, h('span', {}, word(o))))), h('div.stack', {}, q.pairs.map(o => h('div.ans.free', {}, h('span', {}, word(o)))))) : q.options.length > 0 && h('div.answers', {}, q.options.map((o, i) => h(`div.ans${i === inked ? '.inked' : ''}${s.ownChoices ? '.plain' : ''}`, {}, !s.ownChoices && shape(i), h('span', {}, word(o)))))), ranking(s)));
  }
  if (s.phase === 'battle') {
    played = 0; standing = s.shots.length ? undefined : { hp: s.boss?.hp, health: s.boss?.health, guard: s.boss?.guard, chill: s.boss?.chill }; waiting = []; clearTimeout(busy); busy = 0;
    show(bar(go('Skip')), h('div.arena', {}, h('section.stack', {}, h('div.row', {}, timer(s.remaining, 20000, n => n && n <= 5 && beep(880)), h('h1.grow', {}, s.boss ? 'Team turn!' : 'Battle!'), h('span.pill', { id: 'moves' }, '')), h('div', { id: 'field' }, field(s))), h('aside.panel.stack', {}, h('h3', {}, 'Battle feed'), h('div.stack', { id: 'feed' }), h('p.soft', {}, 'Pick a weapon on your phone.'), powerTube(s.power), s.boss && !s.teams && [h('header.row', {}, liveTag(), h('h3', {}, 'Live ranking')), h('div.sidetop', {}, race(s.players, { limit: 3 }))])));
    return updateBattle(s);
  }
  if (s.phase === 'reveal') return show(bar(s.board && !s.last && finishNow(s), go(s.board && !s.last ? 'Back to the board' : s.battleNext ? (s.boss ? 'Team turn!' : 'To battle!') : s.last ? (s.boss ? 'Show results' : 'Show podium') : s.boss ? 'Continue' : 'Leaderboard')), s.mixed ? h(`div.live${s.boss ? '' : '.solo'}`, {}, mixedDone(s), s.boss && ranking(s, true)) : h('div.live', {}, h('div.stage.done', {}, ask(), s.map && s.map.teams.some(t => t.found) && foundLines(s), ...outcome(s)), ranking(s)));
  if (s.phase === 'wager') {
    show(bar(go('Skip')), h('div.mid', {}, h('p.boom', {}, '🎲'), h('h1.grad', { style: 'font-size:clamp(2.5rem,7vw,5.625rem)' }, 'Final wager'), h('p', { style: 'font-size:1.375rem' }, 'One question left. Bet some of your points on your phone.'), timer(s.remaining, 20000, n => n && n <= 5 && beep(880)), h('span.pill', { id: 'bets' }, '')));
    return wagered(s);
  }
  if (s.phase === 'leaderboard' && s.mode === 'survival') { const left = s.players.filter(p => !p.out).length; return show(bar(go('Next question')), h('div.mid', {}, h('h1.grad', {}, `${left} still standing`), h('div.board', { style: 'text-align:left' }, race(s.players, { limit: 8, lives: true })))); }
  if (s.phase === 'leaderboard' && s.boss) return show(s.boss.beaten ? bar(h('button', { onclick: attempt(() => send('finish')) }, 'Show results'), go('Bonus questions')) : bar(go('Next question')), bossStrikes(s));
  if (s.phase === 'leaderboard' && s.track && !s.teams) return show(bar(go('Next question')), h('div.mid', {}, h('h1.grad', {}, 'The race so far'), h('div', { id: 'field', class: 'fullfield' }, raceOff(s))));
  if (s.phase === 'leaderboard' && s.map) return show(bar(go('Next question')), h('div.mid.mapscreen', {}, h('h1.grad', {}, 'Treasure so far'), mapBoard(s.map), h('div.board', { style: 'text-align:left' }, race(teamRows(s.teams), { limit: 4, move: true }))));
  if (s.phase === 'leaderboard' && s.mode === 'bingo') return show(bar(go('Next question')), bingoWall(s));
  if (s.phase === 'leaderboard') return show(bar(go(s.wagerNext ? 'Final wager' : 'Next question')), h('div.mid', {}, h('h1.metal', {}, s.teams ? 'Team leaderboard' : 'Leaderboard'), rivalryLine(s), h('div.board', { style: 'text-align:left' }, race(s.teams ? teamRows(s.teams) : s.players, { limit: 6, move: true, meter: true }))));
  const report = !s.reportId ? [h('button', { onclick: highlightsMenu }, 'Highlights page')] : [h('button', { onclick: highlightsMenu }, 'Highlights page'), h('button.hot', { onclick: () => openReport(s.reportId, true) }, 'Report and rematch')];
  const showKey = `${s.pin}${s.cup?.round}${s.reportId}`;
  if (s.awards?.length && showFor !== showKey) { showFor = showKey; return winnersShow(s, () => { clearTimeout(showTimer); shown = null; render(); }); }
  const crownKey = `${showKey}c`;
  if (!s.cup && !s.boss && s.mode !== 'survival' && render.crowned !== crownKey) { render.crowned = crownKey; if (fresh || s.awards?.length) return ceremony(s, () => { shown = null; render(); }); }
  send('crown').catch(() => {});
  const awards2 = s.awards?.length > 0 && h('button', { onclick: () => { showFor = null; shown = null; render(); } }, 'Awards again');
  if (s.cup) return show(cupEnd(s, bar(awards2, h('button', { onclick: results }, 'Download results'), ...(s.cup.final ? report : []), !s.cup.final && h('button.hot', { id: 'next', onclick: attempt(() => send('round')) }, s.cup.round === s.cup.of - 1 ? 'On to the final' : 'Next round'))));
  if (s.boss) return show(bar(awards2, h('button', { onclick: results }, 'Download results'), ...report), bossEnd(s));
  const best = s.players[0], hard = s.report.length > 1 && [...s.report].sort((a, b) => a.right / a.of - b.right / b.of)[0];
  show(bar(awards2, h('button', { onclick: results }, 'Download results'), ...report), h('div.mid.finale', {}, h('h1.metal', {}, s.mode === 'survival' && s.players.filter(p => !p.out).length === 1 ? `${s.players[0].name} is the last one standing!` : 'Final results'), winnersStage(s, !fresh),
    h('div.row.after', {}, trophyLine(s.trophy), h('div.stack', {}, s.teams && best && h('p.row', {}, avatar(best.avatar), h('strong', {}, `Best player: ${best.name}, ${num(best.score)} points`)), hard && hard.right < hard.of && h('p.soft', {}, `Toughest question: ${hard.text} (${hard.right} of ${hard.of} got it)`), s.rehearsal && h('p.soft', {}, 'This was a rehearsal, so nothing was saved.')))));
}

function qrImage(rows) {
  let d = '';
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '1') d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  const s = svg(`0 0 ${rows.length + 8} ${rows.length + 8}`, d, 'QR code to join');
  s.setAttribute('shape-rendering', 'crispEdges'); s.style.cssText = 'display:block;color:#000';
  return s;
}
// Space or Enter moves on, unless a button already has focus and will handle it.
addEventListener('keydown', e => {
  if (!state || e.repeat || !['Enter', ' '].includes(e.key) || e.target.closest('button,input')) return;
  const b = document.getElementById('next');
  if (b && !b.disabled) { e.preventDefault(); b.click(); }
});

if (game) host(game); else home();
