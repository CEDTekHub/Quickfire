'use strict';
// The season ranking, and progress over time.
const day = at => new Date(at).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
const seasonPage = attempt(async () => {
  const s = await api('/api/season'), medal = ['🥇', '🥈', '🥉'];
  const start = () => { const name = h('input', { type: 'text', maxLength: 40, value: `Season ${s.season.id + 1}`, 'aria-label': 'Name of the new season' });
    const d = popup('Start a new season', h('p.soft', {}, `Everyone starts again from zero. The top three of ${s.season.name} are kept as winners, and players keep their stars and badges.`), name, h('button.hot', { onclick: attempt(async () => { await api('/api/season/new', { name: name.value }); d.close(); seasonPage(); }) }, 'Start it')); };
  show(h('div.bar', {}, h('button', { onclick: home }, 'Back'), h('button', { onclick: start }, 'Start a new season')), h('div.wrap', {}, h('div', {}, h('h1', {}, s.season.name), h('p.soft', {}, `Started ${day(s.season.started)}. Points come from every game played with "Save my progress" on.`)),
    s.ranking.length ? h('section.panel.stack.seasonlist', {}, s.ranking.map(p => h('div.lane', {}, h('b', {}, p.rank), avatar(p.avatar), h('span.who', {}, p.name, h('span.lv', {}, `⭐ ${p.stars}`), h('span.soft', {}, `  ${p.games} ${p.games === 1 ? 'game' : 'games'}`)), h('div.row', {}, h('b', {}, num(p.score)), h('button', { 'aria-label': `Delete ${p.name}`, onclick: attempt(async () => { if (confirm(`Delete all saved progress for ${p.name}? This can't be undone.`)) { await api('/api/season/remove', { id: p.id }); seasonPage(); } }) }, 'Delete')))))
      : h('div.panel.mid', {}, h('h2', {}, 'Nobody has played yet'), h('p.soft', {}, 'The ranking fills up as people finish games.')),
    s.past.length > 0 && h('section.panel.stack', {}, h('h2', {}, 'Past winners'), s.past.map(x => h('div', {}, h('h3', {}, x.name), h('p.soft', {}, `Ended ${day(x.ended)}`), h('div.row', {}, x.top.map((p, i) => h('span.pill', {}, `${medal[p.rank - 1] ?? ''} ${p.name}, ${num(p.score)}`))))))));
});

/* ---------- Progress over time ---------- */
// One line: the share of right answers in each game, oldest first.
function progressChart(points) {
  const W = 900, H = 300, L = 48, R = 24, T = 18, B = 40, ns = 'http://www.w3.org/2000/svg';
  const el = (tag, at, text) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; return e; };
  const x = i => (points.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (points.length - 1)), y = v => T + (100 - v) * (H - T - B) / 100;
  const s = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Percent right in each game: ${points.map(p => `${p.pc}%`).join(', ')}` });
  for (const v of [0, 50, 100]) s.append(el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'gridline' }), el('text', { x: L - 8, y: y(v) + 5, 'text-anchor': 'end' }, `${v}%`));
  s.append(el('polyline', { points: points.map((p, i) => `${x(i)},${y(p.pc)}`).join(' '), class: 'trend' }));
  const cross = el('line', { y1: T, y2: H - B, class: 'cross', visibility: 'hidden' }), tip = h('div.tip', { hidden: true }), box = h('div.chartbox', {}, s, tip);
  s.append(cross, ...points.map((p, i) => el('circle', { cx: x(i), cy: y(p.pc), r: 5, class: 'dot' })), el('text', { x: x(0), y: H - 12, 'text-anchor': points.length === 1 ? 'middle' : 'start' }, day(points[0].at)));
  if (points.length > 1) { const last = points.at(-1); s.append(el('text', { x: W - R, y: H - 12, 'text-anchor': 'end' }, day(last.at)), el('text', { x: W - R, y: y(last.pc) + (last.pc > 88 ? 24 : -12), 'text-anchor': 'end', class: 'end' }, `${last.pc}%`)); }
  box.onpointermove = e => { const r = s.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, i = points.reduce((best, _, n) => (Math.abs(x(n) - px) < Math.abs(x(best) - px) ? n : best), 0), p = points[i];
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible'); tip.hidden = false; tip.replaceChildren(h('strong', {}, `${p.pc}% right`), h('span', {}, p.title), h('span.soft', {}, `${day(p.at)}, ${p.right} of ${p.of}`));
    tip.style.left = `${Math.min(78, Math.max(0, x(i) / W * 100 - 11))}%`; };
  box.onpointerleave = () => { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  return box;
}
const progressPage = attempt(async () => {
  const games = (await api('/api/progress')).filter(g => g.of), people = new Map();
  for (const g of games) for (const p of g.players) { const x = people.get(p.key) ?? { games: 0 }; people.set(p.key, { name: p.name, games: x.games + 1 }); }
  let who = '', title = '', names = false;
  const clean = t => t.replace(/^Rematch: /, ''), titles = [...new Set(games.map(g => clean(g.title)))].sort();
  const draw = () => {
    const points = games.filter(g => !title || clean(g.title) === title).flatMap(g => { const p = who ? g.players.find(x => x.key === who) : g; return p?.of ? [{ at: g.at, title: g.title, right: p.right, of: p.of, pc: percent(p.right, p.of) }] : []; });
    const half = Math.floor(points.length / 2), avg = l => Math.round(l.reduce((n, p) => n + p.pc, 0) / l.length), change = half && avg(points.slice(-half)) - avg(points.slice(0, half));
    const pick = (label, value, options, set) => h('label.check', {}, label, h('select', { style: 'width:auto;max-width:16.25rem', onchange: e => { set(e.target.value); draw(); } }, options.map(([v, t]) => h('option', { value: v, selected: v === value }, t))));
    show(h('div.bar', {}, h('button', { onclick: pastReports }, 'Back'), h('button', { onclick: () => { names = !names; if (!names) who = ''; draw(); } }, names ? 'Hide player names' : 'Show player names')),
      h('div.wrap', {}, h('h1', {}, 'Progress over time'), h('div.row', {}, pick('Quiz', title, [['', 'All quizzes'], ...titles.map(t => [t, t])], v => { title = v; }), names && pick('Player', who, [['', 'Everyone'], ...[...people].sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, p]) => [k, `${p.name} (${p.games})`])], v => { who = v; })),
        points.length ? h('section.panel.stack', {}, h('h2', {}, half ? (Math.abs(change) < 3 ? 'Holding steady' : change > 0 ? `Up ${change} points` : `Down ${-change} points`) : 'One game so far'),
          h('p.soft', {}, half ? `Right answers in the latest ${half === 1 ? 'game' : `${half} games`}, compared with the first ${half === 1 ? 'game' : half}. Quizzes differ in difficulty, so pick one quiz for a fair comparison.` : 'Play again to see a trend.'), progressChart(points),
          h('div.tablewrap', {}, h('table.grid.plaintable', {}, h('thead', {}, h('tr', {}, ['Date', 'Quiz', 'Right', 'Percent'].map(t => h('th', {}, t)))), h('tbody', {}, [...points].reverse().map(p => h('tr', {}, h('td', {}, day(p.at)), h('td', {}, p.title), h('td', {}, `${p.right} of ${p.of}`), h('td', {}, `${p.pc}%`))))))) 
          : h('div.panel.mid', {}, h('h2', {}, 'Nothing to compare yet'), h('p.soft', {}, 'Finish a game and it will show up here.'))));
  };
  draw();
});
