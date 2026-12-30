// ======================================================================
//  PVP: pantallas, sala, dibujo y controles. Las reglas están en sim.js y la conexión en red.js
// ======================================================================
'use strict';
const VER = 2; // súbelo si cambian las reglas o los mensajes: dos versiones distintas no pueden jugar juntas
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COLORS = [['#ff5a4a', 'Rojo'], ['#4aa8ff', 'Azul'], ['#ffd23f', 'Amarillo'], ['#c07aff', 'Violeta']];
const RI = ['🍎', '🪵', '💧'];
const EMPS = {
  abeja: {n: 'Abejas', i: '🐝', art: 'img/cartas/recolectora.webp', d: '<b>Rápidas.</b> Vuelan por encima de piedras y edificios y se mueven 20% más rápido, pero aguantan un poco menos.'},
  hormiga: {n: 'Hormigas', i: '🐜', art: 'img/cartas/hormiga/reina.webp', d: '<b>Numerosas.</b> Cada hormiga cuesta menos y las obreras cargan más en cada viaje.'},
  termita: {n: 'Termitas', i: '🪵', art: 'img/cartas/termita/reyes.webp', d: '<b>Resistentes.</b> Edificios 35% más duros y torres más fuertes. Aguantan más, pero caminan más lento.'},
};
// nombre, hoja animada, tamaño y carta de cada bicho según el imperio
const LOOK = {
  abeja: {obrera: ['Obrera', 'recolectora', 34, 'recolectora'], exploradora: ['Exploradora', 'exploradora', 34, 'exploradora'], guerrera: ['Guerrera', 'guerrera', 40, 'guerrera'], tiradora: ['Lanzapropóleo', 'cuidadora', 36, 'cuidadora'], soldado: ['Soldado', 'soldado', 54, 'soldado'], reina: 'reina'},
  hormiga: {obrera: ['Obrera', 'hormiga/recolectora', 34, 'hormiga/recolectora'], exploradora: ['Exploradora', 'hormiga/exploradora', 34, 'hormiga/exploradora'], guerrera: ['Soldado', 'hormiga/soldado', 40, 'hormiga/guerrera'], tiradora: ['Lanzaácido', 'hormiga/rival', 37, '../enemigos/hormiga-rival'], soldado: ['Gran soldado', 'hormiga/soldado', 56, 'hormiga/soldado'], reina: 'hormiga/reina'},
  termita: {obrera: ['Obrera', 'termita/recolectora', 34, 'termita/recolectora'], exploradora: ['Rastreadora', 'termita/constructora', 34, 'termita/constructora'], guerrera: ['Mandíbula', 'termita/soldado', 40, 'termita/soldado'], tiradora: ['Nasuto', 'termita/guerrera', 38, 'termita/guerrera'], soldado: ['Gran mandíbula', 'termita/soldado', 56, 'termita/soldado'], reina: 'termita/reina'},
};
const UINFO = {obrera: 'Junta recursos y construye.', exploradora: 'Muy rápida y ve lejos. Buena contra obreras.', guerrera: 'Pelea de cerca. Fuerte contra tiradoras.', tiradora: 'Dispara de lejos. Fuerte contra soldados.', soldado: 'Enorme. Aplasta guerreras y edificios.'};
const BINFO = {
  nido: ['Nido', '👑', 'Aquí vive la reina. Si cae, pierdes.'], guarderia: ['Guardería', '🥚', '+8 de población.'], almacen: ['Almacén', '📦', 'Las obreras descargan aquí. Ponlo cerca de los recursos.'],
  cultivo: ['Cultivo', '🍄', 'Comida sin fin para 3 obreras.'], cuartel: ['Cuartel', '⚔️', 'Cría tropas.'], torre: ['Torre', '🗼', 'Dispara a los enemigos que se acercan.'],
};
const TILE = {
  abeja: {nido: 'abeja-real', guarderia: 'abeja-larva', almacen: 'abeja-miel', cultivo: 'abeja-polen', cuartel: 'abeja-guardia', torre: 'abeja-propoleo'},
  hormiga: {nido: 'hormiga-reina', guarderia: 'hormiga-guarderia', almacen: 'hormiga-comida', cultivo: 'hormiga-suelo2', cuartel: 'hormiga-cuartel', torre: 'hormiga-piedra'},
  termita: {nido: 'termita-reina', guarderia: 'termita-guarderia', almacen: 'termita-suelo3', cultivo: 'termita-comida', cuartel: 'termita-cuartel', torre: 'termita-piedra'},
};
const NODE_ART = [['manzana', 'semillas', 'girasol', 'escarabajo'], ['tronco', 'barro'], ['gota', 'charco']];
const NODE_NAME = [['Manzana', 'Semillas', 'Girasol', 'Escarabajo'], ['Tronco', 'Barro'], ['Rocío', 'Charco de rocío']];
const MAPS = {hormiga: 'Tierra', abeja: 'Prado', termita: 'Sabana'};

// ----- imágenes -----
const IM = {};
function img(src) { let m = IM[src]; if (!m) { m = IM[src] = new Image(); m.src = src; } return m; }
const ready = m => m.complete && m.naturalWidth > 0;
const cardImg = (sp, k) => `img/cartas/${LOOK[sp][k][3]}.webp`;

// ----- datos guardados -----
const store = {get(k) { try { return JSON.parse(localStorage.getItem('colonias.pvp.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('colonias.pvp.' + k, JSON.stringify(v)); } catch (e) {} }};
let ME = Object.assign({name: '', sp: 'hormiga'}, store.get('yo')); if (!EMPS[ME.sp]) ME.sp = 'hormiga';
const saveMe = () => store.set('yo', ME);
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Jugador';

// G: todo lo de esta sala/partida
let G = null;
function show(id) { for (const k of ['home', 'lobby', 'game']) $(k).hidden = k !== id; }
function say(t, bad) { $('msg').textContent = t || ''; $('msg').className = bad ? 'bad' : ''; }
function toast(t, kind) { if ([...$('toasts').children].some(x => x.textContent === t)) return; const d = document.createElement('div'); d.className = 'toast ' + (kind || ''); d.textContent = t; $('toasts').append(d); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => d.remove(), 3800); }

// ======================================================================
//  SALA
// ======================================================================
function empButtons(el, cur, fn) {
  el.innerHTML = Object.entries(EMPS).map(([k, e]) => `<button class="emp${k === cur ? ' on' : ''}" data-e="${k}"><img src="${e.art}" alt="">${e.i} ${e.n}</button>`).join('');
  el.querySelectorAll('button').forEach(b => b.onclick = () => fn(b.dataset.e));
}
function drawHome() { empButtons($('emps'), ME.sp, e => { ME.sp = e; saveMe(); drawHome(); }); $('empNote').innerHTML = EMPS[ME.sp].d; }
function myName() { const n = $('nameIn').value.trim(); if (!n) { say('Escribe tu nombre primero.', 1); $('nameIn').focus(); return null; } ME.name = cleanName(n); saveMe(); say(''); return ME.name; }
function busy(b) { for (const k of ['mkB', 'joinB', 'soloB']) $(k).disabled = b; }
function freshG(role) { return {role, slots: [], map: Object.keys(MAPS)[Math.floor(Math.random() * 3)], S: null, me: 0, code: '', net: null, link: null, q: [], cmds: [], sel: new Set(), bsel: 0}; }
const freeColor = () => [0, 1, 2, 3].find(c => !G.slots.some(s => s.col === c));
const newSlot = o => ({name: 'Jugador', sp: 'hormiga', team: freeColor(), col: freeColor(), bot: 0, tok: '', link: null, on: 1, ...o});

function createRoom(tries = 0) {
  if (!tries && !myName()) return; busy(true); say('Creando la sala…');
  G = freshG('host'); G.code = Red.rid(5); const g = G;
  G.slots.push(newSlot({name: ME.name, sp: ME.sp}));
  G.net = Red.host(G.code, {
    open: () => { if (G !== g) return; busy(false); say(''); openLobby(); },
    join: l => { if (G === g) hostLink(l); else l.close(true); },
    fail: w => { if (G !== g) return; g.net.close(); G = null; if (w === 'codigo' && tries < 3) return createRoom(tries + 1); busy(false); say('No se pudo crear la sala. Revisa tu internet y prueba otra vez.', 1); },
  });
}
function solo() {
  if (!$('nameIn').value.trim()) $('nameIn').value = 'Yo'; if (!myName()) return;
  G = freshG('solo'); G.slots.push(newSlot({name: ME.name, sp: ME.sp})); G.slots.push(newBot(1)); openLobby();
}
function newBot(lvl) { const used = G.slots.map(s => s.sp), sp = Object.keys(EMPS).find(k => !used.includes(k)) || 'termita'; return newSlot({name: lvl === 1 ? 'Máquina fácil' : 'Máquina normal', sp, bot: lvl}); }

// --- lado del anfitrión ---
function hostLink(L) {
  let slot = null; const g = G;
  L.onmsg = m => {
    if (G !== g) return;
    if (m.t === 'hola') {
      if (m.v !== VER) { L.send({t: 'no', w: 'version'}); return; }
      const tok = String(m.tok || '').slice(0, 24); if (tok.length < 8) return;
      let s = G.slots.find(x => x.tok === tok);
      if (s && s.link && s.link !== L && !m.re && Date.now() - s.link.last < 6000) { L.send({t: 'otro'}); return; } // otra pestaña del mismo navegador
      if (!s) {
        if (G.S) { L.send({t: 'no', w: 'empezada'}); return; }
        if (G.slots.length >= 4) { L.send({t: 'no', w: 'llena'}); return; }
        s = newSlot({name: cleanName(m.name), sp: EMPS[m.sp] ? m.sp : 'hormiga', tok}); G.slots.push(s);
        toast(`${s.name} entró a la sala`, 'good');
      } else if (!s.on) toast(`${s.name} volvió`, 'good');
      if (s.link && s.link !== L) { const old = s.link; s.link = null; old.close(true); }
      s.link = L; s.on = 1; slot = s; sendLobby();
      if (G.S) sendState(s);
    } else if (slot && slot.link === L) {
      if (m.t === 'cfg' && !G.S) { if (EMPS[m.sp]) slot.sp = m.sp; if (m.team >= 0 && m.team < 4) slot.team = m.team | 0; sendLobby(); }
      else if (m.t === 'c' && G.S && Array.isArray(m.c)) { const i = G.slots.indexOf(slot); for (const c of m.c.slice(0, 12)) { const k = Sim.clean(c); if (k && G.cmds.length < 200) G.cmds.push([i, k]); } }
      else if (m.t === 'sync' && G.S) { const n = Date.now(); if (n - (slot.lastSync || 0) > 900) { slot.lastSync = n; if (Number.isSafeInteger(m.n) && m.n >= G.log0 && m.n <= G.S.t && !m.full) sendTurns(slot, m.n, 400); else sendState(slot); } }
      else if (m.t === 'adios') { slot.bye = 1; L.close(); }
    }
  };
  L.onclose = () => {
    if (G !== g || !slot || slot.link !== L) return; slot.link = null; slot.on = 0;
    if (G.S) { slot.off = Date.now(); if (G.S.win < 0) toast(slot.bye ? `${slot.name} se fue. La máquina sigue con su colonia.` : `${slot.name} se desconectó. Puede volver con el mismo código.`, 'bad'); if (slot.bye) slot.off = 1; }
    else G.slots.splice(G.slots.indexOf(slot), 1);
    sendLobby();
  };
}
const pub = () => G.slots.map(s => ({name: s.name, sp: s.sp, team: s.team, col: s.col, bot: s.bot, on: s.on}));
function sendLobby() { G.slots.forEach((s, i) => { if (s.link) s.link.send({t: 'sala', s: pub(), map: G.map, you: i, play: G.S ? 1 : 0}); }); drawLobby(); }
function sendState(s) { s.heard = G.S.t; s.link.send({t: 'ini', S: G.S, you: G.slots.indexOf(s)}); }
function startMatch() {
  if (new Set(G.slots.map(s => s.team)).size < 2) return;
  G.slots.forEach(s => { s.off = 0; s.mem = {}; });
  const cfg = {seed: Math.floor(Math.random() * 2e9), map: G.map, players: G.slots.map(s => ({name: s.name, sp: s.sp, team: s.team, col: s.col, bot: s.bot}))}, S = Sim.create(cfg);
  G.cmds = []; G.S = S; G.log = []; G.log0 = 0; G.cfg = cfg; G.slots.forEach((s, i) => { s.heard = -1; if (s.link) s.link.send({t: 'arma', cfg, you: i}); });
  beginGame(S, 0); sendLobby();
}
function sendTurns(s, from, n) { const a = Math.max(from, G.log0), c = G.log.slice(a - G.log0, a - G.log0 + n); if (c.length) s.link.send({t: 'k', s: G.S.seed, n: a, c}); }
// el anfitrión marca el paso: junta las órdenes de todos y las reparte cada 0,1 s
function hostTick() {
  if (!G || !G.S || G.role === 'guest') return;
  const now = performance.now(); G.acc = Math.min(1000, (G.acc || 0) + now - (G.lt || now)); G.lt = now;
  while (G.acc >= 100) {
    G.acc -= 100; const S = G.S;
    if (S.win >= 0) continue;
    G.slots.forEach((s, i) => {
      const lvl = s.bot || (s.off && Date.now() - s.off > 20000 && !s.on ? 2 : 0);
      if (lvl && S.t % 15 === i * 3) try { for (const c of Sim.bot(S, i, lvl, s.mem)) { const k = Sim.clean(c); if (k) G.cmds.push([i, k]); } } catch (e) { console.warn('máquina', e); }
    });
    const turn = S.t % 50 === 0 ? [G.cmds, Sim.hash(S)] : [G.cmds]; G.cmds = [];
    G.log.push(turn); if (G.log.length > 900) { G.log.shift(); G.log0++; }
    // directo: un turno por mensaje. Repetidor: pocos mensajes, y cada uno repite los últimos turnos por si alguno se pierde
    for (const s of G.slots) if (s.link) { if (s.link.via === 'directa') sendTurns(s, S.t, 1); else if (S.t % 3 === 2) sendTurns(s, S.t - 17, 18); }
    runTurn(turn[0]);
  }
}
// el reloj va en un hilo aparte: así el navegador no lo frena si el anfitrión mira otra ventana
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 30)'], {type: 'text/javascript'}))); w.onmessage = hostTick; w.onerror = () => {}; } catch (e) {}
setInterval(hostTick, 50);

// --- lado del invitado ---
function tabSeat() { try { return JSON.parse(sessionStorage.getItem('colonias.pvp.sala')); } catch (e) { return null; } }
function joinRoom(code, again) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 5) { say('El código tiene 5 letras o números.', 1); return; }
  if (!again) { if (!myName()) return; busy(true); say('Buscando la sala…'); G = freshG('guest'); G.code = code; const a = tabSeat(), l = store.get('sala'); G.re = a && a.code === code ? 1 : 0; G.tok = G.re ? a.tok : l && l.code === code ? l.tok : Red.rid(16); }
  const g = G;
  G.net = Red.join(code, {
    open: L => {
      if (G !== g) { L.close(true); return; }
      G.link = L; G.retry = 0; L.onmsg = m => { if (G === g && g.link === L) guestMsg(m); };
      L.onclose = () => { if (G === g && g.link === L) { g.link = null; lost(); } };
      G.inRoom = 0; let n = 0; // insiste hasta que el anfitrión conteste, por si el saludo se pierde
      const hi = () => { if (G !== g || g.link !== L || g.inRoom) return; if (n++ > 6) { L.close(); return; } L.send({t: 'hola', v: VER, name: ME.name, sp: ME.sp, tok: G.tok, re: G.re}); setTimeout(hi, 1500); }; hi();
    },
    fail: w => { if (G !== g) return; if (again) { lost(); return; } G = null; busy(false); say(w === 'sala' ? 'No encontré esa sala. Revisa el código y que tu amigo la tenga abierta.' : 'No se pudo conectar. Revisa tu internet y prueba otra vez.', 1); },
  }, again ? g.avoid : undefined);
}
function lost() { // se cortó: reintenta solo
  if (G.S && G.S.win >= 0) return;
  G.retry = (G.retry || 0) + 1; G.cut = 1;
  if (G.retry > 8) { quit(); say('Se perdió la conexión con la sala.', 1); return; }
  $('lmsg').textContent = 'Se cortó la conexión. Reconectando…';
  const g = G; setTimeout(() => { if (G === g) joinRoom(g.code, 1); }, 1200);
}
function guestMsg(m) {
  if (m.t === 'no') { const w = {llena: 'Esa sala ya está llena (máximo 4).', empezada: 'Esa partida ya empezó.', version: 'Tienen versiones distintas del juego. Recarguen la página los dos.'}[m.w] || 'No se pudo entrar.'; quit(); say(w, 1); return; }
  if (m.t === 'otro') { G.tok = Red.rid(16); G.link.send({t: 'hola', v: VER, name: ME.name, sp: ME.sp, tok: G.tok, re: 0}); return; }
  if (m.t === 'sala' && Array.isArray(m.s)) {
    G.slots = m.s.slice(0, 4).map(s => ({name: cleanName(s.name), sp: EMPS[s.sp] ? s.sp : 'hormiga', team: clamp(s.team | 0, 0, 3), col: clamp(s.col | 0, 0, 3), bot: s.bot | 0, on: s.on}));
    G.map = MAPS[m.map] ? m.map : 'hormiga'; G.me = m.you | 0; G.cut = 0; busy(false); say(''); G.re = 1; G.inRoom = 1; store.set('sala', {code: G.code, tok: G.tok}); try { sessionStorage.setItem('colonias.pvp.sala', JSON.stringify({code: G.code, tok: G.tok})); } catch (e) {}
    if (!m.play && (!G.S || G.S.win >= 0)) { if (!G.S || G.wantLobby) { G.S = null; G.wantLobby = 0; openLobby(); } else { G.lobbyReady = 1; $('eAgain').textContent = 'Volver a la sala'; } }
    return;
  }
  if (m.t === 'ini' && m.S && Array.isArray(m.S.P)) {
    const fresh = !G.S || G.S.seed !== m.S.seed; G.q = []; G.cut = 0; G.syncAt = 0; Sim.reindex(m.S);
    if (fresh) { G.S = m.S; beginGame(m.S, m.you | 0); } else { G.S = m.S; G.prev = null; }
    return;
  }
  if (m.t === 'arma' && m.cfg && Array.isArray(m.cfg.players)) { if (G.S && G.S.seed === m.cfg.seed) return; const S = Sim.create(m.cfg); G.q = []; G.cut = 0; G.S = S; beginGame(S, m.you | 0); return; }
  if (m.t === 'k' && Array.isArray(m.c)) {
    G.heard = performance.now(); if (!G.S || m.s !== G.S.seed) { askSync(1); return; }
    const next = G.S.t + G.q.length; if (m.n > next) { askSync(); return; }
    for (let i = next - m.n; i < m.c.length; i++) G.q.push(m.c[i]);
  }
}
// pide los turnos que faltan (o la partida completa si algo no coincide)
function askSync(full) { const n = Date.now(); if (G.link && n - (G.syncAt || 0) > 1200) { G.syncAt = n; G.link.send({t: 'sync', n: G.S ? G.S.t + G.q.length : -1, full: full ? 1 : 0}); } }
// el invitado reproduce los turnos a ritmo parejo, y acelera si se quedó atrás
function guestRun(dt) {
  if (G.S.win >= 0) return;
  const relay = !G.link || G.link.via !== 'directa', now = performance.now(); let n = G.q.length;
  if (G.dry) { if (n < (relay ? 4 : 1)) { watch(now); return; } G.dry = 0; }
  G.acc = Math.min(300, (G.acc || 0) + dt * (n > (relay ? 8 : 4) ? 1.6 : n > (relay ? 5 : 2) ? 1.08 : 1)); let burst = n > 25 ? Math.min(60, n - 5) : 0;
  while (G.q.length && (burst > 0 || G.acc >= 100)) {
    if (burst > 0) burst--; else G.acc -= 100;
    const m = G.q[0]; if (m[1] !== undefined && !m.ok && Sim.hash(G.S) !== m[1]) { console.warn('no coincide en', G.S.t); G.syncs = (G.syncs || 0) + 1; m.ok = 1; askSync(1); }
    G.q.shift(); G.lastTurn = now; runTurn(m[0]); if (G.S.win >= 0) return;
  }
  if (!G.q.length && G.acc >= 100) { G.acc = 0; G.dry = 1; }
}
// sin turnos: primero los pide; si la conexión parece viva pero no trae nada, la cambia por otra
function watch(now) {
  const q = now - G.lastTurn; if (!G.link || G.cut) return;
  if (q > 1500) askSync();
  if (q > 7000 && now - (G.swap || 0) > 9000) { G.swap = now; G.avoid = G.link.via === 'directa' ? 'directa' : G.link.mqi; G.link.close(); }
}
function send(c) { // una orden mía
  if (!G.S || G.S.win >= 0) return; const k = Sim.clean(c); if (!k) return;
  if (G.role === 'guest') { if (G.link) G.link.send({t: 'c', c: [k]}); } else G.cmds.push([G.me, k]);
}

// --- pantalla de la sala ---
function openLobby() { closeModals(); show('lobby'); drawLobby(); }
function drawLobby() {
  if (!G || $('lobby').hidden) return; const host = G.role !== 'guest', mine = G.slots[G.me];
  $('codeBox').hidden = G.role === 'solo'; $('codeTx').textContent = G.code;
  let h = ''; for (let i = 0; i < 4; i++) {
    const s = G.slots[i];
    if (!s) { h += `<div class="slot free"><span>${i < 2 && G.role === 'host' ? 'Esperando a un amigo…' : 'Puesto libre'}</span>${host ? '<button class="sm" data-a="bot">+ 🤖 Máquina</button>' : ''}</div>`; continue; }
    const team = `<button class="sm" data-a="team" data-i="${i}" ${host || i === G.me ? '' : 'disabled'}>Equipo ${s.team + 1}</button>`;
    h += `<div class="slot"><span class="dot" style="background:${COLORS[s.col][0]}"></span><img src="${EMPS[s.sp].art}" alt=""><span class="nm"><b>${esc(s.name)}${i === G.me ? ' (tú)' : ''}</b><small>${EMPS[s.sp].n}${i === 0 && G.role !== 'solo' ? ' · anfitrión' : ''}${s.on ? '' : ' · desconectado'}</small></span>${s.bot && host ? `<button class="sm" data-a="lvl" data-i="${i}" aria-label="Cambiar dificultad">🎚️</button><button class="sm" data-a="spb" data-i="${i}" aria-label="Cambiar imperio">${EMPS[s.sp].i}</button><button class="sm" data-a="del" data-i="${i}" aria-label="Quitar">✕</button>` : team}</div>`;
  }
  $('slots').innerHTML = h;
  $('slots').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const i = +b.dataset.i, s = G.slots[i];
    switch (b.dataset.a) {
      case 'bot': G.slots.push(newBot(1)); break; case 'del': G.slots.splice(i, 1); break;
      case 'lvl': s.bot = 3 - s.bot; s.name = s.bot === 1 ? 'Máquina fácil' : 'Máquina normal'; break;
      case 'spb': { const k = Object.keys(EMPS); s.sp = k[(k.indexOf(s.sp) + 1) % 3]; break; }
      case 'team': if (!host) { G.link && G.link.send({t: 'cfg', team: (s.team + 1) % 4}); return; } s.team = (s.team + 1) % 4; break;
    } sendLobby();
  });
  empButtons($('emps2'), mine ? mine.sp : ME.sp, e => { ME.sp = e; saveMe(); if (host) { G.slots[0].sp = e; sendLobby(); } else if (G.link) G.link.send({t: 'cfg', sp: e}); });
  $('maps').innerHTML = Object.entries(MAPS).map(([k, n]) => `<button data-m="${k}" class="${k === G.map ? 'on' : ''}" style="background-image:url(img/mapas/${k}.webp)" ${host ? '' : 'disabled'}>${n}</button>`).join('');
  $('maps').querySelectorAll('button').forEach(b => b.onclick = () => { G.map = b.dataset.m; sendLobby(); });
  const teams = new Set(G.slots.map(s => s.team)).size;
  $('startB').hidden = !host; $('startB').disabled = teams < 2;
  $('lmsg').textContent = !host ? 'Esperando a que el anfitrión comience…' : G.slots.length < 2 ? 'Invita a un amigo o agrega una máquina.' : teams < 2 ? 'Tiene que haber al menos dos equipos distintos.' : 'Los del mismo equipo juegan juntos.';
}
async function share() {
  const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('sala', G.code); if (Red.LOCAL) u.searchParams.set('red', Red.LOCAL);
  const text = `Juguemos Colonias PVP 🐜⚔️ Código: ${G.code}`;
  if (navigator.share) { try { await navigator.share({title: 'Colonias PVP', text, url: u.href}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + ' ' + u.href); $('shareB').textContent = '✓ Enlace copiado'; } catch (e) { $('shareB').textContent = 'Dile el código a tu amigo'; } setTimeout(() => { $('shareB').textContent = '📲 Invitar amigos'; }, 2500);
}
function quit() {
  if (G) { const g = G; G = null; if (g.link) { g.link.send({t: 'adios'}); setTimeout(() => g.link && g.link.close(true), 300); } if (g.role === 'guest') store.set('sala', null); if (g.net) setTimeout(() => g.net.close(), 400); }
  closeModals(); busy(false); say(''); show('home'); drawHome(); if (lock) { lock.release().catch(() => {}); lock = null; }
}
function closeModals() { $('menuM').hidden = $('endM').hidden = true; }

// ======================================================================
//  PARTIDA
// ======================================================================
const cv = $('cv'), ctx = cv.getContext('2d'), mini = $('mini'), mx = mini.getContext('2d');
let VW = 1, VH = 1, DPR = 1, T = 0, lock = null;
function resize() { DPR = Math.min(2, devicePixelRatio || 1); VW = innerWidth; VH = innerHeight; cv.width = VW * DPR; cv.height = VH * DPR; }
addEventListener('resize', resize); resize();
async function keepAwake() { try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && G && G.S) keepAwake(); });

const CELL = 40;
function beginGame(S, me) {
  G.S = S; G.me = me; G.team = S.P[me].team; G.sel = new Set(); G.bsel = 0; G.place = null; G.fx = []; G.prev = null; G.ended = 0; G.boxOn = 0; G.dry = 0; G.lastTurn = performance.now(); G.lobbyReady = 0; G.lt = 0; G.acc = 0; G.pings = []; G.hd = new Map(); G.atkT = new Map(); G.known = new Map(); G.alarm = 0; G.html = '';
  const n = G.fc = Math.ceil(S.W / CELL); G.seen = new Uint8Array(n * n); G.vis = new Uint8Array(n * n); G.fogA = new Float32Array(n * n).fill(1);
  G.fog = document.createElement('canvas'); G.fog.width = G.fog.height = n;
  G.cam = {x: S.P[me].bx, y: S.P[me].by, s: clamp(VW / 480, 0.78, 1.15)};
  for (const sp of new Set(S.P.map(p => p.sp))) { for (const k in LOOK[sp]) img(`img/sprites/${k === 'reina' ? LOOK[sp].reina : LOOK[sp][k][1]}.webp`); for (const k in TILE[sp]) img(`img/tiles/${TILE[sp][k]}.webp`); }
  closeModals(); $('toasts').innerHTML = ''; show('game'); resize(); updateFog(); keepAwake();
  toast('Tus obreras están esperando: tócalas y mándalas por comida 🍎', 'good');
}
function runTurn(cmds) {
  const S = G.S, pv = new Map(); for (const u of S.U) pv.set(u.id, [u.x, u.y]);
  const ev = Sim.step(S, cmds); G.prev = pv; G.stepAt = performance.now();
  for (const u of S.U) { const p = pv.get(u.id); if (p) { const dx = u.x - p[0], dy = u.y - p[1], mv = dx * dx + dy * dy; let h = G.hd.get(u.id); if (!h) G.hd.set(u.id, h = {a: 0, m: 0}); h.m = mv > 0.6 ? 3 : Math.max(0, h.m - 1);
    let a = mv > 0.6 ? Math.atan2(dy, dx) : null; if (a === null && u.tg && u.od !== 'move') { const t = Sim.get(S, u.tg); if (t) a = Math.atan2(t.y - u.y, t.x - u.x); }
    if (a !== null) { let d = a - h.a; d = Math.atan2(Math.sin(d), Math.cos(d)); h.a += d * 0.5; } } }
  if (S.t % 3 === 0) updateFog();
  for (const e of ev) onEvent(e);
  for (const id of [...G.sel]) if (!Sim.get(S, id)) G.sel.delete(id);
  if (G.bsel && !Sim.get(S, G.bsel)) G.bsel = 0;
  if (S.win >= 0 && !G.ended) { G.ended = 1; const g = G; setTimeout(() => { if (G === g && G.S === S) showEnd(); }, 1600); }
}
const cellOf = (x, y) => clamp(Math.floor(y / CELL), 0, G.fc - 1) * G.fc + clamp(Math.floor(x / CELL), 0, G.fc - 1);
const seesAll = () => G.S.win >= 0 || !G.S.P.some(p => p.alive && p.team === G.team);
const visible = e => seesAll() || G.vis[cellOf(e.x, e.y)];
const friend = o => G.S.P[o].team === G.team;
function updateFog() {
  const S = G.S, n = G.fc, v = G.vis; v.fill(0);
  const lit = (x, y, r) => { const c = Math.ceil(r / CELL), cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), q = (r / CELL) ** 2; for (let j = -c; j <= c; j++) for (let i = -c; i <= c; i++) { const a = cx + i, b = cy + j; if (a >= 0 && b >= 0 && a < n && b < n && i * i + j * j <= q) { v[b * n + a] = 1; G.seen[b * n + a] = 1; } } };
  for (const u of S.U) if (friend(u.o)) lit(u.x, u.y, Sim.UNITS[u.k].see); for (const b of S.B) if (friend(b.o)) lit(b.x, b.y, b.dn ? Sim.BUILDS[b.bk].see : 90);
  // los edificios enemigos que ya viste se recuerdan
  for (const b of S.B) if (!friend(b.o) && v[cellOf(b.x, b.y)]) G.known.set(b.id, 1);
}
function mark(x, y, c) { G.fx.push({t: 'mark', x, y, c, a: T}); }
function onEvent(e) {
  const S = G.S, on = e.x !== undefined && visible(e);
  switch (e.t) {
    case 'shot': if (visible(e) || visible({x: e.x2, y: e.y2})) G.fx.push({t: 'shot', x: e.x, y: e.y, x2: e.x2, y2: e.y2, c: {abeja: '#c8641e', hormiga: '#b8f04a', termita: '#f4e6c0'}[S.P[e.o].sp], a: T}); break;
    case 'hit': if (on && G.fx.length < 250) G.fx.push({t: 'hit', x: e.x + Math.random() * 14 - 7, y: e.y + Math.random() * 14 - 7, a: T});
      if (e.o === G.me && T - G.alarm > 9) { const p = toScreen(e.x, e.y); if (p.x < 0 || p.y < 0 || p.x > VW || p.y > VH) { G.alarm = T; toast(e.b ? '⚠️ ¡Atacan tus edificios!' : '⚠️ ¡Te atacan!', 'bad'); G.pings.push({x: e.x, y: e.y, a: T}); if (navigator.vibrate) navigator.vibrate(80); } } break;
    case 'die': if (on) G.fx.push({t: 'die', x: e.x, y: e.y, b: e.b, k: e.k, sp: S.P[e.o].sp, a: T, r: Math.random() * 6}); G.hd.delete(e.id); break;
    case 'built': if (e.o === G.me) toast(`${BINFO[e.k][0]} lista ✓`.replace('Almacén lista', 'Almacén listo').replace('Cuartel lista', 'Cuartel listo').replace('Cultivo lista', 'Cultivo listo'), 'good'); break;
    case 'age': toast(e.o === G.me ? `🎉 ¡Llegaste a la Edad ${'I'.repeat(e.a)}! ${e.a === 2 ? 'Ya puedes criar tiradoras y levantar torres.' : 'Ya puedes criar soldados gigantes y tus ataques pegan 25% más.'}` : `${S.P[e.o].name} llegó a la Edad ${'I'.repeat(e.a)}`, e.o === G.me ? 'good' : ''); break;
    case 'fall': toast(e.o === G.me ? '💀 Cayó tu reina' : `👑 Cayó la colonia de ${S.P[e.o].name}`, e.o === G.me ? 'bad' : 'good'); break;
    case 'no': if (e.o === G.me) toast('No se pudo construir ahí', 'bad'); break;
  }
}
const toScreen = (x, y) => ({x: (x - G.cam.x) * G.cam.s + VW / 2, y: (y - G.cam.y) * G.cam.s + VH / 2});
const toWorld = (x, y) => ({x: (x - VW / 2) / G.cam.s + G.cam.x, y: (y - VH / 2) / G.cam.s + G.cam.y});
function clampCam() { const W = G.S.W, c = G.cam; c.s = clamp(c.s, Math.max(0.3, Math.min(VW, VH) / (W + 200)), 1.8); c.x = clamp(c.x, 0, W); c.y = clamp(c.y, 0, W + 120 / c.s); }

// ----- dibujo -----
const BIG = 1.35; // tamaño de los bichos en pantalla
const ROW = {quieta: 0, caminar: 1, volar: 2, trabajar: 3, atacar: 4, morir: 5}, FPS = [5, 10, 16, 7, 10, 6];
function sprite(name, x, y, ang, row, size, seed, fr) {
  const m = img(`img/sprites/${name}.webp`); if (!ready(m)) { ctx.fillStyle = '#3a2010'; ctx.beginPath(); ctx.arc(x, y, size * 0.2, 0, 7); ctx.fill(); return; }
  const f = m.naturalWidth / 6, i = fr !== undefined ? fr : Math.floor(T * FPS[row] + seed * 1.7) % 6;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.PI / 2 + (row === 3 && !name.includes('/') ? Math.PI : 0));
  ctx.drawImage(m, i * f, row * f, f, f, -size / 2, -size / 2, size, size); ctx.restore();
}
function bar(x, y, w, k, c) { ctx.fillStyle = '#000b'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = c || (k > 0.6 ? '#8fd16a' : k > 0.3 ? '#ffd23f' : '#ff6b5a'); ctx.fillRect(x - w / 2, y, w * clamp(k, 0, 1), 4); }
function tile(n, x, y, r, hex) {
  const m = img(`img/tiles/${n}.webp`); if (!ready(m)) return;
  if (hex) { const w = r * 1.8, h = w * m.naturalHeight / m.naturalWidth; ctx.drawImage(m, x - w / 2, y - h / 2, w, h); return; }
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.drawImage(m, x - r, y - r, r * 2, r * 2); ctx.restore();
}
function drawBuild(b) {
  const P = G.S.P[b.o], sp = P.sp, D = Sim.BUILDS[b.bk], r = D.r, col = COLORS[P.col][0], hex = sp === 'abeja', L = LOOK[sp], nx = b.x, ny = b.y;
  ctx.save(); if (!b.dn && !b.ghost) ctx.globalAlpha = 0.55 + 0.35 * b.pr / D.time; if (b.ghost) ctx.globalAlpha = 0.75;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(nx + 4, ny + r * 0.25, r * 1.16, r * 1.05, 0, 0, 7); ctx.fill();
  // base con el color del jugador
  ctx.fillStyle = {abeja: '#5a3519', hormiga: '#4a3622', termita: '#8a4a26'}[sp]; ctx.beginPath(); ctx.arc(nx, ny, r * 1.08, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1a0e06'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = b.ghost ? (b.ok ? '#8fff6a' : '#ff4a3a') : col; ctx.stroke();
  if (hex && b.bk === 'nido') { const q = r * 0.56, around = ['abeja-miel', 'abeja-operculada', 'abeja-polen', 'abeja-mieltapada', 'abeja-larva', 'abeja-nectar']; for (let i = 0; i < 6; i++) tile(around[i], nx + Math.cos(i * 1.0472) * q, ny + Math.sin(i * 1.0472) * q, r * 0.32, 1); tile('abeja-real', nx, ny, r * 0.42, 1); }
  else tile(TILE[sp][b.bk], nx, ny, hex ? r * 0.98 : r * 0.97, hex);
  if (b.dn || b.ghost) {
    if (b.bk === 'nido') sprite(L.reina, nx, ny, -Math.PI / 2, 0, sp === 'termita' ? 74 : 62, b.id);
    if (b.bk === 'cultivo') { const m = img(`img/recursos/${sp === 'abeja' ? 'trebol' : 'hongos'}.webp`); if (ready(m)) for (const [i, j] of [[-10, -9], [11, -5], [0, 11]]) ctx.drawImage(m, nx + i - 13, ny + j - 13, 26, 26); }
    if (b.bk === 'cuartel') sprite(L.guerrera[1], nx, ny, -Math.PI / 2, 0, 42, b.id);
    if (b.bk === 'torre') sprite(L.tiradora[1], nx, ny - 3, b.id, 0, 34, b.id);
    if (b.bk === 'almacen' && sp === 'termita') { const m = img('img/recursos/aserrin.webp'); if (ready(m)) ctx.drawImage(m, nx - 18, ny - 18, 36, 36); }
  }
  ctx.restore(); if (b.ghost) return;
  // banderín
  ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(nx + r * 0.7, ny - r * 0.6); ctx.lineTo(nx + r * 0.7, ny - r * 0.6 - 24); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(nx + r * 0.7, ny - r * 0.6 - 24); ctx.lineTo(nx + r * 0.7 + 16, ny - r * 0.6 - 19 + Math.sin(T * 4 + b.id) * 1.5); ctx.lineTo(nx + r * 0.7, ny - r * 0.6 - 13); ctx.fill();
  const hp = b.hp / Sim.buildHp(sp, b.bk), sel = G.bsel === b.id;
  if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -T * 14; ctx.beginPath(); ctx.arc(nx, ny, r * 1.08 + 7, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  if (!b.dn) bar(nx, ny - r - 14, r * 1.6, b.pr / D.time, '#ffcf5a'); else if (hp < 0.995 || sel) bar(nx, ny - r - 14, r * 1.6, hp);
  if (b.bk === 'nido') { ctx.font = '900 15px "Trebuchet MS",system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#000b'; ctx.strokeText(P.name, nx, ny + r + 22); ctx.fillStyle = '#fff4dc'; ctx.fillText(P.name, nx, ny + r + 22); }
}
function drawUnit(u, al) {
  const S = G.S, P = S.P[u.o], L = LOOK[P.sp][u.k], p = G.prev && G.prev.get(u.id), x = p ? p[0] + (u.x - p[0]) * al : u.x, y = p ? p[1] + (u.y - p[1]) * al : u.y, r = Sim.UNITS[u.k].r, col = COLORS[P.col][0], h = G.hd.get(u.id) || {a: 0, m: 0}, sel = G.sel.has(u.id);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 3, r * 1.25, r * 1.1, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = col; ctx.fillStyle = col + '40'; ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, 7); ctx.fill(); ctx.stroke();
  if (sel) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * 1.35 + 3.5, 0, 7); ctx.stroke(); }
  const fly = P.sp === 'abeja', row = h.m ? (fly ? ROW.volar : ROW.caminar) : u.od === 'attack' ? ROW.atacar : u.od === 'gather' || u.od === 'build' ? ROW.trabajar : ROW.quieta;
  sprite(L[1], x, fly && h.m ? y - 4 : y, h.a, row, L[2] * BIG, u.id);
  if (u.c > 0 && u.k === 'obrera') { ctx.fillStyle = ['#ff7a5a', '#b07a3a', '#6ac8ff'][u.ct]; ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + Math.cos(h.a) * 13, y + Math.sin(h.a) * 13, 4, 0, 7); ctx.fill(); ctx.stroke(); }
  const hp = u.hp / Sim.unitHp(P.sp, u.k); if (hp < 0.99 || sel) bar(x, y - r * 1.35 - 9, r * 2.4, hp);
}
function drawNode(n) {
  const m = img(`img/recursos/${NODE_ART[n.rt][n.art] || NODE_ART[n.rt][0]}.webp`), k = 0.7 + 0.3 * n.am / n.mx, s = n.r * 2.9 * k;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(n.x + 3, n.y + n.r * 0.5, n.r * 1.2 * k, n.r * 0.8 * k, 0, 0, 7); ctx.fill();
  if (ready(m)) ctx.drawImage(m, n.x - s / 2, n.y - s / 2, s, s);
  ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#000a'; ctx.beginPath(); ctx.arc(n.x + n.r, n.y - n.r, 10, 0, 7); ctx.fill(); ctx.fillText(RI[n.rt], n.x + n.r, n.y - n.r + 4.5);
}
function drawFx() {
  G.fx = G.fx.filter(f => {
    const a = T - f.a;
    if (f.t === 'shot') { if (a > 0.28) return false; const k = a / 0.28; ctx.fillStyle = f.c; ctx.strokeStyle = '#0006'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(f.x + (f.x2 - f.x) * k, f.y + (f.y2 - f.y) * k - Math.sin(k * 3.14) * 16, 4.5, 0, 7); ctx.fill(); ctx.stroke(); return true; }
    if (f.t === 'hit') { if (a > 0.25) return false; ctx.strokeStyle = `rgba(255,240,190,${1 - a * 4})`; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 4; i++) { const g = i * 1.57 + f.x; ctx.moveTo(f.x + Math.cos(g) * 3, f.y + Math.sin(g) * 3); ctx.lineTo(f.x + Math.cos(g) * (5 + a * 30), f.y + Math.sin(g) * (5 + a * 30)); } ctx.stroke(); return true; }
    if (f.t === 'die') { const D = f.b ? 1.4 : 1.6; if (a > D) return false; ctx.save(); ctx.globalAlpha = clamp((D - a) * 1.5, 0, 1);
      if (f.b) { ctx.fillStyle = '#8a6a48'; for (let i = 0; i < 12; i++) { const g = i * 0.52 + f.r, d = 14 + a * 50 * (0.5 + (i % 4) / 4); ctx.beginPath(); ctx.arc(f.x + Math.cos(g) * d, f.y + Math.sin(g) * d, 13 - a * 7, 0, 7); ctx.fill(); } }
      else { const L = LOOK[f.sp][f.k]; sprite(L[1], f.x, f.y, f.r, ROW.morir, L[2] * BIG, 0, Math.min(5, Math.floor(a * 8))); }
      ctx.restore(); return true; }
    if (f.t === 'mark') { if (a > 0.5) return false; ctx.strokeStyle = f.c; ctx.globalAlpha = 1 - a * 2; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 24 - a * 34, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return true; }
    return false;
  });
}
function render(dt) {
  const S = G.S, c = G.cam, W = S.W; clampCam();
  const al = clamp((performance.now() - (G.stepAt || 0)) / 100, 0, 1);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#140b05'; ctx.fillRect(0, 0, VW, VH);
  ctx.setTransform(DPR * c.s, 0, 0, DPR * c.s, DPR * (VW / 2 - c.x * c.s), DPR * (VH / 2 - c.y * c.s));
  const a = toWorld(0, 0), z = toWorld(VW, VH), see = (e, r) => e.x > a.x - r && e.y > a.y - r && e.x < z.x + r && e.y < z.y + r;
  // suelo: el fondo pintado, en espejo para que no se note la unión
  const g = img(`img/mapas/${S.map}.webp`);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, W); ctx.clip();
  if (ready(g)) { const w = 1200, h = w * g.naturalHeight / g.naturalWidth; for (let i = 0; i * w < W; i++) for (let j = 0; j * h < W; j++) { if ((i + 1) * w < a.x || i * w > z.x || (j + 1) * h < a.y || j * h > z.y) continue; ctx.save(); ctx.translate(i % 2 ? (i + 1) * w : i * w, j % 2 ? (j + 1) * h : j * h); ctx.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); ctx.drawImage(g, 0, 0, w + 0.5, h + 0.5); ctx.restore(); } }
  ctx.fillStyle = 'rgba(20,12,4,.16)'; ctx.fillRect(0, 0, W, W);
  const all = seesAll(), seen = e => all || G.seen[cellOf(e.x, e.y)];
  const rk = img('img/recursos/piedra.webp'); if (ready(rk)) for (const k of S.K) if (see(k, 60) && seen(k)) ctx.drawImage(rk, k.x - k.r * 1.35, k.y - k.r * 1.35, k.r * 2.7, k.r * 2.7);
  for (const n of S.N) if (see(n, 80) && seen(n)) drawNode(n);
  const b0 = G.bsel && Sim.get(S, G.bsel);
  if (b0 && b0.o === G.me && (b0.rx || b0.ry)) { ctx.strokeStyle = '#ffffff90'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b0.rx, b0.ry); ctx.stroke(); ctx.setLineDash([]); ctx.font = '20px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🚩', b0.rx, b0.ry); }
  for (const b of S.B) if (see(b, 120) && (all || friend(b.o) || G.known.has(b.id))) drawBuild(b);
  for (const u of S.U) if (see(u, 50) && (friend(u.o) || visible(u))) drawUnit(u, al);
  drawFx();
  if (G.place) { const p = G.place; p.ok = Sim.canPlace(S, G.me, p.k, p.x, p.y) && seen(p); drawBuild({id: 1, o: G.me, bk: p.k, x: p.x, y: p.y, ghost: 1, ok: p.ok}); if (Sim.BUILDS[p.k].range) { ctx.strokeStyle = '#ffffff60'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, Sim.BUILDS[p.k].range, 0, 7); ctx.stroke(); } }
  // niebla
  if (!all) {
    const n = G.fc, fx = G.fog.getContext('2d'), d = fx.createImageData(n, n), k = Math.min(1, dt * 5);
    for (let i = 0; i < n * n; i++) { const to = G.vis[i] ? 0 : G.seen[i] ? 0.45 : 1; G.fogA[i] += (to - G.fogA[i]) * k; d.data[i * 4] = 14; d.data[i * 4 + 1] = 8; d.data[i * 4 + 2] = 3; d.data[i * 4 + 3] = G.fogA[i] * 255; }
    fx.putImageData(d, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(G.fog, 0, 0, n * CELL, n * CELL);
  }
  ctx.restore();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 6; ctx.strokeRect(-3, -3, W + 6, W + 6);
  if (box) { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#ffffff22'; ctx.lineWidth = 1.5; const w = box.x2 - box.x, h = box.y2 - box.y; ctx.fillRect(box.x, box.y, w, h); ctx.strokeRect(box.x, box.y, w, h); }
}
function drawMini() {
  const S = G.S, q = 232 / S.W, all = seesAll(), g = img(`img/mapas/${S.map}.webp`); mx.fillStyle = '#2a1a0e'; mx.fillRect(0, 0, 232, 232); if (ready(g)) { mx.globalAlpha = 0.6; mx.drawImage(g, 0, 0, 232, 232); mx.globalAlpha = 1; }
  for (const n of S.N) if (all || G.seen[cellOf(n.x, n.y)]) { mx.fillStyle = ['#ff8a5a', '#d09a50', '#7ad8ff'][n.rt]; mx.fillRect(n.x * q - 2.5, n.y * q - 2.5, 5, 5); }
  if (!all) { mx.imageSmoothingEnabled = true; mx.drawImage(G.fog, 0, 0, G.fc * CELL * q, G.fc * CELL * q); }
  for (const b of S.B) if (all || friend(b.o) || G.known.has(b.id)) { const r = b.bk === 'nido' ? 9 : 5; mx.fillStyle = '#000'; mx.fillRect(b.x * q - r - 1, b.y * q - r - 1, r * 2 + 2, r * 2 + 2); mx.fillStyle = COLORS[S.P[b.o].col][0]; mx.fillRect(b.x * q - r, b.y * q - r, r * 2, r * 2); }
  for (const u of S.U) if (friend(u.o) || visible(u)) { mx.fillStyle = COLORS[S.P[u.o].col][0]; mx.fillRect(u.x * q - 2, u.y * q - 2, 4, 4); }
  G.pings = G.pings.filter(p => T - p.a < 6); for (const p of G.pings) { mx.strokeStyle = '#ff4a3a'; mx.lineWidth = 4; mx.beginPath(); mx.arc(p.x * q, p.y * q, 8 + (T * 20 % 16), 0, 7); mx.stroke(); }
  const a = toWorld(0, 0), z = toWorld(VW, VH); mx.strokeStyle = '#fff'; mx.lineWidth = 2; mx.strokeRect(a.x * q, a.y * q, (z.x - a.x) * q, (z.y - a.y) * q);
}

// ----- panel de abajo -----
const costTx = c => c.map((v, i) => v ? v + RI[i] : '').filter(Boolean).join(' ');
const plural = n => n.split(' ').map(w => /[aeiouáéíóú]$/.test(w) ? w + 's' : /s$/.test(w) ? w : w + 'es').join(' ').replace('Lanzapropóleos', 'Lanzapropóleo').replace('Granes', 'Grandes');
const selU = () => [...G.sel].map(i => Sim.get(G.S, i)).filter(Boolean);
const ids = a => a.map(u => u.id);
let panelDown = false;
function drawHud() {
  const S = G.S, P = S.P[G.me], pop = Sim.popOf(S, G.me), cap = Sim.capOf(S, G.me);
  const top = RI.map((r, i) => `<div class="chip">${r} ${Math.floor(P.res[i])}</div>`).join('') + `<div class="chip${pop >= cap ? ' low' : ''}">${EMPS[P.sp].i} ${pop}<small>/${cap}</small></div><div class="chip">Edad ${'I'.repeat(P.age)} <small>${Math.floor(S.t / 600)}:${String(Math.floor(S.t / 10) % 60).padStart(2, '0')}</small></div>`;
  if (G.topH !== top) $('top').innerHTML = G.topH = top;
  const id = S.U.filter(u => u.o === G.me && u.k === 'obrera' && u.od === 'idle').length, em = $('qIdle').querySelector('em'); em.hidden = !id; em.textContent = id;
  $('qBox').classList.toggle('on', !!G.boxOn);
  let lag = ''; if (G.role === 'guest' && S.win < 0) { if (!G.link || G.cut) lag = '📡 Reconectando…'; else if (performance.now() - G.lastTurn > 2500) lag = `Esperando al anfitrión… (${G.link.via}${G.link.mqi !== undefined ? ' ' + (G.link.mqi + 1) : ''})`; } $('lagB').hidden = !lag; if (lag) $('lagB').textContent = lag;
  if (panelDown) return;
  let h = ''; const us = selU(), b = G.bsel && Sim.get(S, G.bsel), card = (act, art, n, c, off, ttl) => `<button class="card${off ? ' off' : ''}" data-act="${act}" title="${ttl || ''}">${art}<span>${n}</span><span class="c">${c}</span></button>`, im = s => `<img src="${s}" alt="">`;
  const X = '<button class="x" data-act="none" aria-label="Cerrar">✕</button>';
  if (!P.alive || S.win >= 0) h = '';
  else if (G.place) { const k = G.place.k; h = `<div class="ph"><span class="t">${BINFO[k][1]} ${BINFO[k][0]}<small>Toca o arrastra para elegir el lugar</small></span>${X}</div><div class="row" style="margin-top:6px"><button class="go" data-act="ok" style="padding:10px;font-size:16px" ${G.place.ok ? '' : 'disabled'}>${G.place.ok ? 'Construir aquí' : 'Aquí no se puede'}</button></div>`; }
  else if (b && b.o === G.me) {
    const D = Sim.BUILDS[b.bk], hp = `${Math.ceil(b.hp)}/${Sim.buildHp(P.sp, b.bk)} ❤️`;
    h = `<div class="ph"><span class="t">${BINFO[b.bk][1]} ${BINFO[b.bk][0]}<small>${b.dn ? hp + ' · ' + (Object.values(Sim.UNITS).some(u => u.at === b.bk) ? 'Toca el mapa: ahí irán al nacer 🚩' : BINFO[b.bk][2]) : 'En construcción. Manda obreras tocándolo.'}</small></span>${X}</div>`;
    if (b.dn) {
      let cs = ''; for (const k in Sim.UNITS) if (Sim.UNITS[k].at === b.bk) { const co = Sim.cost(P.sp, k), lk = P.age < Sim.UNITS[k].age; cs += card('t:' + k, im(cardImg(P.sp, k)), LOOK[P.sp][k][0], lk ? '🔒 Edad ' + 'I'.repeat(Sim.UNITS[k].age) : costTx(co), lk || !Sim.canPay(P, co), UINFO[k]); }
      if (b.bk === 'nido' && P.age < 3) { const k = 'edad' + (P.age + 1), co = Sim.cost(P.sp, k); cs += card('t:' + k, '<span class="em">⬆️</span>', 'Edad ' + 'I'.repeat(P.age + 1), b.q.includes(k) ? 'Avanzando' : costTx(co), b.q.includes(k) || !Sim.canPay(P, co)); }
      if (cs) h += `<div class="cards">${cs}</div>`;
      if (b.q.length) h += `<div class="q">${b.q.map((k, i) => `<button data-act="x:${i}" aria-label="Cancelar">${k[0] === 'e' && k[1] === 'd' ? '⬆️' : im(cardImg(P.sp, k))}</button>`).join('')}<span class="bar"><i id="qBar"></i></span>${pop >= cap && b.q[0].slice(0, 4) !== 'edad' ? '<b style="color:#ff9a8a">Falta 🥚 guardería</b>' : ''}</div>`;
    }
  } else if (b) h = `<div class="ph"><span class="t">${BINFO[b.bk][1]} ${BINFO[b.bk][0]} de ${esc(S.P[b.o].name)}<small>${Math.ceil(b.hp)}/${Sim.buildHp(S.P[b.o].sp, b.bk)} ❤️</small></span>${X}</div>`;
  else if (us.length) {
    const cn = {}; for (const u of us) cn[u.k] = (cn[u.k] || 0) + 1; const W = us.filter(u => u.k === 'obrera'), mil = us.some(u => Sim.UNITS[u.k].mil);
    h = `<div class="ph"><span class="t">${Object.entries(cn).map(([k, n]) => `${n} ${n > 1 ? plural(LOOK[P.sp][k][0]) : LOOK[P.sp][k][0]}`).join(' · ')}<small>${W.length === us.length ? 'Toca un recurso para juntar, o elige qué construir' : us.length === 1 ? UINFO[us[0].k] : G.calm ? 'Van a donde toques sin pelear' : 'Van a donde toques y pelean en el camino'}</small></span>${mil ? `<button class="x" style="width:auto;padding:0 9px" data-act="calm">${G.calm ? '🏃 Solo moverse' : '⚔️ Avanzar'}</button>` : ''}${X}</div>`;
    if (W.length) { let cs = ''; for (const k in Sim.BUILDS) if (k !== 'nido') { const D = Sim.BUILDS[k], lk = P.age < D.age; cs += card('b:' + k, `<span class="em">${BINFO[k][1]}</span>`, BINFO[k][0], lk ? '🔒 Edad II' : costTx(D.cost), lk || !Sim.canPay(P, D.cost), BINFO[k][2]); } h += `<div class="cards">${cs}</div>`; }
  }
  if (h !== G.html) { const old = $('panel').querySelector('.cards'), sc = old ? old.scrollLeft : 0; $('panel').innerHTML = G.html = h; const nw = $('panel').querySelector('.cards'); if (nw) nw.scrollLeft = sc; $('panel').hidden = !h; }
  const qb = $('qBar'); if (qb && b && b.q.length) qb.style.width = 100 * b.qt / Sim.prodTime(b.q[0]) + '%';
}
$('panel').addEventListener('pointerdown', () => { panelDown = true; }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { setTimeout(() => { panelDown = false; }, 30); });
$('panel').addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t || !G || !G.S) return; const [a, v] = t.dataset.act.split(':'), S = G.S, P = S.P[G.me];
  if (a === 'none') { if (G.place) G.place = null; else { G.sel.clear(); G.bsel = 0; } }
  else if (a === 'calm') G.calm = !G.calm;
  else if (a === 'x') send(['x', G.bsel, +v]);
  else if (a === 't') {
    const ed = v.slice(0, 4) === 'edad', co = Sim.cost(P.sp, v), b = Sim.get(S, G.bsel); if (!b) return;
    if (!ed && P.age < Sim.UNITS[v].age) toast(`${LOOK[P.sp][v][0]}: necesitas la Edad ${'I'.repeat(Sim.UNITS[v].age)}. Se avanza desde el nido.`); else if (b.q.length >= Sim.Q_MAX) toast('La fila está llena', 'bad'); else if (!Sim.canPay(P, co)) toast('Te falta ' + co.map((c, i) => P.res[i] < c ? Math.ceil(c - P.res[i]) + RI[i] : '').filter(Boolean).join(' '), 'bad'); else send(['t', G.bsel, v]);
  } else if (a === 'b') {
    const D = Sim.BUILDS[v]; if (P.age < D.age) toast(`${BINFO[v][0]}: necesitas la Edad II. Se avanza desde el nido.`); else if (!Sim.canPay(P, D.cost)) toast('Te falta ' + D.cost.map((c, i) => P.res[i] < c ? Math.ceil(c - P.res[i]) + RI[i] : '').filter(Boolean).join(' '), 'bad');
    else { G.place = {k: v, x: Math.round(G.cam.x), y: Math.round(G.cam.y)}; const w = selU()[0]; snapPlace(w); }
  } else if (a === 'ok' && G.place) { const p = G.place, w = selU().filter(u => u.k === 'obrera'); if (p.ok && w.length) { send(['b', ids(w), p.k, p.x, p.y]); mark(p.x, p.y, '#ffcf5a'); } G.place = null; }
  G.html = null; panelDown = false; drawHud();
});
// propone el lugar libre más cercano al centro de la pantalla
function snapPlace() { const p = G.place, x = p.x, y = p.y; for (let r = 0; r < 260; r += 20) for (let i = 0; i < (r ? 12 : 1); i++) { const a = i * 0.5236, nx = Math.round(x + Math.cos(a) * r), ny = Math.round(y + Math.sin(a) * r); if (Sim.canPlace(G.S, G.me, p.k, nx, ny) && G.seen[cellOf(nx, ny)]) { p.x = nx; p.y = ny; return; } } }
function pickU(list) { G.sel = new Set(ids(list)); G.bsel = 0; G.place = null; G.html = null; }
$('qHome').onclick = () => { const b = G.S.B.find(b => b.o === G.me && b.bk === 'nido'); if (!b) return; G.cam.x = b.x; G.cam.y = b.y; G.sel.clear(); G.place = null; G.bsel = b.id; };
$('qIdle').onclick = () => { const l = G.S.U.filter(u => u.o === G.me && u.k === 'obrera' && u.od === 'idle'); if (!l.length) { toast('Todas tus obreras están trabajando 👍'); return; } pickU(l); G.cam.x = l[0].x; G.cam.y = l[0].y; };
$('qArmy').onclick = () => { const l = G.S.U.filter(u => u.o === G.me && Sim.UNITS[u.k].mil && u.k !== 'exploradora'); if (!l.length) { toast('Todavía no tienes tropas. Construye un cuartel ⚔️'); return; } pickU(l); };
$('qBox').onclick = () => { G.boxOn = !G.boxOn; if (G.boxOn) toast('Arrastra un cuadro sobre tus bichos'); };

// ----- toques -----
const pts = new Map(); let box = null, drag = null, pin = null, lastTap = {t: 0};
function near(list, p, px, ok) { let best = null, bd = 1e9; for (const e of list) { if (!ok(e)) continue; const r = (e.bk ? Sim.BUILDS[e.bk].r : e.k ? Sim.UNITS[e.k].r : e.r), d = Math.hypot(e.x - p.x, e.y - p.y) - r; if (d < px / G.cam.s && d < bd) { bd = d; best = e; } } return best; }
function tap(sx, sy, right) {
  const S = G.S, p = toWorld(sx, sy), P = S.P[G.me]; if (S.win >= 0 || !P.alive) return;
  if (G.place) { G.place.x = Math.round(p.x); G.place.y = Math.round(p.y); return; }
  const us = selU(), W = us.filter(u => u.k === 'obrera'), M = us.filter(u => u.k !== 'obrera');
  const eu = near(S.U, p, 14, u => !friend(u.o) && visible(u)), eb = near(S.B, p, 6, b => !friend(b.o) && (G.known.has(b.id) || visible(b)));
  const mu = right ? null : near(S.U, p, 14, u => u.o === G.me), mb = near(S.B, p, 6, b => b.o === G.me), nd = near(S.N, p, 10, n => G.seen[cellOf(n.x, n.y)]);
  if (us.length && (eu || eb)) { const t = eu || eb; send(['a', ids(us), t.id]); mark(t.x, t.y, '#ff5a4a'); return; }
  if (mu && !(W.length && (nd || (mb && (!mb.dn || mb.bk === 'cultivo'))) && !G.sel.has(mu.id))) {
    const now = performance.now(); if (lastTap.k === mu.k && now - lastTap.t < 380) { pickU(S.U.filter(u => { const q = toScreen(u.x, u.y); return u.o === G.me && u.k === mu.k && q.x > 0 && q.y > 0 && q.x < VW && q.y < VH; })); lastTap = {t: 0}; } else { pickU([mu]); lastTap = {t: now, k: mu.k}; } return;
  }
  if (us.length) {
    if (mb && W.length && (!mb.dn || mb.hp < Sim.buildHp(P.sp, mb.bk) - 1)) { send(['r', ids(W), mb.id]); mark(mb.x, mb.y, '#8fff6a'); return; }
    if (mb && W.length && mb.bk === 'cultivo') { send(['g', ids(W), mb.id]); mark(mb.x, mb.y, '#8fff6a'); return; }
    if (mb && !right) { G.sel.clear(); G.bsel = mb.id; return; }
    if (nd && W.length) { send(['g', ids(W), nd.id]); mark(nd.x, nd.y, '#8fff6a'); if (M.length) send(['m', ids(M), p.x, p.y, G.calm ? 0 : 1]); return; }
    send(['m', ids(us), clamp(p.x, 0, S.W), clamp(p.y, 0, S.W), G.calm ? 0 : 1]); mark(p.x, p.y, G.calm || !M.length ? '#fff' : '#ffb04a'); return;
  }
  if (mb && mb.id !== G.bsel) { G.bsel = mb.id; return; }
  const b = G.bsel && Sim.get(S, G.bsel);
  if (b && b.o === G.me && b.dn && Object.values(Sim.UNITS).some(u => u.at === b.bk) && !mb) { send(['p', b.id, clamp(p.x, 0, S.W), clamp(p.y, 0, S.W), nd ? nd.id : 0]); mark(p.x, p.y, '#fff'); return; }
  if (eb) { G.bsel = eb.id; return; }
  if (nd) { toast(`${RI[nd.rt]} ${NODE_NAME[nd.rt][nd.art] || ''}: quedan ${nd.am}`); return; }
  G.bsel = 0;
}
cv.addEventListener('pointerdown', e => {
  if (!G || !G.S) return; try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (pts.size === 1) {
    const mouse = e.pointerType === 'mouse'; drag = {x: e.clientX, y: e.clientY, cx: G.cam.x, cy: G.cam.y, mv: 0, b: e.button};
    if (G.place) { const p = toWorld(e.clientX, e.clientY); if (Math.hypot(p.x - G.place.x, p.y - G.place.y) < 70) { drag.ghost = 1; drag.gx = G.place.x - p.x; drag.gy = G.place.y - p.y; } }
    else if (G.boxOn || (mouse && e.button === 0)) drag.box = 1;
  } else if (pts.size === 2) { box = null; drag = null; const [a, b] = [...pts.values()]; pin = {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: G.cam.s, w: toWorld((a.x + b.x) / 2, (a.y + b.y) / 2)}; }
});
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p || !G || !G.S) return; p.x = e.clientX; p.y = e.clientY;
  if (pin && pts.size >= 2) { const [a, b] = [...pts.values()]; G.cam.s = pin.s * Math.hypot(a.x - b.x, a.y - b.y) / pin.d; clampCam(); G.cam.x = pin.w.x - ((a.x + b.x) / 2 - VW / 2) / G.cam.s; G.cam.y = pin.w.y - ((a.y + b.y) / 2 - VH / 2) / G.cam.s; return; }
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.mv && Math.hypot(dx, dy) < 9) return; drag.mv = 1;
  if (drag.ghost && G.place) { const w = toWorld(e.clientX, e.clientY); G.place.x = Math.round(w.x + drag.gx); G.place.y = Math.round(w.y + drag.gy); }
  else if (drag.box) box = {x: drag.x, y: drag.y, x2: e.clientX, y2: e.clientY};
  else { G.cam.x = drag.cx - dx / G.cam.s; G.cam.y = drag.cy - dy / G.cam.s; }
});
function up(e) {
  if (!pts.delete(e.pointerId)) return; if (!G || !G.S) { drag = box = pin = null; return; }
  if (pin) { if (!pts.size) pin = null; drag = null; return; }
  if (box) {
    const a = toWorld(Math.min(box.x, box.x2), Math.min(box.y, box.y2)), b = toWorld(Math.max(box.x, box.x2), Math.max(box.y, box.y2)); box = null; G.boxOn = 0;
    let l = G.S.U.filter(u => u.o === G.me && u.x > a.x - 8 && u.x < b.x + 8 && u.y > a.y - 8 && u.y < b.y + 8); const mil = l.filter(u => Sim.UNITS[u.k].mil); if (mil.length) l = mil; if (l.length) pickU(l);
  } else if (drag && !drag.mv && e.type !== 'pointercancel') tap(e.clientX, e.clientY, drag.b === 2);
  drag = null;
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (!G || !G.S) return; e.preventDefault(); const w = toWorld(e.clientX, e.clientY); G.cam.s *= Math.exp(-e.deltaY * 0.0012); clampCam(); G.cam.x = w.x - (e.clientX - VW / 2) / G.cam.s; G.cam.y = w.y - (e.clientY - VH / 2) / G.cam.s; }, {passive: false});
function jump(e) { const r = mini.getBoundingClientRect(); G.cam.x = clamp((e.clientX - r.left) / r.width, 0, 1) * G.S.W; G.cam.y = clamp((e.clientY - r.top) / r.height, 0, 1) * G.S.W; }
mini.addEventListener('pointerdown', e => { if (!G || !G.S) return; try { mini.setPointerCapture(e.pointerId); } catch (x) {} jump(e); }); mini.addEventListener('pointermove', e => { if (e.buttons && G && G.S) jump(e); });
const keys = {}; addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') keys[e.key.toLowerCase()] = 1; if (e.key === 'Escape' && G && G.S) { if (G.place) G.place = null; else { G.sel.clear(); G.bsel = 0; } } }); addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

// ----- menú y final -----
$('menuB').onclick = () => { $('mList').innerHTML = `<table>${G.S.P.map((p, i) => `<tr><td><span style="color:${COLORS[p.col][0]}">●</span> ${esc(p.name)}</td><td>Equipo ${p.team + 1}</td><td>${p.alive ? 'Edad ' + 'I'.repeat(p.age) : '💀'}</td></tr>`).join('')}</table>${G.role === 'guest' && G.link ? `<p class="note">Conexión ${G.link.via === 'directa' ? 'directa con el anfitrión' : 'por repetidor (algo más lenta)'}.</p>` : G.role === 'host' ? '<p class="note">Eres el anfitrión: si cierras esta página, la partida se termina para todos.</p>' : ''}`; $('mQuit').textContent = G.S.P[G.me].alive && G.S.win < 0 ? 'Rendirme' : 'Salir'; $('menuM').hidden = false; };
$('mBack').onclick = () => { $('menuM').hidden = true; };
$('mQuit').onclick = () => { $('menuM').hidden = true; if (G.S.P[G.me].alive && G.S.win < 0) send(['gg']); else quit(); };
function showEnd() {
  const S = G.S, won = S.win === G.team; $('eT').textContent = won ? '👑 ¡Victoria!' : '💀 Derrota';
  $('eS').textContent = won ? 'Tu reina gobierna el bosque.' : S.win === 99 ? 'Nadie quedó en pie.' : `Ganó ${S.P.filter(p => p.team === S.win).map(p => p.name).join(' y ')}.`;
  $('eTab').innerHTML = '<tr><th>Colonia</th><th>Bajas causadas</th><th>Recursos</th><th>Edad</th></tr>' + S.P.map(p => `<tr><td><span style="color:${COLORS[p.col][0]}">●</span> ${esc(p.name)}</td><td>${p.kills}</td><td>${p.got}</td><td>${'I'.repeat(p.age)}</td></tr>`).join('');
  $('eAgain').textContent = G.role === 'guest' && !G.lobbyReady ? 'Esperar la revancha' : G.role === 'guest' ? 'Volver a la sala' : 'Revancha'; $('menuM').hidden = true; $('endM').hidden = false;
}
$('eAgain').onclick = () => {
  if (G.role === 'guest') { if (!G.link) { quit(); say('El anfitrión cerró la sala.', 1); return; } if (G.lobbyReady) { G.S = null; openLobby(); } else { G.wantLobby = 1; $('eAgain').textContent = 'Esperando al anfitrión…'; } return; }
  G.S = null; G.slots = G.slots.filter(s => s.on || s.bot); G.slots.forEach(s => { s.off = 0; }); openLobby(); sendLobby();
};
$('eSee').onclick = () => { $('endM').hidden = true; }; $('eOut').onclick = quit;
$('mkB').onclick = () => createRoom(); $('joinB').onclick = () => joinRoom($('codeIn').value); $('codeIn').onkeydown = e => { if (e.key === 'Enter') joinRoom($('codeIn').value); };
$('soloB').onclick = solo; $('leaveB').onclick = quit; $('shareB').onclick = share; $('startB').onclick = startMatch;
addEventListener('beforeunload', e => { if (G && G.role === 'host' && G.S && G.S.win < 0) e.preventDefault(); });

let last = performance.now(), hudT = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last, dt = Math.min(0.1, ms / 1000); last = now; T = now / 1000;
  if (!G || !G.S || $('game').hidden) return;
  if (G.role === 'guest') guestRun(ms); if (!G || !G.S) return;
  const v = 700 * dt / G.cam.s; if (keys.a || keys.arrowleft) G.cam.x -= v; if (keys.d || keys.arrowright) G.cam.x += v; if (keys.w || keys.arrowup) G.cam.y -= v; if (keys.s || keys.arrowdown) G.cam.y += v;
  render(dt); if ((hudT -= dt) <= 0) { hudT = 0.15; drawHud(); drawMini(); }
}
$('nameIn').value = ME.name; drawHome(); requestAnimationFrame(frame);
{ const c = new URLSearchParams(location.search).get('sala'); if (c) { $('codeIn').value = c.slice(0, 5).toUpperCase(); say(`Te invitaron a la sala ${$('codeIn').value}. ${ME.name ? 'Toca Entrar.' : 'Escribe tu nombre y toca Entrar.'}`); $('msg').after($('home').querySelector('.emps').closest('.box')); } }
