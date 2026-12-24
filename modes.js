'use strict';
// Shared by the big screen and the phones: the treasure map, awards, dances and gallery.
const AWARDS = {
  fast: ['⚡', 'Fastest finger', v => `A right answer in ${v} seconds`], comeback: ['📈', 'Best comeback', v => `Climbed ${v} places`], streak: ['🔥', 'Longest streak', v => `${v} right in a row`], sharp: ['🎯', 'Sharpshooter', v => `${v} direct hits`],
  blasted: ['💥', 'Most blasted', v => `Hit ${v} times and still standing`], buzz: ['🔔', 'Quickest on the buzzer', v => `Buzzed first ${v} times`], artist: ['🎨', 'Crowd favourite', v => `${v} ${v === 1 ? 'vote' : 'votes'} for their art`], brain: ['🧠', 'Brainiest', v => `${v} right answers`],
};
const DANCES = { hop: 'Hop', spin: 'Spin', wiggle: 'Wiggle', flip: 'Backflip', disco: 'Disco', rocket: 'Rocket', royal: 'Royal wave' };
const dancer = (p, size) => { const a = avatar(p.avatar); a.classList.add('dance', `dance-${Object.hasOwn(DANCES, p.dance) ? p.dance : 'hop'}`); if (size) a.style.fontSize = size; return a; };
const LOOT = { 1: ['🪙', 'Easy', 'a third'], 2: ['💰', 'Medium', 'half'], 3: ['👑', 'Hard', 'three quarters'] };
// Columns are questions, rows are the three paths. Each team's badge stands on its latest square. A long map shows the 10 squares around the teams.
function mapBoard(m) {
  const see = Math.min(10, m.cells.length), from = Math.max(0, Math.min(m.col - 2, m.cells.length - see));
  return h('div.tmap', { style: `--cols:${see}` }, [0, 1, 2].flatMap(lane => m.cells.slice(from, from + see).map((col, i) => {
    const c = i + from;
    const cell = col[lane], here = c === m.col ? m.teams.filter(t => t.lane === lane) : [], past = m.teams.filter(t => t.trail[c]?.lane === lane), next = c === m.col + 1;
    return h(`div.tcell.r${cell.risk}${c <= m.col ? '.past' : ''}${next ? '.next' : ''}`, { style: `grid-row:${lane + 1};grid-column:${i + 1}` }, h('span.loot', {}, past.some(t => t.trail[c].ok) ? '✨' : LOOT[cell.risk][0]), h('b', {}, num(cell.loot)),
      h('span.who3', {}, here.map(t => teamBadge(t)), past.filter(t => !here.includes(t)).map(t => h(`i.t${t.index}`)), next && m.teams.filter(t => t.votes?.[lane]).map(t => h(`span.votes.t${t.index}`, {}, t.votes[lane]))));
  })));
}
// A bingo card. marked: the squares that were just filled in.
function bingoCard(card, marked = []) {
  const size = Math.sqrt(card.length), all = [...card.keys()], on = i => !!card[i].on;
  const lines = [...Array(size).keys()].flatMap(k => [all.filter(i => Math.floor(i / size) === k), all.filter(i => i % size === k)]).concat([all.filter(i => Math.floor(i / size) === i % size), all.filter(i => Math.floor(i / size) + i % size === size - 1)]).filter(l => l.every(on));
  return h('div.bingo', { style: `--n:${size}`, role: 'img', 'aria-label': `${card.filter(c => c.on).length} of ${card.length} squares marked` }, card.map((c, i) => h(`span${on(i) ? '.on' : ''}${marked.includes(i) ? '.new' : ''}${lines.some(l => l.includes(i)) ? '.line' : ''}`, {}, c.n === undefined ? '' : size === 5 && i === 12 ? '★' : String(c.n))));
}
// Drawings are fetched once per round, then kept.
const sketches = new Map();
async function loadSketches(load, ids) { if (ids.some(id => !sketches.has(id))) { sketches.clear(); for (const d of await load()) sketches.set(d.id, d); } }
