'use strict';
// Marking answers. Shared by the game on the computer and practice mode on the phone, so both always agree.
// Typed answers ignore case, accents, punctuation and extra spaces.
function simplify(s) {
  const t = String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
  return t.replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim() || t;
}
// How good an answer is, from 0 (wrong) to 1 (perfect).
function grade(q, choice, order) {
  if (q.type === 'quiz') return q.correct.includes(choice) ? 1 : 0;
  if (q.type === 'type') return q.options.some(o => simplify(o) === simplify(choice)) ? 1 : 0;
  if (q.type === 'puzzle') return choice.every((c, i) => q.options[order[c]] === q.options[i]) ? 1 : 0;
  if (q.type === 'match') return choice.every((c, i) => q.pairs[order[c]] === q.pairs[i]) ? 1 : 0;
  if (q.type === 'spot') return Math.hypot(choice[0] - q.x, (choice[1] - q.y) * q.ratio) <= q.r ? 1 : 0; // ratio makes the target round on any picture
  if (q.type === 'slider') {
    const miss = Math.abs(choice - q.answer) / ((q.max - q.min) * 0.1); // within a tenth of the range counts
    return miss > 1 + 1e-9 ? 0 : 1 - Math.min(1, miss) / 2;
  }
  return 0;
}
if (typeof module !== 'undefined') module.exports = { simplify, grade };
