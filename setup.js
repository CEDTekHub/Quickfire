'use strict';
// Getting ready for an event: the connection check, fitting the picture to the screen, the host's own look, and picking up a game that was cut off.

/* ---------- Connection check ---------- */
const MARKS = { ok: '✅', bad: '⛔', ask: '⚠️' };
const checkPage = attempt(async () => {
  const { code, links, hosted } = await api('/api/check/start', {});
  let at = 0, timer3, began = Date.now(), last = '';
  const left = h('div.stack', { style: 'justify-items:center;text-align:center;align-content:start' }), verdict = h('div.stack', {}), found = h('div.stack', {}, h('p.soft', {}, 'Looking at this computer…'));
  const card = () => left.replaceChildren(h('p', {}, 'Scan this with a phone that will play'), h('div.qr', {}, qrImage(links[at].qr)), h('p.url', {}, links[at].url), ...(links.length > 1 ? [h('button', { onclick: () => { at = (at + 1) % links.length; card(); } }, 'Try another address')] : []));
  card();
  const look = attempt(async () => {
    const seen = await api('/api/check/seen', { code }), late = Date.now() - began > 25000, key = JSON.stringify([seen, late]);
    if (key === last) return;
    last = key;
    const slow = seen.some(p => p.ms > 250);
    verdict.replaceChildren(...(seen.length ? [h('div.panel.good', {}, h('h2', {}, `✅ ${seen.length === 1 ? 'A phone got through' : `${seen.length} phones got through`}`), h('p', {}, slow ? 'Players can join, but the connection is slow. Move closer to the Wi-Fi, or ask people to stop downloads.' : 'Players can join. You are ready.'), h('div.row', {}, seen.slice(-12).map(p => h('span.pill', {}, `${p.kind}  ${p.ms} ms`))))]
      : late ? [h('div.panel.stack', {}, h('h2', {}, 'No phone yet. Try these in order'), h('ol.steps', {}, [
        'Check that the phone is on the same Wi-Fi as this computer, with mobile data off.',
        'Turn off any VPN on the phone and on this computer.',
        'Try another address with the button under the code.',
        'Office, school, hotel and guest Wi-Fi often keeps devices apart. Use a phone\'s hotspot, or your own router, for this computer and the players.',
        'Still stuck? Host a game and choose "Let people join from anywhere". It only needs internet on both sides.'].map(t => h('li', {}, t))))] : [h('div.panel', {}, h('h2', {}, 'Waiting for a phone…'), h('p.soft', {}, 'This changes by itself when one gets through.'))]));
  });
  const examine = attempt(async () => { found.replaceChildren(h('p.soft', {}, 'Looking at this computer…')); const list = await api('/api/check/examine', {}); found.replaceChildren(...(hosted ? [h('p.soft', {}, 'This game is online, so phones only need internet.')] : list.map(f => h('div.finding', {}, h('span', {}, MARKS[f.state]), h('div', {}, h('strong', {}, f.title), h('p.soft', {}, f.text))))), h('button', { onclick: examine }, 'Check again')); });
  const d = popup('Connection check', h('div.checkgrid', {}, left, h('div.stack', { style: 'align-content:start' }, verdict, found)));
  d.classList.add('widebox');
  const close = d.onclose; d.onclose = () => { clearInterval(timer3); close(); };
  look(); timer3 = setInterval(look, 1500); examine();
});

/* ---------- Screen setup ---------- */
// Sizes are kept in this browser, since they belong to the screen and not to the quiz.
const screenFit = { x: 0, y: 0, size: 100, ...(() => { try { return JSON.parse(localStorage.getItem('screenfit')); } catch { return null; } })() };
function applyScreen() { const el = document.documentElement; el.style.setProperty('--ex', screenFit.x); el.style.setProperty('--ey', screenFit.y); el.classList.toggle('edged', !!(screenFit.x || screenFit.y)); }
applyScreen();
function screenSetup() {
  const playing = !!state, close = () => { board.remove(); removeEventListener('keydown', esc); if (playing) refit(); else { root.classList.remove('ingame'); root.style.fontSize = ''; } };
  const esc = e => { if (e.key === 'Escape' && !document.fullscreenElement) close(); };
  const changed = () => { localStorage.setItem('screenfit', JSON.stringify(screenFit)); applyScreen(); fill(); };
  const slide = (k, label, min, max, step, unit) => { const out = h('b', {}, ''), write = () => { out.textContent = `${screenFit[k]}${unit}`; }; write(); return h('label', {}, h('span.row', {}, h('span.grow', {}, label), out), h('input', { type: 'range', min, max, step, value: screenFit[k], oninput: e => { screenFit[k] = +e.target.value; write(); changed(); } })); };
  const board = h('div.pattern', { role: 'dialog', 'aria-label': 'Screen setup' }, h('div.frame', {}, ['tl', 'tr', 'bl', 'br'].map(c => h(`i.${c}`)), h('div.circle'),
    h('section.panel.stack', {}, h('h2', {}, 'Screen setup'), h('p', {}, 'Move the edge sliders until you can see the whole striped border and all four corners.'), slide('x', 'Left and right edges', 0, 12, .5, '%'), slide('y', 'Top and bottom edges', 0, 12, .5, '%'), slide('size', 'Size of words in a game', 70, 130, 5, '%'), h('p.soft', {}, 'Can people read this from the back row? The circle should look round. If it is an oval, change the resolution in the computer\'s display settings.'),
      h('div.row', {}, h('button', { onclick: () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}) }, 'Full screen'), h('button', { onclick: () => { Object.assign(screenFit, { x: 0, y: 0, size: 100 }); changed(); close(); screenSetup(); } }, 'Start over'), h('button.hot', { onclick: close }, 'Done')))));
  document.body.append(board); root.classList.add('ingame'); fill(); addEventListener('keydown', esc); board.querySelector('input').focus();
}

/* ---------- The host's own look ---------- */
const PALETTES = [['Quickfire', '', ''], ['Ocean', '#0077ff', '#00c2a8'], ['Sunset', '#ff5a36', '#ffb627'], ['Forest', '#1f9d55', '#a3d93c'], ['Berry', '#c2187a', '#6a3df0'], ['Gold', '#b8860b', '#f2c94c'], ['Navy and red', '#1d3f94', '#e0245e']];
function brandPage() {
  const was = { ...brand }; let mine = { ...brand };
  const trial = () => { brand = mine; applyBrand(); sample(); };
  const preview = h('section.panel.stack.looksample', {}), sample = () => preview.replaceChildren(...[brandLogo(), h('h1.grad', {}, gameName()), h('p', {}, brand.welcome || 'Welcome! Scan the code to join.'), h('div.row', { style: 'justify-content:center' }, h('button.hot', { type: 'button' }, 'Start'), h('span.pill.spec', {}, 'Double points')), h('div.meter', { style: 'width:100%' }, h('i', { style: 'width:70%' }))].filter(Boolean));
  const colour = (k, label) => h('label', {}, label, h('input', { type: 'color', value: mine[k] || (k === 'one' ? '#ff3cac' : '#3d8bff'), oninput: e => { mine[k] = e.target.value; if (!mine.one) mine.one = '#ff3cac'; if (!mine.two) mine.two = '#3d8bff'; dirty = true; trial(); } }));
  const put = (k, v) => { mine[k] = v; dirty = true; trial(); draw(); };
  const leave = () => { if (dirty && !confirm('Leave without saving your changes?')) return; brand = was; applyBrand(); home(); };
  const box = h('div.wrap', {}), draw = () => box.replaceChildren(h('div', {}, h('h1', {}, 'Your event'), h('p.soft', {}, 'Shown on the big screen and on every phone that joins.')), h('div.brandgrid', {}, h('section.panel.stack', {},
    h('label', {}, 'Event or organisation name', h('input', { type: 'text', value: mine.name, maxLength: 40, placeholder: GAME_NAME, oninput: e => { mine.name = e.target.value; dirty = true; trial(); } })),
    h('label', {}, 'Welcome message', h('input', { type: 'text', value: mine.welcome, maxLength: 140, placeholder: 'Welcome! Scan the code to join.', oninput: e => { mine.welcome = e.target.value; dirty = true; trial(); } })),
    slot('image', 'Logo', mine.logo, n => put('logo', n), () => mine.name), slot('image', 'Background picture', mine.back, n => put('back', n), () => 'abstract background'),
    h('div.stack', {}, h('strong', {}, 'Colours'), h('div.row', {}, PALETTES.map(([n, a, b]) => h('button', { 'aria-pressed': String(mine.one === a && mine.two === b), onclick: () => { mine.one = a; put('two', b); } }, a && h('i.swatch', { style: `background:linear-gradient(120deg,${a},${b})` }), n))), h('div.two', {}, colour('one', 'First colour'), colour('two', 'Second colour')), h('p.soft', {}, 'The four answer colours stay the same, so everyone can still tell them apart.'))), preview));
  show(h('div.bar', {}, h('button', { onclick: leave }, 'Back'), h('div.row', {}, h('button', { onclick: () => { mine = { name: '', welcome: '', logo: null, back: null, one: '', two: '' }; dirty = true; trial(); draw(); } }, 'Back to the usual look'), h('button.hot', { onclick: attempt(async () => { brand = await api('/api/brand', mine); applyBrand(); dirty = false; await home(); toast('Saved. Phones show it when they next open the game.'); }) }, 'Save'))), box);
  draw(); sample();
}

/* ---------- Games that were cut off ---------- */
async function unfinished() {
  const list = await api('/api/host/open').catch(() => []);
  return list.map(g => h('section.panel.resume', {}, h('span.boom', {}, '⏯️'), h('div.grow', {}, h('h2', {}, g.title), h('p', {}, `${g.index < 0 ? 'In the waiting room' : `Stopped at question ${g.index + 1} of ${g.of}`}, ${g.players} ${g.players === 1 ? 'player' : 'players'}, PIN ${g.pin.slice(0, 3)} ${g.pin.slice(3)}`), h('p.soft', {}, 'Scores and players are still here. Phones reconnect by themselves.')),
    h('button.hot', { onclick: () => host(g) }, 'Carry on'), h('button', { onclick: attempt(async () => { if (!confirm(`End "${g.title}" for good?`)) return; await api('/api/host/end', { pin: g.pin, token: g.token }); home(); }) }, 'End it')));
}
