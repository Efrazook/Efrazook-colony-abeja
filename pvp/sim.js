// ======================================================================
//  PVP: reglas de la partida.
//  Todos los teléfonos corren esta misma simulación con las mismas órdenes, así que debe dar
//  EXACTAMENTE lo mismo en todos. Por eso aquí solo se usa + - * / y Math.sqrt
//  (nada de Math.random, sin, cos, hypot, pow ni fechas).
// ======================================================================
(function (root) {
'use strict';
const TPS = 10; // pasos por segundo
// recursos: 0 comida, 1 madera, 2 agua
const UNITS = {
  obrera:      {hp: 40,  atk: 3,  cd: 10, range: 6,   spd: 58, r: 9,  see: 190, cost: [50, 0, 0],  time: 110, at: 'nido', age: 1, work: 1},
  constructora: {hp: 45, atk: 3,  cd: 10, range: 6,   spd: 58, r: 9,  see: 190, cost: [40, 0, 0],  time: 90,  at: 'nido', age: 1},
  exploradora: {hp: 50,  atk: 4,  cd: 10, range: 6,   spd: 98, r: 9,  see: 300, cost: [45, 15, 0], time: 110, at: 'nido', age: 1, mil: 1, scout: 1},
  guerrera:    {hp: 75,  atk: 8,  cd: 10, range: 6,   spd: 64, r: 10, see: 210, cost: [60, 25, 0], time: 130, at: 'guarderia', age: 1, mil: 1},
  tiradora:    {hp: 42,  atk: 7,  cd: 13, range: 120, spd: 60, r: 9,  see: 240, cost: [45, 0, 30], time: 140, at: 'guarderia', age: 2, mil: 1},
  soldado:     {hp: 180, atk: 15, cd: 13, range: 8,   spd: 46, r: 14, see: 200, cost: [100, 0, 60], time: 200, at: 'guarderia', age: 3, mil: 1},
  // insectos especiales: los cría cualquier civilización en el criadero
  ciempies:    {hp: 110, atk: 10, cd: 8,  range: 7,   spd: 88,  r: 12, see: 220, cost: [90, 20, 30],  time: 160, at: 'criadero', age: 2, mil: 1, esp: 1},
  mantis:      {hp: 95,  atk: 26, cd: 14, range: 9,   spd: 62,  r: 13, see: 220, cost: [110, 0, 60],  time: 190, at: 'criadero', age: 2, mil: 1, esp: 1},
  saltamontes: {hp: 90,  atk: 11, cd: 10, range: 7,   spd: 82,  r: 12, see: 220, cost: [80, 20, 20],  time: 150, at: 'criadero', age: 2, mil: 1, esp: 1, hop: 1},
  bombardero:  {hp: 70,  atk: 13, cd: 18, range: 135, spd: 50,  r: 12, see: 240, cost: [90, 0, 70],   time: 200, at: 'criadero', age: 2, mil: 1, esp: 1, area: 36},
  rinoceronte: {hp: 320, atk: 16, cd: 16, range: 9,   spd: 38,  r: 17, see: 200, cost: [150, 0, 90],  time: 260, at: 'criadero', age: 3, mil: 1, esp: 1},
  mariquita:   {hp: 60,  atk: 0,  cd: 10, range: 6,   spd: 62,  r: 10, see: 200, cost: [70, 0, 40],   time: 150, at: 'criadero', age: 2, esp: 1, fly: 1, heal: 5},
  pelotero:    {hp: 80,  atk: 3,  cd: 10, range: 6,   spd: 46,  r: 12, see: 190, cost: [90, 0, 20],   time: 140, at: 'criadero', age: 2, esp: 1, work: 1, carry: 30},
  libelula:    {hp: 60,  atk: 5,  cd: 10, range: 7,   spd: 135, r: 11, see: 320, cost: [70, 0, 20],   time: 130, at: 'criadero', age: 2, mil: 1, esp: 1, fly: 1, scout: 1},
  luciernaga:  {hp: 45,  atk: 2,  cd: 10, range: 6,   spd: 70,  r: 10, see: 430, cost: [50, 0, 20],   time: 120, at: 'criadero', age: 2, mil: 1, esp: 1, fly: 1, scout: 1},
};
const BUILDS = {
  nido:      {hp: 2400, r: 50, cost: [0, 0, 0],    time: 1,   see: 300, pop: 12, drop: 1, atk: 9, range: 190, cd: 10, age: 1},
guarderia: {hp: 850,  r: 34, cost: [0, 100, 0],  time: 200, see: 180, pop: 8, age: 1}, // cada una es de un insecto y cría sus tropas
  criadero:  {hp: 900,  r: 38, cost: [0, 150, 40], time: 260, see: 180, pop: 4, age: 2},
  almacen:   {hp: 500,  r: 26, cost: [0, 80, 0],   time: 150, see: 160, drop: 1, age: 1},
  cultivo:   {hp: 300,  r: 30, cost: [0, 70, 0],   time: 130, see: 120, age: 1},
  torre:     {hp: 700,  r: 22, cost: [0, 110, 40], time: 260, see: 280, atk: 11, range: 185, cd: 11, age: 2},
};
const AGES = [null, null, {cost: [300, 120, 0], time: 400}, {cost: [450, 200, 200], time: 550}];
// cómo es cada insecto (multiplicadores). Los tres primeros también son imperios; todos pueden tener guardería
const EMP = {
  abeja:   {spd: 1.2,  hp: 0.97, atk: 1,    cost: 1,    carry: 10, bhp: 1,    batk: 1,   fly: 1, age: 1, home: 1},
  hormiga: {spd: 1,    hp: 1,    atk: 1,    cost: 0.93, carry: 12, bhp: 1,    batk: 1,   fly: 0, age: 1, home: 1},
  termita: {spd: 0.95, hp: 1.18, atk: 1,    cost: 1,    carry: 10, bhp: 1.35, batk: 1.3, fly: 0, age: 1, home: 1},
  avispa:  {spd: 1.32, hp: 0.85, atk: 1.25, cost: 1.15, carry: 10, bhp: 1,    batk: 1,   fly: 1, age: 2, no: {tiradora: 1}},
  especial: {spd: 1,   hp: 1,    atk: 1,    cost: 1,    carry: 10, bhp: 1,    batk: 1,   fly: 0, age: 9, esp: 1},
  arana:   {spd: 0.9,  hp: 1.35, atk: 1.2,  cost: 1.4,  carry: 10, bhp: 1,    batk: 1,   fly: 0, age: 3, no: {tiradora: 1}},
};
const isSp = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(EMP, k) && !EMP[k].esp;
const isW = k => !!UNITS[k].work, flies = u => !!(EMP[u.sp].fly || UNITS[u.k].fly);
const canTrain = (b, k) => UNITS[k].at === b.bk && !(EMP[b.sp].no || {})[k];
// quién le gana a quién
const VS = {guerrera: {tiradora: 1.7}, tiradora: {soldado: 2.2, rinoceronte: 1.9, mantis: 1.3}, soldado: {guerrera: 1.4, saltamontes: 1.3},
  ciempies: {obrera: 2, constructora: 2, pelotero: 2, tiradora: 1.4}, mantis: {soldado: 1.3, rinoceronte: 1.3}, saltamontes: {tiradora: 1.8, bombardero: 1.8}, bombardero: {guerrera: 1.3}, rinoceronte: {}, mariquita: {}, pelotero: {}, libelula: {}, luciernaga: {},
  exploradora: {obrera: 1.6, constructora: 1.6, tiradora: 1.3}, obrera: {}, constructora: {}};
const VS_B = {guerrera: 0.5, tiradora: 0.2, soldado: 1.9, obrera: 0.3, constructora: 0.3, exploradora: 0.2, ciempies: 0.4, mantis: 0.4, saltamontes: 0.5, bombardero: 0.8, rinoceronte: 3.6, mariquita: 0, pelotero: 0.3, libelula: 0.2, luciernaga: 0.1};
const POP_MAX = 60, GATHER = 9, FARM_MAX = 3, Q_MAX = 5;

function rnd(S) { S.rng = (S.rng + 0x6D2B79F5) | 0; let t = S.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const isB = e => e.bk !== undefined;
const unitHp = (sp, k) => Math.round(UNITS[k].hp * EMP[sp].hp);
const buildHp = (sp, k) => Math.round(BUILDS[k].hp * EMP[sp].bhp);
const cost = (sp, k) => k === 'edad2' ? AGES[2].cost : k === 'edad3' ? AGES[3].cost : UNITS[k] ? UNITS[k].cost.map(c => Math.round(c * (UNITS[k].esp ? 1 : EMP[sp].cost))) : BUILDS[k].cost;
const prodTime = k => k === 'edad2' ? AGES[2].time : k === 'edad3' ? AGES[3].time : UNITS[k].time;
const canPay = (P, c) => P.res[0] >= c[0] && P.res[1] >= c[1] && P.res[2] >= c[2];
const pay = (P, c, s) => { for (let i = 0; i < 3; i++) P.res[i] -= c[i] * s; };

// ids -> objeto. Va fuera del estado para no viajar por la red.
const IDX = new WeakMap();
function index(S) { let m = IDX.get(S); if (!m) { m = new Map(); for (const u of S.U) m.set(u.id, u); for (const b of S.B) m.set(b.id, b); for (const n of S.N) m.set(n.id, n); IDX.set(S, m); } return m; }
const get = (S, id) => index(S).get(id);

function addUnit(S, o, k, x, y, sp) {
  const u = {id: S.next++, o, k, sp, x, y, hp: unitHp(sp, k), od: 'idle', tx: x, ty: y, tg: 0, hx: x, hy: y, au: 0, am: 0, c: 0, ct: 0, cd: 0, ln: 0, sk: 0, bd: 0, g: 0};
  S.U.push(u); index(S).set(u.id, u); return u;
}
function addBuild(S, o, k, x, y, done, sp) {
  const hp = buildHp(S.P[o].sp, k);
  const b = {id: S.next++, o, bk: k, sp: sp || S.P[o].sp, x, y, hp: done ? hp : Math.round(hp * 0.1), dn: done ? 1 : 0, pr: 0, q: [], qt: 0, cd: 0, rx: 0, ry: 0, rt: 0};
  S.B.push(b); index(S).set(b.id, b); return b;
}
// giro de k cuartos de vuelta alrededor del centro: así todos los inicios son iguales
function rot(x, y, k) { for (; k > 0; k--) { const t = x; x = -y; y = t; } return [x, y]; }

function create(cfg) {
  const n = cfg.players.length, W = n <= 2 ? 1500 : 1900, C = W / 2;
  const S = {v: 1, t: 0, seed: cfg.seed | 0, rng: cfg.seed | 0, W, map: cfg.map || 'hormiga', next: 1, win: -1, P: [], U: [], B: [], N: [], K: []};
  for (const p of cfg.players) S.P.push({name: String(p.name), sp: isSp(p.sp) && EMP[p.sp].home ? p.sp : 'abeja', team: p.team | 0, col: p.col | 0, bot: p.bot | 0, res: [200, 150, 0], age: 1, alive: 1, kills: 0, lost: 0, got: 0});
  const base = [-W * 0.33, -W * 0.33], spots = [];
  const put4 = (x, y, r, fn) => { spots.push([x, y, r]); for (let q = 0; q < 4; q++) { const [a, b] = rot(x, y, q); fn(C + a, C + b); } };
  const node = (rt, am, art) => (x, y) => { const e = {id: S.next++, rt, x, y, am, mx: am, r: 20, art}; S.N.push(e); };
  const bx = base[0], by = base[1];
  spots.push([bx, by, 95]);
  // un bosque: varios árboles juntos, cada uno con poca madera
  const wood = (x, y, cnt) => { const T = [[0, 0], [34, 10], [-30, 18], [8, 38], [-12, -32], [30, -28], [-44, -14], [44, 42], [-26, 50], [60, -8]]; for (let q = 0; q < 4; q++) for (let t = 0; t < cnt; t++) { const [a, b] = rot(x + T[t][0], y + T[t][1], q); S.N.push({id: S.next++, rt: 1, x: C + a, y: C + b, am: 110, mx: 110, r: 13, art: t % 3}); } spots.push([x, y, 70]); for (let q = 1; q < 4; q++) { const [a, b] = rot(x, y, q); spots.push([a, b, 70]); } };
  // sitios seguros al lado del nido
  put4(bx + 125, by - 40, 22, node(0, 450, 0)); put4(bx + 140, by + 15, 22, node(0, 450, 1));
  wood(bx - 40, by + 165, 8);
  put4(bx + 120, by + 130, 26, node(2, 500, 0));
  // el resto del cuarto de mapa, al azar pero igual para los cuatro lados
  const free = (x, y, r) => { for (let q = 0; q < 4; q++) { const [a, b] = rot(x, y, q); for (const s of spots) { const m = r + s[2] + 26; if (d2(a, b, s[0], s[1]) < m * m) return false; } if (q && d2(a, b, x, y) < (r * 2 + 30) * (r * 2 + 30)) return false; } return true; };
  const scatter = (cnt, r, fn) => { for (let i = 0, tr = 0; i < cnt && tr < 300; tr++) { const x = -(C - 60) + rnd(S) * (C - 60), y = -(C - 60) + rnd(S) * (C * 2 - 120) * 0.5; if (x > -30 || y > -30 || d2(x, y, bx, by) < 200 * 200 || !free(x, y, r)) continue; put4(x, y, r, fn(i)); i++; } };
  for (let i = 0, tr = 0; i < 3 && tr < 300; tr++) { const x = -(C - 90) + rnd(S) * (C - 90), y = -(C - 90) + rnd(S) * (C - 90); if (x > -70 || y > -70 || d2(x, y, bx, by) < 230 * 230 || !free(x, y, 62)) continue; wood(x, y, 10); i++; }
  scatter(3, 22, i => node(0, 600, 2 + i)); scatter(2, 26, () => node(2, 600, 0));
  S.N.push({id: S.next++, rt: 2, x: C, y: C, am: 1800, mx: 1800, r: 40, art: 1});
  scatter(n <= 2 ? 4 : 6, 24, () => { const r = 18 + Math.floor(rnd(S) * 14); return (x, y) => S.K.push({x, y, r}); });
  const seat = n === 2 ? [0, 2] : [0, 1, 2, 3];
  S.P.forEach((p, i) => {
    const [a, b] = rot(bx, by, seat[i]), x = C + a, y = C + b;
    p.bx = x; p.by = y;
    addBuild(S, i, 'nido', x, y, 1);
    for (let k = 0; k < 3; k++) { const [ox, oy] = rot(72, -26 + k * 26, seat[i]); addUnit(S, i, 'obrera', x + ox, y + oy, p.sp); }
  });
  IDX.delete(S);
  return S;
}

function popOf(S, o) { let n = 0; for (const u of S.U) if (u.o === o) n++; return n; }
function capOf(S, o) { let n = 0; for (const b of S.B) if (b.o === o && b.dn) n += BUILDS[b.bk].pop || 0; return Math.min(POP_MAX, n); }
const foe = (S, a, b) => S.P[a].team !== S.P[b].team;
function canPlace(S, o, k, x, y) {
  const D = BUILDS[k], r = D.r;
  if (x < r + 10 || y < r + 10 || x > S.W - r - 10 || y > S.W - r - 10) return false;
  for (const b of S.B) { const m = r + BUILDS[b.bk].r + 26; if (d2(x, y, b.x, b.y) < m * m) return false; }
  for (const n of S.N) { const m = r + n.r + 12; if (d2(x, y, n.x, n.y) < m * m) return false; }
  for (const n of S.K) { const m = r + n.r + 8; if (d2(x, y, n.x, n.y) < m * m) return false; }
  return true;
}

// ----- órdenes -----
// deja pasar solo órdenes bien formadas (llegan de otros teléfonos)
function clean(c) {
  if (!Array.isArray(c) || typeof c[0] !== 'string') return null;
  const int = v => Number.isSafeInteger(v), num = v => typeof v === 'number' && Number.isFinite(v) && v >= -100 && v < 10000;
  const ids = v => Array.isArray(v) && v.length > 0 && v.length <= POP_MAX && v.every(int);
  switch (c[0]) {
    case 'm': return ids(c[1]) && num(c[2]) && num(c[3]) ? ['m', c[1], Math.round(c[2]), Math.round(c[3]), c[4] ? 1 : 0] : null;
    case 'a': case 'g': case 'r': return ids(c[1]) && int(c[2]) ? [c[0], c[1], c[2]] : null;
    case 'b': return ids(c[1]) && Object.prototype.hasOwnProperty.call(BUILDS, c[2]) && c[2] !== 'nido' && num(c[3]) && num(c[4]) && (c[5] === undefined || c[5] === null || isSp(c[5])) ? ['b', c[1], c[2], Math.round(c[3]), Math.round(c[4]), c[5] || null] : null;
    case 't': return int(c[1]) && (Object.prototype.hasOwnProperty.call(UNITS, c[2]) || c[2] === 'edad2' || c[2] === 'edad3') ? ['t', c[1], c[2]] : null;
    case 'x': return int(c[1]) && int(c[2]) ? ['x', c[1], c[2]] : null;
    case 'p': return int(c[1]) && num(c[2]) && num(c[3]) ? ['p', c[1], Math.round(c[2]), Math.round(c[3]), int(c[4]) ? c[4] : 0] : null;
    case 's': return ids(c[1]) ? ['s', c[1]] : null;
    case 'gg': return ['gg'];
  }
  return null;
}
function order(u, od, tg, x, y) { u.od = od; u.tg = tg || 0; if (x !== undefined) { u.tx = x; u.ty = y; } u.au = 0; u.am = 0; u.sk = 0; u.bd = 1e9; }
function idle(u) { u.od = 'idle'; u.tg = 0; u.hx = u.x; u.hy = u.y; u.au = 0; u.am = 0; }
function gather(u, n) { order(u, 'gather', n.id, n.x, n.y); u.ln = n.id; const rt = isB(n) ? 0 : n.rt; if (u.ct !== rt) { u.c = 0; u.ct = rt; } }
function apply(S, o, c, ev) {
  const P = S.P[o]; if (!P || !P.alive || S.win >= 0) return;
  const mine = ids => { const out = [], seen = new Set(); for (const i of ids) { const u = get(S, i); if (u && u.k && u.o === o && !seen.has(i)) { seen.add(i); out.push(u); } } return out; };
  const own = id => { const b = get(S, id); return b && isB(b) && b.o === o ? b : null; };
  switch (c[0]) {
    case 'm': {
      const us = mine(c[1]), n = us.length; let w = 1; while (w * w < n) w++;
      us.forEach((u, i) => {
        const col = i % w, row = Math.floor(i / w), rows = Math.ceil(n / w), g = 25;
        const x = Math.max(12, Math.min(S.W - 12, c[2] + (col - (w - 1) / 2) * g)), y = Math.max(12, Math.min(S.W - 12, c[3] + (row - (rows - 1) / 2) * g));
        order(u, 'move', 0, x, y); u.am = c[4] && UNITS[u.k].mil ? 1 : 0;
      }); break;
    }
    case 'a': { const t = get(S, c[2]); if (!t || t.o === undefined || !foe(S, o, t.o)) return; for (const u of mine(c[1])) order(u, UNITS[u.k].heal ? 'move' : 'attack', UNITS[u.k].heal ? 0 : t.id, t.x, t.y); break; }
    case 'g': {
      const t = get(S, c[2]); if (!t || !(t.rt !== undefined || (isB(t) && t.bk === 'cultivo' && t.o === o && t.dn))) return;
      for (const u of mine(c[1])) if (isW(u.k)) gather(u, t); else order(u, 'move', 0, t.x, t.y); break;
    }
    case 'r': { const t = own(c[2]); if (!t) return; for (const u of mine(c[1])) if (u.k === 'constructora') order(u, 'build', t.id, t.x, t.y); break; }
    case 'b': {
      const us = mine(c[1]).filter(u => u.k === 'constructora'), D = BUILDS[c[2]], bs = c[2] === 'guarderia' && c[5] ? c[5] : P.sp, co = cost(P.sp, c[2]);
      if (!us.length || P.age < D.age || P.age < EMP[bs].age || !canPay(P, co) || !canPlace(S, o, c[2], c[3], c[4])) { ev.push({t: 'no', o}); return; }
      pay(P, co, 1); const b = addBuild(S, o, c[2], c[3], c[4], 0, bs);
      for (const u of us) order(u, 'build', b.id, b.x, b.y); break;
    }
    case 't': {
      const b = own(c[1]), k = c[2]; if (!b || !b.dn || b.q.length >= Q_MAX) return;
      if (k === 'edad2' || k === 'edad3') { const a = k === 'edad2' ? 2 : 3; if (b.bk !== 'nido' || P.age !== a - 1 || b.q.includes(k)) return; }
      else if (!canTrain(b, k) || P.age < UNITS[k].age) return;
      const co = cost(b.sp, k); if (!canPay(P, co)) return;
      pay(P, co, 1); b.q.push(k); break;
    }
    case 'x': { const b = own(c[1]); if (!b || c[2] < 0 || c[2] >= b.q.length) return; pay(P, cost(b.sp, b.q[c[2]]), -1); b.q.splice(c[2], 1); if (c[2] === 0) b.qt = 0; break; }
    case 'p': { const b = own(c[1]); if (!b) return; b.rx = c[2]; b.ry = c[3]; b.rt = c[4]; break; }
    case 's': for (const u of mine(c[1])) idle(u); break;
    case 'gg': fall(S, o, ev); break;
  }
}

// cae la reina, cae la colonia
function fall(S, o, ev) {
  const P = S.P[o]; if (!P.alive) return;
  P.alive = 0; ev.push({t: 'fall', o});
  for (const u of S.U) if (u.o === o) u.hp = 0;
  for (const b of S.B) if (b.o === o) b.hp = 0;
  const teams = new Set(); for (const p of S.P) if (p.alive) teams.add(p.team);
  if (teams.size <= 1) S.win = teams.size ? [...teams][0] : 99;
}
function hurt(S, src, t, dmg, ev) {
  if (t.hp <= 0) return;
  t.hp -= dmg; ev.push({t: 'hit', o: t.o, by: src.o, x: t.x, y: t.y, b: isB(t) ? 1 : 0});
  if (t.hp <= 0) {
    S.P[src.o].kills++; S.P[t.o].lost++; ev.push({t: 'die', id: t.id, sp: t.sp, o: t.o, x: t.x, y: t.y, k: t.k || t.bk, b: isB(t) ? 1 : 0});
    if (t.bk === 'nido') fall(S, t.o, ev);
  } else if (!isB(t) && UNITS[t.k].mil && t.od === 'idle' && src.hp > 0) { order(t, 'attack', src.id, src.x, src.y); t.au = 1; }
}
const rad = e => isB(e) ? BUILDS[e.bk].r : e.k ? UNITS[e.k].r : e.r;

// camina hacia (x,y); true si llegó a distancia `stop`
function walk(S, u, x, y, stop) {
  const dx = x - u.x, dy = y - u.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d <= stop + 0.01) return true;
  const E = EMP[u.sp], sp = Math.min(UNITS[u.k].spd * E.spd / TPS, d - stop);
  u.x += dx / d * sp; u.y += dy / d * sp;
  // ¿sigue avanzando? (para no empujar eternamente en un tumulto)
  if (d < u.bd - 2) { u.bd = d; u.sk = 0; } else u.sk++;
  return false;
}
function nearest(arr, x, y, max, ok) { let best = null, bd = max * max; for (const e of arr) { const d = d2(x, y, e.x, e.y); if (d < bd && ok(e)) { bd = d; best = e; } } return best; }
function farmers(S, b) { let n = 0; for (const u of S.U) if (u.od === 'gather' && u.tg === b.id && d2(u.x, u.y, b.x, b.y) < 60 * 60) n++; return n; }
const dropFor = (S, u) => nearest(S.B, u.x, u.y, 1e5, b => b.o === u.o && b.dn && BUILDS[b.bk].drop);
function nextWork(S, u, rt, x, y) {
  // nadie decide por su cuenta: solo sigue con lo que está pegado (el árbol de al lado). Si no hay, se queda esperando órdenes
  const n = nearest(S.N, x, y, 95, e => e.rt === rt && e.am > 0); if (n) gather(u, n); else idle(u);
}
function acquire(S, u, range) {
  const t = nearest(S.U, u.x, u.y, range, e => e.hp > 0 && foe(S, u.o, e.o)); if (t) return t;
  return nearest(S.B, u.x, u.y, range + 40, e => e.hp > 0 && foe(S, u.o, e.o));
}
function endFight(u) {
  if (u.am) { const x = u.gx, y = u.gy; order(u, 'move', 0, x, y); u.am = 1; }
  else if (u.au) order(u, 'move', 0, u.hx, u.hy);
  else idle(u);
}

function stepUnit(S, u, ev) {
  const D = UNITS[u.k], P = S.P[u.o], E = EMP[u.sp];
  if (u.cd > 0) u.cd--;
  if (D.mil && (u.od === 'idle' || (u.od === 'move' && u.am)) && (S.t + u.id) % 4 === 0) {
    const t = acquire(S, u, u.am ? Math.max(150, D.range + 50) : Math.max(110, D.range + 20));
    if (t) { const am = u.am, gx = u.tx, gy = u.ty; if (!am) { u.hx = u.x; u.hy = u.y; } order(u, 'attack', t.id, t.x, t.y); u.au = 1; if (am) { u.am = 1; u.gx = gx; u.gy = gy; } }
  }
  if (D.heal && (S.t + u.id) % 10 === 0) { // cura a la compañera herida más cercana
    const w = nearest(S.U, u.x, u.y, 100, e => e !== u && e.hp > 0 && !foe(S, u.o, e.o) && e.hp < unitHp(e.sp, e.k)); if (w) { w.hp = Math.min(unitHp(w.sp, w.k), w.hp + D.heal); u.hl = S.t; ev.push({t: 'heal', o: u.o, x: w.x, y: w.y}); }
  }
  switch (u.od) {
    case 'move': if (walk(S, u, u.tx, u.ty, 2) || (u.sk > 12 && u.bd < 90) || u.sk > 60) idle(u); break;
    case 'attack': {
      const t = get(S, u.tg);
      if (!t || t.hp <= 0) { const nt = D.mil ? acquire(S, u, 170) : null; if (nt) { u.tg = nt.id; u.bd = 1e9; u.sk = 0; } else endFight(u); break; }
      if (u.au && !u.am && d2(u.x, u.y, u.hx, u.hy) > 300 * 300) { endFight(u); break; }
      const reach = D.range + D.r + rad(t);
      if (walk(S, u, t.x, t.y, reach)) {
        u.bd = 1e9; u.sk = 0;
        if (u.cd <= 0) {
          let a = D.atk * E.atk * (P.age >= 3 ? 1.25 : 1) * (isB(t) ? VS_B[u.k] : VS[u.k][t.k] || 1);
          u.cd = D.cd; if (D.range > 50) ev.push({t: 'shot', o: u.o, sp: u.sp, x: u.x, y: u.y, x2: t.x, y2: t.y});
          hurt(S, u, t, a, ev);
          if (D.area) for (const e of S.U) if (e !== t && e.hp > 0 && foe(S, u.o, e.o) && d2(e.x, e.y, t.x, t.y) < D.area * D.area) hurt(S, u, e, a * 0.5, ev);
        }
      } else if (u.sk > 25 && (S.t + u.id) % 5 === 0) { const nt = acquire(S, u, 150); if (nt) { u.tg = nt.id; u.bd = 1e9; } u.sk = 0; }
      break;
    }
    case 'gather': {
      const t = get(S, u.tg), farm = t && isB(t);
      if (!t || (farm ? t.hp <= 0 || !t.dn : t.am <= 0)) { if (u.c > 0) { u.od = 'drop'; u.bd = 1e9; } else nextWork(S, u, u.ct, u.tx, u.ty); break; }
      if (!walk(S, u, t.x, t.y, farm ? 18 : t.r + D.r + 3) && !(u.sk > 15 && u.bd < t.r + 40)) break;
      if (farm && (S.t + u.id) % 10 === 0 && farmers(S, t) > FARM_MAX) { nextWork(S, u, 0, u.x, u.y); break; }
      u.g++;
      if (u.g >= (farm ? GATHER + 3 : GATHER)) { u.g = 0; u.c++; if (!farm) t.am--; }
      if (u.c >= (D.carry || E.carry)) { u.od = 'drop'; u.bd = 1e9; u.sk = 0; }
      break;
    }
    case 'drop': {
      const b = dropFor(S, u); if (!b) { idle(u); break; }
      if (!walk(S, u, b.x, b.y, rad(b) + D.r + 3)) break;
      P.res[u.ct] += u.c; P.got += u.c; u.c = 0;
      const n = get(S, u.ln); if (n && (isB(n) ? n.hp > 0 : n.am > 0)) gather(u, n); else nextWork(S, u, u.ct, u.tx, u.ty);
      break;
    }
    case 'build': {
      const b = get(S, u.tg); if (!b || b.hp <= 0) { idle(u); break; }
      const K = BUILDS[b.bk], mx = buildHp(P.sp, b.bk);
      if (!walk(S, u, b.x, b.y, K.r + D.r + 4) && !(u.sk > 15 && u.bd < K.r + 40)) break;
      if (!b.dn) { b.pr++; b.hp = Math.min(mx, b.hp + mx * 0.9 / K.time); if (b.pr >= K.time) { b.dn = 1; ev.push({t: 'built', o: u.o, k: b.bk, sp: b.sp, x: b.x, y: b.y}); } }
      else if (b.hp < mx) b.hp = Math.min(mx, b.hp + 1.5);
      if (b.dn && (b.pr >= K.time ? b.hp >= mx - 1 || b.pr === K.time : b.hp >= mx)) {
        b.pr = K.time + 1;
        for (const w of S.U) if (w.od === 'build' && w.tg === b.id) idle(w); // terminó: espera la siguiente orden
      }
      break;
    }
  }
}
function stepBuild(S, b, ev) {
  const D = BUILDS[b.bk], P = S.P[b.o]; if (!b.dn || b.hp <= 0) return;
  if (b.cd > 0) b.cd--;
  if (D.atk && b.cd <= 0) {
    const t = nearest(S.U, b.x, b.y, D.range, e => e.hp > 0 && foe(S, b.o, e.o));
    if (t) { b.cd = D.cd; ev.push({t: 'shot', o: b.o, sp: b.sp, x: b.x, y: b.y - D.r * 0.5, x2: t.x, y2: t.y}); hurt(S, b, t, D.atk * EMP[P.sp].batk * (P.age >= 3 ? 1.25 : 1), ev); }
  }
  if (!b.q.length) return;
  const k = b.q[0], T = prodTime(k);
  if (b.qt < T) b.qt++;
  if (b.qt < T) return;
  if (k === 'edad2' || k === 'edad3') { P.age = k === 'edad2' ? 2 : 3; ev.push({t: 'age', o: b.o, a: P.age}); }
  else {
    if (popOf(S, b.o) >= capOf(S, b.o)) return; // espera a que haya espacio
    let dx = (b.rx || S.W / 2) - b.x, dy = (b.ry || S.W / 2) - b.y; const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const u = addUnit(S, b.o, k, b.x + dx / d * (D.r + 14) + (S.next % 5) - 2, b.y + dy / d * (D.r + 14) + (S.next % 7) - 3, UNITS[k].esp ? 'especial' : b.sp);
    if (b.rx || b.ry) {
      const t = b.rt ? get(S, b.rt) : null;
      if (isW(k) && t && (t.am > 0 || (t.bk === 'cultivo' && t.o === b.o && t.dn))) gather(u, t); else order(u, 'move', 0, b.rx, b.ry);
    }
    ev.push({t: 'born', o: b.o, k, id: u.id});
  }
  b.q.shift(); b.qt = 0;
}
// separa a los bichos amontonados y rodea edificios y piedras
function collide(S) {
  const G = 32, cells = new Map();
  for (const u of S.U) { const k = Math.floor(u.x / G) * 1000 + Math.floor(u.y / G); let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(u); }
  for (const u of S.U) {
    const cx = Math.floor(u.x / G), cy = Math.floor(u.y / G), r = UNITS[u.k].r, work = u.od === 'gather' || u.od === 'drop' || u.od === 'build';
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = cells.get((cx + i) * 1000 + cy + j); if (a) for (const w of a) {
      if (w.id <= u.id) continue;
      const m = (r + UNITS[w.k].r) * (work || w.od === 'gather' || w.od === 'drop' ? 0.55 : 0.95), q = d2(u.x, u.y, w.x, w.y);
      if (q >= m * m) continue;
      let dx = u.x - w.x, dy = u.y - w.y, d = Math.sqrt(q); if (d < 0.01) { dx = u.id % 2 ? 1 : -1; dy = 0.5; d = 1; }
      const p = (m - d) * 0.25; u.x += dx / d * p; u.y += dy / d * p; w.x -= dx / d * p; w.y -= dy / d * p;
    } }
  }
  for (const u of S.U) {
    const r = UNITS[u.k].r;
    if (!flies(u) && !UNITS[u.k].hop) {
      const out = (e, R) => {
        const m = R + r, q = d2(u.x, u.y, e.x, e.y); if (q >= m * m) return;
        let dx = u.x - e.x, dy = u.y - e.y, d = Math.sqrt(q); if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        dx /= d; dy /= d; u.x = e.x + dx * m; u.y = e.y + dy * m;
        // resbala por el costado que acerca más a su destino
        const gx = u.tx - u.x, gy = u.ty - u.y; if (gx * dx + gy * dy < 0 && u.od !== 'idle') { let s = gx * -dy + gy * dx; s = Math.abs(s) < 1 ? (u.id % 2 ? 1 : -1) : s > 0 ? 1 : -1; u.x += -dy * s * 3; u.y += dx * s * 3; }
      };
      for (const b of S.B) if (!(b.bk === 'cultivo' && b.dn) && !(u.tg === b.id && u.od !== 'attack')) out(b, BUILDS[b.bk].r);
      for (const k of S.K) out(k, k.r);
    }
    u.x = Math.max(r, Math.min(S.W - r, u.x)); u.y = Math.max(r, Math.min(S.W - r, u.y));
  }
}
// un paso de 0,1 s. cmds = [[jugador, orden], ...]. Devuelve lo que pasó (para sonidos, avisos y efectos)
function step(S, cmds) {
  const ev = [];
  for (const [o, c] of cmds || []) apply(S, o, c, ev);
  S.t++;
  if (S.win < 0) {
    for (const u of S.U) if (u.hp > 0) stepUnit(S, u, ev);
    for (const b of S.B) stepBuild(S, b, ev);
    collide(S);
  }
  const m = index(S), keep = e => { if (e.hp > 0) return true; m.delete(e.id); return false; };
  S.U = S.U.filter(keep); S.B = S.B.filter(keep);
  S.N = S.N.filter(n => { if (n.am > 0) return true; m.delete(n.id); return false; });
  return ev;
}
// resumen del estado: si dos teléfonos no coinciden, el anfitrión manda la partida completa
function hash(S) {
  let h = 2166136261; const f = v => { h = Math.imul(h ^ (Math.round(v * 16) | 0), 16777619); };
  for (const u of S.U) { f(u.id); f(u.x); f(u.y); f(u.hp); } for (const b of S.B) { f(b.id); f(b.hp); f(b.qt); }
  for (const p of S.P) { f(p.res[0]); f(p.res[1]); f(p.res[2]); f(p.age); } f(S.next); return h >>> 0;
}

// ======================================================================
//  LA MÁQUINA: da órdenes como un jugador más. Corre solo en el teléfono del anfitrión.
// ======================================================================
function bot(S, o, lvl, mem) { // lvl 1 fácil, 2 normal
  const P = S.P[o], out = []; if (!P.alive || S.win >= 0) return out;
  const easy = lvl === 1, U = S.U.filter(u => u.o === o), B = S.B.filter(b => b.o === o), nido = B.find(b => b.bk === 'nido'); if (!nido) return out;
  const W = U.filter(u => u.k === 'obrera'), X = U.filter(u => u.k === 'constructora'), A = U.filter(u => UNITS[u.k].mil && !UNITS[u.k].scout), cap = capOf(S, o);
  const has = (k, done) => B.filter(b => b.bk === k && (!done || b.dn)).length, res = P.res.slice();
  const buy = (k, sp) => { const c = cost(sp || P.sp, k); if (res[0] < c[0] || res[1] < c[1] || res[2] < c[2]) return false; for (let i = 0; i < 3; i++) res[i] -= c[i]; return true; };
  // defensa
  const inv = nearest(S.U, nido.x, nido.y, 380, e => foe(S, o, e.o) && UNITS[e.k].mil);
  if (inv && A.length) { const ids = A.filter(u => u.od === 'idle' || u.od === 'move').map(u => u.id); if (ids.length) out.push(['m', ids, inv.x, inv.y, 1]); }
  // obreras a trabajar
  const cnt = [0, 0, 0]; for (const w of W) if (w.od === 'gather' || w.od === 'drop') cnt[w.ct]++;
  const want = P.age === 1 ? [0.6, 0.4, 0] : P.age === 2 ? [0.5, 0.25, 0.25] : [0.5, 0.15, 0.35];
  const pick = () => { let b = 0, bv = -9; for (let i = 0; i < 3; i++) { const v = want[i] * (W.length + 1) - cnt[i]; if (v > bv) { bv = v; b = i; } } return b; };
  const spot = rt => {
    const n = nearest(S.N, nido.x, nido.y, 620, e => e.rt === rt); if (n) return n;
    if (rt === 0) { const f = B.find(b => b.bk === 'cultivo' && b.dn && farmers(S, b) < FARM_MAX); if (f) return f; }
    return nearest(S.N, nido.x, nido.y, 1200, e => e.rt === rt);
  };
  const free = W.filter(w => w.od === 'idle');
  for (const w of free) { const i = pick(), n = spot(i) || spot(0) || spot(1); if (n) { out.push(['g', [w.id], n.id]); cnt[i]++; } }
  if (!free.length && W.length > 5) { // equilibra si un recurso se quedó sin nadie
    const i = pick(); if (want[i] * W.length - cnt[i] >= 1.6) { let j = 0; for (let k = 1; k < 3; k++) if (cnt[k] - want[k] * W.length > cnt[j] - want[j] * W.length) j = k; const w = W.find(x => x.od === 'gather' && x.ct === j && x.c === 0), n = spot(i); if (w && n && j !== i) out.push(['g', [w.id], n.id]); }
  }
  // construir
  const un = B.find(b => !b.dn), builders = X.filter(w => w.od === 'build').length;
  if (un && !builders && X.length) out.push(['r', X.map(w => w.id), un.id]);
  const place = (k, x, y, sp) => {
    for (let i = 0; i < 30; i++) { const R = 115 + i * 9, a = Math.random() * 6.283, bx = Math.round(x + Math.cos(a) * R), by = Math.round(y + Math.sin(a) * R); if (canPlace(S, o, k, bx, by)) { const w = X; if (w.length && buy(k)) out.push(['b', w.map(z => z.id), k, bx, by, sp || null]); return; } }
  };
  const maxW = easy ? 12 : 22, ng = has('guarderia');
  const kinds = Object.keys(EMP).filter(k => EMP[k].age <= P.age), pickSp = () => ng < 1 || Math.random() < 0.4 ? P.sp : kinds[Math.floor(Math.random() * kinds.length)];
  if (!un) {
    if ((!ng && W.length >= 6) || (U.length + 5 >= cap && cap < POP_MAX)) place('guarderia', nido.x, nido.y, pickSp());
    else if (has('cultivo') < 3 && W.length > 8 && !S.N.some(n => n.rt === 0 && d2(n.x, n.y, nido.x, nido.y) < 420 * 420)) place('cultivo', nido.x, nido.y);
    else if (has('almacen') < 3 && W.length > 7) { const n = spot(has('almacen') === 1 ? 2 : 1); if (n && !isB(n) && d2(n.x, n.y, nido.x, nido.y) > 150 * 150 && !B.some(b => b.bk === 'almacen' && d2(b.x, b.y, n.x, n.y) < 200 * 200)) place('almacen', n.x, n.y); }
    else if (P.age >= 2 && !easy && !has('criadero') && A.length > 4) place('criadero', nido.x, nido.y);
    else if (P.age >= 2 && has('torre') < (easy ? 1 : 2)) place('torre', nido.x, nido.y);
  }
  // reina
  const saving = (P.age === 1 && W.length >= (easy ? 10 : 13)) || (P.age === 2 && W.length >= (easy ? 12 : 17) && A.length >= 6);
  if (!nido.q.length) {
    if (X.length < (W.length > 9 ? 3 : 1) && W.length >= 4 && U.length < cap && buy('constructora')) out.push(['t', nido.id, 'constructora']);
    else if (saving && buy(P.age === 1 ? 'edad2' : 'edad3')) out.push(['t', nido.id, P.age === 1 ? 'edad2' : 'edad3']);
    else if (W.length < maxW && U.length < cap && (!saving || W.length < 8) && buy('obrera')) out.push(['t', nido.id, 'obrera']);
  }
  // ejército
  const lim = easy ? 14 : 34;
  for (const b of B) if (b.bk === 'guarderia' && b.dn && b.q.length < 1 + (easy ? 0 : ng < 3 ? 1 : 0) && A.length < lim && U.length < cap && (!saving || inv || A.length < 5)) {
    let k = P.age >= 3 && A.filter(a => a.k === 'soldado').length < A.length * 0.35 ? 'soldado' : P.age >= 2 && Math.random() < 0.4 ? 'tiradora' : 'guerrera'; if (!canTrain(b, k)) k = 'guerrera';
    if (buy(k, b.sp)) out.push(['t', b.id, k]); else if (k !== 'guerrera' && res[2] < 60 && buy('guerrera', b.sp)) out.push(['t', b.id, 'guerrera']);
  }
  for (const b of B) if (b.bk === 'criadero' && b.dn && !b.q.length && A.length < lim && U.length < cap && !saving) { const L = ['ciempies', 'mantis', 'saltamontes', 'bombardero', 'rinoceronte'].filter(k => UNITS[k].age <= P.age), k = L[Math.floor(Math.random() * L.length)]; if (buy(k)) out.push(['t', b.id, k]); }
  if (W.length > 6 && !U.some(u => u.k === 'exploradora') && !nido.q.length && !out.some(c => c[0] === 't' && c[1] === nido.id) && U.length < cap && buy('exploradora')) out.push(['t', nido.id, 'exploradora']);
  // exploradora y ataque
  for (const u of U) if (u.k === 'exploradora' && u.od === 'idle') out.push(['m', [u.id], 60 + Math.random() * (S.W - 120), 60 + Math.random() * (S.W - 120), 0]);
  const need = Math.min(easy ? 13 : 24, (easy ? 9 : 10) + (mem.waves || 0) * (easy ? 2 : 5));
  if (!inv && S.t > (easy ? 3600 : 2100)) {
    if (A.length >= need) mem.go = 1; if (mem.go && A.length < 3) { mem.go = 0; mem.waves = (mem.waves || 0) + 1; }
    if (mem.go) { const t = nearest(S.B, nido.x, nido.y, 1e5, b => b.bk === 'nido' && foe(S, o, b.o)), ids = A.filter(u => u.od === 'idle').map(u => u.id); if (t && ids.length) out.push(['m', ids, t.x, t.y, 1]); }
  }
  return out;
}

const api = {isW, flies, canTrain, isSp, TPS, UNITS, BUILDS, AGES, EMP, POP_MAX, Q_MAX, create, step, hash, clean, bot, cost, prodTime, canPay, canPlace, popOf, capOf, unitHp, buildHp, get, foe, isB, reindex: S => IDX.delete(S)};
if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(typeof self !== 'undefined' ? self : this);
