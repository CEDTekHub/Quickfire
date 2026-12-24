'use strict';
// On the phone: finishing a quiz in your own time. Each answer is kept on the host's computer straight away, so you can stop and carry on.
const hwKey = code => `hw-${code}`;
const hwSaved = code => localStorage.getItem(hwKey(code));
const dueText = at => new Date(at).toLocaleString(!speechLang || lang === 'en' ? [] : document.documentElement.lang, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
function askHomework() {
  const box = h('input.pininput', { placeholder: 'Homework code', maxLength: 8, autocomplete: 'off', autocapitalize: 'characters', required: true, 'aria-label': 'Homework code' });
  const d = popup('Do homework', h('form.stack', { onsubmit: attempt(async e => { e.preventDefault(); const code = box.value.toUpperCase().replace(/[^A-Z]/g, ''); await api('/api/homework/open', { code }); d.close(); openHomework(code); }) }, box, h('button.hot', {}, 'Open')));
  box.focus();
}
const openHomework = attempt(async code => {
  clearInterval(clock); state = shown = null;
  const leave = () => { history.replaceState(null, '', './'); titleScreen(); };
  let hw;
  try { hw = await api('/api/homework/open', { code }); } catch (e) { leave(); throw e; }
  history.replaceState(null, '', `./?hw=${code}`);
  if (hwSaved(code)) try { return hwScreen(code, await api('/api/homework/view', { code, token: hwSaved(code), lang })); } catch { localStorage.removeItem(hwKey(code)); }
  show(h('div.bar', {}, h('button', { onclick: leave }, 'Back'), helpButton()), h('div.mid', {}, h('p.boom', {}, '🎒'), h('h1', {}, raw(hw.title)), h('p', {}, hw.questions === 1 ? '1 question' : `${hw.questions} questions`), h('p.soft', {}, hw.closed ? 'The deadline has passed.' : `Finish by ${dueText(hw.due)}`), !hw.closed && h('p.soft', {}, "There's no clock. Take your time."), !hw.closed && translationInvite(hw.langs), !hw.closed && h('button.hot', { style: 'min-height:3.625rem', onclick: () => nameScreen('', { code, title: hw.title, leave }) }, 'Start')));
});
async function startHomework(hw, who) {
  const r = await api('/api/homework/start', { code: hw.code, player: myCode(), ...who });
  localStorage.setItem(hwKey(hw.code), r.token);
  hwScreen(hw.code, await api('/api/homework/view', { code: hw.code, token: r.token, lang }));
  return r.player;
}
let hwDraft; // which question the half-made answer belongs to
function hwScreen(code, v) {
  learn(v.words); history.replaceState(null, '', `./?hw=${code}`); // so a change of language comes back here
  const token = hwSaved(code), leave = () => { speechSynthesis?.cancel(); history.replaceState(null, '', './'); titleScreen(); }, again = attempt(async () => hwScreen(code, await api('/api/homework/view', { code, token, lang })));
  const top = () => h('div.bar', {}, h('button', { onclick: leave }, 'Stop'), h('span', {}, `${Math.min(v.at + 1, v.of)} of ${v.of}`), helpButton());
  if (v.done) return show(top(), h('div.mid.yes', {}, h('p.boom', {}, '🎉'), h('h1', {}, 'All done!'), h('p.big.grad', {}, `${v.right} / ${v.of}`), h('p.soft', {}, 'Your answers are in.'), awardCard(hwScreen.award), v.review.length > 0 && h('button.hot', { onclick: () => { localStorage.setItem('practice', JSON.stringify({ title: v.title, questions: v.review, lang, words: v.words })); practice(); } }, practiceLabel(v.review.length)), h('button', { onclick: leave }, 'Done')));
  if (v.closed) return show(top(), h('div.mid', {}, h('h1', {}, 'The deadline has passed.'), h('p', {}, `You answered ${v.at} of ${v.of}.`), h('button', { onclick: leave }, 'Done')));
  const q = v.question;
  if (hwDraft !== `${code}${v.at}`) { draft = undefined; hwDraft = `${code}${v.at}`; }
  const submit = choice => {
    document.querySelectorAll('.play button, .play input').forEach(b => { b.disabled = true; });
    api('/api/homework/answer', { code, token, lang, at: v.at, choice }).then(r => {
      hwScreen.award = r.award; learn({ ...v.words, ...r.words });
      show(top(), h(`div.mid.${r.ok ? 'yes' : 'no'}`, {}, h('h1', {}, r.ok ? 'Correct!' : 'Not this time'), h('p', {}, ...asked(q, r.question?.options[0])), r.question && (q.type === 'spot' ? spotPicture(r.question, [{ x: choice[0], y: choice[1], ok: r.ok }]) : h('p.answerline', {}, 'Answer: ', raw(solution(r.question)))), r.question && why(r.question), h('button.hot', { id: 'onward', onclick: again }, 'Next')));
      document.getElementById('onward').focus();
    }).catch(e => { toast(e.message); again(); });
  };
  show(top(), h('div.play', {}, h('h2', {}, ...asked(q)), q.type !== 'spot' && picture(q.image), clipBox(q), soundButton(q), answerArea({ question: q, hidden: [] }, submit)));
  if (help.aloud) speak(aloud(q));
}
