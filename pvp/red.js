// ======================================================================
//  PVP: conexión entre teléfonos, sin servidor propio.
//  1) Directa (WebRTC, con PeerJS para encontrarse).
//  2) Si la red del celular no deja, por un repetidor público (MQTT sobre WebSocket).
//  Un "enlace" es {send(obj), close(), onmsg, onclose, via}. Los dos caminos se usan igual.
// ======================================================================
(function (root) {
'use strict';
const PRE = 'colonias-pvp1-', TOPIC = 'colonias-pvp1/';
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? new URLSearchParams(location.search).get('red') : null; // solo para pruebas
const PEER_OPT = LOCAL ? {host: 'localhost', port: 9000, path: '/', debug: 0} : {debug: 0};
const BROKERS = LOCAL ? ['ws://localhost:9001'] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const rid = n => { const a = new Uint8Array(n), L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; crypto.getRandomValues(a); return [...a].map(v => L[v % L.length]).join(''); };

// parte los mensajes largos (la partida completa no cabe en uno)
const CHUNK = 12000, MAX_PARTS = 60;
function pack(obj) { const s = JSON.stringify(obj); if (s.length <= CHUNK) return ['0' + s]; const id = rid(4), n = Math.ceil(s.length / CHUNK), out = []; for (let i = 0; i < n; i++) out.push(`1${id}|${i}|${n}|` + s.slice(i * CHUNK, (i + 1) * CHUNK)); return out; }
function unpacker(cb) {
  let cur = null;
  return raw => {
    if (typeof raw !== 'string') return;
    try {
      if (raw[0] === '0') return cb(JSON.parse(raw.slice(1)));
      const m = /^1(\w+)\|(\d+)\|(\d+)\|/.exec(raw); if (!m) return;
      const i = +m[2], n = +m[3]; if (n > MAX_PARTS || i >= n) return;
      if (!cur || cur.id !== m[1]) cur = {id: m[1], p: [], c: 0};
      if (cur.p[i] === undefined) { cur.p[i] = raw.slice(m[0].length); cur.c++; }
      if (cur.c === n) { const s = cur.p.join(''); cur = null; cb(JSON.parse(s)); }
    } catch (e) { console.warn('mensaje dañado', e); }
  };
}
// enlace con latido: si en 12 s no llega nada, se da por cortado
function mkLink(via, rawSend, rawClose) {
  const L = {via, onmsg: null, onclose: null, dead: false, last: Date.now()};
  const un = unpacker(o => { if (o && typeof o === 'object' && o.t !== 'lat' && L.onmsg) L.onmsg(o); });
  L.recv = raw => { L.last = Date.now(); un(raw); };
  L.send = o => { if (L.dead) return; try { for (const p of pack(o)) rawSend(p); } catch (e) { console.warn('envío falló', e); } };
  L.close = quiet => { if (L.dead) return; L.dead = true; clearInterval(tm); try { rawClose(); } catch (e) {} if (!quiet && L.onclose) L.onclose(); };
  let tick = Date.now();
  const tm = setInterval(() => { const now = Date.now(); if (now - tick > 6000) L.last = now; tick = now; L.send({t: 'lat'}); if (now - L.last > 12000) L.close(); }, 2500);
  return L;
}

// ----- MQTT 3.1.1 mínimo: conectar, suscribir, publicar (QoS 0) -----
const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function pkt(h, parts) { let n = 0; for (const p of parts) n += p.length; const l = []; let x = n; do { let b = x % 128; x = x >> 7; if (x) b |= 128; l.push(b); } while (x); const out = new Uint8Array(1 + l.length + n); out[0] = h; out.set(l, 1); let o = 1 + l.length; for (const p of parts) { out.set(p, o); o += p.length; } return out; }
function mqtt(url, topic, onready, onmsg, ondown) {
  let ws, buf = new Uint8Array(0), ping, dead = false, ok = false;
  try { ws = new WebSocket(url, 'mqtt'); } catch (e) { setTimeout(ondown, 0); return {pub() {}, close() {}, ok: () => false}; }
  ws.binaryType = 'arraybuffer';
  const down = () => { if (dead) return; dead = true; ok = false; clearInterval(ping); try { ws.close(); } catch (e) {} ondown(); };
  ws.onopen = () => ws.send(pkt(0x10, [str('MQTT'), [4, 2, 0, 30], str('col' + rid(16))]));
  ws.onclose = ws.onerror = down;
  ws.onmessage = e => {
    const a = new Uint8Array(e.data), nb = new Uint8Array(buf.length + a.length); nb.set(buf); nb.set(a, buf.length); buf = nb;
    for (;;) {
      if (buf.length < 2) return;
      let n = 0, m = 1, i = 1, b; do { if (i >= buf.length) return; if (i > 4) return down(); b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128);
      if (buf.length < i + n) return;
      const ty = buf[0] >> 4, body = buf.subarray(i, i + n); buf = buf.slice(i + n);
      if (ty === 2) { if (body[1] !== 0) return down(); ws.send(pkt(0x82, [[0, 1], str(topic), [0]])); }
      else if (ty === 9) { if (body[2] === 0x80) return down(); ok = true; ping = setInterval(() => { try { ws.send(new Uint8Array([0xC0, 0])); } catch (e) { down(); } }, 15000); onready(); }
      else if (ty === 3) { const tl = body[0] << 8 | body[1]; onmsg(dec.decode(body.subarray(2 + tl))); }
    }
  };
  return {ok: () => ok, pub: (t, s) => { if (ok && ws.readyState === 1) ws.send(pkt(0x30, [str(t), enc.encode(s)])); }, close: () => { dead = true; ok = false; clearInterval(ping); try { ws.close(); } catch (e) {} }};
}

// ----- anfitrión: abre la sala por los dos caminos -----
function host(code, cb) { // cb: open(), join(enlace), fail(motivo)
  let closed = false, opened = false, bad = 0; const open = () => { if (!opened) { opened = true; cb.open(); } };
  const links = new Map(), mq = []; let peer = null;
  const oneBad = () => { if (++bad >= 1 + BROKERS.length && !opened && !closed) cb.fail('red'); };
  function startPeer() {
    peer = new root.Peer(PRE + code, PEER_OPT); let up = false;
    peer.on('open', () => { up = true; open(); });
    peer.on('connection', c => { let L; c.on('open', () => { L = mkLink('directa', s => c.send(s), () => c.close()); c.on('data', L.recv); c.on('close', () => L.close()); cb.join(L); }); });
    peer.on('disconnected', () => { if (!closed) setTimeout(() => { if (!closed && peer && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) {} }, 3000); });
    peer.on('error', e => { console.warn('peer', e.type); if (e.type === 'unavailable-id' && !up) { if (!opened) cb.fail('codigo'); } else if (!up) { up = true; oneBad(); } });
  }
  function startMq(url, i) {
    let first = true;
    const go = () => { if (closed) return; mq[i] = mqtt(url, TOPIC + code + '/a', () => { first = false; open(); }, raw => {
      const k = raw.indexOf('~'), id = raw.slice(0, k), s = raw.slice(k + 1), key = i + id; if (k < 4 || k > 24 || !/^\w+$/.test(id)) return;
      if (s === 'hay?') { mq[i].pub(TOPIC + code + '/' + id, 'aqui'); return; }
      let L = links.get(key);
      if (!L || L.dead) { if (links.size > 40) for (const [q, v] of links) if (v.dead) links.delete(q); if (links.size > 40) return; L = mkLink('repetidor', p => mq[i].pub(TOPIC + code + '/' + id, p), () => links.delete(key)); links.set(key, L); cb.join(L); }
      L.recv(s);
    }, () => { if (first) { first = false; oneBad(); } setTimeout(go, 5000); }); }; go();
  }
  if (root.Peer) startPeer(); else oneBad();
  BROKERS.forEach(startMq);
  return {close() { closed = true; if (peer) peer.destroy(); for (const L of [...links.values()]) L.close(true); mq.forEach(m => m && m.close()); }};
}
// ----- invitado: prueba directo y, si tarda, también por el repetidor. Gana el primero -----
function join(code, cb, avoid) { // cb: open(enlace), fail(motivo)
  let done = false, peer = null, noRoom = false; const mq = [], timers = [];
  const win = L => { if (done) { L.close(true); return; } done = true; timers.forEach(clearTimeout); mq.forEach(m => { if (m && m !== L.mq) m.close(); }); if (peer && L.via !== 'directa') peer.destroy(); cb.open(L); };
  const relay = () => { if (done) return; relay.on = true; BROKERS.forEach((url, i) => {
    if (i === avoid && BROKERS.length > 1) return; // el camino que acaba de fallar
    const id = rid(12); let L = null;
    const m = mq[i] = mqtt(url, TOPIC + code + '/' + id, () => { const ask = () => { if (done || L) return; m.pub(TOPIC + code + '/a', id + '~hay?'); timers.push(setTimeout(ask, 1500)); }; ask(); }, s => {
      if (s === 'aqui') { if (!L && !done) { L = mkLink('repetidor', p => m.pub(TOPIC + code + '/a', id + '~' + p), () => m.close()); L.mq = m; L.mqi = i; win(L); } return; }
      if (L) L.recv(s);
    }, () => { if (L) L.close(); });
  }); };
  if (root.Peer && LOCAL !== 'repetidor' && avoid !== 'directa') {
    peer = new root.Peer(PEER_OPT);
    peer.on('open', () => { const c = peer.connect(PRE + code, {reliable: true, serialization: 'raw'}); c.on('open', () => { const L = mkLink('directa', s => c.send(s), () => { c.close(); peer.destroy(); }); c.on('data', L.recv); c.on('close', () => L.close()); win(L); }); });
    peer.on('error', e => { console.warn('peer', e.type); if (e.type === 'peer-unavailable') noRoom = true; if (!done && !relay.on) relay(); });
    timers.push(setTimeout(() => { if (!relay.on) relay(); }, 4000));
  } else relay();
  const abort = () => { done = true; timers.forEach(clearTimeout); if (peer) peer.destroy(); mq.forEach(m => m && m.close()); };
  timers.push(setTimeout(() => { if (done) return; abort(); cb.fail(noRoom ? 'sala' : 'red'); }, 16000));
  return {close: () => { if (!done) abort(); }};
}
root.Red = {host, join, rid, LOCAL};
})(self);
