'use strict';
// The host's library tools: question bank, tournaments, homework, backups and certificates.
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

/* ---------- Question bank ---------- */
const bankPage = attempt(async () => {
  const quizzes = await api('/api/quizzes'), all = quizzes.flatMap(z => z.questions.map((q, i) => ({ q, quiz: z.title, topic: z.topic || '', key: `${z.id}:${i}`, find: simplify([q.text, z.title, z.topic, ...q.options, ...(q.pairs ?? []), q.why].filter(Boolean).join(' ')) })));
  const picked = new Map(), topics = [...new Set(all.map(x => x.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const box = h('input', { id: 'bank', type: 'search', placeholder: 'Search every question, like "volcano"', 'aria-label': 'Search' }), list = h('div.stack'), count = h('p.soft', { role: 'status' }, '');
  const choose = (label, options) => h('select', { style: 'width:auto;max-width:15rem', 'aria-label': label, onchange: () => draw() }, options.map(([v, t]) => h('option', { value: v }, t)));
  const topic = choose('Topic', [['', 'All topics'], ...topics.map(t => [t, t])]), kind = choose('Type', [['', 'All types'], ...KINDS.filter(k => !['tf'].includes(k[0]))]), from = choose('Quiz', [['', 'All quizzes'], ...[...new Set(quizzes.map(q => q.title))].map(t => [t, t])]);
  const make = h('button.hot', { id: 'make', disabled: true, onclick: () => { edit(null, [...picked.values()].map(q => structuredClone(q))); toast('Give your new quiz a title, then save it.'); } }, 'Pick some questions');
  const label = () => { make.disabled = !picked.size; make.textContent = picked.size ? `Make a quiz from ${picked.size} ${picked.size === 1 ? 'question' : 'questions'}` : 'Pick some questions'; };
  let most = 60;
  function draw(more) {
    if (!more) most = 60;
    const words = simplify(box.value).split(' ').filter(Boolean), seen = new Set();
    const hits = all.filter(x => words.every(w => x.find.includes(w)) && (!topic.value || x.topic === topic.value) && (!from.value || x.quiz === from.value) && (!kind.value || kindOf(x.q) === kind.value) && !seen.has(JSON.stringify(x.q)) && seen.add(JSON.stringify(x.q)));
    count.textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'question' : 'questions'}` : 'Nothing matches. Try a simpler word.';
    const tick = (x, on) => { if (on) picked.set(x.key, x.q); else picked.delete(x.key); label(); };
    list.replaceChildren(...hits.slice(0, most).map(x => h('label.qreport', {}, h('input', { type: 'checkbox', checked: picked.has(x.key), 'aria-label': `Pick: ${x.q.text}`, onchange: e => tick(x, e.target.checked) }), x.q.image && h('img.thumb', { src: `media/${x.q.image}`, alt: '', loading: 'lazy' }),
      h('div.grow', {}, h('strong', {}, x.q.text), h('p.soft', { style: 'margin:0.25rem 0 0' }, [x.quiz, x.topic, KINDS.find(k => k[0] === kindOf(x.q))[1], !['poll', 'draw'].includes(x.q.type) && `Answer: ${solution(x.q)}`].filter(Boolean).join('  ·  '))))), hits.length > most && h('button', { onclick: () => { most += 60; draw(true); } }, 'Show more') || '');
  }
  box.oninput = () => draw();
  show(h('div.bar', {}, h('button', { onclick: home }, 'Back'), make), h('div.wrap', {}, h('div', {}, h('h1', {}, 'Question bank'), h('p.soft', {}, 'Every question from all your quizzes. Tick the ones you want. Give quizzes a topic in the editor to sort by it here.')), h('div.row', {}, h('div.grow', { style: 'min-width:15rem' }, box), topic, kind, from), count, list));
  draw(); label(); box.focus();
});

/* ---------- Tournament ---------- */
const cupPage = attempt(async () => {
  const quizzes = await api('/api/quizzes'), rounds = quizzes.slice(0, 3).map(q => q.id);
  const seats = h('input', { type: 'number', min: 2, max: 20, value: 5, style: 'width:5.625rem', 'aria-label': 'Players in the final' });
  const draw = () => {
    const move = (i, by) => () => { const [x] = rounds.splice(i, 1); rounds.splice(i + by, 0, x); draw(); };
    show(h('div.bar', {}, h('button', { onclick: home }, 'Back'), h('button.hot', { id: 'startcup', disabled: rounds.length < 2, onclick: attempt(async () => host(await api('/api/host/cup', { ids: rounds, finalists: +seats.value }))) }, 'Open the tournament')),
      h('div.wrap', {}, h('div', {}, h('h1', {}, 'Tournament night'), h('p.soft', {}, 'Play several quizzes in a row with one PIN. Each round gives points for the place you come: 10 for first, 8 for second, 6 for third, and so on. The best players meet in the final.')),
        h('section.panel.stack', {}, h('h2', {}, 'Rounds'), rounds.map((id, i) => h('div.row', {}, h('span.pill', { style: i === rounds.length - 1 && i ? 'background:var(--spec);color:var(--dark);border:0' : '' }, i && i === rounds.length - 1 ? 'Final' : `Round ${i + 1}`),
          h('div.grow', {}, h('select', { 'aria-label': `Quiz for round ${i + 1}`, onchange: e => { rounds[i] = e.target.value; } }, quizzes.map(q => h('option', { value: q.id, selected: q.id === id }, `${q.title} (${q.questions.length})`)))), h('button', { disabled: !i, 'aria-label': `Move round ${i + 1} up`, onclick: move(i, -1) }, '↑'), h('button', { disabled: i === rounds.length - 1, 'aria-label': `Move round ${i + 1} down`, onclick: move(i, 1) }, '↓'), h('button', { 'aria-label': `Remove round ${i + 1}`, onclick: () => { rounds.splice(i, 1); draw(); } }, 'Remove'))),
          h('div.row', {}, h('button', { disabled: rounds.length >= 10 || !quizzes.length, onclick: () => { rounds.push(quizzes[0].id); draw(); } }, 'Add a round'), h('label.check', {}, 'Players in the final', seats)), rounds.length < 2 && h('p.soft', {}, 'Add at least two rounds.')),
        h('p.soft', {}, 'You can pick a different game mode before each round.')));
  };
  draw();
});

/* ---------- Homework ---------- */
const forInput = at => { const d = new Date(at - new Date().getTimezoneOffset() * 60e3); return d.toISOString().slice(0, 16); };
const deadlineBox = at => h('input', { type: 'datetime-local', value: forInput(at), 'aria-label': 'Deadline', style: 'width:auto' });
async function setHomework(q) {
  const { list: ready } = await api('/api/translate', { id: q.id }).catch(() => ({ list: [] })), languages = h('input', { type: 'checkbox' });
  const t = new Date(); t.setDate(t.getDate() + 7); t.setHours(20, 0, 0, 0);
  const due = deadlineBox(+t), answers = h('input', { type: 'checkbox', checked: true });
  const d = popup('Set as homework', h('p', {}, `People answer "${q.title}" on their own phone, in their own time. There is no clock, so only right answers count.${q.questions.some?.(x => x.type === 'draw') ? ' Drawing questions are left out.' : ''}`), h('label.check', {}, 'Deadline', due), h('label.check', {}, answers, 'Show the right answer after each question'), ready.length > 0 && h('label.check', {}, languages, `Offer translations (${ready.map(l => l.name).join(', ')})`),
    h('button.hot', { onclick: attempt(async () => { const hw = await api('/api/homework/create', { id: q.id, due: +new Date(due.value), showAnswers: answers.checked, translate: languages.checked }); d.close(); await homeworkPage(hw.id); }) }, 'Set homework'));
}
const homeworkPage = attempt(async openId => {
  const { list, urls } = await api('/api/homework'), online = urls[0]?.startsWith('https');
  const reach = online ? 'People can open this from anywhere.' : 'This works on your Wi-Fi while this computer is on and Quickfire is running. For homework done at home, put Quickfire online first (see HOSTING.md).';
  const share = attempt(async hw => {
    let at = 0; const box = h('div.stack', { style: 'justify-items:center;text-align:center' }), link = () => `${urls[at]}/?hw=${hw.code}`;
    const draw = attempt(async () => { const { qr } = await api('/api/homework/qr', { url: link() }); box.replaceChildren(...[h('p.soft', {}, 'Homework code'), h('p.pin.grad', {}, hw.code), h('div.qr', {}, qrImage(qr)), h('p.url', {}, link()), h('div.row', {}, h('button.hot', { onclick: attempt(async () => { await navigator.clipboard.writeText(link()); toast('Link copied.'); }) }, 'Copy link'), urls.length > 1 && h('button', { onclick: () => { at = (at + 1) % urls.length; draw(); } }, 'Show another address')), h('p.soft', {}, reach)].filter(Boolean)); });
    popup(`Share "${hw.title}"`, box); await draw();
  });
  const card = hw => {
    const done = hw.people.filter(p => p.finished).length, people = [...hw.people].sort((a, b) => !!b.finished - !!a.finished || b.right - a.right), due = deadlineBox(hw.due);
    return h('article.panel.stack', {}, h('div.row', {}, h('div.grow', {}, h('h2', {}, hw.title), h('p.soft', {}, `${hw.closed ? 'Closed' : 'Open until'} ${when(hw.due)}, ${hw.questions} questions, code ${hw.code}`)), h('span.pill', {}, `${done} of ${hw.people.length} finished`)),
      h('details', { open: hw.id === openId && hw.people.length > 0 }, h('summary', {}, hw.people.length ? 'Who has done it' : 'Nobody has started yet'), h('div.stack', { style: 'gap:0.4375rem' }, people.map(p => h('div.lane', {}, h('b', {}, p.finished ? '✓' : ''), avatar(p.avatar), h('span.who', {}, p.name), h('b', {}, p.finished ? `${p.right} of ${hw.questions} right` : `${p.done} of ${hw.questions} done`))))),
      h('div.row', {}, !hw.closed && h('button.hot', { onclick: () => share(hw) }, 'Share'), h('button', { disabled: !hw.people.some(p => p.done), onclick: () => openReport(`hw:${hw.id}`) }, 'Full report'), h('label.check', {}, 'Deadline', due), h('button', { onclick: attempt(async () => { await api('/api/homework/due', { id: hw.id, due: +new Date(due.value) }); toast('Deadline changed.'); homeworkPage(); }) }, 'Change'),
        h('button', { onclick: attempt(async () => { if (confirm(`Delete the homework "${hw.title}" and everyone's answers? This can't be undone.`)) { await api('/api/homework/delete', { id: hw.id }); homeworkPage(); } }) }, 'Delete')));
  };
  show(h('div.bar', {}, h('button', { onclick: home }, 'Back'), h('button', { onclick: () => homeworkPage() }, 'Refresh')), h('div.wrap', {}, h('div', {}, h('h1', {}, 'Homework'), h('p.soft', {}, reach)), list.length ? list.map(card) : h('div.panel.mid', {}, h('h2', {}, 'No homework yet'), h('p.soft', {}, 'On your quizzes page, choose More on a quiz, then Set as homework.'))));
  const fresh = openId && list.find(x => x.id === openId); if (fresh) share(fresh);
});

/* ---------- Backup and sharing ---------- */
function saveCopy(id) { const a = h('a', { href: `/api/backup${id ? `?id=${id}` : ''}`, download: '' }); document.body.append(a); a.click(); a.remove(); }
function backupMenu() {
  const note = h('p.soft', { role: 'status' }, ''), add = attempt(async list => {
    note.textContent = 'Adding quizzes…';
    try { await openPacks(list); d.close(); } finally { note.textContent = ''; }
  }), file = filePicker('.quickfire', f => add([f]), add);
  const d = popup('Backup and sharing', h('h3', {}, 'Save everything'), h('p.soft', {}, 'One file with all your quizzes, pictures and sounds. Reports and player progress are not included, because they have names in them.'), h('button.hot', { onclick: () => saveCopy() }, 'Save all quizzes'),
    h('h3', {}, 'Open a Quickfire file'), h('p.soft', {}, 'From your own backup, or from someone else who uses Quickfire. The quizzes are added next to yours, and nothing is replaced.'), file, h('button', { onclick: () => file.click() }, 'Choose a file'), note, h('p.soft', {}, 'To send just one quiz, choose More on it, then Save a copy to share.'));
}
function quizMenu(q) {
  const d = popup(q.title, !webbed && h('button', { onclick: () => { d.close(); setHomework(q); } }, 'Set as homework'), h('button', { onclick: () => { d.close(); translateMenu({ id: q.id }); } }, 'Translate'), h('button', { onclick: () => { d.close(); saveCopy(q.id); } }, 'Save a copy to share'),
    h('button', { onclick: attempt(async () => { if (confirm(`Delete "${q.title}"? This can't be undone.`)) { await api('/api/quiz/delete', { id: q.id }); d.close(); home(); } }) }, 'Delete'));
}

/* ---------- Certificates ---------- */
function certificates(r) {
  const people = r.players.map(p => ({ ...p, ...tally(p) })).filter(p => p.of).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || b.right - a.right), solo = !['boss', 'homework'].includes(r.mode);
  const title = h('input', { type: 'text', maxLength: 60, value: 'Certificate of achievement', 'aria-label': 'Heading' }), by = h('input', { type: 'text', maxLength: 60, placeholder: 'Signed by (optional)', 'aria-label': 'Signed by' }), who = h('select', { style: 'width:auto', 'aria-label': 'Who gets one' }, [['all', `Everyone (${people.length})`], ['top', 'Top three'], ...people.map((p, i) => [String(i), p.name])].map(([v, t]) => h('option', { value: v }, t)));
  const pages = h('div', { id: 'certs' });
  const draw = () => pages.replaceChildren(...(who.value === 'all' ? people : who.value === 'top' ? people.slice(0, 3) : [people[+who.value]]).map(p => h('article.cert', {}, h('div.certin', {}, brandLogo(), h('p.certbrand', {}, gameName()), h('h1', {}, title.value || 'Certificate'), h('p', {}, 'This goes to'), h('div.certname', {}, avatar(p.avatar), h('strong', {}, p.name)),
    h('p.certscore', {}, `${solo && p.rank ? `${ordinal(p.rank)} place in ` : 'for '}${r.title}`), h('p', {}, `${p.right} of ${p.of} right${r.mode === 'homework' ? '' : `, ${num(p.score)} points`}`), p.awards?.length > 0 && h('div.certawards', {}, p.awards.map(a => h('span', {}, `${AWARDS[a][0]} ${AWARDS[a][1]}`))), h('div.certfoot', {}, h('span', {}, new Date(r.at).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })), by.value && h('span', {}, by.value))))));
  title.oninput = by.oninput = who.onchange = draw;
  show(h('div.bar.noprint', {}, h('button', { onclick: () => openReport(r.id, !!(state && state.reportId === r.id)) }, 'Back'), h('button.hot', { id: 'print', onclick: () => window.print() }, 'Print or save as PDF')), h('div.wrap.noprint', { style: 'padding-bottom:0' }, h('h1', {}, 'Certificates'), h('div.row', {}, h('div.grow', {}, title), h('div.grow', {}, by), who), h('p.soft', {}, 'One page each, sideways on A4 or Letter. Turn on "Background graphics" in the print window if the colours are missing.')), pages);
  draw(); scrollTo(0, 0);
}
