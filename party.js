'use strict';
// The big screen for bingo, the quiz board, duels, word clouds and videos, plus photos, rehearsals and the highlights page.

/* ---------- Bingo ---------- */
const bitCard = p => [...(p.bits || '')].map(b => ({ on: b === '1' }));
function bingoWall(s) {
  const winners = s.players.filter(p => p.place), just = winners.filter(p => p.marked?.length);
  if (just.length) { SFX.win(); fireworks(5); }
  return h('div.mid.bingoscreen', {}, h('h1.grad', {}, just.length ? 'BINGO!' : 'Closest to a line'), h('div.bingowall', {}, s.players.slice(0, 8).map(p => h(`figure${p.place ? '.won' : ''}`, {}, h('figcaption', {}, avatar(p.avatar), h('span.grow', {}, p.name), h('b', {}, p.place ? ordinal(p.place) : `${p.away} to go`)), bingoCard(bitCard(p), p.marked ?? [])))));
}

/* ---------- Quiz board ---------- */
const finishNow = s => s.index >= 0 && h('button', { onclick: attempt(async () => { if (confirm('Finish now and show the results?')) await send('finish'); }) }, 'Finish now');
function boardScreen(s) {
  const b = s.board, rows = Math.max(...b.cols.map(c => c.cells.length)), here = s.teams ? teamRows(s.teams) : s.players;
  return h('div.mid.boardscreen', {}, h('div.row.chooser', {}, timer(s.remaining, 25000, n => n && n <= 5 && beep(880)), b.picker ? [avatar(b.picker.avatar), h('h1', {}, `${b.picker.name} picks`), b.picker.team && h('span.pill', {}, b.picker.team)] : h('h1', {}, 'Pick a question')),
    h('div.qboard', { style: `--cols:${b.cols.length};--rows:${rows}` }, b.cols.map((c, x) => [h('div.qhead', { style: `grid-column:${x + 1}` }, h('span', {}, c.name)), ...c.cells.map((k, y) => h('button', { disabled: k.done, style: `grid-column:${x + 1};grid-row:${y + 2}`, 'aria-label': `${c.name} for ${k.value}`, onclick: attempt(() => send('cell', { cell: k.id })) }, k.done ? '' : num(k.value)))]).flat()),
    b.left > 0 && s.index < 0 && h('p.soft', {}, `${b.left} ${b.left === 1 ? 'question' : 'questions'} didn't fit on the board and won't be asked.`),
    s.index >= 0 && h('div.board', { style: 'text-align:left' }, race(here, { limit: 4 })));
}

/* ---------- Estimate duel ---------- */
const fighters = (s, big) => h(`div.duel${big ? '.bigduel' : ''}`, {}, s.duel.sides.flatMap((d, i) => [i > 0 && h('strong.vs', {}, 'VS'), h(`div.fighter${s.duel.closer === i || s.duel.closer === 2 ? '.won' : s.duel.closer !== null ? '.lost' : ''}`, {}, avatar(d.avatar), h('h2', {}, d.name), h('p.grad.guessed', {}, d.guess !== null ? num(d.guess) : d.in ? '✓' : s.phase === 'question' ? '?' : '–'), s.phase === 'reveal' && h('p', {}, d.bets === 1 ? '1 bet' : `${d.bets} bets`))]));
function duelOutcome(s) {
  const { closer, sides } = s.duel;
  return [h('div.mid.duelend', {}, h('h2', {}, closer === null ? 'Nobody guessed' : closer === 2 ? "It's a tie!" : `${sides[closer].name} was closer!`), h('p.big.grad', {}, num(s.question.answer)), fighters(s))];
}
const sided = s => { document.getElementById('sided').textContent = `${s.duel.betting} of ${s.players.filter(p => p.online && !s.duel.sides.some(d => d.id === p.id)).length} bets in`; };

/* ---------- Word cloud ---------- */
// The biggest words sit in the middle. Clicking one takes it down.
function wordCloud(s) {
  const top = s.cloud[0]?.n ?? 1, list = [];
  s.cloud.forEach((w, i) => (i % 2 ? list.push(w) : list.unshift(w)));
  const had = new Set([...document.querySelectorAll('.cloud button')].map(b => b.dataset.word));
  return h('div.cloud', {}, list.length ? list.map(w => h(`button.w${[...w.id].reduce((n, c) => n + c.codePointAt(0), 0) % 5}${had.has(w.id) ? '' : '.fresh'}`, { 'data-word': w.id, title: 'Take this word down', 'aria-label': `${w.text}, ${w.n}. Take it down`, style: `--w:${(.45 + .55 * Math.sqrt(w.n / top) * Math.min(1, .55 + top * .15)).toFixed(2)}`, onclick: attempt(() => send('word', { id: w.id })) }, w.text)) : h('h2.soft', {}, 'Words will appear here…'));
}
const growCloud = s => { document.querySelector('.cloud')?.replaceWith(wordCloud(s)); refit(); };

/* ---------- Video ---------- */
function clipScreen(s) {
  const v = s.video, film = h('video.film', { playsInline: true, muted, preload: 'auto', src: `media/${v.file}` }), at = s.index;
  let over = false;
  const done = () => { if (over) return; over = true; film.pause(); if (state?.phase === 'clip' && state.index === at) next(); };
  const note = h('button.hot', { hidden: true, style: 'display:none' });
  const offer = (text, go) => { note.textContent = text; note.style.display = ''; note.hidden = false; note.onclick = () => { note.style.display = 'none'; go(); }; };
  film.onloadedmetadata = () => { film.currentTime = v.from; film.play().catch(() => { film.muted = true; film.play().then(() => offer('Turn the sound on', () => { film.muted = false; })).catch(() => offer('Play the video', () => film.play())); }); };
  film.ontimeupdate = () => { if (film.currentTime >= v.to - .05) done(); };
  film.onended = done;
  film.onerror = () => { if (film.isConnected) offer("This video can't play here. Go to the question", done); };
  return h('div.mid.clipscreen', {}, film, note);
}

/* ---------- Photos ---------- */
let facesBox = null;
function facesMenu() {
  const list = h('div.faces', {});
  facesBox = list;
  const d = popup('Check the photos', h('p.soft', {}, 'Nobody sees a photo until you say yes. Photos are only kept in memory and are gone when the game ends.'), list);
  const close = d.onclose; d.onclose = () => { facesBox = null; close(); };
  drawFaces();
}
function drawFaces() {
  if (!facesBox) return;
  const wait = state?.faces ?? [];
  facesBox.replaceChildren(...(wait.length ? wait.map(f => h('figure', {}, h('img', { src: `face/${f.face}`, alt: `Photo from ${f.name}` }), h('strong', {}, f.name), h('div.row', {}, h('button', { 'aria-label': `No to ${f.name}`, onclick: attempt(() => send('face', { id: f.id, yes: false })) }, 'No'), h('button.hot', { 'aria-label': `Yes to ${f.name}`, onclick: attempt(() => send('face', { id: f.id, yes: true })) }, 'Yes')))) : [h('p', {}, 'No photos are waiting.')]));
}

/* ---------- Rehearsal ---------- */
const rehearseRow = s => { const bots = s.players.filter(p => p.bot).length; return h('label.check', {}, 'Pretend players', h('select', { id: 'bots', style: 'width:auto', onchange: attempt(e => send('rehearse', { count: +e.target.value })) }, [...new Set([0, 8, 25, 60, 120, bots])].sort((a, b) => a - b).map(n => h('option', { value: n, selected: n === bots }, n ? String(n) : 'None')))); };

/* ---------- Highlights page ---------- */
const PAGE_CSS = `*{box-sizing:border-box}body{margin:0;background:#0b0920;color:#f5f3ff;font:500 17px/1.5 "Plus Jakarta Sans",system-ui,sans-serif}main{max-width:860px;margin:0 auto;padding:32px 18px 60px;display:grid;gap:22px}h1,h2,h3,p{margin:0;overflow-wrap:anywhere}h1{font-size:clamp(30px,7vw,54px);line-height:1.1;font-weight:800}h2{font-size:24px}header{text-align:center;display:grid;gap:10px;justify-items:center}header img{max-height:90px;max-width:260px}.soft{color:#c9c4e6}section{background:#17133a;border:1px solid #3a3470;border-radius:22px;padding:22px;display:grid;gap:14px}.av{display:inline-block;width:1em;height:1em;border-radius:50%;line-height:0;flex:none}.av svg{width:100%;height:100%;overflow:visible}.podium{display:flex;justify-content:center;gap:12px;align-items:end;text-align:center}.podium div{flex:1;max-width:210px;font-weight:700;overflow-wrap:anywhere}.podium .av{font-size:clamp(64px,17vw,110px);margin:0 auto 8px;display:block}.podium i{display:block;font-style:normal;font-weight:800;font-size:34px;color:#120d2b;border-radius:16px 16px 0 0;margin-top:8px;padding-top:8px}.s1{height:150px;background:linear-gradient(#ff5c8a,#ff8a3d)}.s2{height:105px;background:linear-gradient(#6fb0ff,#3b7cf0)}.s3{height:72px;background:linear-gradient(#6fd68a,#35a865)}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}.card{display:flex;gap:12px;align-items:center;background:#221c52;border-radius:16px;padding:12px 14px}.card>span:first-child{font-size:34px;line-height:1}.card b,.card small{display:block}.card small{color:#c9c4e6}figure{margin:0;background:#fff;color:#120d2b;border-radius:16px;overflow:hidden}figure svg{display:block;width:100%}figcaption{padding:10px 14px;font-weight:700}ol{margin:0;padding:0;list-style:none;display:grid;gap:6px}li{display:flex;gap:12px;align-items:center;padding:8px 14px;background:#221c52;border-radius:14px;font-weight:700}li .av{font-size:34px}li span.n{flex:1;overflow-wrap:anywhere}.words{display:flex;flex-wrap:wrap;gap:4px 18px;justify-content:center;align-items:center;font-weight:800;line-height:1.15}footer{text-align:center;color:#a9a3cf;font-size:14px}`;
// One file with everything inside it. Photos of people are never included, only drawn avatars.
async function highlightsHtml(s, names) {
  const face = p => (p.avatar?.startsWith('face.') ? avatar(`${AVATAR_NAMES[[...p.name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_NAMES.length]}-${p.name.length % 8}-0`) : avatar(p.avatar)), called = (p, i) => (names ? p.name : `Player ${i + 1}`);
  const idOf = new Map(s.players.map((p, i) => [p.id, i])), who = p => called(p, idOf.get(p.id) ?? s.players.findIndex(x => x.name === p.name));
  const dataUrl = async name => { try { const b = await (await fetch(`media/${name}`)).blob(); return await new Promise(done => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(b); }); } catch { return null; } };
  const logo = brand.logo && await dataUrl(brand.logo), accent = lift(brand.one || '#ff3cac'), top = s.teams ?? s.players, score = p => (p.away !== undefined ? (p.place ? 'Bingo!' : `${p.away} to go`) : num(p.score)), q = s.report.reduce((n, r) => [n[0] + r.right, n[1] + r.of], [0, 0]);
  const step = n => top[n - 1] && h('div', {}, s.teams ? null : face(top[n - 1]), s.teams ? top[n - 1].name : called(top[n - 1], n - 1), h('br'), h('span.soft', {}, score(top[n - 1])), h(`i.s${n}`, {}, String(n)));
  const body = h('main', {}, h('header', {}, logo && h('img', { src: logo, alt: brand.name }), h('p.soft', {}, [brand.name, new Date().toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join('  ·  ')), h('h1', { style: `color:${accent}` }, s.title), h('p', {}, `${s.players.length} ${s.players.length === 1 ? 'player' : 'players'}, ${s.report.length} ${s.report.length === 1 ? 'question' : 'questions'}${q[1] ? `, ${percent(...q)}% answered right` : ''}`)),
    !s.boss && h('section', {}, h('h2', {}, s.teams ? 'Winning teams' : 'The podium'), h('div.podium', {}, step(2), step(1), step(3))), s.boss && h('section', {}, h('h2', {}, s.boss.beaten ? `${BOSSES[s.boss.kind]} gave up!` : `${BOSSES[s.boss.kind]} got away`)),
    s.awards?.length > 0 && h('section', {}, h('h2', {}, 'Awards'), h('div.cards', {}, s.awards.map(a => h('div.card', {}, h('span', {}, AWARDS[a.key][0]), h('span', {}, h('b', {}, who(a)), AWARDS[a.key][1], h('small', {}, AWARDS[a.key][2](a.value))))))),
    s.best?.length > 0 && h('section', {}, h('h2', {}, 'Favourite drawings'), h('div.cards', {}, s.best.slice(0, 12).map(b => h('figure', {}, sketch(b.lines), h('figcaption', {}, `${b.title}: by ${who({ ...b, id: null })}`))))),
    s.clouds?.filter(c => c.words.length).map(c => h('section', {}, h('h2', {}, c.text), h('div.words', {}, c.words.map(w => h('span', { style: `font-size:${Math.round(16 + 34 * Math.sqrt(w.n / c.words[0].n))}px` }, w.text))))),
    h('section', {}, h('h2', {}, 'Final ranking'), h('ol', {}, s.players.slice(0, 10).map((p, i) => h('li', {}, h('b', {}, String(p.rank)), face(p), h('span.n', {}, called(p, i)), score(p))))), h('footer', {}, `Made with ${GAME_NAME}`));
  const page = document.implementation.createHTMLDocument(s.title);
  page.head.append(Object.assign(page.createElement('meta'), { name: 'viewport', content: 'width=device-width,initial-scale=1' }), Object.assign(page.createElement('style'), { textContent: PAGE_CSS }));
  page.head.prepend(Object.assign(page.createElement('meta'), { charset: 'utf-8' })); page.head.querySelector('meta').setAttribute('charset', 'utf-8');
  page.documentElement.lang = 'en'; page.body.append(body);
  return `<!doctype html>${page.documentElement.outerHTML}`;
}
function highlightsMenu() {
  const s = state, names = h('input', { type: 'checkbox', checked: true }), out = h('div.stack', { style: 'justify-items:center;text-align:center' });
  popup('Highlights page', h('p.soft', {}, 'The podium, awards, best drawings and word clouds on one page. It never includes photos of people.'), h('label.check', {}, names, "Show players' names"),
    h('div.row', {}, h('button.hot', { onclick: attempt(async () => { const a = h('a', { href: URL.createObjectURL(new Blob([await highlightsHtml(s, names.checked)], { type: 'text/html' })), download: `${s.title.replace(/[^\p{L}\p{N} -]/gu, '').trim().slice(0, 50) || 'Quiz'} highlights.html` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }) }, 'Save the page'),
      h('button', { onclick: attempt(async () => {
        const { id, links } = await send('highlights', { html: await highlightsHtml(s, names.checked) }); let at = 0;
        const draw = () => out.replaceChildren(h('p', {}, 'Scan to open it on a phone. Players also have a button for it now.'), h('div.qr', {}, qrImage(links[at].qr)), h('div.row', {}, h('a.btn', { href: `./?page=${id}&pin=${s.pin}`, target: '_blank' }, 'Look at it here'), links.length > 1 && h('button', { onclick: () => { at = (at + 1) % links.length; draw(); } }, 'Try another address')), h('p.soft', {}, 'The code works on this network until you close Quickfire. Save the page to keep it or send it.'));
        draw();
      }) }, 'Share with phones here')), out);
}
