'use strict';
// On the phone: reading help, player progress, and practising missed questions.

/* ---------- Reading help ---------- */
const help = { aloud: false, big: false, ...JSON.parse(localStorage.getItem('help') || '{}') };
const applyHelp = () => document.documentElement.classList.toggle('bigtext', help.big);
applyHelp();
function helpMenu() {
  const toggle = (k, label, text, then) => h('label.check', {}, h('input', { type: 'checkbox', checked: help[k], onchange: e => { help[k] = e.target.checked; localStorage.setItem('help', JSON.stringify(help)); then?.(); } }), h('span', {}, h('strong', {}, label), h('span.soft', { style: 'display:block' }, text)));
  popup('Reading help', toggle('aloud', 'Read questions aloud', 'Your phone reads each question and its answers.', () => (help.aloud ? speak(say('Reading aloud is on.'), speechLang) : speechSynthesis?.cancel())), toggle('big', 'Bigger text', 'Makes everything on this phone larger.', applyHelp), languagePicker(), wordingPicker(),
    h('p.soft', {}, state?.extra ? 'You have extra time on every question.' : 'Need longer to answer? The host can give you extra time.'));
}
const helpButton = () => h('button.helpbtn', { type: 'button', 'aria-label': 'Reading help', onclick: helpMenu }, 'Aa');

/* ---------- Progress that carries over ---------- */
const myCode = () => localStorage.getItem('code') || '';
const niceCode = c => `${c.slice(0, 4)}-${c.slice(4)}`;
async function myProfile() { if (!myCode()) return null; try { return await api('/api/profile', { code: myCode() }); } catch { return null; } }
const badgeGrid = have => h('div.badges', {}, Object.entries(BADGES).map(([k, [icon, name, text]]) => h(`div.badge${have.includes(k) ? '' : '.locked'}`, {}, h('span', { 'aria-hidden': 'true' }, icon), h('strong', {}, name), h('small', {}, have.includes(k) ? 'Earned' : text))));
const profileScreen = attempt(async () => {
  clearInterval(clock); state = shown = null;
  const p = await myProfile(), box = h('input.pininput', { id: 'code', placeholder: 'Player code', maxLength: 12, autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Player code' });
  const use = h('form.row', { onsubmit: attempt(async e => { e.preventDefault(); const code = box.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); await api('/api/profile', { code }); localStorage.setItem('code', code); profileScreen(); }) }, h('div.grow', {}, box), h('button', {}, 'Use this code'));
  const big = p && avatar(p.avatar); if (big) big.style.fontSize = '6.9rem';
  show(h('div.bar', {}, h('button', { onclick: titleScreen }, 'Back'), helpButton()), h('div.mid', {}, p ? [big, h('h1', {}, raw(p.name)), h('p.big.grad', {}, `⭐ ${p.level}`), starBar(p), h('p.soft', {}, `${num(p.to - p.total)} more for star level ${p.level + 1}`),
    h('p', {}, p.place ? `${ordinal(p.place)} in ${p.season} with ${num(p.points)} points` : `Not in ${p.season} yet. Play a game to join.`), h('p.soft', {}, `${p.games} ${p.games === 1 ? 'game' : 'games'}, ${num(p.right)} of ${num(p.of)} right`), coinText(p.coins), h('button.hot', { onclick: () => shopScreen() }, 'Open the shop'), badgeGrid(p.badges),
    h('div.panel.card.stack', {}, h('h2', {}, 'Your player code'), h('p.pin.grad', {}, niceCode(myCode())), h('p.soft', {}, 'Write this down. Type it on another phone to carry on there. Keep it private.'), h('button', { onclick: () => { if (confirm(say('Forget your progress on this phone? You will need your player code to get it back.'))) { localStorage.removeItem('code'); profileScreen(); } } }, 'Forget on this phone'))]
    : h('div.panel.card.stack', {}, h('h1', {}, 'My progress'), h('p.soft', {}, 'Play a game with "Save my progress" ticked, or type a player code you already have.'), use)));
});
// What this game added, on the last screen.
const awardCard = a => a && h('div.panel.card.stack.award', {}, h('h2', {}, a.up ? `You reached star level ${a.level}!` : `⭐ Star level ${a.level}`), starBar(a), h('p.soft', {}, `+${a.xp} points, ${ordinal(a.place)} in the season`), h('p', {}, coinText(a.coins), ' ', 'earned for the shop'), a.up && EXTRAS.filter(e => e[2] === a.level).map(e => h('p', {}, `You unlocked a new avatar extra: ${e[0]}`)), a.badges.map(b => h('p.newbadge', {}, h('span', {}, BADGES[b][0]), h('span', {}, 'New badge: ', h('strong', {}, BADGES[b][1])))));

// A question's video, for homework and practice. It stops where the host said.
const clipBox = q => q.video && h('video.pic', { src: `media/${q.video}#t=${q.from},${q.to}`, controls: true, playsInline: true, preload: 'metadata' });

/* ---------- Practice ---------- */
const kept = () => { try { const p = JSON.parse(localStorage.getItem('practice')); return p?.questions?.length ? p : null; } catch { return null; } };
const practiceLabel = n => `Practise ${n} missed ${n === 1 ? 'question' : 'questions'}`;
let practising = false;
// The missed questions are kept on the phone, so they can be practised after the game has closed.
const keepMissed = attempt(async () => {
  const p = await send('practice', {});
  if (p.questions.length) localStorage.setItem('practice', JSON.stringify(p)); else localStorage.removeItem('practice');
  const at = document.getElementById('practise');
  if (at && p.questions.length) at.replaceWith(h('button.hot', { id: 'practise', onclick: practice }, practiceLabel(p.questions.length)));
});
function shuffled(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function leavePractice() { practising = false; clearInterval(clock); speechSynthesis?.cancel(); if (me && state) { shown = null; learn(wordsNow(state.question)); render(); } else titleScreen(); }
function practice() {
  const set = kept();
  if (!set) return leavePractice();
  practising = true; clearInterval(clock); practice.words = () => (lang === 'zh' ? { ...(set.lang === 'zh' ? set.words : {}), ...set.zh } : set.lang === lang ? set.words : null); learn(practice.words());
  let todo = shuffled(set.questions), done = 0; const total = todo.length;
  const top = () => h('div.bar', {}, h('button', { onclick: leavePractice }, 'Stop'), h('span', {}, `${done} of ${total} learned`), h('span.row', {}, langTabs(true), helpButton()));
  const ask = () => {
    if (!todo.length) { tell(); return show(top(), h('div.mid.yes', {}, h('p.boom', {}, '🎉'), h('h1', {}, 'You know them all now!'), h('p', {}, `You got all ${total} right.`), h('button.hot', { onclick: leavePractice }, 'Done'))); }
    const q = structuredClone(todo[0]), mix = shuffled(q.options.map((_, i) => i));
    if (q.type === 'quiz') Object.assign(q, { options: mix.map(i => q.options[i]), correct: mix.flatMap((i, at) => (q.correct.includes(i) ? [at] : [])) });
    // Same shape as the live game sends: the mixed-up pieces, without the answer showing.
    const seen = { ...q, ...(q.type === 'puzzle' ? { options: mix.map(i => q.options[i]) } : q.type === 'match' ? { pairs: mix.map(i => q.pairs[i]) } : {}), x: undefined };
    const face = () => { show(top(), h('div.play', {}, h('h2', {}, ...asked(q)), q.type !== 'spot' && picture(q.image), clipBox(q), soundButton(q), answerArea({ question: seen, hidden: [] }, answer))); practice.again = face; };
    draft = undefined;
    const answer = choice => {
      const ok = grade(q, inOriginal(q, choice), mix) > 0;
      todo.shift();
      if (ok) { done++; set.questions = set.questions.filter(x => x.text !== q.text); if (set.questions.length) localStorage.setItem('practice', JSON.stringify(set)); else localStorage.removeItem('practice'); } else todo.push(q);
      show(top(), h(`div.mid.${ok ? 'yes' : 'no'}`, {}, h('h1', {}, ok ? 'Correct!' : 'Not quite'), h('p', {}, ...asked(q, q.options[0])), q.type === 'spot' ? spotPicture(q, [{ x: choice[0], y: choice[1], ok }]) : h('p.answerline', {}, 'Answer: ', raw(solution(q))), why(q), !ok && h('p.soft', {}, "We'll come back to this one."), h('button.hot', { id: 'onward', onclick: ask }, 'Next')));
      document.getElementById('onward').focus();
    };
    face();
    if (help.aloud) speak(aloud(seen));
  };
  const tell = () => { if (help.aloud) speak(say('You know them all now!'), speechLang); };
  ask();
}
