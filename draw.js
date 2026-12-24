'use strict';
// Drawing on the phone, and showing drawings everywhere. The board is 400 wide and 300 high on every screen.
const INKS = ['#1b1235', '#e0245e', '#ff8a1f', '#ffd21f', '#1fb36b', '#2f7bff', '#8f4dff', '#ffffff'], INK_NAMES = ['Black', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'White'], MAX_INK = 2000;
const svgEl = (tag, at) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
const strokeEl = l => svgEl('polyline', { points: l.p.length === 2 ? `${l.p.join(' ')} ${l.p[0] + .1} ${l.p[1]}` : l.p.join(' '), fill: 'none', stroke: INKS[l.c], 'stroke-width': l.w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
function sketch(lines, label = 'Drawing') {
  const s = svgEl('svg', { viewBox: '0 0 400 300', role: 'img', 'aria-label': say(label), class: 'sketch' });
  s.append(...lines.map(strokeEl));
  return s;
}
// lines is changed in place, so a half-made drawing survives a redraw of the screen.
function drawingPad(lines, send) {
  let ink = 0, width = 8, line = null, el = null;
  const board = sketch([], 'Drawing board'), used = () => lines.reduce((n, l) => n + l.p.length / 2, 0);
  board.classList.add('pad'); board.append(...lines.map(strokeEl));
  const at = e => { const b = board.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * 400), Math.round((e.clientY - b.top) / b.height * 300)].map((v, i) => Math.min(i ? 300 : 400, Math.max(0, v))); };
  const done = h('button.hot', { type: 'button', onclick: () => send(lines) }, 'Send my drawing'), undo = h('button', { type: 'button', onclick: () => { lines.pop(); board.lastChild?.remove(); ready(); } }, 'Undo'), clear = h('button', { type: 'button', onclick: () => { lines.length = 0; board.replaceChildren(); ready(); } }, 'Clear');
  const ready = () => { done.disabled = undo.disabled = clear.disabled = !lines.length; };
  const stop = () => { line = null; };
  board.onpointerdown = e => {
    e.preventDefault();
    if (done.matches('.sent')) return;
    if (used() >= MAX_INK || lines.length >= 300) return toast('The board is full. Undo something first.');
    board.setPointerCapture?.(e.pointerId); line = { c: ink, w: width, p: at(e) }; lines.push(line); el = strokeEl(line); board.append(el); ready();
  };
  board.onpointermove = e => {
    if (!line) return;
    for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const [x, y] = at(m), n = line.p.length;
      if (Math.hypot(x - line.p[n - 2], y - line.p[n - 1]) < 4 || used() >= MAX_INK) continue;
      line.p.push(x, y);
    }
    el.setAttribute('points', line.p.length === 2 ? `${line.p.join(' ')} ${line.p[0] + .1} ${line.p[1]}` : line.p.join(' '));
  };
  board.onpointerup = board.onpointercancel = stop;
  const pick = (list, name) => { const box = h('div.tools', { role: 'group', 'aria-label': name }, list.map(([label, style, set], i) => h('button', { type: 'button', 'aria-label': label, 'aria-pressed': String(!!set(true)), style, onclick: e => { set(); [...box.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, h('i')))); return box; };
  const colours = pick(INKS.map((c, i) => [INK_NAMES[i], `--ink:${c}`, ask => (ask ? ink === i : (ink = i))]), 'Colours');
  const sizes = pick([[3, 'Thin'], [8, 'Medium'], [18, 'Thick']].map(([w, n]) => [n, `--size:${w + 4}px`, ask => (ask ? width === w : (width = w))]), 'Pen size');
  sizes.classList.add('sizes');
  ready();
  return h('div.stack.drawbox', {}, board, colours, h('div.row', {}, sizes, undo, clear), done);
}
