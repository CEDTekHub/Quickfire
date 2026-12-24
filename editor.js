'use strict';
let dirty = false;
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

/* ---------- Files ---------- */
async function sendFile(path, blob, more = {}) {
  const post = () => fetch(path, { method: 'POST', headers: { 'X-Quickfire': '1', 'Content-Type': 'application/octet-stream', ...more }, body: blob });
  let res;
  try { res = await post(); }
  catch {
    // Work out which of the three it was: the file, the game, or a dropped connection worth one more try.
    try { await blob.slice(0, 1e6).arrayBuffer(); } catch { throw new Error("This file can't be read. Copy it to your desktop, then choose it again."); }
    const alive = await fetch('/brand.js', { cache: 'no-store' }).then(r => r.ok, () => false);
    if (!alive) throw new Error('Quickfire is closed. Open Quickfire again, then upload from the new page it opens.');
    try { res = await post(); } catch { throw new Error("That file didn't upload. Copy it to your desktop and try again."); }
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
// Big photos are shrunk first, so they load quickly on everyone's phone.
async function shrink(blob) {
  if (blob.type === 'image/gif') return blob;
  let bmp;
  try { bmp = await createImageBitmap(blob); } catch { return blob; }
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  if (k === 1 && blob.size < 400e3) return blob;
  const c = h('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(done => c.toBlob(b => done(b || blob), 'image/webp', 0.85));
}
// A video is tried out in this browser first, since the big screen will have to play it too.
const tryVideo = blob => new Promise((yes, no) => { const v = document.createElement('video'), url = URL.createObjectURL(blob), end = f => { URL.revokeObjectURL(url); v.removeAttribute('src'); f(); }; v.onloadedmetadata = () => { const { duration, videoWidth } = v; end(() => (videoWidth && Number.isFinite(duration) ? yes(duration) : no(new Error("That video can't be played here. Save it as an MP4 (H.264) and try again.")))); }; v.onerror = () => end(() => no(new Error("That video can't be played here. Save it as an MP4 (H.264) and try again."))); v.preload = 'metadata'; v.src = url; });
async function upload(kind, blob) {
  if (kind === 'video') { if (blob.size > 150e6) throw new Error('That video is over 150 MB. Cut it shorter first.'); const seconds = await tryVideo(blob); return { ...await sendFile('/api/media', blob, { 'X-Kind': 'video' }), seconds }; }
  if (blob.size > 20e6) throw new Error('That file is over 20 MB.');
  const { name } = await sendFile('/api/media', kind === 'image' ? await shrink(blob) : blob);
  if (/\.(mp3|wav|ogg|m4a)$/.test(name) !== (kind === 'audio')) throw new Error(kind === 'audio' ? 'Pick a sound file.' : 'Pick an image file.');
  return name;
}
// onFiles, if given, gets the whole list when more than one file was chosen.
const filePicker = (accept, onFile, onFiles) => h('input', { type: 'file', accept, multiple: !!onFiles, onchange: e => { const all = [...e.target.files]; e.target.value = ''; if (all.length > 1) onFiles(all); else if (all[0]) onFile(all[0]); } });

/* ---------- Free library ---------- */
function library(kind, start, onPick) {
  let page = 1, query = '';
  const box = h('input', { id: 'find', type: 'search', value: start || '', placeholder: kind === 'image' ? 'Search free images, like "lighthouse"' : 'Search free sounds, like "applause"', 'aria-label': 'Search' });
  const list = h(kind === 'image' ? 'div.found' : 'div.sounds'), more = h('button', { type: 'button', hidden: true, onclick: () => { page++; search(); } }, 'Show more');
  const status = h('p.soft', {}, '');
  more.style.display = 'none';
  const pick = r => attempt(async () => {
    status.textContent = 'Downloading…';
    try {
      const res = await fetch(`/api/library/file?kind=${kind}&id=${r.id}`);
      if (!res.ok) throw new Error((await res.json()).error);
      onPick(await upload(kind, await res.blob()), r.credit);
      d.close();
    } catch (e) { status.textContent = ''; throw e; }
  })();
  const search = async () => {
    status.textContent = 'Searching… this can take about 10 seconds.';
    try {
      const r = await api('/api/library/search', { kind, q: query, page });
      list.append(...r.results.map(x => kind === 'image'
        ? h('button', { type: 'button', title: x.credit, onclick: () => pick(x) }, h('img', { src: x.thumb, alt: '', loading: 'lazy' }), h('span', {}, x.title))
        : h('div.row', {}, h('span.grow', {}, x.title, x.seconds ? h('span.soft', {}, `  ${x.seconds}s`) : null), h('audio', { controls: true, preload: 'none', src: `/api/library/file?kind=audio&id=${x.id}` }), h('button', { type: 'button', onclick: () => pick(x) }, 'Use'))));
      status.textContent = list.children.length ? '' : 'Nothing found. Try a simpler word.';
      more.style.display = r.more ? '' : 'none';
    } catch (e) { status.textContent = e.message; }
  };
  const d = popup(kind === 'image' ? 'Free images' : 'Free sounds',
    h('form.row', { onsubmit: e => { e.preventDefault(); query = box.value.trim(); if (!query) return; page = 1; list.replaceChildren(); search(); } }, h('div.grow', {}, box), h('button.hot', {}, 'Search')),
    list, h('div.row', {}, more, status),
    h('p.credit', {}, 'Public domain and CC0 items from Wikimedia Commons, Flickr, museums, Freesound and others, through Openverse. The licence is set by whoever posted it, so check the source for anything important.'));
  box.focus();
}

// A place to put one image or sound: upload, drag in, or pick from the free library.
function slot(kind, label, value, set, hint = () => '') {
  const put = attempt(async f => { set(await upload(kind, f), ''); });
  const file = filePicker(kind === 'image' ? 'image/png,image/jpeg,image/gif,image/webp' : 'audio/*', put);
  const el = h('div.slot', {}, value && (kind === 'image' ? h('img', { src: `media/${value}`, alt: '' }) : h('audio', { controls: true, preload: 'none', src: `media/${value}` })),
    h('strong.grow', {}, label), file, h('button', { type: 'button', onclick: () => file.click() }, 'Upload'), h('button', { type: 'button', onclick: () => library(kind, hint(), set) }, 'Free library'),
    value && h('button', { type: 'button', 'aria-label': `Remove ${label.toLowerCase()}`, onclick: () => set(null, '') }, 'Remove'));
  el.ondragover = e => { e.preventDefault(); el.classList.add('drop'); };
  el.ondragleave = () => el.classList.remove('drop');
  el.ondrop = e => { e.preventDefault(); el.classList.remove('drop'); if (e.dataTransfer.files[0]) put(e.dataTransfer.files[0]); };
  return el;
}

/* ---------- Import ---------- */
const TEMPLATE = 'Question,Answer 1,Answer 2,Answer 3,Answer 4,Time limit,Correct answer(s),Type,Double points,Why\r\nWhich planet is the largest?,Saturn,Jupiter,Mars,Venus,20,2,quiz,no,Jupiter is wider than all the others put together\r\nWhich of these are fruits?,Apple,Carrot,Pear,Potato,20,"1,3",quiz,yes\r\nThe Earth is flat.,True,False,,,10,2,quiz,no\r\nWhat is the capital of Japan?,Tokyo,,,,30,,type answer,no\r\nWhich lunch should we order?,Pizza,Sushi,Salad,Tacos,20,,poll,no\r\nPut these in order from smallest to largest,Mouse,Cat,Horse,Elephant,30,,puzzle,no\r\nMatch each animal to its baby,Cat = Kitten,Dog = Puppy,Cow = Calf,,30,,match,no\r\nThe capital of France is ___.,Paris,,,,20,,type answer,no\r\n';
function save(name, text) {
  const a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// Adds the quizzes in a .quickfire file, with their pictures and sounds, next to the ones already here.
const ZIPPED = 'That is a zip file. Right-click it, choose Extract All, then choose the .quickfire file inside.';
const openPack = f => openPacks([f]);
async function openPacks(list) {
  const r = { added: 0, skipped: 0 };
  for (const f of list) {
    if (/\.zip$/i.test(f.name)) throw new Error(ZIPPED);
    if (f.size > 400e6) throw new Error('That file is over 400 MB.');
    const one = await sendFile('/api/restore', f).catch(async e => { if (r.added) await home(); throw e; }); r.added += one.added; r.skipped += one.skipped;
  }
  await home(); toast(`${r.added} ${r.added === 1 ? 'quiz' : 'quizzes'} added.${r.skipped ? ` ${r.skipped} you already had.` : ''}`);
}
// wholeQuizzes: a .quickfire file can be opened here too. Inside the editor it can't, because unsaved work would be lost.
function importer(onDone, wholeQuizzes) {
  const run = attempt(async blob => {
    if (/\.zip$/i.test(blob.name)) throw new Error(ZIPPED);
    if (await blob.slice(0, 14).text() === '{"quickfire":1') {
      if (!wholeQuizzes) throw new Error('That file is a whole quiz. Save this one first, then open the file from Your quizzes.');
      await openPack(blob); d.close(); return;
    }
    const r = await sendFile('/api/import', blob);
    d.close(); onDone(r.questions, blob.name);
    toast(`${r.questions.length} questions added.${r.unmarked ? ` ${r.unmarked} still need a correct answer.` : ''}`);
  });
  const start = f => { status.textContent = /^image|pdf$/.test(f.type) ? 'Reading… the first photo or scan can take a minute or two.' : 'Reading…'; run(f).finally(() => { status.textContent = ''; }); };
  const status = h('p.soft', { role: 'status' }, '');
  const file = filePicker(`${wholeQuizzes ? '.quickfire,' : ''}.docx,.doc,.pdf,.pptx,.xlsx,.ods,.odt,.rtf,.csv,.tsv,.txt,.md,.html,.htm,.json,image/*`, start, wholeQuizzes && (list => { if (list.every(f => /\.quickfire$/i.test(f.name))) { status.textContent = 'Reading…'; attempt(async () => { await openPacks(list); d.close(); })().finally(() => { status.textContent = ''; }); } else toast('Choose one file at a time, or several .quickfire files together.'); })), paste = h('textarea', { id: 'paste', placeholder: 'Or paste questions here, as text or spreadsheet cells', 'aria-label': 'Paste questions' });
  const d = popup('Upload questions', h('p.soft', {}, (webbed ? 'Word (.docx), PowerPoint, Excel or text. Kahoot spreadsheets work too. PDF files and photos need the Quickfire app.' : 'Word, PDF, PowerPoint, Excel, OpenDocument, web pages, text, or a photo of a worksheet. Kahoot spreadsheets work too.') + (wholeQuizzes ? ' A Quickfire file adds a whole quiz with its pictures.' : '')), file,
    h('div.row', {}, h('button.hot', { type: 'button', onclick: () => file.click() }, 'Choose a file'), h('button', { type: 'button', onclick: () => save('question-template.csv', TEMPLATE) }, 'Download a template')),
    status, h('details', {}, h('summary', {}, 'How should my document look?'), h('p.soft', { style: 'white-space:pre-line' }, '1. What is the capital of France?\nA) Rome\nB) Paris\nAnswer: B\n\nYou can also mark the right answer with a star or bold text, or put an answer key at the end. You can check everything before saving.')),
    paste, h('button', { type: 'button', onclick: () => { if (paste.value.trim()) run(new Blob([paste.value])); } }, 'Add pasted questions'));
}

/* ---------- Editor ---------- */
const KINDS = [['quiz', 'Multiple choice'], ['tf', 'True or false'], ['type', 'Type the answer'], ['blank', 'Fill in the blank'], ['slow', 'Slow picture reveal'], ['sound', 'Name that sound'], ['draw', 'Draw it and vote'], ['match', 'Match pairs'], ['spot', 'Tap a place on a picture'], ['slider', 'Guess the number'], ['puzzle', 'Put in order'], ['poll', 'Poll, no points'], ['cloud', 'Word cloud, no points'], ['duel', 'Estimate duel']];
const blank = () => ({ type: 'quiz', text: '', options: ['', '', '', ''], correct: [], limit: 20, double: false, image: null, audio: null, credit: '', why: '', pairs: ['', '', '', ''] });
const kindOf = q => (q.slow ? 'slow' : q.clip ? 'sound' : q.type === 'type' && GAP.test(q.text) ? 'blank' : q.type);
function edit(source, incoming, title = '') {
  const quiz = source ? structuredClone(source) : { title, questions: incoming ?? [blank()] };
  if (incoming) dirty = true;
  let cur = 0;
  const change = fn => e => { fn(e.target); dirty = true; };
  const redo = fn => () => { fn(); dirty = true; draw(); };
  const saveQuiz = attempt(async () => {
    try { await api('/api/quiz/save', quiz); }
    catch (e) { const n = /^Question (\d+)/.exec(e.message); if (n) { cur = n[1] - 1; draw(); } throw e; }
    await home(); toast('Quiz saved.');
  });
  const field = (label, key, obj) => h('label', {}, label, h('input', { type: 'number', step: 'any', value: obj[key] ?? '', oninput: change(t => { obj[key] = t.value === '' ? null : +t.value; }) }));

  // A video to watch before the question, and which part of it to play.
  function videoSlot(q) {
    const busy = h('span.soft', {}, ''), put = attempt(async f => { busy.textContent = 'Adding the video…'; try { const r = await upload('video', f); redo(() => Object.assign(q, { video: r.name, from: 0, to: Math.min(300, Math.floor(r.seconds * 10) / 10) }))(); } finally { busy.textContent = ''; } });
    const file = filePicker('video/mp4,video/webm,video/quicktime,.mp4,.m4v,.webm,.mov', put), film = q.video && h('video', { src: `media/${q.video}`, controls: true, preload: 'metadata', playsInline: true });
    const time = (k, label) => h('label.check', {}, label, h('input', { type: 'number', min: 0, step: .1, value: q[k], style: 'width:6.5rem', oninput: change(t => { q[k] = +t.value || 0; }) }), h('button', { type: 'button', onclick: () => { q[k] = Math.round(film.currentTime * 10) / 10; dirty = true; draw(); } }, 'Use this moment'));
    return h('div.slot', {}, film, h('strong.grow', {}, 'Video to watch first'), busy, file, h('button', { type: 'button', onclick: () => file.click() }, 'Upload'), q.video && h('button', { type: 'button', 'aria-label': 'Remove video', onclick: redo(() => { q.video = null; delete q.from; delete q.to; }) }, 'Remove'), q.video && h('div.row', { style: 'flex:1 0 100%' }, time('from', 'Start at second'), time('to', 'Stop at second')));
  }
  // Slow pictures and sounds can be answered by choosing or by typing.
  const howAnswered = q => (q.slow || q.clip) && h('label.check', {}, h('input', { type: 'checkbox', checked: q.type === 'type', onchange: e => redo(() => { q.type = e.target.checked ? 'type' : 'quiz'; q.correct = []; })() }), 'Players type the answer instead of choosing');
  function answers(q) {
    if (q.type === 'draw') return h('p.soft', {}, 'Everyone draws this on their phone, then votes for the best without seeing names. Drawing earns 200 points, and votes earn up to 800 more.');
    if (q.type === 'cloud') return h('p.soft', {}, 'Everyone types up to three words. The more people say the same thing, the bigger it grows on the big screen. Click a word there to take it down.');
    if (q.type === 'slider' || q.type === 'duel') return h('div.stack', {}, q.type === 'duel' && h('p.soft', {}, 'Two players guess the number. Everyone else then bets on who is closer. The closer guess wins 1,000 points, and a good bet wins 500.'), h('div.row', {}, ...[['Lowest', 'min'], ['Highest', 'max'], ['Correct number', 'answer']].map(([l, k]) => h('div.grow', {}, field(l, k, q)))));
    if (q.type === 'spot') {
      if (!q.image) return h('p.soft', {}, 'Add an image above first, then click the right place on it.');
      const ring = h('span.target'), img = h('img', { src: `media/${q.image}`, alt: 'Click the right place' });
      const draw2 = () => { ring.hidden = q.x == null; ring.style.cssText = `left:${q.x}%;top:${q.y}%;width:${q.r * 2}%`; };
      q.r ??= 10; draw2();
      return h('div.stack', {}, h('p.soft', {}, 'Click the right place. Any tap inside the ring counts.'),
        h('div.spotpic.pickable', { onclick: e => { const b = img.getBoundingClientRect(); Object.assign(q, { x: +((e.clientX - b.left) / b.width * 100).toFixed(1), y: +((e.clientY - b.top) / b.height * 100).toFixed(1), ratio: +(img.naturalHeight / img.naturalWidth).toFixed(4) }); dirty = true; draw2(); } }, img, ring),
        h('label', {}, 'Size of the ring', h('input', { type: 'range', min: 3, max: 40, value: q.r, oninput: change(t => { q.r = +t.value; draw2(); }) })));
    }
    if (q.type === 'match') return h('div.stack', {}, h('p.soft', {}, 'Write each pair side by side. Players see the right-hand side mixed up.'), q.options.map((o, j) => h('div.two.pairrow', {},
      h('input', { type: 'text', value: o, maxLength: 90, placeholder: `Left ${j + 1}${j > 1 ? ' (optional)' : ''}`, 'aria-label': `Left side of pair ${j + 1}`, oninput: change(t => { q.options[j] = t.value; }) }),
      h('input', { type: 'text', value: q.pairs[j], maxLength: 90, placeholder: `Matches with ${j + 1}`, 'aria-label': `Right side of pair ${j + 1}`, oninput: change(t => { q.pairs[j] = t.value; }) }))));
    const help = kindOf(q) === 'slow' ? 'The picture starts blurred and slowly clears. The sooner someone gets it, the more it is worth.' : kindOf(q) === 'sound' ? 'The big screen plays the sound as soon as the question starts. Add it below.' : kindOf(q) === 'blank' ? 'Put ___ (three underscores) in the question where the gap goes. List every spelling you accept below.' : { quiz: 'Tick the correct answer. If you tick more than one, any of them counts.', type: 'List every spelling you accept. Capitals, accents and punctuation are ignored.', puzzle: 'Write these in the correct order. Players see them mixed up.', poll: 'Nobody scores on a poll. Use it for opinions.' }[q.type];
    return h('div.stack', {}, h('p.soft', {}, help), h('div.two', {}, q.options.map((o, j) => h('div.opt', {},
      q.type === 'quiz' ? h('input', { type: 'checkbox', checked: q.correct.includes(j), 'aria-label': `Answer ${j + 1} is correct`, onchange: change(t => { q.correct = q.correct.filter(x => x !== j); if (t.checked) q.correct.push(j); }) }) : q.type === 'puzzle' ? h('strong', {}, j + 1) : null,
      h('input', { type: 'text', value: o, maxLength: 90, placeholder: `Answer ${j + 1}${j > (q.type === 'type' ? 0 : 1) ? ' (optional)' : ''}`, 'aria-label': `Answer ${j + 1}`, oninput: change(t => { q.options[j] = t.value; }) })))));
  }
  function draw() {
    const q = quiz.questions[cur], i = cur;
    while (q.options.length < 4) q.options.push('');
    q.pairs ??= []; while (q.pairs.length < 4) q.pairs.push('');
    const move = by => redo(() => { quiz.questions.splice(i, 1); quiz.questions.splice(i + by, 0, q); cur += by; });
    const label = h('span', {}, q.text || 'New question');
    const add = list => redo(() => { if (quiz.questions.length === 1 && !quiz.questions[0].text) quiz.questions = []; cur = quiz.questions.length; quiz.questions.push(...list); })();
    show(h('div.bar', {}, h('span.brand.grad', {}, GAME_NAME), h('div.row', {}, h('button', { onclick: () => { if (!dirty || confirm('Leave without saving your changes?')) home(); } }, 'Cancel'), h('button.hot', { id: 'save', onclick: saveQuiz }, 'Save quiz'))),
      h('div.wrap', {},
        h('input', { id: 'title', type: 'text', value: quiz.title, maxLength: 80, placeholder: 'Quiz title', 'aria-label': 'Quiz title', style: 'font:700 1.25rem var(--disp);min-height:3.75rem', oninput: change(t => { quiz.title = t.value; }) }),
        h('input', { id: 'topic', type: 'text', value: quiz.topic ?? '', maxLength: 40, placeholder: 'Topic, like Science (optional)', 'aria-label': 'Topic', oninput: change(t => { quiz.topic = t.value; }) }),
        h('div.edit', {},
          h('div.stack', {}, h('nav.panel.qlist', { 'aria-label': 'Questions' }, quiz.questions.map((x, n) => h('button', { 'aria-pressed': String(n === i), onclick: () => { cur = n; draw(); } }, h('strong', {}, n + 1), n === i ? label : h('span', {}, x.text || 'New question')))),
            h('button', { id: 'add', onclick: () => { add([blank()]); document.getElementById('qtext').focus(); } }, 'Add question'), h('button', { onclick: () => importer(add) }, 'Upload questions')),
          h('section.panel.stack', {},
            h('div.row', {}, h('select.grow', { id: 'kind', 'aria-label': 'Question type', style: 'width:auto', onchange: e => redo(() => {
              const v = e.target.value; Object.assign(q, { slow: v === 'slow', clip: v === 'sound' });
              if (v === 'slow' || v === 'sound') { if (q.type !== 'type') q.type = 'quiz'; return; }
              if (v === 'draw' && q.limit < 45) q.limit = 60;
              if (v === 'tf') Object.assign(q, { type: 'quiz', options: ['True', 'False', '', ''], correct: [0] }); else if (v === 'blank') { q.type = 'type'; if (!GAP.test(q.text)) q.text = `${q.text} ___`.trim(); } else { q.type = v; if (v === 'type') q.text = q.text.replace(GAP, '').trim(); }
              if (v === 'slider' || v === 'duel') { q.min ??= 0; q.max ??= 100; }
            })() }, KINDS.map(([v, t]) => h('option', { value: v, selected: v === kindOf(q) }, t))),
              h('button', { disabled: !i, onclick: move(-1) }, 'Move up'), h('button', { disabled: i === quiz.questions.length - 1, onclick: move(1) }, 'Move down'),
              h('button', { onclick: redo(() => { quiz.questions.splice(i + 1, 0, structuredClone(q)); cur++; }) }, 'Copy'),
              h('button', { disabled: quiz.questions.length === 1, onclick: redo(() => { quiz.questions.splice(i, 1); cur = Math.max(0, i - 1); }) }, 'Delete')),
            h('input', { id: 'qtext', type: 'text', value: q.text, maxLength: 200, placeholder: 'Type the question', 'aria-label': 'Question', style: 'font-weight:700;font-size:1.1875rem;min-height:3.625rem', oninput: change(t => { q.text = t.value; label.textContent = t.value || 'New question'; }) }),
            slot('image', 'Image', q.image, (n, c) => redo(() => { q.image = n; q.credit = c; q.x = q.y = null; })(), () => (q.correct.length ? q.options[q.correct[0]] : '')),
            howAnswered(q), answers(q),
            h('textarea.whybox', { value: q.why ?? '', maxLength: 300, placeholder: 'Why is that the answer? Shown after everyone has answered (optional)', 'aria-label': 'Explanation', oninput: change(t => { q.why = t.value; }) }),
            slot('audio', q.clip ? 'The sound to name' : 'Sound for this question', q.audio, n => redo(() => { q.audio = n; })()),
            videoSlot(q),
            h('input', { type: 'text', value: q.group ?? '', maxLength: 30, list: 'groups', placeholder: 'Category for the quiz board, like Sports (optional)', 'aria-label': 'Category', oninput: change(t => { q.group = t.value; }) }), h('datalist', { id: 'groups' }, [...new Set(quiz.questions.map(x => x.group).filter(Boolean))].map(g => h('option', { value: g }))),
            h('div.row', {}, h('label.check', {}, 'Seconds', h('input', { type: 'number', min: 5, max: 120, value: q.limit, style: 'width:6rem', onchange: change(t => { t.value = q.limit = Math.min(120, Math.max(5, Math.round(+t.value) || 20)); }) })),
              h('label.check', {}, h('input', { type: 'checkbox', checked: q.double, onchange: change(t => { q.double = t.checked; }) }), 'Double points')))),
        h('section.panel.stack', {}, h('h2', {}, 'Cover and music'),
          slot('image', 'Cover image', quiz.cover, n => redo(() => { quiz.cover = n; })(), () => quiz.title), slot('audio', 'Waiting room music', quiz.lobbyMusic, n => redo(() => { quiz.lobbyMusic = n; })()),
          slot('audio', 'Question music', quiz.questionMusic, n => redo(() => { quiz.questionMusic = n; })()), h('p.soft', {}, 'Leave the music empty to use the built-in tunes.'))));
  }
  draw();
}
