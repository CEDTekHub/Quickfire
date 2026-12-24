'use strict';
// Online edition. Pages still talk to "/api/…" as if there were a server. Here those calls are answered by the engine in this tab
// (the teacher's page), or sent straight to the teacher's tab over a private data channel (phones). PeerJS only introduces the two.
const QFWEB = (() => {
  const HOST = !!document.documentElement.classList.contains('screen'), realFetch = window.fetch.bind(window), RealES = window.EventSource;
  const OURS = /^\/(api\/|brand\.js$|h\/)/, here = new URL('.', location.href), roomOf = pin => `cedtek-quickfire-${pin}`;
  const chip = text => { let e = document.getElementById('netchip'); if (!text) return e?.remove(); if (!e) { e = document.createElement('p'); e.id = 'netchip'; e.setAttribute('role', 'status'); document.body.append(e); } if (e.textContent !== text) e.textContent = text; };
  const bad = (error, status = 503) => new Response(JSON.stringify({ error }), { status, headers: { 'Content-Type': 'application/json' } });
  const bytesOf = async body => (body == null ? null : typeof body === 'string' ? body : new Uint8Array(await new Response(body).arrayBuffer()));

  /* ---------- Teacher's tab: run the engine ---------- */
  // Hands one request to the engine. far: it came from a phone, never from this tab.
  function engine({ method = 'GET', path, headers = {}, body }, far, onChunk) {
    const { Buffer, servers } = QFNODE, chunks = []; let status = 200, head = {}, finish;
    const done = new Promise(ok => { finish = ok; }), lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])), closers = [];
    const req = { method, url: path, headers: { ...lower, host: far ? 'online' : 'localhost' }, socket: { remoteAddress: far ? '10.0.0.1' : '127.0.0.1' }, destroy() {}, on(ev, fn) { if (ev === 'data' && body?.length) queueMicrotask(() => fn(Buffer.from(body))); if (ev === 'end') queueMicrotask(fn); return req; } };
    const res = {
      headersSent: false, over: false, setHeader(k, v) { head[k] = v; }, writeHead(s, more) { status = s; Object.assign(head, more); res.headersSent = true; return res; },
      write(x) { if (res.over) return; if (onChunk) onChunk(x); else chunks.push(typeof x === 'string' ? Buffer.from(x) : x); }, end(x) { if (res.over) return; if (x) res.write(x); res.over = true; onChunk?.(null); finish({ status, head, body: Buffer.concat(chunks) }); },
      on(ev, fn) { if (ev === 'close') closers.push(fn); return res; }, close() { res.over = true; closers.splice(0).forEach(fn => fn()); },
    };
    servers[far ? 1 : 0](req, res);
    return { done, res };
  }
  const eventLines = (chunk, give) => { for (const line of String(chunk).split('\n')) if (line.startsWith('data: ')) give(line.slice(6)); };
  let ready;
  if (HOST) ready = (async () => {
    // One teacher's tab at a time, so two tabs never write over each other.
    if (navigator.locks && !await new Promise(ok => navigator.locks.request('quickfire-host', { ifAvailable: true }, lock => { ok(!!lock); return lock && new Promise(() => {}); }))) { document.body.innerHTML = '<main class="mid" style="min-height:100vh"><h1>Quickfire is already open</h1><p>It is running in another tab of this browser. Go back to that tab, or close it and try again.</p><button onclick="location.reload()">Try again</button></main>'; return new Promise(() => {}); }
    const { process, fs, files } = QFNODE;
    const kept = await QFNODE.openFiles(); navigator.storage?.persist?.().catch(() => {});
    files.set('/seed/quizzes.json', JSON.stringify(await (await realFetch('quizzes.json')).json()));
    Object.assign(process.env, { DATA_DIR: '/data', IN_APP: '1', WEB_BASE: (here.host + here.pathname).replace(/\/+$/, ''), WEB_SCHEME: here.protocol.slice(0, -1) });
    QFENGINE();
    if (!kept) setTimeout(() => window.toast?.('This browser is not keeping files. New quizzes and reports are gone when you close it.'), 1500);
  })();
  // Quizzes that came with Quickfire keep their pictures on the website, so a backup collects them first.
  async function gatherMedia() { const { fs } = QFNODE, all = JSON.parse(fs.readFileSync('/data/quizzes.json', 'utf8')), names = new Set(JSON.stringify(all).match(/[a-f0-9]{24}\.\w+/g)); await Promise.all([...names].filter(n => !fs.existsSync(`/data/media/${n}`)).map(async n => { const r = await realFetch(`media/${n}`); if (r.ok) QFNODE.files.set(`/data/media/${n}`, new Uint8Array(await r.arrayBuffer())); })); }

  /* ---------- Teacher's tab: the room phones come into ---------- */
  let room = null;
  function openRoom(pin) {
    if (room?.pin === pin) return;
    closeRoom(); const mine = room = { pin, peer: null, wait: 1500, lines: new Set() }, on = () => room === mine;
    const again = () => { if (!on()) return; clearTimeout(mine.redo); mine.redo = setTimeout(() => { if (!on()) return; const p = mine.peer; if (!p || p.destroyed) dial(); else if (p.disconnected) p.reconnect(); }, mine.wait); mine.wait = Math.min(15e3, mine.wait * 1.5); };
    const dial = () => {
      if (!window.Peer || !window.RTCPeerConnection) return chip('This browser cannot open a room for phones. Use Chrome or Edge.');
      const p = mine.peer = new Peer(roomOf(pin), { debug: 0 });
      p.on('open', () => { if (on()) { mine.wait = 1500; chip(''); } });
      p.on('connection', c => { if (on()) line(c); else c.close(); });
      p.on('disconnected', () => { if (on()) { if (!mine.lines.size) chip('Connecting to the internet…'); again(); } });
      p.on('error', e => { if (!on()) return; if (e.type === 'unavailable-id') { chip('Opening the room for phones… this can take a minute after a reload.'); p.destroy(); again(); } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { chip('No internet, so phones cannot join yet. Trying again…'); again(); } });
    };
    // One phone.
    const line = c => {
      const streams = new Map(), say = m => { try { if (c.open) c.send(m); } catch { /* it has gone */ } }; let heard = Date.now();
      const gone = () => { clearInterval(watch); mine.lines.delete(c); for (const s of streams.values()) s.close(); streams.clear(); };
      const watch = setInterval(() => { if (Date.now() - heard > 25e3) { gone(); c.close(); } }, 5000); mine.lines.add(c);
      c.on('data', async m => {
        heard = Date.now();
        if (m?.t === 'hi') return say({ t: 'hi' });
        if (m?.t === 'shut') { streams.get(m.i)?.close(); return streams.delete(m.i); }
        if (!m || typeof m.path !== 'string' || !/^\/(api|media|face|h)\//.test(m.path)) return;
        if (m.t === 'open') { if (streams.size > 3) return; const { res } = engine({ path: m.path }, true, x => { if (x === null) { streams.delete(m.i); say({ t: 'end', i: m.i }); } else eventLines(x, d => say({ t: 'ev', i: m.i, d })); }); if (!res.over) streams.set(m.i, res); return; }
        if (m.t !== 'ask') return;
        const body = typeof m.body === 'string' ? m.body.slice(0, 2e5) : undefined, r = await engine({ method: m.method === 'POST' ? 'POST' : 'GET', path: m.path, headers: { 'content-type': 'application/json' }, body: body && QFNODE.Buffer.from(body) }, true).done;
        say({ t: 'res', i: m.i, status: r.status, type: r.head['Content-Type'], body: /json|text/.test(r.head['Content-Type'] ?? 'text') ? r.body.toString() : new Uint8Array(r.body).buffer });
      });
      c.on('close', gone); c.on('error', gone);
    };
    dial();
  }
  function closeRoom() { const r = room; room = null; chip(''); clearTimeout(r?.redo); if (r?.peer) setTimeout(() => r.peer.destroy(), 1200); } // the last words still go out
  if (HOST) addEventListener('beforeunload', e => { if (room?.lines.size) e.preventDefault(); });

  /* ---------- Phones: a line to the teacher's tab ---------- */
  const words = s => (typeof say === 'function' ? say(s) : s);
  // The screen stays awake while a player is in a game, because a sleeping phone or tablet drops out.
  let lock = null; const awake = async () => { if (HOST || document.hidden || !net.wires.size || (lock && !lock.released)) return; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* it may sleep */ } };
  const rest = () => setTimeout(() => { if (!net.wires.size) { lock?.release().catch(() => {}); lock = null; } }, 4000);
  const net = { pin: '', link: null, peer: null, conn: null, n: 0, asks: new Map(), wires: new Map(), heard: 0 }, digits = s => String(s ?? '').replace(/\D/g, '').slice(0, 6);
  const fail = (text, status) => Object.assign(new Error(text), { status });
  function unlink() { const p = net.peer; net.link = net.peer = net.conn = null; p?.destroy(); for (const a of net.asks.values()) a.no(fail('The connection dropped. Try again.')); net.asks.clear(); for (const w of [...net.wires.values()]) w.lost(); }
  function link(pin) {
    if (net.link && net.pin === pin) return net.link;
    if (net.link) unlink();
    net.pin = pin;
    if (!window.Peer || !window.RTCPeerConnection) return Promise.reject(fail('This browser cannot join. Try Chrome or Safari.'));
    const made = net.link = new Promise((ok, no) => {
      const p = net.peer = new Peer({ debug: 0 }); let met = false, line;
      const stop = e => { clearTimeout(late); no(e); if (net.peer === p) unlink(); }, why = () => met && !line?.peerConnection?.remoteDescription ? fail('No game with that PIN. Check the big screen.', 408) : fail(met ? 'This phone found the game but could not connect. Use the same Wi-Fi as the big screen and turn off any VPN, then try again.' : "Can't reach the game. Check your Wi-Fi."), late = setTimeout(() => stop(why()), 20e3);
      p.on('open', () => {
        if (net.peer !== p) return; met = true;
        const c = line = p.connect(roomOf(pin), { reliable: true });
        c.on('open', () => { if (net.peer !== p) return; clearTimeout(late); net.conn = c; net.heard = Date.now(); ok(c); });
        c.on('data', m => {
          if (net.conn !== c) return; net.heard = Date.now();
          if (m.t === 'ev') net.wires.get(m.i)?.give(m.d); else if (m.t === 'end') net.wires.get(m.i)?.lost();
          else if (m.t === 'res') { const a = net.asks.get(m.i); net.asks.delete(m.i); a?.ok(new Response([204, 304].includes(m.status) ? null : m.body, { status: m.status, headers: { 'Content-Type': m.type ?? 'application/json' } })); }
        });
        c.on('close', () => stop(fail('The connection dropped. Try again.'))); c.on('error', () => stop(fail('The connection dropped. Try again.')));
      });
      p.on('error', e => { if (net.conn && net.peer === p) return; stop(e.type === 'peer-unavailable' ? fail('No game with that PIN. Check the big screen.', 404) : why()); });
    });
    made.catch(() => {}); return made;
  }
  async function ask(pin, path, method, body) {
    // One more try by itself: the first go at a new network often fails, and nothing has been sent yet.
    const slow = net.conn ? 0 : setTimeout(() => chip(words('Connecting to the big screen…')), 2500);
    let c; try { c = await link(pin).catch(e => { if (e.status === 404) throw e; return link(pin); }); } finally { if (slow) { clearTimeout(slow); if (document.getElementById('netchip')?.textContent === words('Connecting to the big screen…')) chip(''); } }
    return new Promise((ok, no) => { const i = ++net.n, t = setTimeout(() => { net.asks.delete(i); no(fail('The big screen did not answer. Try again.')); }, 15e3), end = f => v => { clearTimeout(t); f(v); }; net.asks.set(i, { ok: end(ok), no: end(no) }); c.send({ t: 'ask', i, path, method, body }); });
  }
  if (!HOST) {
    let beat = Date.now(); const hi = () => { if (net.conn?.open) net.conn.send({ t: 'hi' }); };
    setInterval(() => { const t = Date.now(), slept = t - beat > 9e3; beat = t; if (!net.conn) return; if (slept) net.heard = t - 8000; if (t - net.heard > 14e3) return unlink(); hi(); }, 4000);
    document.addEventListener('visibilitychange', () => { awake(); if (document.hidden || !net.conn) return; const c = net.conn, t = Date.now(); hi(); setTimeout(() => { if (net.conn === c && net.heard < t) unlink(); }, 3500); });
    const first = digits(new URLSearchParams(location.search).get('pin')); if (first.length === 6) link(first); // connect while they choose a name
  }

  /* ---------- What the pages see ---------- */
  window.fetch = async (what, o = {}) => {
    const path = typeof what === 'string' ? what : what.url;
    if (!OURS.test(path)) { const r = await realFetch(what, o); return !r.ok && /^(media|face)\//.test(path) ? pictureFrom(path) : r; }
    const method = o.method ?? 'GET', headers = o.headers ?? {};
    if (HOST) {
      await ready; if (path.startsWith('/api/backup')) await gatherMedia();
      const body = await bytesOf(o.body), r = await engine({ method, path, headers, body: typeof body === 'string' ? QFNODE.Buffer.from(body) : body }, false).done;
      return new Response([204, 304].includes(r.status) ? null : r.body, { status: r.status, headers: r.head });
    }
    if (path === '/api/whoami') return Response.json({ local: true, hosted: false });
    if (path === '/brand.js') return new Response('');
    const sent = typeof o.body === 'string' ? JSON.parse(o.body) : {}, pin = digits(sent.pin) || net.pin;
    if (path === '/api/languages' && !net.conn) return Response.json([]);
    if (pin.length !== 6) return bad('Join a game first. Scan the code on the big screen.', 404);
    try { return await ask(pin, path, method, o.body); } catch (e) { return bad(e.message, e.status); }
  };
  class Stream {
    constructor(path) {
      if (!OURS.test(path)) return new RealES(path);
      this.path = path; this.readyState = 0; this.pin = digits(new URL(path, 'http://x').searchParams.get('pin')); this.go();
    }
    give(data) { if (this.shut) return; this.readyState = 1; this.since = this.none = 0; chip(''); this.onmessage?.({ data }); }
    async go() {
      if (this.shut) return;
      if (HOST) { await ready; if (this.shut) return; openRoom(this.pin); this.res = engine({ path: this.path }, false, x => { if (x === null) return; const mine = String(x); setTimeout(() => eventLines(mine, d => this.give(d))); }).res; return; }
      try { const c = await link(this.pin); if (this.shut) return; this.i = ++net.n; net.wires.set(this.i, this); c.send({ t: 'open', i: this.i, path: this.path }); awake(); } catch (e) { this.none = [404, 408].includes(e.status) ? (this.none ?? 0) + 1 : 0; this.lost(); }
    }
    lost() {
      net.wires.delete(this.i); if (this.shut || this.again) return;
      this.readyState = 0; this.since ||= Date.now();
      if (Date.now() - this.since > 180e3) { this.since = 0; return this.give('{"phase":"gone"}'); }
      chip(words(this.none ? 'The big screen is not answering. If a new game was opened there, scan the new code.' : Date.now() - this.since > 12e3 ? 'Still reconnecting. Stay on this page and use the same Wi-Fi as the big screen.' : 'Reconnecting to the big screen…')); this.again = setTimeout(() => { this.again = 0; this.go(); }, 1200 + Math.random() * 1500);
    }
    close() { this.shut = true; this.readyState = 2; clearTimeout(this.again); if (HOST) { this.res?.close(); setTimeout(() => { if (room?.pin === this.pin && !live.has(this.pin)) closeRoom(); }, 300); } else { net.wires.delete(this.i); rest(); chip(''); if (net.conn?.open) net.conn.send({ t: 'shut', i: this.i }); } }
  }
  const live = new Set(); // rooms with a page still listening
  if (HOST) { const go = Stream.prototype.go, close = Stream.prototype.close; Stream.prototype.go = function () { live.add(this.pin); return go.call(this); }; Stream.prototype.close = function () { live.delete(this.pin); return close.call(this); }; }
  window.EventSource = Stream;

  /* ---------- Pictures and sounds the teacher added ---------- */
  // The website holds only the pictures that came with Quickfire. Others come from the teacher's tab the first time they are missing.
  const found = new Map();
  async function pictureFrom(path) { if (HOST) { await ready; const r = await engine({ path: `/${path}` }, false).done; return new Response(r.body, { status: r.status, headers: r.head }); } return net.pin ? ask(net.pin, `/${path}`, 'GET').catch(e => bad(e.message)) : bad('Not here', 404); }
  const local = path => { if (!found.has(path)) found.set(path, pictureFrom(path).then(async r => { if (!r.ok) throw 0; return URL.createObjectURL(await r.blob()); }).catch(() => { found.delete(path); return null; })); return found.get(path); };
  const swap = async e => { const src = e.getAttribute('src') ?? '', [path, bit] = src.replace(here.href, '').split('#'); if (!/^(media|face)\/[\w.-]+$/.test(path)) return; const url = await local(path); if (url && e.getAttribute('src') === src) { e.src = url + (bit ? `#${bit}` : ''); if (e.tagName === 'AUDIO' && e.wanted) e.play().catch(() => {}); } };
  document.addEventListener('error', e => { if (e.target instanceof Element && ['IMG', 'AUDIO', 'VIDEO'].includes(e.target.tagName)) swap(e.target); }, true);
  const RealAudio = window.Audio; window.Audio = function (src) { const a = new RealAudio(src), play = a.play; a.play = () => { a.wanted = true; return play.call(a).catch(e => { if (e.name !== 'NotSupportedError') throw e; }); }; const pause = a.pause; a.pause = () => { a.wanted = false; pause.call(a); }; a.addEventListener('error', () => swap(a)); return a; };
  // Saving a backup: a link to the engine becomes a file.
  document.addEventListener('click', async e => {
    const a = e.target.closest?.('a[href^="/api/backup"]'); if (!a) return; e.preventDefault();
    const r = await window.fetch(a.getAttribute('href')); if (!r.ok) return window.toast?.((await r.json()).error);
    const url = URL.createObjectURL(await r.blob()), save = document.createElement('a'); save.href = url; save.download = decodeURIComponent(/UTF-8''([^;]+)/.exec(r.headers.get('Content-Disposition'))?.[1] ?? 'quiz.quickfire'); save.click(); setTimeout(() => URL.revokeObjectURL(url), 8000);
  }, true);

  // The highlights page, sent by the teacher's tab. It is shown sealed off, and can't run anything.
  const want = new URLSearchParams(location.search), sheet = /^[\w-]{6,40}$/.exec(want.get('page') ?? '')?.[0];
  const highlights = async () => { const r = await window.fetch(`/h/${sheet}`), html = await r.text(); if (!r.ok) return false; const f = document.createElement('iframe'); f.setAttribute('sandbox', ''); f.title = 'Highlights'; f.srcdoc = html; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#fff;z-index:99'; document.body.append(f); return true; };
  if (!HOST && sheet) { net.pin ||= digits(want.get('pin')); addEventListener('load', () => highlights().catch(() => {})); }
  return { host: HOST, ready, room: () => room, net };
})();
