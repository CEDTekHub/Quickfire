'use strict';
// The big screen for the newer ways to play: buzzer, drawings, treasure map, tournaments, the winners' show and the phone remote.

/* ---------- Pictures and sounds that are the question ---------- */
// Starts blurred and clears up by the end. Waits while somebody is answering.
const slowPicture = (q, paused) => h('div.slowpic', {}, h('img.pic', { src: `media/${q.image}`, alt: '', style: `animation:unblur ${q.limit}s linear ${-(q.seen ?? 0)}ms both${paused ? ' paused' : ''}` }));
const listenUp = () => h('div.listen', {}, h('div.eq', { 'aria-hidden': 'true' }, Array.from({ length: 9 }, (_, i) => h('i', { style: `animation-delay:${-i * .23}s` }))), h('button', { onclick: () => { if (muted) return toast('Sound is off. Turn it on at the top.'); if (track) { track.currentTime = 0; track.play().catch(() => {}); } } }, 'Play it again'));

/* ---------- Buzzer ---------- */
const buzzLine = s => h('div.buzzline', {}, s.buzz.by ? [avatar(s.buzz.by.avatar), h('h2', {}, `${s.buzz.by.name} buzzed first!`)] : [h('span.boom', {}, '🔔'), h('h2', {}, s.buzz.missed ? `${s.buzz.missed} missed it. Who's next?` : 'First to buzz gets to answer')]);

/* ---------- Drawings ---------- */
function galleryWall(s, named) {
  const box = h(`div.gallery${!named && s.gallery.length < 5 ? '.few' : ''}`, {}, h('p.soft', {}, 'Hanging up the drawings…'));
  attempt(async () => {
    await loadSketches(() => send('art'), s.gallery);
    if (!box.isConnected) return;
    const info = new Map((s.art ?? []).map(a => [a.id, a])), ids = named ? s.art.map(a => a.id) : s.gallery, best = named && s.art[0]?.votes;
    box.replaceChildren(...ids.filter(id => sketches.has(id)).map(id => h(`figure${named && best && info.get(id).votes === best ? '.best' : ''}`, {}, sketch(sketches.get(id).lines), named ? h('figcaption', {}, avatar(info.get(id).avatar), h('span.grow', {}, info.get(id).name), h('b', {}, `${info.get(id).votes} ♥`)) : h('button', { 'aria-label': 'Take this drawing down', onclick: attempt(() => send('hide', { id })) }, 'Hide'))));
    refit();
    if (!ids.length) box.replaceChildren(h('h2', {}, 'Nobody drew anything this time'));
  })();
  return box;
}

/* ---------- Treasure map ---------- */
const foundLines = s => h('div.row.finds', {}, s.map.teams.map(t => t.found && h(`div.find.t${t.index}${t.found.ok ? '' : '.dry'}`, {}, teamBadge(t), h('span', {}, t.found.ok ? `${t.name} found ${num(t.found.loot)}!` : `${t.name}: ${t.found.right} of ${t.found.of} right, chest stays shut`))));
const pathScreen = s => h('div.mid.mapscreen', {}, h('h1.grad', {}, 'Choose your path'), h('p', { style: 'font-size:1.25rem' }, 'Vote on your phone. Richer treasure needs more of your team to be right.'), mapBoard(s.map), h('div.row', {}, timer(s.remaining, 15000, n => n && n <= 5 && beep(880)), h('span.pill', { id: 'pathed' }, '')), mapKey());
const mapKey = () => h('p.soft', {}, '🪙 needs a third of the team right   💰 needs half   👑 needs three quarters');
function pathed(s) { const here = s.players.filter(p => p.online); document.getElementById('pathed').textContent = `${here.filter(p => p.pathed).length} of ${here.length} have voted`; document.querySelector('.tmap')?.replaceWith(mapBoard(s.map)); }

/* ---------- Winners' show ---------- */
let showFor = null, showTimer;
// One award at a time, then whatever comes after.
function winnersShow(s, after) {
  clearTimeout(showTimer);
  const list = [...s.awards]; let i = 0;
  const step = () => {
    clearTimeout(showTimer);
    if (state !== s && state?.phase !== 'podium') return;
    if (i >= list.length) return after();
    const a = list[i++], [icon, name, text] = AWARDS[a.key];
    SFX.boom(0, .7); SFX.brass(.05, .9, [262, 330, 392, 523]); SFX.bell(.1, [1047, 1319, 1568]); if (fxOn()) burst(innerWidth / 2, innerHeight * .45, { n: 60, speed: .9 });
    filled(h('div.bar', {}, h('h3', {}, `Award ${i} of ${list.length}`), h('div.row', {}, h('button', { onclick: after }, 'Skip to the podium'), h('button.hot', { id: 'next', onclick: step }, 'Next'))),
      h('div.mid.award1', {}, h('p.boom', {}, icon), h('h1.grad', {}, name), dancer(a, 'min(34vh,30vw)'), h('h2', {}, a.name), h('p', { style: 'font-size:1.375rem' }, text(a.value))));
    showTimer = setTimeout(step, 4200);
  };
  step();
}

/* ---------- Tournament ---------- */
const cupBanner = s => s.cup && h('section.panel.stack', { id: 'cup' }, h('div.row', {}, h('span.pill.spec', {}, s.cup.final ? 'Grand final' : `Round ${s.cup.round} of ${s.cup.of}`), h('h2.grow', {}, s.title)), s.cup.round > 1 && s.cup.table?.length > 0 && [h('p.soft', {}, s.cup.final ? `The top ${s.players.length} are playing. Everyone else can watch and cheer.` : 'Points so far'), race(s.cup.table, { limit: 6 })]);
function cupEnd(s, buttons) {
  const c = s.cup, champion = c.champion;
  if (champion) return [buttons, h('div.mid.award1', {}, h('p.boom', {}, '🏆'), h('h1.grad', {}, 'Champion!'), dancer(s.players.find(p => p.id === champion.id) ?? champion, 'clamp(130px,30vh,280px)'), h('h1', {}, champion.name), h('p.soft', {}, `Winner of ${c.of} rounds`))];
  return [buttons, h('div.mid', {}, h('h1.grad', {}, `After round ${c.round}`), h('p', { style: 'font-size:1.25rem' }, c.round === c.of - 1 ? `The top ${c.finalists} go through to the final.` : `${c.of - 1 - c.round} more before the final.`), h('div.board', { style: 'text-align:left' }, race(c.table.map(p => ({ ...p, me: c.round === c.of - 1 && p.rank <= c.finalists })), { limit: 8, meter: true })))];
}

/* ---------- Phone remote ---------- */
let linked = false;
const remoteMenu = attempt(async () => {
  const { links } = await send('remote', { on: true });
  linked = false;
  let at = 0; const box = h('div.stack', { style: 'justify-items:center;text-align:center' });
  const draw = () => box.replaceChildren(...[h('div.qr', {}, qrImage(links[at].qr)), links.length > 1 && h('button', { onclick: () => { at = (at + 1) % links.length; draw(); } }, 'Try another address')].filter(Boolean));
  draw();
  const d = popup('Phone remote', h('p', {}, 'Scan this with your own phone to run the game from anywhere in the room.'), box, h('p.soft', {}, 'It works once, for the first phone that scans it, and only for this game. That phone can see the answers, so scan it before anyone else does.'), h('button', { onclick: attempt(async () => { await send('remote', { on: false }); d.close(); toast('No phone is linked now.'); }) }, 'Unlink any phone'));
  d.id = 'remotebox';
});
function remoteLinked() { linked = true; document.getElementById('remotebox')?.close(); toast('Your phone is linked. You can walk around now.'); }
