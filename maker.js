'use strict';
// The AI question maker. It drafts a quiz, and the host checks every answer in the editor before saving.
const aiMaker = attempt(async () => {
  let { ready } = await api('/api/ai'), lesson = '';
  const topic = h('input', { id: 'topic', type: 'text', maxLength: 500, placeholder: 'Topic, like "the water cycle for 10 year olds"', 'aria-label': 'Topic' });
  const paste = h('textarea', { id: 'lesson', placeholder: 'Or paste a lesson here', 'aria-label': 'Lesson text' });
  const count = h('input', { type: 'number', min: 3, max: 30, value: 10, style: 'width:5.625rem' }), level = h('select', { style: 'width:auto' }, [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']].map(([v, t]) => h('option', { value: v, selected: v === 'medium' }, t)));
  const note = h('p.soft', { role: 'status' }, ''), foot = h('div.stack');
  const want = () => ({ topic: topic.value, lesson: paste.value, count: +count.value, level: level.value });
  const file = filePicker('.docx,.doc,.pdf,.pptx,.odt,.rtf,.txt,.md,image/*', attempt(async f => { note.textContent = 'Reading the lesson…'; try { paste.value = (await sendFile('/api/lesson', f)).text; note.textContent = `${f.name} added. You can trim it below.`; } catch (e) { note.textContent = ''; throw e; } }));
  const go = h('button.hot', { id: 'draft', onclick: attempt(async () => {
    go.disabled = true; note.textContent = 'Writing questions… this usually takes under a minute.';
    try { const r = await api('/api/ai/draft', want()); d.close(); edit(null, r.questions, r.title); toast(`${r.questions.length} questions drafted. Check every answer before you play.`); }
    catch (e) { note.textContent = ''; throw e; } finally { go.disabled = false; }
  }) }, 'Write the questions');
  const copy = h('button', { onclick: attempt(async () => { const { prompt } = await api('/api/ai/prompt', want()); await navigator.clipboard.writeText(prompt); toast('Copied. Paste it into any AI chat, then paste the reply into "Upload questions".'); }) }, 'Copy a prompt for any AI chat');
  const drawFoot = () => {
    const key = h('input', { id: 'aikey', type: 'password', autocomplete: 'off', placeholder: 'Paste your Anthropic API key', 'aria-label': 'Anthropic API key' });
    foot.replaceChildren(...(ready ? [h('div.row', {}, go, copy, h('button', { onclick: attempt(async () => { if (confirm('Remove the AI key from this computer?')) { ready = (await api('/api/ai/key', { key: '' })).ready; drawFoot(); } }) }, 'Remove key')), h('p.credit', {}, 'Your topic and lesson are sent to Anthropic, and your account is charged for each quiz. Leave out names and private details.')]
      : [h('h3', {}, 'Free: use any AI chat'), h('div.row', {}, copy), h('h3', {}, 'One click: add your own AI key'), h('form.row', { onsubmit: attempt(async e => { e.preventDefault(); ready = (await api('/api/ai/key', { key: key.value })).ready; drawFoot(); }) }, h('div.grow', {}, key), h('button', {}, 'Save key')), h('p.credit', {}, 'Keys come from platform.claude.com and are paid for separately. The key stays on this computer.')]));
  };
  const d = popup('Make a quiz with AI', topic, h('div.row', {}, file, h('button', { onclick: () => file.click() }, 'Add a lesson file'), h('label.check', {}, 'Questions', count), h('label.check', {}, 'Difficulty', level)), note, paste, foot);
  drawFoot(); topic.focus();
});
