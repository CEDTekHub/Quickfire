'use strict';
// Makes the big screen fill any display: a laptop, a projector, a 4K TV or an LED wall. The style sheet scales everything
// with the screen. This then gives words as much room as there is, and shrinks a screen that has too much on it.
const root = document.documentElement;
// The largest value between least and most that still fits. works() tries one.
function largest(least, most, works, steps = 7) {
  if (works(most)) return most;
  let low = least, high = most;
  for (let i = 0; i < steps; i++) { const mid = (low + high) / 2; if (works(mid)) low = mid; else high = mid; }
  works(low);
  return low;
}
// The part of the screen in use. Screen setup can keep the picture away from edges that get cut off.
const tall = () => innerHeight * (1 - (root.classList.contains('edged') ? +getComputedStyle(root).getPropertyValue('--ey') : 0) / 50);
const inside = box => box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1;
// Like inside(), for centred screens. Uses layout places, so things still popping in are measured at full size.
const centred = box => { const a = box.firstElementChild, z = box.lastElementChild; return !a || (z.offsetTop + z.offsetHeight <= box.offsetTop + box.offsetHeight + 1 && a.offsetTop >= box.offsetTop && box.scrollWidth <= box.clientWidth + 1); };
// Words stay whole, unless one is too long even in small letters.
const whole = (box, size) => { box.classList.remove('split'); if (!size()) { box.classList.add('split'); size(); } };

function fitQuestion(box) {
  const text = box.querySelector('h1'), pic = box.querySelector('.pic, .spotpic img');
  if (!text) return;
  // Both the words and the picture want room. Take the biggest picture that leaves the words easy to read.
  const sizes = pic ? [66, 60, 54, 48, 42, 36, 30, 25, 20, 15, 11] : [0];
  for (const [i, size] of sizes.entries()) {
    if (pic) box.style.setProperty('--pic', `${size}vh`);
    let got; whole(box, () => { got = largest(1.1, pic ? 3.6 : 5.6, v => { text.style.fontSize = `${v}rem`; return inside(box); }); return inside(box); });
    if (got >= (text.textContent.length > 110 ? 1.7 : 2.3) || i === sizes.length - 1) return;
  }
}
// All answers share one size, so none looks more important than another.
function fitAnswers(grid) {
  const all = [...grid.querySelectorAll('.ans')];
  if (!all.length) return;
  const fits = () => all.every(a => inside(a) && [...a.querySelectorAll(':scope > span:not(.tick)')].every(t => t.scrollWidth <= t.clientWidth + 1)) && inside(grid);
  whole(grid, () => { largest(.8, 3, v => { grid.style.setProperty('--ans', `${v}rem`); return fits(); }); return fits(); });
}
// Faces in the waiting room: a few people get big ones, a hall full of people still fits.
function fitNames(grid, least) {
  const people = grid.children.length, room = grid.clientHeight, wide = grid.clientWidth, rem = parseFloat(getComputedStyle(root).fontSize);
  if (!people) return;
  let size = least;
  for (let v = 14; v >= least; v -= .2) { const across = Math.max(1, Math.floor((wide + rem * .6) / ((v + .6) * rem))); if (Math.ceil(people / across) * (v * 1.12 + .6) * rem <= room) { size = v; break; } }
  grid.style.setProperty('--face', `${size}rem`);
  grid.classList.toggle('packed', size < 6);
}
// Drawings: as many side by side as gives the biggest pictures.
function fitGallery(box) {
  const n = box.querySelectorAll('figure').length, rem = parseFloat(getComputedStyle(root).fontSize), gap = rem, under = box.querySelector('figcaption') ? rem * 3.4 : 0;
  if (!n) return;
  let best = 0, columns = 1;
  for (let c = 1; c <= n; c++) { const w = Math.min((box.clientWidth - gap * (c - 1)) / c, ((box.clientHeight - gap * (Math.ceil(n / c) - 1)) / Math.ceil(n / c) - under) * 4 / 3); if (w > best) { best = w; columns = c; } }
  box.style.gridTemplateColumns = `repeat(${columns},${Math.floor(best)}px)`;
}
// A word cloud grows until it touches the edges of its space.
function fitCloud(box) { if (box.children.length) largest(1, 13, v => { box.style.setProperty('--cloud', `${v}rem`); return inside(box) && [...box.children].every(w => w.offsetWidth <= box.clientWidth); }, 9); }
function fitBoard(b) { const all = [...b.querySelectorAll('.qhead')]; largest(.7, 2.6, v => { b.style.setProperty('--qh', `${v}rem`); return all.every(c => inside(c) && c.firstChild.scrollWidth <= c.firstChild.clientWidth); }); }
function fill() {
  if (!root.classList.contains('ingame')) { root.style.fontSize = ''; return; }
  root.style.fontSize = '';
  const { x, y, size } = typeof screenFit === 'undefined' ? { x: 0, y: 0, size: 100 } : screenFit, scale = size / 100 * (1 - Math.max(x, y) / 50);
  if (scale !== 1 && innerWidth > 720) root.style.fontSize = `${parseFloat(getComputedStyle(root).fontSize) * scale}px`;
  const pieces = () => {
    document.querySelectorAll('.lobby .names').forEach(g => { fitNames(g, 2); });
    document.querySelectorAll('.tmap').forEach(m => { const cells = [...m.children]; largest(.4, 1.5, v => { m.style.setProperty('--cell', `${v}rem`); return cells.every(inside); }); });
    document.querySelectorAll('.stage > .answers, .stage > .matchgrid, .stage > .pairs').forEach(fitAnswers);
    document.querySelectorAll('.stage > .ask').forEach(fitQuestion);
    document.querySelectorAll('.mid > h1:not(.grad)').forEach(t => { const box = t.parentElement; largest(1.6, 6.4, v => { t.style.fontSize = `${v}rem`; return centred(box); }); });
    document.querySelectorAll('.qboard').forEach(fitBoard); document.querySelectorAll('.cloud').forEach(fitCloud);
    document.querySelectorAll('.gallery').forEach(g => { if (innerWidth > 720) fitGallery(g); else g.style.gridTemplateColumns = ''; });
  };
  pieces();
  // Phones and small windows may scroll. A big screen has nobody at it to do that.
  if (innerWidth <= 720) return;
  const app = document.getElementById('app'), fits = () => app.scrollHeight <= tall() + 1 && [...app.querySelectorAll('.mid')].every(centred);
  const full = parseFloat(getComputedStyle(root).fontSize);
  for (let part = .95; !fits() && part >= .5; part -= .05) { root.style.fontSize = `${full * part}px`; pieces(); }
}
let later;
const refit = () => { cancelAnimationFrame(later); later = requestAnimationFrame(fill); };
addEventListener('resize', refit);
document.addEventListener('load', e => { if (e.target.tagName === 'IMG') refit(); }, true); // a picture has a size once it is here
document.fonts?.ready.then(refit);
