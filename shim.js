'use strict';
// The online edition has no server: the game's engine (server.js and its parts) runs inside the teacher's own browser tab.
// This file gives the engine small stand-ins for the parts of Node it uses. Files are kept in this browser (IndexedDB).
const QFNODE = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  class Buffer extends Uint8Array {
    static from(v, kind) {
      if (typeof v === 'string') {
        if (kind === 'base64') { const s = atob(v.replace(/[^A-Za-z0-9+/_-]/g, '').replace(/-/g, '+').replace(/_/g, '/')), b = new Buffer(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
        if (kind === 'latin1') { const b = new Buffer(v.length); for (let i = 0; i < v.length; i++) b[i] = v.charCodeAt(i); return b; }
        v = enc.encode(v);
      }
      if (v instanceof ArrayBuffer) v = new Uint8Array(v);
      const b = new Buffer(v.length); b.set(v); return b;
    }
    static alloc(n) { return new Buffer(n); }
    static concat(list) { const b = new Buffer(list.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of list) { b.set(x, at); at += x.length; } return b; }
    static isBuffer(x) { return x instanceof Buffer; }
    static byteLength(s) { return enc.encode(s).length; }
    static get [Symbol.species]() { return Buffer; }
    readUInt16LE(i) { return this[i] | (this[i + 1] << 8); }
    readUInt32LE(i) { return (this[i] | (this[i + 1] << 8) | (this[i + 2] << 16) | (this[i + 3] << 24)) >>> 0; }
    equals(o) { return this.length === o.length && this.every((x, i) => x === o[i]); }
    toString(kind = 'utf8', from = 0, to = this.length) {
      const b = this.subarray(from, to);
      if (kind === 'utf16le') return new TextDecoder('utf-16le').decode(b);
      if (kind === 'hex') return Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
      if (kind === 'latin1' || kind === 'base64') { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return kind === 'base64' ? btoa(s) : s; }
      return dec.decode(b);
    }
  }
  /* ---------- Files ---------- */
  const files = new Map(), missing = p => Object.assign(new Error(`No such file: ${p}`), { code: 'ENOENT' });
  let db;
  const keep = p => { if (!db || p.endsWith('.tmp') || !p.startsWith('/data/')) return; const s = db.transaction('files', 'readwrite').objectStore('files'); if (files.has(p)) s.put(files.get(p), p); else s.delete(p); };
  const openFiles = () => new Promise(done => {
    let ask; try { ask = indexedDB.open('quickfire', 1); } catch { return done(false); }
    ask.onupgradeneeded = () => ask.result.createObjectStore('files'); ask.onerror = ask.onblocked = () => done(false); // a private window: everything works, but nothing is kept
    ask.onsuccess = () => { db = ask.result; const c = db.transaction('files').objectStore('files').openCursor(); c.onerror = () => done(false); c.onsuccess = () => { const r = c.result; if (!r) return done(true); files.set(r.key, r.value); r.continue(); }; };
  });
  const pipeOf = chunks => ({ pipe(res) { for (const c of chunks) res.write(c); res.end(); return res; } });
  const fs = {
    existsSync: p => files.has(p),
    readFileSync(p, o) { if (!files.has(p)) throw missing(p); const v = files.get(p), text = o === 'utf8' || o?.encoding === 'utf8'; return text ? (typeof v === 'string' ? v : dec.decode(v)) : Buffer.from(v); },
    writeFileSync(p, v) { if (p.endsWith('brand.json.tmp')) try { localStorage.setItem('qf-brand', String(v)); } catch { /* private window */ } files.set(p, typeof v === 'string' ? v : new Uint8Array(v)); keep(p); },
    renameSync(a, b) { if (!files.has(a)) throw missing(a); files.set(b, files.get(a)); files.delete(a); keep(a); keep(b); },
    copyFileSync(a, b) { if (!files.has(a)) throw missing(a); files.set(b, files.get(a)); keep(b); },
    rmSync(p) { if (files.delete(p)) keep(p); }, mkdirSync() {}, mkdtempSync: p => `${p}x`, realpathSync: p => p,
    statSync: p => ({ size: fs.readFileSync(p).length }),
    createReadStream: (p, o) => { const b = fs.readFileSync(p); return pipeOf([o ? b.subarray(o.start, o.end + 1) : b]); },
  };
  const path = { join: (...parts) => { const out = []; for (const x of parts.join('/').split('/')) if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); return `/${out.join('/')}`; }, basename: p => p.split('/').pop(), extname: p => /\.[^./]*$/.exec(p)?.[0] ?? '', dirname: p => p.replace(/\/[^/]*$/, '') || '/' };
  /* ---------- Secrets and checksums ---------- */
  const K = [], H0 = []; { const frac = x => ((x - Math.floor(x)) * 2 ** 32) | 0; for (let n = 2; K.length < 64; n++) { let prime = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { prime = false; break; } if (prime) { if (H0.length < 8) H0.push(frac(n ** .5)); K.push(frac(n ** (1 / 3))); } } }
  function sha256(data) {
    const H = [...H0], n = data.length, b = new Uint8Array(((n + 8 >> 6) + 1) * 64), v = new DataView(b.buffer), w = new Int32Array(64), r = (x, k) => (x >>> k) | (x << (32 - k));
    b.set(data); b[n] = 128; v.setUint32(b.length - 8, Math.floor(n / 2 ** 29)); v.setUint32(b.length - 4, (n * 8) >>> 0);
    for (let at = 0; at < b.length; at += 64) {
      for (let i = 0; i < 64; i++) w[i] = i < 16 ? v.getInt32(at + i * 4) : (w[i - 16] + (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
      let [a, x, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) { const t = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, u = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & x) ^ (a & c) ^ (x & c))) | 0; h = g; g = f; f = e; e = (d + t) | 0; d = c; c = x; x = a; a = (t + u) | 0; }
      [a, x, c, d, e, f, g, h].forEach((q, i) => { H[i] = (H[i] + q) | 0; });
    }
    const out = new Buffer(32), o = new DataView(out.buffer); H.forEach((q, i) => o.setInt32(i * 4, q)); return out;
  }
  const randomBytes = n => crypto.getRandomValues(new Buffer(n));
  const nodeCrypto = {
    randomBytes,
    randomUUID: () => { const b = randomBytes(16); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; return b.toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'); },
    randomInt: (a, b) => { if (b === undefined) { b = a; a = 0; } const span = b - a, top = Math.floor(2 ** 32 / span) * span; let x; do x = crypto.getRandomValues(new Uint32Array(1))[0]; while (x >= top); return a + x % span; },
    createHash: () => { const parts = []; return { update(x) { parts.push(typeof x === 'string' ? enc.encode(x) : x); return this; }, digest(kind) { const d = sha256(Buffer.concat(parts)); return kind ? d.toString(kind) : d; } }; },
    timingSafeEqual: (a, b) => a.equals(b),
  };
  /* ---------- Unpacking Excel and Word files ---------- */
  function inflateRawSync(src, { maxOutputLength = 2e8 } = {}) {
    let out = new Uint8Array(Math.max(1024, src.length * 4)), n = 0, at = 0, hold = 0, have = 0;
    const bits = k => { while (have < k) { if (at >= src.length) throw new Error('Bad zip'); hold |= src[at++] << have; have += 8; } const v = hold & ((1 << k) - 1); hold >>>= k; have -= k; return v; };
    const put = c => { if (n >= maxOutputLength) throw new Error('Too large'); if (n === out.length) { const o = new Uint8Array(n * 2); o.set(out); out = o; } out[n++] = c; };
    const table = lens => { const count = new Uint16Array(16), first = new Uint16Array(17), syms = []; for (const l of lens) count[l]++; count[0] = 0; for (let i = 1; i <= 16; i++) first[i] = first[i - 1] + count[i - 1]; const pos = first.slice(); lens.forEach((l, i) => { if (l) syms[pos[l]++] = i; }); return { count, syms }; };
    const read = t => { let code = 0, first = 0, index = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.count[l]; if (code - c < first) return t.syms[index + code - first]; index += c; first = (first + c) << 1; code <<= 1; } throw new Error('Bad zip'); };
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    for (let last = 0; !last;) {
      last = bits(1); const kind = bits(2);
      if (kind === 0) { hold = have = 0; const len = src[at] | src[at + 1] << 8; at += 4; for (let i = 0; i < len; i++) put(src[at++]); continue; }
      if (kind === 3) throw new Error('Bad zip');
      let L, D;
      if (kind === 1) { L = table(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))); D = table(Array(30).fill(5)); }
      else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = Array(19).fill(0); for (let i = 0; i < hc; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3); const T = table(cl), lens = []; while (lens.length < hl + hd) { const s = read(T); if (s < 16) lens.push(s); else { const v = s === 16 ? lens.at(-1) : 0; for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k--;) lens.push(v); } } L = table(lens.slice(0, hl)); D = table(lens.slice(hl)); }
      for (;;) { const s = read(L); if (s < 256) put(s); else if (s === 256) break; else { const len = LB[s - 257] + bits(LX[s - 257]), d = read(D), back = DB[d] + bits(DX[d]); if (back > n) throw new Error('Bad zip'); for (let i = 0; i < len; i++) put(out[n - back]); } }
    }
    return Buffer.from(out.subarray(0, n));
  }
  /* ---------- The rest ---------- */
  const servers = [], timer = make => (fn, ms, ...a) => { const id = make(fn, ms, ...a); return { valueOf: () => id, unref() { return this; }, ref() { return this; } }; };
  const http = { createServer(fn) { servers.push(fn); const me = { on: () => me, listen: () => me, address: () => ({ port: 0 }) }; return me; }, get() { throw new Error('Not online'); } };
  const cannot = (...a) => { const cb = a.at(-1), e = Object.assign(new Error('Not in a browser'), { code: 'ENOENT' }); if (typeof cb === 'function') setTimeout(() => cb(e)); else throw e; };
  const process1 = { env: {}, platform: 'web', execPath: '', on() {}, exit() {}, stdin: { resume: () => ({ on() {} }) } };
  const parts = { http, https: http, fs, path, os: { networkInterfaces: () => ({}), tmpdir: () => '/tmp' }, crypto: nodeCrypto, zlib: { inflateRawSync }, child_process: { execFile: cannot, spawn: cannot }, stream: { Readable: { from: pipeOf } } };
  return { Buffer, files, fs, openFiles, parts, servers, process: process1, setTimeout: timer((...a) => window.setTimeout(...a)), setInterval: timer((...a) => window.setInterval(...a)) };
})();
