'use strict';
// Reports: which questions were hard, who needs help, and a rematch on the ones that were missed.
const MODE_NAMES = { classic: 'Classic', battle: 'Battle', race: 'Race', boss: 'Boss', survival: 'Last one standing', buzzer: 'Buzzer', map: 'Treasure map', bingo: 'Bingo', board: 'Quiz board', homework: 'Homework' };
const percent = (n, of) => (of ? Math.round(n / of * 100) : 0);
const TRICKY = 70, HELP = 50; // under 70% right is a tricky question; under 50% right is a player who needs help
const when = at => new Date(at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const tally = p => { const m = p.marks.filter(Boolean); return { right: m.filter(x => x.ok).length, of: m.length }; };

const pastReports = attempt(async () => {
  const list = await api('/api/reports');
  show(h('div.bar', {}, h('button', { onclick: home }, 'Back'), h('div.row', {}, h('span.soft', {}, 'Only the host can see these'), h('button', { onclick: progressPage }, 'Progress over time'))),
    h('div.wrap', {}, h('h1', {}, 'Past reports'), list.length ? h('div.stack', {}, list.map(r => h('article.panel.pastreport', {},
      h('div.grow', {}, h('h3', {}, r.title), h('span.soft', {}, `${when(r.at)}, ${MODE_NAMES[r.mode]}, ${r.players} ${r.players === 1 ? 'player' : 'players'}, ${percent(r.right, r.of)}% right`)),
      h('button.hot', { 'aria-label': `Open the report for ${r.title}`, onclick: () => openReport(r.id) }, 'Open'),
      h('button', { 'aria-label': `Delete the report for ${r.title}`, onclick: attempt(async () => { if (confirm(`Delete the report for "${r.title}"? This can't be undone.`)) { await api('/api/report/delete', { id: r.id }); pastReports(); } }) }, 'Delete'))))
      : h('div.panel.mid', {}, h('h2', {}, 'No reports yet'), h('p.soft', {}, 'One is saved every time you finish a game.'))));
});

// live: opened from the podium, so the players are still here and can go straight into a rematch.
const openReport = attempt(async (id, live) => {
  const r = await api('/api/report/open', { id }), n = r.questions.length;
  const right = r.questions.reduce((a, q) => a + q.right, 0), of = r.questions.reduce((a, q) => a + q.of, 0);
  const rows = r.questions.map((q, i) => ({ ...q, i, pc: percent(q.right, q.of) })).sort((a, b) => a.pc - b.pc || a.i - b.i);
  const people = r.players.map(p => ({ ...p, ...tally(p) })).map(p => ({ ...p, pc: percent(p.right, p.of) })).sort((a, b) => a.pc - b.pc || b.of - a.of || a.name.localeCompare(b.name));
  const picks = new Set(rows.filter(q => q.pc < TRICKY).map(q => q.i)), tricky = picks.size, stuck = people.filter(p => p.pc < HELP).length;

  const again = h('button.hot', { id: 'rematch', onclick: attempt(async () => {
    const questions = [...picks];
    if (live) await send('rematch', { id, questions }); else host(await api('/api/report/rematch', { id, questions }));
  }) });
  const label = () => { again.textContent = picks.size ? `Rematch: ${picks.size} ${picks.size === 1 ? 'question' : 'questions'}` : 'Pick questions for a rematch'; again.disabled = !picks.size; };
  label();

  const questions = h('section.panel.stack', {}, h('h2', {}, 'Questions, hardest first'), h('p.soft', {}, 'Ticked questions go into the rematch.'),
    rows.map(q => h('label.qreport', {},
      h('input', { type: 'checkbox', checked: picks.has(q.i), 'aria-label': `Include question ${q.i + 1} in the rematch`, onchange: e => { if (e.target.checked) picks.add(q.i); else picks.delete(q.i); label(); } }),
      h('div.grow', {}, h('div.row', {}, h('strong', {}, `${q.i + 1}. ${q.question.text}`), q.pc < TRICKY && h('span.pill.tricky', {}, 'Tricky')),
        h('p.soft', {}, [`Answer: ${solution(q.question)}`, q.mistake && `${q.mistake.n > 1 ? `${q.mistake.n} people` : '1 person'} said ${q.mistake.text}`, q.blank && `${q.blank} didn't answer`, q.time !== null && `${q.time}s on average`].filter(Boolean).join('  ·  ')),
        why(q.question), h('div.scorebar', {}, h('i', { style: `width:${q.pc}%` }))),
      h('div.qscore', {}, h('b', {}, `${q.pc}%`), h('small', {}, `${q.right} of ${q.of}`)))));

  // Names stay hidden until asked for, because this screen is often on a projector.
  const players = h('section.panel.stack', { id: 'report-players' });
  const hide = () => players.replaceChildren(h('div.row', {}, h('div.grow', {}, h('h2', {}, 'Players'), h('p.soft', {}, 'Names and answers are hidden in case this screen is being projected.')), h('button', { onclick: reveal }, 'Show players')));
  const cell = (m, p, i) => h(`td.${!m ? 'none' : m.ok ? 'ok' : 'no'}`, { title: !m ? 'Not here yet' : m.said === null ? 'No answer' : m.said, 'aria-label': `Question ${i + 1}: ${!m ? 'not here' : m.ok ? 'right' : m.said === null ? 'no answer' : `wrong, said ${m.said}`}` }, !m ? '' : m.ok ? '✓' : m.said === null ? '–' : '✗');
  const reveal = () => players.replaceChildren(h('div.row', {}, h('div.grow', {}, h('h2', {}, 'Players'), h('p.soft', {}, stuck ? `${stuck} ${stuck === 1 ? 'person' : 'people'} got less than half right. Point at a mark to see the answer they gave.` : 'Everyone got at least half right. Point at a mark to see the answer they gave.')), h('button', { onclick: hide }, 'Hide players')),
    h('div.tablewrap', { tabindex: 0 }, h('table.grid', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Player'), h('th', {}, 'Right'), r.questions.map((q, i) => h('th', { title: q.question.text }, i + 1)))),
      h('tbody', {}, people.map(p => h('tr', {}, h('th', {}, h('span.row', {}, avatar(p.avatar), h('span', {}, p.name), p.pc < HELP && h('span.pill.tricky', {}, 'Needs help'))), h('td.pc', {}, `${p.pc}%`), p.marks.map((m, i) => cell(m, p, i))))))));
  hide();

  const tile = (value, text) => h('div.panel.tile', {}, h('b.grad', {}, value), h('span', {}, text));
  show(h('div.bar', {}, h('button', { onclick: () => { if (live && state) { shown = null; render(); } else if (id.startsWith('hw:')) homeworkPage(); else pastReports(); } }, live ? 'Back to results' : 'Back'), h('div.row', {}, h('button', { onclick: () => certificates(r) }, 'Certificates'), h('button', { onclick: () => reportSheet(r) }, 'Download spreadsheet'), again)),
    h('div.wrap', {}, h('div', {}, h('h1', {}, r.title), h('p.soft', {}, `${when(r.at)}, ${MODE_NAMES[r.mode]}`)),
      h('div.tiles', {}, tile(`${percent(right, of)}%`, 'answered right'), tile(tricky, tricky === 1 ? 'tricky question' : 'tricky questions'), tile(stuck, stuck === 1 ? 'player needs help' : 'players need help'), tile(people.length, people.length === 1 ? 'player' : 'players')),
      !tricky && h('p', {}, `Great work: every question was answered right by at least ${TRICKY}% of players. Tick any you'd still like to play again.`), questions, players));
  scrollTo(0, 0);
});

const csvCell = v => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@\t]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
function reportSheet(r) {
  const people = r.players.map(p => ({ ...p, ...tally(p) }));
  const rows = [[r.title, when(r.at)], [], ['Question', 'Text', 'Correct answer', 'Right', 'Players', 'Percent right', 'No answer', 'Average seconds', 'Most common mistake'],
    ...r.questions.map((q, i) => [i + 1, q.question.text, solution(q.question), q.right, q.of, percent(q.right, q.of), q.blank, q.time, q.mistake && `${q.mistake.text} (${q.mistake.n})`]), [],
    ['Player', 'Team', 'Points', 'Right', 'Asked', 'Percent right', ...r.questions.map((_, i) => `Question ${i + 1}`)],
    ...people.map(p => [p.name, p.team, p.score, p.right, p.of, percent(p.right, p.of), ...p.marks.map(m => (!m ? '' : m.said === null ? 'No answer' : `${m.ok ? 'Right' : 'Wrong'}: ${m.said}`))])];
  save('quiz-report.csv', rows.map(x => x.map(csvCell).join(',')).join('\r\n'));
}
