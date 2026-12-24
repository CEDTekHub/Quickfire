'use strict';
// The phone's side of the newer ways to play, and the shop.

/* ---------- Buzzer ---------- */
function buzzScreen(s, bar) {
  const q = s.question, b = s.buzz, top = h('h2', {}, ...asked(q)), time = timer(s.remaining, b.by ? 12000 : q.limit * 1000);
  if (b.mine) return show(bar(time), h('div.play', {}, h('h2', {}, 'You buzzed first! Answer now.'), h('p', { style: 'text-align:center' }, ...asked(q)), q.type !== 'spot' && (q.slow ? slowOnPhone(q, true) : picture(q.image)), answerArea(s)));
  if (b.by) return show(bar(time), h('div.mid', {}, h('p.boom', {}, '🔔'), h('h1', {}, raw(b.by)), h('p', {}, 'is answering…'), h('p.soft', {}, b.tried ? 'You had your go on this one.' : 'Be ready. If they miss, you can buzz.')));
  if (b.tried) return show(bar(time), h('div.mid', {}, h('h1', {}, 'Not this time'), h('p.soft', {}, 'You had your go on this one.')));
  show(bar(time), h('div.play', {}, top, soundButton(q), h('button.buzzer', { onclick: e => { const x = e.currentTarget; x.disabled = true; navigator.vibrate?.(60); send('buzz', {}).catch(err => { toast(err.message); x.disabled = false; }); } }, 'BUZZ!')));
}

/* ---------- Voting for drawings ---------- */
function voteScreen(s, bar) {
  const wall = h('div.gallery', {}), box = h('div.play', {}, h('h2', {}, s.vote.done ? 'Vote sent' : 'Tap your favourite'), h('p.soft', { style: 'text-align:center' }, word(s.question.text)), wall);
  show(bar(timer(s.remaining, 25000)), box);
  attempt(async () => {
    await loadSketches(() => send('art', {}), s.gallery);
    if (!wall.isConnected) return;
    wall.replaceChildren(...s.gallery.filter(id => sketches.has(id)).map((id, i) => { const d = sketches.get(id); return h('button.artpick', { disabled: d.mine || s.vote.done, 'aria-label': d.mine ? 'Your drawing' : `Drawing ${i + 1}`, onclick: attempt(() => send('vote', { id })) }, h('span.grow', {}, sketch(d.lines), d.mine && h('small', {}, 'Yours'))); }));
  })();
}

/* ---------- Choosing a path ---------- */
function pathScreen(s, bar) {
  const p = s.path;
  show(bar(timer(s.remaining, 15000)), h('div.play', {}, h('h1', { style: 'text-align:center' }, 'Where next?'), h('p.soft', { style: 'text-align:center' }, p.picked === null ? 'The path with most votes wins.' : 'Vote sent. Waiting for your team.'), h('div.stack', {}, [0, 1, 2].map(l => {
    const c = p.cells[l], near = p.lanes.includes(l);
    return h('button.pathpick', { disabled: !near || p.picked !== null, 'aria-pressed': String(p.picked === l), onclick: attempt(() => send('path', { lane: l })) }, h('span.loot', {}, LOOT[c.risk][0]), h('span.grow', {}, h('b', {}, num(c.loot)), h('small', {}, near ? { 1: 'Easy: a third of your team must be right', 2: 'Medium: half your team must be right', 3: 'Hard: three quarters must be right' }[c.risk] : 'Too far away')), p.votes[l] > 0 && h('span.pill', {}, p.votes[l]));
  }))));
}
const foundText = s => s.found && h('p.event', {}, s.found.ok ? `💰 Your team found ${num(s.found.loot)} treasure!` : `🔒 ${s.found.right} of ${s.found.of} right, so the chest stays shut`);

/* ---------- Watching a final ---------- */
function watchScreen(s) {
  show(h('div.bar', {}, h('span.row', {}, avatar(s.avatar), raw(s.name)), helpButton()), h('div.mid', {}, s.champion ? [h('p.boom', {}, '🏆'), h('h1', {}, raw(s.champion.name)), h('p', {}, 'is the champion!')] : [h('p.boom', {}, '📣'), h('h1', {}, 'The grand final'), h('p.soft', {}, 'Watch the big screen and cheer them on.')], h('p', {}, `You finished ${ordinal(s.place)} with ${s.points} points`), s.top.length > 0 && h('div.panel.card', { style: 'margin:0;padding:0.875rem;text-align:left' }, race(s.top, {}))),
    h('div.react', {}, ['👏', '😂', '😮', '🔥', '❤️'].map(emoji => h('button', { 'aria-label': `React ${emoji}`, onclick: () => send('react', { emoji }).catch(() => {}) }, emoji))));
}

/* ---------- Shop ---------- */
const coinText = n => h('span.coins', {}, raw(`🪙 ${num(n)}`));
// In the waiting room, one weapon you own can come along.
let stock = null;
function bringBox(s) {
  if (!s.canBring) { stock = null; return null; }
  const box = h('div.stack', { style: 'width:min(26.25rem,100%)' });
  const draw = () => {
    const mine = Object.entries(stock ?? {}).filter(([, n]) => n > 0);
    if (mine.length) box.replaceChildren(h('p.soft', {}, 'Bring a weapon from your bag?'), h('div.row', { style: 'justify-content:center' }, mine.map(([w, n]) => h('button', { 'aria-pressed': String(s.bring === w), onclick: attempt(() => send('bring', { item: s.bring === w ? null : w })) }, weaponArt(w), h('span', {}, WEAPONS[w][1]), raw(` ×${n}`)))));
  };
  if (stock) draw(); else myProfile().then(p => { stock = p?.weapons ?? {}; draw(); });
  return box;
}
const shopScreen = attempt(async (tab = 'outfit') => {
  const p = await myProfile();
  if (!p) return titleScreen();
  const look = p.avatar.split('-'), buy = (kind, item) => attempt(async () => { await api('/api/shop/buy', { code: myCode(), kind, item: String(item) }); toast('It\'s yours!'); shopScreen(kind); });
  const price = (kind, item) => h('small', {}, raw(`🪙 ${p.shop[kind][item]}`)), poor = (kind, item) => p.shop[kind][item] > p.coins;
  const goods = {
    outfit: () => Object.keys(p.shop.outfit).map(i => { const own = p.outfits.includes(+i); return h('button', { disabled: own || poor('outfit', i), onclick: buy('outfit', i) }, avatar(`${look[0]}-${look[1]}-${i}`), h('strong', {}, EXTRAS[i][0]), own ? h('small', {}, 'Yours') : price('outfit', i)); }),
    dance: () => Object.keys(DANCES).map(k => { const own = k === 'hop' || p.dances.includes(k); return h('button', { disabled: !own && poor('dance', k), 'aria-pressed': String(p.dance === k), onclick: own ? attempt(async () => { await api('/api/shop/dance', { code: myCode(), dance: k }); shopScreen('dance'); }) : buy('dance', k) }, dancer({ avatar: p.avatar, dance: k }), h('strong', {}, DANCES[k]), own ? h('small', {}, p.dance === k ? 'Using this' : 'Use this') : price('dance', k)); }),
    weapon: () => Object.keys(p.shop.weapon).map(w => h('button', { disabled: poor('weapon', w), title: WEAPONS[w][2], onclick: buy('weapon', w) }, weaponArt(w, '.boom'), h('strong', {}, WEAPONS[w][1]), p.weapons[w] > 0 && h('small', {}, `You have ${p.weapons[w]}`), price('weapon', w))),
  };
  show(h('div.bar', {}, h('button', { onclick: profileScreen }, 'Back'), coinText(p.coins), helpButton()), h('div.mid', { style: 'justify-content:flex-start' }, h('h1', {}, 'Shop'), h('p.soft', {}, 'Earn coins by playing. Right answers earn the most.'),
    h('div.row', { style: 'justify-content:center' }, [['outfit', 'Outfits'], ['dance', 'Dances'], ['weapon', 'Weapons']].map(([k, t]) => h('button', { 'aria-pressed': String(k === tab), onclick: () => shopScreen(k) }, t))),
    h('p.soft', {}, { outfit: 'Wear these when you join your next game.', dance: 'Your avatar dances when you win something.', weapon: 'Bring one weapon into a battle, race or boss game.' }[tab]), h('div.shop', {}, goods[tab]())));
});

/* ---------- Quiz board ---------- */
function pickScreen(s, bar) {
  const b = s.board, time = timer(s.remaining, 25000);
  if (!s.picking) return show(bar(time), h('div.mid', {}, b.picker && avatarBig(b.picker.avatar), h('h1', {}, b.picker ? raw(b.picker.name) : 'Next question'), h('p', {}, b.picker ? 'is picking the next question…' : 'Coming up…'), h('p.soft', {}, 'Harder questions are worth more.')));
  show(bar(time), h('div.play.pickplay', {}, h('h1', { style: 'text-align:center' }, 'Your pick!'), h('div.stack', {}, b.cols.map(c => h('section.pickcol', {}, h('h3', {}, raw(c.name)), h('div.row', {}, c.cells.map(x => h('button', { disabled: x.done, 'aria-label': `${c.name}, ${x.value}`, onclick: e => { const all = [...document.querySelectorAll('.pickcol button:enabled')]; all.forEach(k => { k.disabled = true; }); send('pick', { cell: x.id }).catch(err => { toast(err.message); all.forEach(k => { k.disabled = false; }); }); } }, x.done ? '✓' : num(x.value)))))))));
}
const avatarBig = code => { const a = avatar(code); a.style.fontSize = 'min(8.1rem,24vh)'; return a; };

/* ---------- Estimate duel ---------- */
const versus = s => h('div.row.versus', {}, s.duel.sides.flatMap((d, i) => [i > 0 && h('b', {}, 'VS'), h('span', {}, avatar(d.avatar), raw(d.name))]));
// For everyone who isn't guessing.
const duelWatch = (s, bar) => show(bar(timer(s.remaining, s.question.limit * 1000)), h('div.mid', {}, h('h2', {}, ...asked(s.question)), versus(s), h('p', {}, 'They are guessing now.'), h('p.soft', {}, 'Next, you bet on who is closer.')));
function sidesScreen(s, bar) {
  const q = s.question, time = timer(s.remaining, 15000), d = s.duel;
  if (s.duelling) return show(bar(time), h('div.mid', {}, h('h1', {}, 'Your guess is in'), versus(s), h('p.soft', {}, 'Everyone else is betting on who is closer.')));
  show(bar(time), h('div.play', {}, h('h2', {}, ...asked(q)), h('p', { style: 'text-align:center' }, s.side === null ? 'Who is closer?' : 'Your bet is in.'), h('div.stack', {}, d.sides.map((x, i) => h('button.sidepick', { disabled: s.side !== null, 'aria-pressed': String(s.side === i), onclick: attempt(() => send('side', { side: i })) }, avatar(x.avatar), h('span.grow', {}, raw(x.name)), h('b', {}, x.guess === null ? '–' : num(x.guess)))))));
}
function duelResult(s, r) {
  const d = s.duel;
  return h(`div.mid${r.won ? '.yes' : r.answered ? '.no' : ''}`, {}, h('h1', {}, r.tie && r.won ? "It's a tie!" : r.duelled ? (r.won ? 'You won the duel!' : r.answered ? 'They were closer' : 'No guess this time') : r.won ? 'Good call!' : r.answered ? 'Not this time' : 'No bet this time'), r.won && h('p.big', {}, `+${num(r.gained)}`), h('p.answerline', {}, 'Answer: ', raw(num(s.question.answer))),
    d.sides.map((x, i) => h('p', {}, d.closer === i && '👑 ', raw(`${x.name}: ${x.guess === null ? '–' : num(x.guess)}`))), why(s.question), h('p', {}, `You're ${ordinal(s.rank)} of ${s.players}`));
}

/* ---------- Word cloud ---------- */
function cloudBox(submit) {
  draft ??= ['', '', ''];
  const words = () => draft.map(w => w.trim()).filter(Boolean), go = h('button.hot', { disabled: !words().length }, 'Send my words');
  return h('form.stack.panel', { onsubmit: e => { e.preventDefault(); if (words().length) submit(words()); } }, [0, 1, 2].map(i => h('input.pininput', { maxLength: 24, autocomplete: 'off', placeholder: i ? 'Another word (optional)' : 'Type a word', 'aria-label': `Word ${i + 1}`, style: 'letter-spacing:0', value: draft[i], oninput: e => { draft[i] = e.target.value; go.disabled = !words().length; } })), go);
}
const cloudResult = s => h('div.mid', {}, h('h2', {}, word(s.question.text)), h('p.soft', {}, 'What everyone said'), h('div.row.said', {}, s.cloud.map((w, i) => h(`span.pill${i ? '' : '.spec'}`, {}, raw(`${w.text}  ${w.n}`)))), !s.cloud.length && h('p', {}, 'No words this time'));

/* ---------- Bingo ---------- */
const bingoLine = s => (s.place ? `🎉 Bingo! You were ${ordinal(s.place)}` : s.away === 1 ? 'One more square for a line!' : `${s.away} more squares for a line`);

/* ---------- Photo avatar ---------- */
// The photo is cut square and made small on the phone, so only that little picture ever leaves it.
async function smallFace(file) {
  let pic;
  try { pic = await createImageBitmap(file); } catch { throw new Error(say("That photo couldn't be used. Try another.")); }
  const side = Math.min(pic.width, pic.height), c = h('canvas', { width: 220, height: 220 });
  c.getContext('2d').drawImage(pic, (pic.width - side) / 2, (pic.height - side) / 2.6, side, side, 0, 0, 220, 220);
  return c.toDataURL('image/jpeg', .82).split(',')[1];
}
function faceBox(s) {
  if (!s.photos) return null;
  const file = h('input', { type: 'file', accept: 'image/*', capture: 'user', onchange: attempt(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) await send('face', { data: await smallFace(f) }); }) });
  return h('div.stack', { style: 'justify-items:center' }, file, s.photos.state === 'wait' ? h('p.pill', {}, 'The host is checking your photo') : h('button', { onclick: () => file.click() }, s.photos.state === 'ok' ? 'Take another photo' : '📷 Use a photo of me'), s.photos.state === 'no' && h('p.soft', {}, 'The host would rather see your avatar this time.'), !s.photos.state && h('p.soft', {}, 'The host checks it first. It is deleted after the game.'));
}
