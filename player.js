'use strict';
let me = JSON.parse(sessionStorage.getItem('player') || 'null');
let state, shown, draft, draftFor, askedAt; // draft: a half-made answer, kept if the screen redraws
const urlPin = new URLSearchParams(location.search).get('pin') || '';
const saved = () => JSON.parse(localStorage.getItem('player') || 'null');
const rejoin = pin => { const s = saved(); return s && (!pin || s.pin === pin) && h('button', { onclick: () => enter(s) }, 'Rejoin as ', raw(s.name)); };

/* ---------- Title window ---------- */
async function titleScreen() {
  clearInterval(clock); state = shown = null;
  const { local } = await api('/api/whoami').catch(() => ({}));
  const pin = h('input.pininput', { id: 'pin', inputMode: 'numeric', autocomplete: 'off', placeholder: 'Game PIN', maxLength: 7, required: true, 'aria-label': 'Game PIN' });
  // The PIN goes in the address, so switching language keeps it.
  const box = h('div.joinbox', {}, h('form', { onsubmit: e => { e.preventDefault(); const p = pin.value.replace(/\D/g, ''); if (p) history.replaceState(null, '', `./?pin=${p}`); nameScreen(p); } }, pin, h(local ? 'button' : 'button.hot', {}, 'Join')),
    local && h('button.hot', { id: 'host', onclick: () => { location.href = 'host.html'; } }, 'Host a game'), rejoin(), kept() && h('button', { onclick: practice }, practiceLabel(kept().questions.length)));
  page = titleScreen;
  show(h('div.toptabs', {}, langTabs()), welcomeScreen(box, [motionNote(), h('div.row', {}, h('button', { onclick: profileScreen }, 'My progress'), !webbed && h('button', { onclick: askHomework }, 'Homework'), helpButton(), languagePicker()), aboutLink()]));
}

/* ---------- Nickname and avatar ---------- */
let bought = [], stars = 1; // which avatar extras are unlocked
function nameScreen(pin, hw) { // hw: homework to start instead of a live game
  clearInterval(clock); state = shown = null;
  const look = (localStorage.getItem('avatar') || randomAvatar()).split('-');
  const typed = document.getElementById('name')?.value; page = () => nameScreen(pin, hw);
  const name = h('input.pininput', { id: 'name', value: typed ?? '', autocomplete: 'off', placeholder: 'Nickname', maxLength: 18, required: true, 'aria-label': 'Nickname', style: 'letter-spacing:0' });
  const save = h('input', { id: 'save', type: 'checkbox', checked: localStorage.getItem('nosave') !== '1' }), mine = h('span', {}, 'Save my progress');
  myProfile().then(p => { if (!p) return; stars = p.level; bought = p.outfits; if (!name.value) name.value = p.name; mine.textContent = say(`Save my progress (⭐ ${p.level})`); draw(); });
  const preview = h('div.ava'), picks = h('div.picks'), colors = h('div.dots'), extras = h('div.dots.extras');
  const draw = () => {
    const set = (i, v) => () => { look[i] = String(v); draw(); };
    preview.replaceChildren(avatar(look.join('-')));
    picks.replaceChildren(...AVATAR_NAMES.map(a => h('button', { type: 'button', 'aria-label': a, 'aria-pressed': String(look[0] === a), onclick: set(0, a) }, avatar(`${a}-${look[1]}-0`))));
    colors.replaceChildren(...AVATAR_COLORS.map((c, i) => h('button', { type: 'button', 'aria-label': `Colour ${i + 1}`, 'aria-pressed': String(+look[1] === i), style: `background:linear-gradient(140deg,${c})`, onclick: set(1, i) })));
    extras.replaceChildren(...EXTRAS.map(([label, , need = 1], i) => {
      const locked = need === 'shop' ? !bought.includes(i) : need > stars;
      return (need !== 'shop' || !locked) && h('button', { type: 'button', disabled: locked, title: locked ? `Reach star level ${need}` : '', 'aria-pressed': String(+look[2] === i), onclick: set(2, i) }, locked && '🔒 ', h('span', {}, label), locked && h('span', {}, `level ${need}`));
    }).filter(Boolean));
  };
  draw();
  const join = attempt(async e => {
    e.preventDefault();
    if (hw) {
      const player = await startHomework(hw, { name: name.value, avatar: look.join('-'), save: save.checked });
      localStorage.setItem('nosave', save.checked ? '' : '1'); localStorage.setItem('avatar', look.join('-'));
      if (player) localStorage.setItem('code', player);
      return;
    }
    const r = await api('/api/join', { pin, name: name.value, avatar: look.join('-'), save: save.checked, code: myCode() });
    localStorage.setItem('nosave', save.checked ? '' : '1');
    if (r.code) localStorage.setItem('code', r.code);
    localStorage.setItem('avatar', look.join('-'));
    enter({ ...r, name: name.value });
  });
  setWorld('hall');
  show(h('div.toptabs', {}, langTabs()), h('div.mid', {}, h('form.panel.card', { onsubmit: join }, brandLogo(), motionNote(), preview, name, picks, colors, extras, h('label.check', { style: 'justify-content:center' }, save, mine), h('button.hot.joinbar', { style: 'min-height:3.5rem' }, hw ? 'Start' : 'Join game'), !hw && rejoin(pin),
    h('button', { type: 'button', onclick: () => { history.replaceState(null, '', './'); titleScreen(); } }, hw ? 'Back' : 'Use a different PIN')), aboutLink()));
}

function enter(player) {
  me = player;
  sessionStorage.setItem('player', JSON.stringify(me));
  localStorage.setItem('player', JSON.stringify(me));
  connect();
}
let told; // the game that knows which language this phone is in
function connect() {
  listen(me.pin, me.token, s => {
    if (s.phase === 'gone') {
      if (practising) { me = state = null; sessionStorage.removeItem('player'); localStorage.removeItem('player'); return; } // carry on practising
      sessionStorage.removeItem('player');
      if (saved()?.token === me.token) localStorage.removeItem('player');
      toast('That game has ended, or you were removed.');
      history.replaceState(null, '', './');
      return titleScreen();
    }
    state = s;
    if (s.langs && s.lang !== lang && told !== me.token) { told = me.token; api('/api/lang', { pin: me.pin, token: me.token, lang }).catch(() => {}); }
    if (practising && ['podium', 'watch'].includes(s.phase)) return;
    if (practising) { practising = false; toast('The next game is starting.'); }
    arrived = performance.now(); preload(s.art);
    if (['ready', 'question'].includes(s.phase) && s.index !== peek.at) { peek.at = s.index; if (lang !== usual() && !(lang === 'zh' && usual() === 'zh')) { useLang(usual()); wording = localStorage.getItem('wording') || 'translated'; api('/api/lang', { pin: me.pin, token: me.token, lang }).catch(() => {}); } }
    learn(wordsNow(s.question));
    render();
  });
}

/* ---------- Playing ---------- */
const send = (path, body) => api(`/api/${path}`, { pin: me.pin, token: me.token, index: state.index, ...body });
async function submit(choice) {
  const buttons = [...document.querySelectorAll('.play button, .play input')].filter(b => !b.disabled);
  buttons.forEach(b => { b.disabled = true; });
  try { await send('answer', { choice, seen: performance.now() - askedAt }); } catch (e) { toast(e.message); buttons.forEach(b => { b.disabled = false; }); }
}
let thaw, slot = null; // thaw: when a frozen phone unlocks. slot: the weapon picked in a battle.
const usePower = kind => attempt(() => send('power', { kind }));

/* ---------- Battle and race ---------- */
const weaponCard = (item, props) => h('button.weapon', props, weaponArt(item, '.pic2'), h('span.grow', {}, h('strong', {}, WEAPONS[item][1]), h('small', {}, weaponText(item, state.boss))));
// After a move against the boss.
function bossMove(d) {
  const hit = d.hits[0];
  return [hit ? `Your power: ${num(hit.loss)}!` : d.guard ? 'You shielded the team!' : 'Turbo is on', d.heal ? `You healed the team by ${d.heal}.` : d.chill ? `The boss is ${Math.min(100, d.after.chill)}% frozen.` : d.guard ? `The team shield is now ${d.after.guard}.` : hit ? '' : weaponText('turbo', true)];
}
function battleScreen(s) {
  const f = s.fight, timeLeft = timer(s.remaining, 20000);
  const hurt = f.hurt.map(x => h(`p.hurt${x.blocked ? '.ok' : ''}`, {}, weaponArt(x.blocked ? 'shield' : x.item), h('span', {}, x.blocked ? `Your shield blocked ${x.by}'s ${WEAPONS[x.item][1].toLowerCase()}!` : `${x.by} ${{ storm: `struck you with lightning: −${num(x.loss ?? 0)}`, blaster: `blasted ${num(x.loss ?? 0)} points off you`, meteor: `dropped a meteor: −${num(x.loss ?? 0)}`, swap: 'swapped places with you', freeze: 'froze you for the next question', fog: 'fogged your next question', leech: 'is leeching your next points' }[x.item]}`)));
  // The phone feels it too.
  if (f.hurt.length > (battleScreen.hurt ?? 0)) { const x = f.hurt.at(-1); setTimeout(() => (x.blocked ? dome(innerWidth / 2, innerHeight * .4) : (hit(innerWidth / 2, innerHeight * .4, GLOW[x.item], 3), x.item === 'storm' && thunder(innerWidth / 2, innerHeight * .4))), 60); }
  battleScreen.hurt = f.hurt.length;
  const use = (i, target) => attempt(async () => { document.querySelectorAll('.arms button').forEach(b => { b.disabled = true; }); try { await send('fire', { slot: i, target }); } catch (e) { shown = null; render(); throw e; } })();
  if (f.acted) {
    const d = f.did;
    if (s.boss) { const [title, text] = d ? bossMove(d) : [s.boss.beaten ? 'You did it!' : f.items.length ? 'Saved for later' : 'Cheer them on!', f.items.length || s.boss.beaten ? '' : 'Your next answer wins a new weapon.']; return [timeLeft, h('div.mid', {}, d ? weaponArt(d.item, '.boom') : bossArt(s.boss), h('h1', {}, title), text && h('p', {}, text))]; }
    return [timeLeft, h('div.mid', {}, d ? weaponArt(d.item, '.boom') : null, h('h1', {}, d ? (d.hits.length ? (d.hits.every(x => x.blocked) ? 'Blocked!' : 'Direct hit!') : `${WEAPONS[d.item][1]} is on`) : f.items.length ? 'Saved for later' : 'Brace yourself'),
      d && d.hits.map(x => h('p', {}, x.blocked ? `${x.name} had a shield up.` : x.gain ? `${x.name} lost ${num(x.loss)}. You gained ${num(x.gain)}!` : x.loss ? `${x.name} lost ${num(x.loss)}` : x.swapped ? `You swapped places with ${x.name}!` : `${x.name} will feel that next question.`)),
      !d && !f.items.length && h('p.soft', {}, 'Answer correctly to win a weapon.'), ...hurt)];
  }
  const arms = h('div.play.arms', {});
  const draw = () => {
    if (slot !== null && !f.items[slot]) slot = null;
    const item = f.items[slot], rivals = (f.targets ?? []).filter(t => item !== 'swap' || t.swap);
    arms.replaceChildren(...[...hurt, h('h2', {}, item && WEAPONS[item][3] && !s.boss ? 'Pick your target' : 'Choose your weapon'),
      h('div.stack', {}, f.items.map((w, i) => weaponCard(w, { 'aria-pressed': String(i === slot), onclick: () => { slot = i === slot ? null : i; draw(); } }))),
      item && (WEAPONS[item][3] && !s.boss
        ? rivals.length ? h('div.rivals', {}, rivals.map(t => h('button', { 'aria-label': `Hit ${t.name}`, onclick: () => use(slot, t.id) }, h('b', {}, t.rank), avatar(t.avatar), h('span.grow', {}, t.name), h('span', {}, num(t.score)))))
          : h('p.soft', {}, item === 'swap' ? 'Nobody just ahead of you to swap with.' : 'Nobody left to hit this round.')
        : h('button.hot', { style: 'min-height:3.5rem', onclick: () => use(slot) }, `Use ${WEAPONS[item][1].toLowerCase()}`)),
      h('button', { onclick: () => use(null) }, 'Save for later')].filter(Boolean));
  };
  draw();
  return [timeLeft, arms];
}
const withCrown = a => h('div.crowned', {}, crown(), a);
// A small version of the track: where you are, and what's ahead.
const miniTrack = s => h('div.mini', { role: 'img', 'aria-label': `${Math.min(100, Math.round(s.score / s.track.finish * 100))}% of the way to the finish` },
  h('i', { style: `width:${Math.min(100, s.score / s.track.finish * 100)}%` }), s.track.obstacles.map(o => h('span', { style: `left:${o.at / s.track.finish * 100}%;opacity:${o.at <= s.score ? .35 : 1}` }, obstacle(s.track, o.kind)[0])), h('span', { style: 'left:100%' }, '🏁'));
const levelPill = f => f && h('span.pill', {}, `Level ${f.level} ${LEVELS[f.level]}`);

const slowOnPhone = (q, paused) => h('div.slowpic', {}, h('img.pic', { src: `media/${q.image}`, alt: '', style: `animation:unblur ${q.limit}s linear ${-(q.seen ?? 0)}ms both${paused ? ' paused' : ''}` }));
const soundButton = q => q.audio && h('button', { style: 'align-self:center', onclick: e => { const b = e.currentTarget, a = new Audio(`media/${q.audio}`); b.disabled = true; a.onended = a.onerror = () => { b.disabled = false; }; a.play().catch(() => { b.disabled = false; }); } }, 'Play the sound');
// Also used by practice, where go marks the answer on the phone instead of sending it.
function answerArea(s, submit = window.submit) {
  const q = s.question;
  if (q.type === 'draw') return drawingPad(draft ??= [], submit);
  if (q.type === 'spot') {
    const pic = spotPicture(q), ok = h('button.hot', { disabled: !draft, onclick: () => submit(draft) }, draft ? 'Send this place' : 'Tap the picture'), pin = h('span.tap.mine', { hidden: !draft }), place = () => { pin.style.cssText = `left:${draft[0]}%;top:${draft[1]}%`; pin.hidden = false; };
    if (draft) place();
    pic.append(pin); pic.classList.add('pickable');
    const move = (x, y) => { draft = [x, y].map(v => +Math.min(100, Math.max(0, v)).toFixed(1)); place(); ok.disabled = false; ok.textContent = say('Send this place'); };
    pic.onclick = e => { const b = pic.firstChild.getBoundingClientRect(); if (!ok.disabled || !draft) move((e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100); };
    Object.assign(pic, { tabIndex: 0 }); pic.setAttribute('aria-label', 'Picture. Tap it, or use the arrow keys.');
    pic.onkeydown = e => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (d) { e.preventDefault(); const [x, y] = draft ?? [50, 50]; move(x + d[0], y + d[1]); } };
    return h('div.stack.spotbox', {}, pic, ok);
  }
  if (q.type === 'match') {
    // draft holds, for each left side, which right side was picked. held is the left side waiting for a partner.
    draft ??= q.options.map(() => null);
    const box = h('div.stack'); let held = draft.indexOf(null);
    const draw = () => box.replaceChildren(h('p.soft', { style: 'text-align:center' }, 'Tap one on the left, then its match on the right.'), h('div.matchgrid', {},
      h('div.stack', {}, q.options.map((o, i) => h(`button.ans.piece.m${i}${draft[i] !== null ? '.set' : ''}`, { 'aria-pressed': String(held === i), onclick: () => { draft[i] = null; held = i; draw(); } }, h('span', {}, word(o))))),
      h('div.stack', {}, q.pairs.map((o, j) => { const at = draft.indexOf(j); return h(`button.ans.piece${at >= 0 ? `.set.m${at}` : '.free'}`, { 'aria-label': at >= 0 ? `${plain(o)}, matched with ${plain(q.options[at])}` : plain(o), onclick: () => { if (at >= 0) { draft[at] = null; held = at; } else if (held >= 0) { draft[held] = j; held = draft.indexOf(null); } draw(); } }, h('span', {}, word(o))); }))),
      h('button.hot', { disabled: draft.includes(null), onclick: () => submit(draft) }, 'Send pairs'));
    draw();
    return box;
  }
  if (q.type === 'type') {
    const box = h('input.pininput', { id: 'typed', maxLength: 90, autocomplete: 'off', placeholder: 'Type your answer', 'aria-label': 'Your answer', style: 'letter-spacing:0', value: draft ?? '', oninput: e => { draft = e.target.value; } });
    return h('form.stack.panel', { onsubmit: e => { e.preventDefault(); if (box.value.trim()) submit(box.value.trim()); } }, box, h('button.hot', {}, 'Send answer'));
  }
  if (q.type === 'cloud') return cloudBox(submit);
  if (q.type === 'slider' || q.type === 'duel') {
    const span = q.max - q.min, step = Number.isInteger(q.min) && Number.isInteger(q.max) && span >= 10 ? 1 : span / 100;
    draft ??= step === 1 ? Math.round((q.min + q.max) / 2) : (q.min + q.max) / 2;
    const out = h('div.guess', {}), range = h('input', { id: 'slide', type: 'range', min: q.min, max: q.max, step, 'aria-label': 'Your guess' });
    const set = v => { draft = Math.min(q.max, Math.max(q.min, +(+v).toFixed(4))); range.value = draft; out.textContent = num(draft); };
    range.oninput = () => set(range.value); set(draft);
    return h('div.stack.panel', {}, out, range, h('div.row', { style: 'justify-content:space-between' }, h('button', { 'aria-label': 'Lower', onclick: () => set(draft - step) }, '−'), h('span.soft', {}, `${num(q.min)} to ${num(q.max)}`), h('button', { 'aria-label': 'Higher', onclick: () => set(draft + step) }, '+')), h('button.hot', { onclick: () => submit(draft) }, 'Send guess'));
  }
  if (q.type === 'puzzle') {
    draft ??= [];
    const box = h('div.stack');
    const draw = () => box.replaceChildren(h('p.soft', { style: 'text-align:center' }, 'Tap them in the right order.'),
      h('div.answers.pieces', {}, q.options.map((o, i) => h(`button.ans.piece${draft.includes(i) ? '.dim' : ''}`, { onclick: () => { draft = draft.includes(i) ? draft.filter(x => x !== i) : [...draft, i]; draw(); } }, h('span', {}, word(o)), h('span.big', { style: 'font-size:1.625rem' }, draft.includes(i) ? draft.indexOf(i) + 1 : '')))),
      h('button.hot', { disabled: draft.length < q.options.length, onclick: () => submit(draft) }, 'Send order'));
    draw();
    return box;
  }
  return h('div.answers', {}, q.options.map((o, i) => h(`button.ans${s.hidden.includes(i) ? '.out' : ''}${s.boss?.inked === i ? '.inked' : ''}`, { onclick: e => { e.currentTarget.style.outline = '5px solid #fff'; submit(i); } }, shape(i), h('span', {}, word(o)))));
}

// Long questions: a little smaller is better than an answer hidden below the edge.
function snug() {
  const root = document.documentElement;
  if (document.activeElement?.matches('input')) return; // the keyboard is open
  root.style.fontSize = ''; root.classList.remove('tight');
  if (!['question', 'buzz', 'battle', 'wager', 'path', 'reveal', 'leaderboard', 'lobby', 'pick', 'sides'].includes(state?.phase)) return;
  const full = parseFloat(getComputedStyle(root).fontSize), fits = () => document.getElementById('app').scrollHeight <= innerHeight + 1;
  if (!fits() && document.querySelector('.play .pic')) { root.style.fontSize = `${full * .9}px`; if (!fits()) root.classList.add('tight'); root.style.fontSize = ''; }
  for (let part = .95; !fits() && part >= .78; part -= .05) root.style.fontSize = `${full * part}px`;
}
addEventListener('resize', snug);
document.addEventListener('load', e => { if (e.target.tagName === 'IMG') snug(); }, true);
function render() { drawPhone(); snug(); }
// What the phone does as the game moves on: sparks for a right answer, a small shake for a wrong one, a crown for the winner.
function phoneFeel(s) {
  const l = levelOf(s), x = innerWidth / 2, y = innerHeight * .4;
  setWorld(l && s.phase !== 'podium' ? WORLDS[l.n].key : 'hall');
  if (s.phase !== 'battle') battleScreen.hurt = 0;
  if (!fxOn()) return;
  if (s.phase === 'reveal' && s.result?.answered) {
    if (s.result.correct) { burst(x, y, { n: 46, speed: .9, hues: ['255,214,120', '255,255,255', '120,230,190'] }); ring(x, y, { to: 60 }); navigator.vibrate?.(40); } else quake(1, 320);
    if (s.result.power) setTimeout(() => thunder(x, y, { hue: '255,214,120' }), 500);
  }
  if (s.phase === 'leaderboard' && s.overtook?.passed.length) { hit(x, y, GLOW.shield, 1); }
  if (s.phase === 'leaderboard' && s.boss?.attack?.damage > 0) quake(3, 600);
  if (s.phase === 'podium' && !sealed(s) && s.rank <= 3 && !s.boss) { setTimeout(() => thunder(x, y, { power: 4 - s.rank, hue: '255,214,120' }), 200); if (s.rank === 1) setTimeout(() => fireworks(5), 700); }
}
// The places stay secret until the big screen has crowned the winners. After a minute the phone shows them anyway.
const sealed = s => { if (!s.sealed) { sealed.since = 0; return false; } sealed.since ||= performance.now(); if (performance.now() - sealed.since > 60000) return false; clearTimeout(sealed.timer); sealed.timer = setTimeout(() => state?.sealed && render(), 60200 - (performance.now() - sealed.since)); return true; };
function drawPhone() {
  const s = state, q = s.question;
  if (s.phase === 'lobby') { render.asked = undefined; draftFor = undefined; slot = null; } // a rematch starts from the first question again
  // Other people joining or answering should not redraw this phone.
  if (s.phase === 'question' && s.index !== render.asked) { render.asked = s.index; askedAt = performance.now() - (s.question.limit * 1000 - s.remaining); }
  if (s.phase !== 'watch') render.watched = null;
  const key = JSON.stringify([lang, wording, s.power?.value, Object.keys(known).length, s.langs, s.phase, s.during, s.photos, s.picking, s.side, s.page, s.cloud, s.top, s.champion, s.buzz, s.vote?.done, s.gallery, s.path && [s.path.picked, s.path.votes], s.bring, s.canBring, s.cupPlace, s.cup?.round, s.team, s.phase === 'lobby' && s.teams, s.index, s.answered, s.bet, s.out, s.lives, s.extra, s.score, s.boosted, s.hidden, s.phase === 'podium' && [s.rank, sealed(s)], s.phase === 'battle' && [s.boss?.beaten, s.fight.acted, s.fight.hurt.length, s.fight.targets?.map(t => t.id + t.score)]]);
  if (key === shown) return;
  const moved = render.at !== s.phase + s.index + sealed(s); render.at = s.phase + s.index + sealed(s);
  shown = key; phoneCall(s);
  if (moved) phoneFeel(s);
  clearInterval(clock); clearTimeout(thaw);
  if (help.aloud && (s.phase === 'question' || (s.phase === 'buzz' && !s.buzz.by)) && !s.answered && render.read !== s.index) { render.read = s.index; speak(aloud(q)); }
  if (!['question', 'buzz'].includes(s.phase)) { if (render.read !== undefined && s.phase === 'reveal') speechSynthesis?.cancel(); render.read = s.phase === 'lobby' ? undefined : render.read; }
  if (s.phase === 'podium' && !render.missed) { render.missed = true; keepMissed(); } else if (s.phase !== 'podium') render.missed = false;
  if (draftFor !== s.index) { draft = undefined; draftFor = s.index; }
  const bar = (...more) => h('div.bar', {}, h('span.row', {}, avatar(s.avatar), h('span', {}, raw(s.name), s.team && h(`span.tag.t${s.team.index}`, {}, raw(s.team.name)))), ...more, h('span.row', {}, s.lives !== null && hearts(s), h('span', {}, `${num(s.score)} pts`), langTabs(true), helpButton()));
  const react = () => h('div.react', {}, ['👏', '😂', '😮', '🔥', '❤️'].map(emoji => h('button', { 'aria-label': `React ${emoji}`, onclick: () => send('react', { emoji }).catch(() => {}) }, emoji)));
  let big = () => { const a = avatar(s.avatar); a.style.fontSize = 'min(8.1rem,24vh)'; return a; };

  if (s.phase === 'watch') return watchScreen(s);
  if (s.phase === 'buzz') return buzzScreen(s, bar);
  if (s.phase === 'vote') return voteScreen(s, bar);
  if (s.phase === 'path') return pathScreen(s, bar);
  if (s.phase === 'pick') return pickScreen(s, bar);
  if (s.phase === 'sides') return sidesScreen(s, bar);
  if (s.phase === 'clip') return show(bar(), h('div.mid', {}, h('p.boom', {}, '🎬'), h('h1', {}, 'Watch the big screen'), h('p.soft', {}, 'The question comes after the video.')));
  if (s.phase === 'question' && q.type === 'duel' && !s.duelling) return duelWatch(s, bar);
  if (s.phase === 'lobby') return show(bar(), h('div.mid', {}, brandLogo(), big(), s.cup && h('span.pill.spec', {}, s.cup.final ? 'Grand final' : `Round ${s.cup.round} of ${s.cup.of}`), h('h1', {}, "You're in!"), brand.welcome && h('p', {}, raw(brand.welcome)), faceBox(s), s.cup?.round > 1 && s.cupPlace && h('p', {}, `You're ${ordinal(s.cupPlace.rank)} with ${s.cupPlace.score} points`), bringBox(s), translationInvite(s.langs), s.team ? h('div.stack', { style: 'width:min(22.5rem,100%)' }, h('p.soft', {}, 'Pick your team'), s.teams.map(t => h('button.teampick', { 'aria-pressed': String(t.index === s.team.index), onclick: attempt(() => send('team', { team: t.index })) }, teamBadge(t), h('span.grow', {}, raw(t.name)), h('span', {}, t.size))))
    : h('p.soft', {}, 'Find yourself on the big screen.')), react());
  if (s.phase === 'ready') return show(bar(), h('div.mid', {}, s.stage?.first && s.stage.of > 1 ? h('p.big.metal', {}, `Level ${s.stage.n}`) : h('span.pill', {}, s.second ? `Second chance ${s.second.n} of ${s.second.of}` : `Question ${s.index + 1} of ${s.total}`), s.stage?.times > 1 && h('span.pill.spec', {}, `${s.stage.times}× points`), s.board && h('span.pill.spec', {}, raw(`${s.board.name}  ·  ${num(s.board.value)}`)), h('h2', {}, ...asked(q)), s.duelling && h('p.event', {}, "You're in the duel!"), q.double && h('span.pill.spec', {}, 'Double points'), news(s), timer(s.remaining, s.remaining > 4000 ? 6000 : 4000)));
  if (s.phase === 'wager') return show(bar(timer(s.remaining, 20000)), s.bet === null ? h('div.play', {}, h('h1', { style: 'text-align:center' }, 'Final wager'), h('p', { style: 'text-align:center' }, 'One question left. Get it right to win your bet, or wrong to lose it.'), h('div.stack', {}, [[0, 'Play it safe'], [.25, 'A quarter'], [.5, 'Half'], [1, 'All in!']].map(([share, label]) => h(`button.bet${share === 1 ? '.hot' : ''}`, { onclick: e => { const all = [...document.querySelectorAll('.bet')]; all.forEach(b => { b.disabled = true; }); send('wager', { share }).catch(err => { toast(err.message); all.forEach(b => { b.disabled = false; }); }); } }, h('span.grow', {}, label), h('b', {}, num(Math.round(s.score * share))))))) : h('div.mid', {}, h('p.boom', {}, '🎲'), h('h1', {}, s.bet ? `${num(s.bet)} on the line` : s.score ? 'Playing it safe' : 'Nothing to bet yet'), h('p.soft', {}, 'Waiting for everyone else.')));
  if (s.phase === 'battle') { const [t, body] = battleScreen(s); return show(bar(t), body); }
  // A drawing that isn't sent in time goes in as it is.
  clearTimeout(render.auto);
  if (s.phase === 'question' && !s.answered && q.type === 'draw') render.auto = setTimeout(() => { if (draft?.length && state.phase === 'question' && !state.answered && !document.querySelector('.drawbox .hot')?.disabled) submit(draft); }, Math.max(0, s.remaining - 900));
  const slowed = s.fight?.slowed, coldFor = slowed?.freeze ? slowed.ms - (q.limit * 1000 - s.remaining) : 0;
  if (s.phase === 'question' && !s.answered && coldFor > 0) thaw = setTimeout(() => { document.querySelector('.ice')?.remove(); }, coldFor);
  if (s.phase === 'question' && !s.answered && s.boss?.inked != null) setTimeout(() => document.querySelector('.inked')?.classList.remove('inked'), Math.max(0, 5000 - (q.limit * 1000 - s.remaining)));
  if (s.phase === 'question' && !s.answered) return show(bar(timer(s.remaining, q.limit * 1000)), h(`div.play${slowed?.fog ? '.foggy' : ''}`, {}, coldFor > 0 && h('div.ice', {}, h('p.boom', {}, '❄️'), h('h1', {}, 'Frozen!'), h('p', {}, 'Hang on, thawing out…')), s.out > 0 && h('p.soft', { style: 'text-align:center' }, "You're out, but you can still play for points."), s.duelling && h('p.event', { style: 'text-align:center' }, "You're in the duel! Closest guess wins."), h('h2', {}, ...asked(q)), help.aloud && h('button', { style: 'align-self:center', onclick: () => speak(aloud(q)) }, '🔊 Read it again'), q.type !== 'spot' && (q.slow ? slowOnPhone(q) : picture(q.image)), soundButton(q), answerArea(s),
    s.powers && h('div.powers', {},
      h('button', { disabled: !s.powers.double, 'aria-pressed': String(s.boosted), onclick: usePower('double') }, s.boosted ? 'Double is on' : s.powers.double ? 'Double my points' : 'Double used'),
      h('button', { disabled: !s.powers.fifty, onclick: usePower('fifty') }, '50:50'))));
  if (s.phase === 'question') return show(bar(timer(s.remaining, q.limit * 1000)), h('div.mid', {}, big(), h('h1', {}, 'Locked in'), h('p.soft', {}, 'Waiting for everyone else.')));

  const f = s.fight, b = s.boss;
  const place = s.card ? [bingoCard(s.card, s.result?.marked), h('p', {}, bingoLine(s))] : [s.track && miniTrack(s), s.teams && h('p.soft', {}, 'Your own place'), h('p.big', {}, ordinal(s.rank)), h('p.soft', {}, s.lives !== null ? (s.out ? `Your turn ended on question ${s.out}` : `${s.left} still standing`) : s.place ? '🏁 You finished the race!' : s.ahead ? [`${num(s.ahead.gap)} points behind`, ' ', raw(s.ahead.name)] : s.players > 1 ? "You're leading!" : 'Only you so far')];
  if (s.phase === 'reveal') {
    const r = s.result;
    if (!r) return show(bar(), h('div.mid', {}, big(), h('h1', {}, "You're in!"), h('p.soft', {}, 'You can answer from the next question.')), react());
    if (r.draw) return show(bar(), h(`div.mid${r.won ? '.yes' : ''}`, {}, h('p.boom', {}, '🎨'), h('h1', {}, !r.answered ? 'No drawing this time' : r.won ? 'Yours was the favourite!' : 'Nice drawing!'), r.answered && h('p.big', {}, `+${num(r.gained)}`), r.answered && h('p', {}, r.votes === 1 ? '1 vote' : `${r.votes} votes`), h('p', {}, `You're ${ordinal(s.rank)} of ${s.players}`)), react());
    if (r.duel) return show(bar(), duelResult(s, r), react());
    if (r.cloud) return show(bar(), cloudResult(s), react());
    if (r.idle) return show(bar(), h('div.mid', {}, h('h1', {}, 'On to the next one'), h('p', {}, 'Answer: ', raw(solution(q))), why(q), h('p', {}, `You're ${ordinal(s.rank)} of ${s.players}`)), react());
    if (r.poll) {
      const all = Math.max(1, s.votes.reduce((a, b) => a + b, 0));
      return show(bar(), h('div.mid', {}, h('h2', {}, word(q.text)), h('div.panel.card.stack', { style: 'margin:0;text-align:left' }, q.options.map((o, i) => h('div', {}, h('div.row', {}, h('span.grow', {}, word(o)), h('strong', {}, `${Math.round(s.votes[i] / all * 100)}%`)), h('div.meter', {}, h('i', { style: `width:${s.votes[i] / all * 100}%` })))))), react());
    }
    return show(bar(), h(`div.mid${r.correct ? '.yes' : '.no'}`, {}, h('h1', {}, r.correct ? 'Correct!' : r.answered ? 'Not this time' : "Time's up"),
      s.card ? [r.correct && r.marked.length > 0 && h('p', {}, r.marked.length > 1 ? (r.quickest ? 'Quickest! Two squares marked' : 'Two squares marked') : 'One square marked'), !r.correct && h('p', {}, 'Answer: ', raw(solution(q))), bingoCard(s.card, r.marked), h('p.event', {}, bingoLine(s))] : r.correct ? h('p.big', {}, `${r.gained < 0 || b ? '' : '+'}${num(r.gained)}`) : h('p', {}, 'Answer: ', raw(solution(q))), foundText(s), q.type === 'spot' && spotPicture(q),
      r.out ? h('p.event', {}, '💀 That was your last life') : r.lost ? h('p.event', {}, `💔 You lost a life. ${s.lives} left`) : r.spared ? h('p.event', {}, '😅 Everyone missed it, so nobody is out') : r.healed && h('p.event', {}, '💖 You won back a life'),
      r.bet && h('p.event', {}, r.bet > 0 ? `🎲 Your bet paid off: +${num(r.bet)}` : `🎲 You lost your bet: −${num(-r.bet)}`), r.jackpot && h('p.event', {}, '🎰 Jackpot! 500 extra for being first'), why(q),
      r.correct && b && h('p', {}, 'team power'),
      h('div.row', {}, r.boosted && r.correct && h('span.pill.spec', {}, 'Doubled'), r.streak > 1 && h('span.pill', {}, `${r.streak} in a row`)), r.power && h('p.event', {}, `Class power bonus: +${num(r.power)}`),
      (r.events ?? []).map(e => h('p.event', {}, `${obstacle(s.track, e)[0]} ${obstacle(s.track, e)[2]}`)),
      r.leeched && h('p.event', {}, `🧲 A leech took ${num(r.leeched)} points`), r.stole && h('p.event', {}, `🧲 Your leech stole ${num(r.stole)} points!`),
      r.levelUp && h('p.levelup', {}, `Level up! You're a ${LEVELS[r.levelUp]}`), s.track && miniTrack(s),
      r.won && h('div.panel.crate', {}, weaponArt(r.won, '.boom'), h('p', {}, 'You won a ', h('strong', {}, WEAPONS[r.won][1])), h('p.soft', {}, weaponText(r.won, b))),
      b ? h('div.stack.bosspeek', {}, bossBars(b)) : s.card ? null : s.place ? h('p', {}, `🏁 You finished ${ordinal(s.place)}!`) : rivalStrip(s) ?? h('p', {}, `You're ${ordinal(s.rank)} of ${s.players}`)), react());
  }
  if (s.phase === 'leaderboard' && b) { const [title, text] = bossTurn(b); return show(bar(), h('div.mid', {}, bossArt(b), h('h1', {}, title), h('p', {}, text), h('div.stack.bosspeek', {}, bossBars(b)), levelPill(f), h('p.soft', {}, `You've used ${num(s.score)} power`)), react()); }
  if (s.phase === 'leaderboard') {
    const up = s.before ? s.before.rank - s.rank : 0;
    return show(bar(), h('div.mid', {}, levelPill(f), ...place, up ? h(up > 0 ? 'span.pill.spec' : 'span.pill', {}, `${up > 0 ? '▲ Up' : '▼ Down'} ${Math.abs(up)}`) : null, h('div.panel.card', { style: 'margin:0;padding:0.875rem;text-align:left' }, race(s.teams ? teamRows(s.teams).map(t => ({ ...t, me: t.index === s.team.index })) : s.top, {})), rivalStrip(s, !s.teams && s.top?.some(p => p.me))), react());
  }
  if (sealed(s)) return show(bar(), h('div.mid.sealed', {}, big(), h('h1', {}, 'Look at the big screen!'), h('p', {}, 'Who takes the crown?')), react());
  const after = [h('span', { id: 'practise', hidden: true }), s.rehearsal && h('p.soft', {}, 'This was a rehearsal, so nothing was saved.'), s.page && h('a.btn', { href: `./?page=${s.page}&pin=${me.pin}`, target: '_blank' }, '✨ See the highlights')], won = (s.won ?? []).map(a => h('p.newbadge', {}, h('span', {}, AWARDS[a.key][0]), h('span', {}, h('strong', {}, AWARDS[a.key][1])))), cupLine = s.cup && h('p', {}, s.cup.champion ? (s.rank === 1 ? "You're the champion!" : 'Thanks for a great final!') : `You're ${ordinal(s.cupPlace.rank)} in the tournament with ${s.cupPlace.score} points`);
  if (won.length || s.rank === 1) big = () => (s.rank === 1 ? withCrown : x => x)(dancer(s, 'min(8.1rem,24vh)'));
  if (b) return show(bar(), h('div.mid', {}, bossArt(b), h('h1.grad', {}, b.beaten ? 'Victory!' : 'It got away!'), ...won, cupLine, awardCard(s.award), ...after, h('p', {}, b.beaten ? `You helped win over ${BOSSES[b.kind]}.` : `${BOSSES[b.kind]} had ${Math.max(1, Math.round(b.hp / b.max * 100))}% health left.`), h('p', {}, `You used ${num(s.score)} power and got ${s.right} of ${s.report} right.`)), react());
  show(bar(), h('div.mid', {}, big(), h('p.soft', {}, 'You finished'), h('p.big.metal', {}, ordinal(s.rank)), trophyLine(s.trophy), s.lives !== null && !s.out && s.players > 1 && h('h2', {}, s.left === 1 ? 'Last one standing!' : 'You survived!'), h('p', {}, `${num(s.score)} points, ${s.right} of ${s.report} correct`), s.team && h(`span.tag.t${s.team.index}`, { style: 'font-size:1.0625rem;padding:0.5rem 1.125rem' }, [raw(s.team.name), ' ', `came ${ordinal(s.teams.find(t => t.index === s.team.index).rank)}`]), ...won, cupLine, awardCard(s.award), ...after), react());
}

// Scanning a new game's code should not drop you back into an old one.
const urlHw = new URLSearchParams(location.search).get('hw');
if (urlHw) openHomework(urlHw.toUpperCase().replace(/[^A-Z]/g, '')); else if (me && (!urlPin || me.pin === urlPin)) connect(); else if (urlPin) nameScreen(urlPin); else titleScreen();
