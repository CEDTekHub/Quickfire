'use strict';
// The live ranking: on the big screen through the whole game, and on phones as the rivals around you. Also the class power meter.

/* ---------- Lines that stir things up. Always about the race, never about who got it wrong ---------- */
function rivalry(s) {
  const list = (s.teams ?? s.players).filter(p => p.score > 0 && !p.out), out = [], [a, b, c] = list, climbed = [...list].filter(p => p.before && p.before.rank - p.rank >= 2).sort((x, y) => (y.before.rank - y.rank) - (x.before.rank - x.rank))[0], hot = !s.teams && [...list].filter(p => p.streak >= 3).sort((x, y) => y.streak - x.streak)[0];
  if (!a) return ['Who takes the first points?'];
  if (b && a.score === b.score) out.push(`${a.name} and ${b.name} are tied at the top!`);
  else if (b && a.score - b.score <= 600) out.push(`${b.name} is only ${num(a.score - b.score)} points behind ${a.name}!`);
  else out.push(`Who can stop ${a.name}?`);
  if (climbed) out.push(`${climbed.name} just jumped ${climbed.before.rank - climbed.rank} places!`);
  if (hot) out.push(`${hot.name} is on fire: ${hot.streak} in a row!`);
  if (b && c && b.score - c.score <= 400 && b.score !== c.score) out.push(`${c.name} is hunting ${b.name}!`);
  return out;
}
let rivalTimer;
function rivalryLine(s) {
  clearInterval(rivalTimer);
  const lines = rivalry(s), el = h('p.rivalry', { 'aria-live': 'off' }, lines[0]); let i = 0;
  if (lines.length > 1) rivalTimer = setInterval(() => { if (!el.isConnected) return clearInterval(rivalTimer); el.textContent = say(lines[++i % lines.length]); if (!calm) el.animate([{ transform: 'translateX(1.5rem)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'ease-out' }); }, 3600);
  return el;
}
const liveTag = () => h('span.livetag', {}, h('i'), 'Live');

/* ---------- Class power meter ---------- */
const powerTube = p => p && h(`div.power${p.full ? '.full' : p.value >= 66 ? '.near' : ''}`, { role: 'img', 'aria-label': `Class power: ${p.full ? 100 : p.value} of 100` }, h('span', {}, p.full ? `Power full! +${p.bonus} each` : 'Class power'), h('div.tube', {}, h('i', { style: `width:${p.full ? 100 : p.value}%` }), h('u'), h('u')));

/* ---------- The whole screen, when everyone has a different question ---------- */
function mixedStage(s, clockFace) {
  const many = s.players.length > 8, half = Math.ceil(Math.min(20, s.players.length) / 2);
  return h('div.panel.bigrank', { id: 'rank' }, h('header', {}, clockFace, liveTag(), h('h1', {}, 'Live ranking'), h('span.pill', { id: 'count' }, '')), powerTube(s.power), h('div', { id: 'people-race', class: many ? 'pairs' : '', style: `--rows:${many ? half : Math.max(5, s.players.length)}` }, race(s.players, { limit: 20, lives: s.mode === 'survival', move: s.phase === 'reveal' })), rivalryLine(s), h('p.soft', {}, 'Everyone has a different question. Read yours on your phone.'));
}

/* ---------- Phones: the people right next to you ---------- */
function rivalStrip(s, listed) { // listed: the ranking is already on this screen, with you in it
  if (!s.around || s.players < 2) return null;
  const at = s.around.findIndex(r => r.me), me = s.around[at], up = s.around[at - 1], down = s.around[at + 1], o = s.overtook;
  const news1 = o?.passed.length ? h('p.passed', {}, `You passed ${o.passed.join(' & ')}!`) : o?.by.length ? h('p.passed.lost', {}, `${o.by.join(' & ')} passed you!`) : null;
  const push = up && up.score > me.score ? `${up.name} is ${num(up.score - me.score)} ahead. Go get them!` : down && me.score > down.score ? `${down.name} is ${num(me.score - down.score)} behind you!` : null;
  return h('div.rivalstrip', {}, news1, !listed && h('div.near3', {}, s.around.map(r => h(`div.nrow${r.me ? '.me' : ''}${r.rank === 1 ? '.top1' : ''}`, {}, h('b', {}, r.rank), avatar(r.avatar), h('span', {}, raw(r.name)), h('em', {}, num(r.score))))), push && h('p.push', {}, push));
}
