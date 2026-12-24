'use strict';
// The host's side of translations: adding languages to a quiz, checking the words, and the switch in the waiting room.
// On the big screen the question stays as it was written, with a second language under it when the host picks one.

const COMMON = 'ar bn bg my km ca hr cs da nl en et fil fi fr ka de el gu ha he hi hu is ig id ga it ja jv kn kk ko lo lv lt ms ml mr mn ne no fa pl pt pa ro ru sm sr zh-Hans si sk sl so es sw sv ta te th to zh tr uk ur uz vi cy yo zu ceb ilo'.split(' ');
const nameIn = (id, where) => { try { const n = new Intl.DisplayNames([where], { type: 'language', fallback: 'none' }).of(id === 'zh' ? 'zh-Hant' : id); return n && n[0].toLocaleUpperCase(where) + n.slice(1); } catch { return null; } };
const tongueList = COMMON.map(id => { const english = nameIn(id, 'en') ?? { ceb: 'Cebuano', ilo: 'Ilocano' }[id]; return english && { lang: id, english, name: nameIn(id, id) ?? english }; }).filter(Boolean).sort((a, b) => a.english.localeCompare(b.english));
// Anything the host types works, even if it isn't on the list.
function findTongue(typed) {
  const t = typed.trim(), same = s => s.toLowerCase() === t.toLowerCase(), found = tongueList.find(l => same(l.english) || same(l.name) || same(`${l.english} (${l.name})`));
  if (found || !t) return found;
  const slug = t.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || [...t].map(c => c.codePointAt(0).toString(16)).join('');
  return { lang: `x-${slug.slice(0, 40)}`, english: t, name: t };
}

// from: { id } for a saved quiz, or { pin } for the game that is open.
const translateMenu = attempt(async from => {
  let { ready, list } = await api('/api/translate', from), stop = false;
  const box = h('div.stack'), d = popup('Translate this quiz', box), closed = d.onclose;
  d.onclose = () => { stop = true; closed(); };
  const ask = (what, l, more) => api(`/api/translate/${what}`, { ...from, lang: l.lang, english: l.english, name: l.name, ...more });
  const asTongue = l => ({ lang: l.id, english: l.english, name: l.name });
  const bar = (label, done, of) => h('div', {}, h('div.row', {}, h('span.grow', {}, label), h('strong', {}, `${done} of ${of}`)), h('div.meter', {}, h('i', { style: `width:${done / of * 100}%` })));
  const bars = l => { const p = list.find(x => x.id === l.lang); return h('div.stack', {}, p ? [bar('Questions and answers', p.done, p.of), p.menus && bar('Buttons and instructions', p.menus.done, p.menus.of)] : h('p.soft', {}, 'Nothing translated yet.')); };
  const finished = l => { const p = list.find(x => x.id === l.lang); return !!p && p.done === p.of && (!p.menus || p.menus.done === p.menus.of); };

  const start = () => {
    const pick = h('input', { id: 'newlang', type: 'text', maxLength: 60, list: 'tongues', autocomplete: 'off', placeholder: 'Any language, like Korean or Cebuano', 'aria-label': 'Language to add' });
    box.replaceChildren(h('p.soft', {}, 'Nothing changes for players by itself. Turn on Translations in the waiting room, and each player can pick a language on their phone. The quiz itself stays as you wrote it.'),
      ...list.map(l => h('div.langrow', { 'data-lang': l.id }, h('strong.grow', {}, l.name === l.english ? l.name : `${l.name} (${l.english})`), h('span.pill', {}, finished(asTongue(l)) ? 'Ready' : `${l.done + (l.menus?.done ?? 0)} of ${l.of + (l.menus?.of ?? 0)}`),
        !finished(asTongue(l)) && h('button.hot', { onclick: () => work(asTongue(l)) }, 'Finish'), h('button', { onclick: () => check(asTongue(l)) }, 'Check the words'),
        h('button', { 'aria-label': `Remove ${l.english}`, onclick: attempt(async () => { if (confirm(`Remove the ${l.english} translation of this quiz?`)) { ({ list } = await ask('delete', asTongue(l))); start(); } }) }, 'Remove'))),
      h('form.row', { onsubmit: e => { e.preventDefault(); const l = findTongue(pick.value); if (l) work(l); else pick.focus(); } }, h('div.grow', {}, pick, h('datalist', { id: 'tongues' }, tongueList.filter(t => !list.some(l => l.id === t.lang)).map(t => h('option', { value: t.english }, t.name)))), h('button', { className: list.length ? '' : 'hot' }, 'Add language')));
  };

  const work = l => {
    stop = false;
    const note = h('p.soft', { role: 'status' }, ''), state = h('div', {}, bars(l)), update = r => { ({ list } = r); state.replaceChildren(bars(l)); if (finished(l)) { toast(`${l.english} is ready.`); check(l); } };
    const reply = h('textarea', { id: 'reply', placeholder: 'Paste the whole reply here', 'aria-label': "The AI's reply" });
    const copy = h('button', { id: 'copyprompt', onclick: attempt(async () => { const r = await ask('prompt', l); await navigator.clipboard.writeText(r.prompt); note.textContent = r.left > r.count ? `Copied the next ${r.count} of ${r.left} texts. Long lists go in parts.` : `Copied ${r.count} ${r.count === 1 ? 'text' : 'texts'}.`; }) }, 'Copy the prompt');
    const add = h('button', { id: 'addreply', onclick: attempt(async () => { const r = await ask('reply', l, { reply: reply.value }); reply.value = ''; note.textContent = `${r.kept} added.${r.left ? ` ${r.left} to go: copy the next prompt.` : ''}`; update(r); }) }, 'Add the reply');
    const free = h('div.stack', {}, h('ol.steps', {}, h('li', {}, copy), h('li', {}, 'Paste it into any AI chat and send it.'), h('li', {}, h('div.stack', {}, 'Copy the answer and paste it here.', reply, add))));
    const go = h('button.hot', { id: 'auto', onclick: attempt(async () => {
      go.disabled = true; stop = false; note.textContent = 'Translating… you can leave this open and watch.';
      try {
        for (;;) {
          const r = await ask('auto', l);
          update(r);
          if (!r.left || stop) return;
          if (!r.kept) { note.textContent = `${r.left} texts couldn't be translated. Type them yourself under "Check the words".`; return; }
        }
      } catch (e) { note.textContent = ''; throw e; } finally { go.disabled = false; }
    }) }, 'Translate now');
    const key = h('input', { type: 'password', autocomplete: 'off', placeholder: 'Paste your Anthropic API key', 'aria-label': 'Anthropic API key' });
    box.replaceChildren(h('h3', {}, l.name === l.english ? l.name : `${l.name} (${l.english})`), state, note,
      ...(ready ? [go, h('p.credit', {}, 'The questions are sent to Anthropic, and your account is charged.'), h('details', {}, h('summary', {}, 'Or use any AI chat for free'), free)]
        : [h('h3', {}, 'Free: use any AI chat'), free, !webbed && h('details', {}, h('summary', {}, 'One click: add your own AI key'), h('form.row', { onsubmit: attempt(async e => { e.preventDefault(); ({ ready } = await api('/api/ai/key', { key: key.value })); work(l); }) }, h('div.grow', {}, key), h('button', {}, 'Save key')), h('p.credit', {}, 'Keys come from platform.claude.com and are paid for separately. The key stays on this computer.'))]),
      h('div.row', {}, h('button', { onclick: () => { stop = true; start(); } }, 'Back'), h('button', { onclick: () => { stop = true; check(l); } }, 'Type it yourself')));
  };

  const check = attempt(async l => {
    const rows = await ask('words', l);
    box.replaceChildren(h('h3', {}, l.name === l.english ? l.name : `${l.name} (${l.english})`), h('p.soft', {}, 'AI translations can be wrong. Ask someone who speaks the language to look through these. Each change is saved when you leave the box, and an empty box shows the original.'),
      h('div.wordtable', {}, rows.map(r => h('label', {}, h('span.soft', {}, r.from), h('input', { type: 'text', dir: 'auto', maxLength: 600, value: r.to, onchange: attempt(async e => { ({ list } = await ask('edit', l, { from: r.from, to: e.target.value })); }) })))),
      h('div.row', {}, h('button.hot', { onclick: start }, 'Done'), !finished(l) && h('button', { onclick: () => work(l) }, 'Translate the rest')));
  });
  start();
});

// In the waiting room, once Translations is switched on.
function translationRow(s) {
  const add = h('button', { onclick: () => translateMenu({ pin: s.pin }) }, s.langs.length ? 'Languages' : 'Add a language');
  if (!s.langs.length) return h('div.langrow', { id: 'langs' }, h('span.grow', {}, 'This quiz has no translations yet.'), add);
  return h('div.langrow', { id: 'langs' }, h('span.grow', {}, `Players can pick: ${s.langs.map(l => l.name).join(', ')}`),
    s.langs.some(l => l.id !== 'zh') && h('label.check', {}, 'Second language on this screen', h('select', { id: 'screen', style: 'width:auto', onchange: attempt(e => send('settings', { settings: { screen: e.target.value } })) }, [['', 'None'], ...s.langs.map(l => [l.id, l.name])].map(([v, t]) => h('option', { value: v, selected: v === s.settings.screen }, t)))), add);
}
