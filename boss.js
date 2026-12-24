'use strict';
// Boss names, moves and health bars. The pictures are in art.js.
const BOSSES = { grumblor: 'Grumbles', inkzilla: 'Inky', scorchwing: 'Sparky', glacior: 'Frosty', shadowmaw: 'Snoozy' };
// Special moves: [picture, name, what it does]
const BOSS_MOVES = { quake: ['⛰️', 'Big wobble', 'You have less time to answer'], ink: ['🦑', 'Ink cloud', 'Ink is covering part of the question'], fire: ['🤧', 'Hot sneeze', 'Its next move slips past shields'], frost: ['❄️', 'Deep freeze', 'Every phone starts frozen'], dark: ['🌙', 'Lights out', 'The big screen goes dark. Read the question on your phone'] };
const news = s => { const x = s.boss?.special ? [...BOSS_MOVES[s.boss.special]] : s.event ? [EVENTS[s.event][0], EVENTS[s.event][1], eventText(s)] : null; return x && h('div.news', {}, h('span.boom', {}, x[0]), h('div', {}, h('h2', {}, s.boss?.special ? `${BOSSES[s.boss.kind]}: ${x[1]}` : x[1]), h('p', {}, x[2]))); };
// A health bar that can start at an old value and slide to the new one.
function healthBar(kind, label, value, max, from = value) {
  const pc = v => `${Math.max(0, Math.min(100, v / max * 100))}%`, fill = h('i', { style: `width:${pc(value)}` }), n = h('b', {}, num(value));
  if (from !== value && !calm) fill.animate([{ width: pc(from) }, { width: pc(value) }], { duration: 1100, delay: 350, easing: 'ease-out', fill: 'backwards' });
  return h(`div.hp.${kind}`, { role: 'img', 'aria-label': `${label}: ${num(value)} of ${num(max)}` }, h('div.row', {}, h('span.grow', {}, label), n), h('div.hpbar', {}, fill));
}
const bossBars = (b, slide) => h('div.stack.bars', {}, healthBar('foe', BOSSES[b.kind], b.hp, b.max, slide ? b.was : b.hp), healthBar('us', 'Team health', b.health, 100, slide ? b.healthWas : b.health));
const defences = b => h('div.row.defences', {}, b.guard > 0 && h('span.pill', {}, `🛡️ Shield ${b.guard}`), b.chill > 0 && h('span.pill', {}, b.chill >= 100 ? '❄️ Boss frozen!' : `❄️ Freezing ${b.chill}%`));
// What each weapon does in a boss fight.
const BOSS_WEAPONS = { blaster: 'Pop confetti at the boss', meteor: 'A big surprise for the boss', freeze: 'Help freeze the boss so it misses its turn', leech: 'Cheer up the boss and heal the team', shield: "Protect the team from the next move", turbo: 'Your next right answer is 1.5× stronger', storm: 'Dazzle the boss with lightning' };
const weaponText = (item, boss) => (boss && BOSS_WEAPONS[item]) || WEAPONS[item][2];
// The boss's turn, in words. Never says who got the question wrong.
function bossTurn(b) {
  const a = b.attack, name = BOSSES[b.kind];
  if (b.beaten) return ['You did it!', `You won over ${name} together.`];
  if (!a) return [`${name} is waiting`, 'A quiet turn this time.'];
  if (a.perfect) return ['Perfect round!', `Everyone got it right, so ${name} skipped its turn.`];
  if (a.frozen) return ['Frozen solid!', `${name} missed its turn.`];
  if (a.knockdown) return ['Whoops!', `You're back up with ${b.health} health, but ${name} healed ${num(a.healed)}.`];
  if (!a.damage) return ['Blocked!', `Your shields stopped all of ${name}'s move.`];
  return [`${name} takes a turn!`, `Your team lost ${a.damage} health${a.blocked ? `. Shields blocked ${a.blocked}` : ''}.`];
}
