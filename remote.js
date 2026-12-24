'use strict';
// The host's pocket remote. It can move the game on and nothing more.
let link = JSON.parse(sessionStorage.getItem('remote') || 'null'), seen, peek = false;
const tell = (title, text) => show(h('div.mid', {}, h('h1', {}, title), h('p', {}, text)));
const press = body => attempt(async () => { await api('/api/remote', { pin: link.pin, token: link.token, ...body }); })();
function label(s) {
  if (s.phase === 'lobby') return s.players ? `Start with ${s.players} ${s.players === 1 ? 'player' : 'players'}` : 'Waiting for players';
  if (s.phase === 'podium') return s.cup && !s.cup.final ? 'Next round' : 'Game over';
  return { ready: 'Get ready…', question: 'End question now', clip: 'Skip the video', pick: 'Pick one for them', sides: 'Close bets', buzz: 'End question now', vote: 'End voting', battle: 'End battle', wager: 'Close bets', path: 'Set off', reveal: s.board && !s.last ? 'Back to the board' : s.battleNext ? (s.boss ? 'Attack the boss!' : 'To battle!') : s.last ? 'Show podium' : 'Leaderboard', leaderboard: s.wagerNext ? 'Final wager' : 'Next question' }[s.phase];
}
function draw(s) {
  clearInterval(clock);
  if (seen !== s.index) { seen = s.index; peek = false; }
  const q = s.question, off = s.phase === 'ready' || (s.phase === 'lobby' && !s.players) || (s.phase === 'podium' && (!s.cup || s.cup.final));
  const skips = ['question', 'buzz', 'vote', 'battle', 'wager', 'path', 'clip', 'pick', 'sides'].includes(s.phase);
  show(h('div.bar', {}, h('span', {}, s.cup ? `${s.cup.final ? 'Final' : `Round ${s.cup.round} of ${s.cup.of}`}` : 'Remote'), s.remaining > 0 && timer(s.remaining, Math.max(s.remaining, (q?.limit ?? 20) * 1000)), h('span', {}, s.index < 0 ? s.title : `${s.index + 1} of ${s.total}`)),
    h('div.play', {}, q && h('section.panel.stack', {}, h('h2', {}, q.text), q.right !== null && h('p', {}, `${q.right} of ${s.players} got it right`), !['poll', 'draw', 'cloud'].includes(q.type) && (peek || s.phase === 'reveal' ? h('p.answerline', {}, `Answer: ${solution(q)}`) : h('button', { onclick: () => { peek = true; draw(s); } }, 'Show me the answer')), (peek || s.phase === 'reveal') && why(q)),
      s.waiting.length > 0 && h('section.stack', { style: 'gap:0.5rem' }, h('p.soft', { style: 'text-align:center' }, `Still waiting for ${s.waiting.length}`), h('div.waiters', {}, s.waiting.slice(0, 24).map(n => h('span.pill', {}, n)), s.waiting.length > 24 && h('span.pill', {}, `+${s.waiting.length - 24}`))),
      s.gallery?.length > 0 && h('section.stack', { style: 'gap:0.5rem' }, h('p.soft', { style: 'text-align:center' }, 'Take down a drawing'), h('div.waiters', {}, s.gallery.map(a => h('button', { onclick: () => { if (confirm(`Take down ${a.name}'s drawing?`)) press({ act: 'hide', id: a.id }); } }, a.name)))),
      s.cloud?.length > 0 && h('section.stack', { style: 'gap:0.5rem' }, h('p.soft', { style: 'text-align:center' }, 'Take down a word'), h('div.waiters', {}, s.cloud.map(w => h('button', { onclick: () => press({ act: 'word', id: w.id }) }, w.text)))),
      ['leaderboard', 'podium'].includes(s.phase) && s.top.length > 0 && race(s.top, {}),
      h('div.grow', {}), s.phase === 'leaderboard' && s.boss?.beaten && h('button', { onclick: () => press({ act: 'finish' }) }, 'Show results'),
      h(`button.remotego${skips ? '' : '.hot'}`, { disabled: off, onclick: e => { e.currentTarget.disabled = true; setTimeout(() => { if (e.target.isConnected) e.target.disabled = off; }, 1200); press(s.phase === 'podium' ? { act: 'round' } : { act: 'next', phase: s.phase, index: s.index }); } }, label(s))));
}
(async () => {
  const pin = new URLSearchParams(location.search).get('pin'), key = location.hash.slice(1);
  if (key) {
    history.replaceState(null, '', 'remote.html'); // the key is used up, so don't leave it in the address
    try { link = await api('/api/remote/claim', { pin, key }); sessionStorage.setItem('remote', JSON.stringify(link)); } catch (e) { if (!link) return tell("That didn't work", e.message); }
  }
  if (!link) return tell('Phone remote', 'On the big screen, choose Phone remote, then scan the code.');
  listen(link.pin, link.token, s => { if (s.phase === 'gone') { sessionStorage.removeItem('remote'); clearInterval(clock); return tell('Not linked any more', 'The game has ended, or the host unlinked this phone.'); } draw(s); });
  navigator.wakeLock?.request('screen').catch(() => {});
})();
