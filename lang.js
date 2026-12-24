'use strict';
// Translation on the phone. It stays off until the player picks a language. Menus come from phrases.js, or from the host's
// computer for languages added there. Questions and instructions are translated, never the choices.
const custom = (() => { try { return JSON.parse(localStorage.getItem('menus')); } catch { return null; } })(); // the added language in use
const PLACE = { es: n => `${n}.º`, fr: n => (n === '1' ? '1er' : `${n}e`), zh: n => `第 ${n} 名`, fil: n => `Ika-${n}`, ja: n => `${n}位` };
let lang = '', speechLang = '';
// Switches every word on the phone. '' is the game as it was written.
function useLang(id) {
  lang = Object.hasOwn(LANGUAGES, id) || (id && custom?.id === id) ? id : '';
  const column = Object.keys(LANGUAGES).indexOf(lang), root = document.documentElement;
  root.lang = !lang || lang.startsWith('x-') ? 'en' : lang === 'zh' ? 'zh-Hant' : lang; root.dir = RTL.test(lang) ? 'rtl' : 'ltr';
  speechLang = lang && !lang.startsWith('x-') ? root.lang : '';
  say = !lang || lang === 'en' ? s => s : translator(PHRASES.map(r => [r[0], column > 0 ? r[column] : custom?.words?.[r[0]]]), PLACE[lang] ?? (n => `${n}.`)).translate;
}
// Chinese is never a saved setting: it shows only while the player has the 中 button pressed. Clear what older versions kept.
if (localStorage.getItem('lang') === 'zh') { localStorage.removeItem('lang'); localStorage.removeItem('wording'); localStorage.removeItem('practice-lang'); }
useLang(localStorage.getItem('lang') ?? '');

/* ---------- Questions and answers ---------- */
// translated, both or written. In Chinese the English stays underneath, as the choices are in English.
let wording = localStorage.getItem('wording') || (lang === 'zh' ? 'both' : 'translated');
plain = s => (wording === 'written' ? s : known[s] ?? s);
beside = s => (wording === 'both' && plain(s) !== s ? s : null);
tongue = () => (wording !== 'written' && Object.keys(known).length ? speechLang : '');
// Practice marks answers on the phone, so a typed answer may be in either language there too.
const inOriginal = (q, choice) => (q.type === 'type' ? q.options.find(o => known[o] && simplify(known[o]) === simplify(choice)) ?? choice : choice);
if (custom && lang === custom.id) api('/api/menus', { lang }).then(m => localStorage.setItem('menus', JSON.stringify(m))).catch(() => {}); // for next time

/* ---------- The English | 中文 tab ---------- */
const langTabs = small => h(`div.langtabs${small ? '.small' : ''}`, { role: 'group', 'aria-label': 'Language' }, [['', small ? 'EN' : 'English'], ['zh', small ? '中' : '繁體中文']].map(([id, name]) => h('button', { type: 'button', 'aria-label': id ? '繁體中文' : 'English', 'aria-pressed': String(lang === id || (!id && lang === 'en')), onclick: attempt(async () => {
  peek(id);
  if (practising) return practice.again?.();
  if (!state) return page?.();
  // The clock carries on from now, not from when the question arrived.
  const now = performance.now(); if (state.remaining) state.remaining = Math.max(0, state.remaining - (now - arrived)); arrived = now;
  shown = null; render(); told = me.token;
  await api('/api/lang', { pin: me.pin, token: me.token, lang: id });
}) }, raw(name))));
// Help for now, not a setting: every new question starts in English again. Only the language list on the first page is kept.
const usual = () => localStorage.getItem('lang') ?? '';
let page = null, arrived = 0; // page: draws the screen before a game again
function peek(id) { useLang(id); if (!localStorage.getItem('wording')) wording = id === 'zh' ? 'both' : 'translated'; learn(practising ? practice.words?.() : state && wordsNow(state.question)); }
const wordsNow = q => (lang === 'zh' ? q?.zh ?? q?.words : lang ? q?.words : null);
/* ---------- Choosing ---------- */
let added = []; // languages the host has added
const addedReady = api('/api/languages').then(l => { added = l; }).catch(() => {});
const pickLanguage = attempt(async id => {
  if (id && !Object.hasOwn(LANGUAGES, id)) localStorage.setItem('menus', JSON.stringify(await api('/api/menus', { lang: id })));
  localStorage.setItem('lang', id);
  location.reload();
});
// just: only offer these languages, as in the waiting room of a translated quiz.
function languagePicker(just) {
  const box = h('select.langs', { 'aria-label': 'Language', onchange: e => pickLanguage(e.target.value) });
  const fill = () => {
    const offered = just ?? (typeof state === 'undefined' ? null : state)?.langs ?? [], all = new Map(just ? [] : Object.entries(LANGUAGES).filter(([k]) => k !== 'zh' && (k !== 'en' || lang === 'en' || offered.some(l => l.id === 'en'))));
    for (const l of [...(just ? [] : added), ...offered]) if (l.id !== 'zh' && !all.has(l.id)) all.set(l.id, l.name);
    if (lang && !all.has(lang)) all.set(lang, LANGUAGES[lang] ?? custom.name);
    box.replaceChildren(h('option', { value: '', selected: !lang }, raw(say('No translation') === 'No translation' ? 'No translation' : `${say('No translation')} (No translation)`)), ...[...all].map(([k, t]) => h('option', { value: k, selected: k === lang }, raw(t))));
  };
  fill(); addedReady.then(fill);
  return h('label.check', { style: 'justify-content:center' }, '🌐', box);
}
// Chinese has its own button at the top, so only other languages are listed here.
const translationInvite = langs => langs?.some(l => l.id !== 'zh') && h('div.panel.card.stack.invite', {}, h('p', {}, 'This quiz comes in other languages. Pick yours if you like.'), languagePicker(langs), wordingPicker());
const wordingPicker = () => lang && h('label.check', {}, 'Questions', h('select', { style: 'width:auto', onchange: e => { wording = e.target.value; localStorage.setItem('wording', wording); if (state && !practising) { shown = null; render(); } } }, [['translated', 'Translated'], ['both', 'Show both'], ['written', 'As written']].map(([v, t]) => h('option', { value: v, selected: v === wording }, t))));
