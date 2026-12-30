// ======================================================================
//  PVP: dibujos con volumen (edificios y árboles) para el mapa inclinado.
//  Cada dibujo se pinta una sola vez y se guarda. El punto (0,0) es el centro de la base.
// ======================================================================
(function (root) {
'use strict';
const Q = 2, cache = {};
function paint(key, w, h, base, fn) {
  let a = cache[key]; if (a) return a;
  const c = document.createElement('canvas'); c.width = w * Q; c.height = h * Q; const g = c.getContext('2d'); g.scale(Q, Q); g.translate(w / 2, base);
  let s = 7; for (const ch of key) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  fn(g, rnd); return cache[key] = {im: c, w, h, ox: w / 2, oy: base};
}
const el = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const lin = (g, x0, x1, ...cs) => { const q = g.createLinearGradient(x0, 0, x1, 0); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
// montículo de base ancha
function mound(g, x, y, r, h, cs, top = 0.25) {
  g.fillStyle = lin(g, x - r, x + r, ...cs); g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 0.75, y - h * 0.35, x - r * (top + 0.2), y - h * 0.9, x - r * top, y - h); g.quadraticCurveTo(x, y - h * 1.08, x + r * top, y - h); g.bezierCurveTo(x + r * (top + 0.2), y - h * 0.9, x + r * 0.75, y - h * 0.35, x + r, y); g.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI); g.fill();
  g.strokeStyle = 'rgba(20,10,4,.55)'; g.lineWidth = 1.6; g.stroke();
}
function hole(g, x, y, rx, ry, rim) { el(g, x, y, rx * 1.35, ry * 1.35, rim); el(g, x, y, rx, ry, '#140a04'); }
function specks(g, rnd, n, r, h, cs) { for (let i = 0; i < n; i++) { const t = rnd(), x = (rnd() * 2 - 1) * r * (1 - t * 0.7), y = -h * t + r * 0.3 * (1 - t) * rnd(); el(g, x, y, 1.2 + rnd() * 2.6, 1 + rnd() * 1.8, cs[Math.floor(rnd() * cs.length)]); } }
function grass(g, rnd, r, n) { for (let i = 0; i < n; i++) { const a = rnd() * 3.4 - 0.1, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.42; g.strokeStyle = ['#5f8a2c', '#7aa83a', '#476e22'][i % 3]; g.lineWidth = 1.8; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + k * 2, y - 5, x + k * 5, y - 8 - rnd() * 4); g.stroke(); } } }
function dome(g, x, y, r, h, n, c1, c2, dark) { // colmena de anillos
  for (let i = 0; i < n; i++) { const t = i / (n - 1), w = r * Math.sqrt(1 - t * t * 0.86), yy = y - h * t * 0.86, hh = h / n * 1.15; g.fillStyle = lin(g, x - w, x + w, c2, c1, c1, c2, dark); g.beginPath(); g.ellipse(x, yy, w, hh * 0.9 + w * 0.12, 0, 0, 7); g.fill(); g.strokeStyle = dark; g.globalAlpha = 0.45; g.lineWidth = 1.3; g.stroke(); g.globalAlpha = 1; }
}
function rock(g, x, y, r, h, c) { g.fillStyle = lin(g, x - r, x + r, c[0], c[1], c[2]); g.beginPath(); g.moveTo(x - r, y); g.lineTo(x - r * 0.75, y - h * 0.65); g.lineTo(x - r * 0.15, y - h); g.lineTo(x + r * 0.55, y - h * 0.8); g.lineTo(x + r, y - h * 0.15); g.lineTo(x + r * 0.6, y + r * 0.25); g.lineTo(x - r * 0.5, y + r * 0.28); g.closePath(); g.fill(); g.strokeStyle = '#1a1612'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#ffffff18'; g.beginPath(); g.moveTo(x - r * 0.75, y - h * 0.65); g.lineTo(x - r * 0.15, y - h); g.lineTo(x - r * 0.1, y - h * 0.3); g.closePath(); g.fill(); }
const EARTH = ['#a07546', '#8a6238', '#6a4826', '#40290f'], CLAY = ['#e08a52', '#c86a38', '#a04e26', '#5e2a12'];
function web(g, x, y, r) { g.strokeStyle = 'rgba(240,240,250,.75)'; g.lineWidth = 0.9; for (let i = 0; i < 8; i++) { const a = i * 0.785; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); g.stroke(); } for (let k = 1; k < 4; k++) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * 0.785, q = r * k / 3.6; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8); } g.stroke(); } }
// cuerpo principal del nido de cada insecto, de radio r y alto h
function home(g, rnd, sp, r, h) {
  if (sp === 'hormiga') { mound(g, r * 0.5, -r * 0.12, r * 0.55, h * 0.55, EARTH); mound(g, -r * 0.08, 0, r * 0.9, h, EARTH, 0.2); specks(g, rnd, 60, r * 0.8, h * 0.85, ['#c49a62', '#4e3318', '#7a5a34', '#9a9088']); hole(g, -r * 0.08, -h * 0.98, r * 0.17, r * 0.075, '#5a3a1c'); hole(g, -r * 0.02, -h * 0.17, r * 0.2, h * 0.15, '#4a2e14'); }
  else if (sp === 'termita') { for (const [x, y, w, t] of [[-0.45, -0.18, 0.34, 0.72], [0.42, -0.2, 0.36, 0.82], [0, -0.05, 0.46, 1.15], [-0.62, 0.05, 0.26, 0.42], [0.6, 0.08, 0.28, 0.5]]) { mound(g, r * x, r * y, r * w, h * t, CLAY, 0.16); g.strokeStyle = 'rgba(70,25,8,.4)'; g.lineWidth = 1.3; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(r * (x + i * w * 0.4), r * y); g.quadraticCurveTo(r * (x + i * w * 0.18), r * y - h * t * 0.5, r * (x + i * w * 0.07), r * y - h * t * 0.9); g.stroke(); } } hole(g, r * 0.02, -h * 0.13, r * 0.16, h * 0.13, '#6a2e12'); }
  else if (sp === 'abeja') { el(g, 0, -1, r * 0.95, r * 0.34, '#6a4422'); el(g, 0, -4, r * 0.9, r * 0.3, '#8a5c30'); dome(g, 0, -r * 0.1, r * 0.78, h * 1.05, 8, '#ffd36a', '#e09a28', '#8a4e0c'); hole(g, 0, -h * 0.16, r * 0.17, h * 0.12, '#a8640f'); g.fillStyle = '#ffb21e'; for (const [x, y, l] of [[-0.42, -0.62, 0.26], [0.36, -0.7, 0.34], [0.12, -0.92, 0.2]]) { g.beginPath(); g.ellipse(r * x, h * y, r * 0.075, h * l * 0.6, 0, 0, 7); g.fill(); el(g, r * x - 1, h * y - 2, r * 0.02, h * l * 0.3, '#fff0b0'); } }
  else if (sp === 'avispa') { g.strokeStyle = '#5a4028'; g.lineWidth = r * 0.16; g.beginPath(); g.moveTo(-r * 0.75, 0); g.quadraticCurveTo(-r * 0.7, -h * 1.2, r * 0.1, -h * 1.15); g.stroke(); dome(g, 0, -r * 0.05, r * 0.72, h, 9, '#d8cdb8', '#a8967a', '#5c4c38'); for (let i = 0; i < 26; i++) { const t = rnd(), w = r * 0.62 * Math.sqrt(1 - t * t * 0.86); g.strokeStyle = i % 2 ? '#8a765a88' : '#f0e6d488'; g.lineWidth = 1.6; g.beginPath(); g.arc((rnd() * 2 - 1) * w * 0.8, -h * t * 0.85, 4 + rnd() * 5, 0.2, 2.9); g.stroke(); } hole(g, 0, -h * 0.14, r * 0.17, h * 0.12, '#6a5640'); }
  else { const c = ['#8a8480', '#6a645e', '#3a3430']; rock(g, -r * 0.45, -r * 0.1, r * 0.5, h * 0.8, c); rock(g, r * 0.45, -r * 0.08, r * 0.48, h * 0.65, c); rock(g, 0, r * 0.05, r * 0.62, h, c); hole(g, 0, -h * 0.2, r * 0.27, h * 0.22, '#2a2420'); web(g, r * 0.42, -h * 0.72, r * 0.36); web(g, -r * 0.55, -h * 0.5, r * 0.26); }
}
function eggs(g, list) { for (const [x, y] of list) { el(g, x + 1, y + 2, 6, 3.4, '#0004'); el(g, x, y, 5.2, 6.6, '#d9cba8'); el(g, x - 0.8, y - 0.8, 4.2, 5.4, '#fdf6e0'); } }
function patch(g, r) { const q = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.3); q.addColorStop(0, 'rgba(96,68,38,.95)'); q.addColorStop(0.75, 'rgba(96,68,38,.75)'); q.addColorStop(1, 'rgba(96,68,38,0)'); g.save(); g.scale(1, 0.5); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * 1.3, 0, 7); g.fill(); g.restore(); }
// imágenes de Efrain: ancho en el mapa y qué parte del ancho queda bajo el centro de la base
const FOTO = {nido: [150, 0.26], guarderia: [104, 0.25], almacen: [88, 0.26], torre: [50, 0.3], cultivo: [94, 0]}, own = {};
function photo(sp, bk) {
  const key = sp + '-' + bk; let a = own[key];
  if (a === undefined) { if (!FOTO[bk] || !['abeja', 'hormiga', 'termita'].includes(sp)) return own[key] = null; a = own[key] = {im: new Image()}; a.im.src = `img/pvp/${key}.webp`; }
  if (!a || !a.im.complete || !a.im.naturalWidth) return null;
  if (!a.w) { const [w, q] = FOTO[bk]; a.w = w; a.h = w * a.im.naturalHeight / a.im.naturalWidth; a.ox = w / 2; a.oy = q ? a.h - w * q : a.h * 0.54; a.photo = 1; }
  return a;
}
const REC = {}; for (const n of ['tronco', 'hongos', 'arbusto', 'piedra']) { REC[n] = new Image(); REC[n].src = `img/recursos/${n}.webp`; }
function build(sp, bk) {
  const own1 = photo(sp, bk); if (own1) return own1;
  if (bk === 'criadero') { if (!Object.values(REC).every(m => m.complete && m.naturalWidth)) sp = 'espera'; else return paint('criadero', 240, 240, 178, g => { // un tronco hueco con hongos y huevos
    patch(g, 50); el(g, 6, 6, 56, 22, '#0005'); const im = (n, x, y, w) => g.drawImage(REC[n], x - w / 2, y - w, w, w);
    im('arbusto', -34, 0, 50); im('piedra', 40, -2, 40); im('tronco', 0, 34, 126); im('hongos', -38, 24, 34); im('hongos', 30, 30, 28); eggs(g, [[-14, 20], [-4, 24], [7, 22], [16, 17]]); }); }
  return paint(sp + '-' + bk, 240, 240, 178, (g, rnd) => {
    if (bk === 'nido') { patch(g, 62); el(g, 8, 6, 60, 24, '#0005'); home(g, rnd, sp, 62, 92); grass(g, rnd, 62, 9); }
    else if (bk === 'guarderia') { patch(g, 42); el(g, 5, 4, 38, 16, '#0005'); home(g, rnd, sp, 38, 50); eggs(g, [[-30, 12], [-20, 17], [-9, 20], [24, 15], [33, 9]]); g.strokeStyle = '#6a4826'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { const a = 0.15 + i * 0.47, x = Math.cos(a) * 44, y = Math.sin(a) * 22; g.beginPath(); g.moveTo(x, y + 3); g.lineTo(x + 1, y - 9); g.stroke(); } g.lineWidth = 2; g.beginPath(); g.ellipse(0, -5, 44, 22, 0, 0.15, 2.97); g.stroke(); }
    else if (bk === 'almacen') { // hoja sobre palitos
      patch(g, 34); el(g, 3, 3, 32, 15, '#0005'); el(g, 0, 0, 29, 14, '#8a6238'); el(g, 0, -2, 27, 12.5, '#a87c48');
      for (const [x, y, c] of [[-13, -4, '#e2553a'], [-4, -7, '#f0b03a'], [6, -4, '#e2553a'], [14, -6, '#8fbf4a'], [0, 1, '#f0b03a']]) { el(g, x, y, 6.5, 6, c); el(g, x - 2, y - 2, 2, 1.8, '#ffffff66'); }
      g.fillStyle = '#7a5230'; for (const [x, y] of [[-26, 0], [26, 0], [-13, 11], [14, 11]]) g.fillRect(x - 2, y - 38, 4, 38);
      g.fillStyle = lin(g, -40, 40, '#a8cf4e', '#7aa832', '#4e7a1e'); g.beginPath(); g.moveTo(-42, -30); g.quadraticCurveTo(-24, -58, 2, -56); g.quadraticCurveTo(30, -54, 44, -32); g.quadraticCurveTo(20, -22, 0, -22); g.quadraticCurveTo(-24, -22, -42, -30); g.fill(); g.strokeStyle = '#35540f'; g.lineWidth = 1.6; g.stroke(); g.beginPath(); g.moveTo(-42, -30); g.quadraticCurveTo(0, -44, 44, -32); for (const x of [-22, -4, 16]) { g.moveTo(x, -37); g.lineTo(x - 7, -50); g.moveTo(x, -37); g.lineTo(x - 5, -25); } g.stroke();
    } else if (bk === 'cultivo') {
      g.save(); g.scale(1, 0.5); g.rotate(Math.PI / 4); const s = 31; g.fillStyle = '#4e331a'; g.fillRect(-s - 3, -s - 3, s * 2 + 6, s * 2 + 6); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#6a4826' : '#7e5832'; g.fillRect(-s, -s + i * s * 0.4, s * 2, s * 0.4); } g.strokeStyle = '#a87c48'; g.lineWidth = 4; g.strokeRect(-s - 2, -s - 2, s * 2 + 4, s * 2 + 4); g.restore();
      const cap = sp === 'abeja' ? ['#e8a0d0', '#c86aa8'] : ['#f2e6cc', '#cbb48a']; for (const [x, y] of [[0, -13], [-13, -7], [13, -7], [-26, 0], [0, 0], [26, 0], [-13, 7], [13, 7], [0, 14]]) { el(g, x + 1, y + 1, 6, 3, '#0004'); g.fillStyle = '#efe2c4'; g.fillRect(x - 1.8, y - 8, 3.6, 9); el(g, x, y - 9, 6.8, 4.6, cap[1]); el(g, x - 0.8, y - 10, 5.6, 3.4, cap[0]); }
    } else { // torre
      patch(g, 26); el(g, 4, 3, 24, 11, '#0006'); const c = sp === 'termita' ? CLAY : sp === 'abeja' ? ['#f0b848', '#d8942a', '#b06e14', '#6a3c08'] : EARTH; mound(g, 0, 0, 23, 80, c, 0.42); specks(g, rnd, 26, 16, 66, ['#ffffff22', '#0003']);
      g.strokeStyle = '#4a2e14'; g.lineWidth = 1.5; el(g, 0, -80, 19, 9, '#4a2e14'); el(g, 0, -84, 19, 9, '#8a6238'); el(g, 0, -85, 15, 6.5, '#5e3f20'); for (let i = 0; i < 9; i++) { const a = i * 0.698, x = Math.cos(a) * 18, y = -85 + Math.sin(a) * 8; g.fillStyle = '#d8c09a'; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + Math.cos(a) * 5, y - 11); g.lineTo(x + 3, y); g.fill(); } hole(g, 0, -13, 6, 9, '#3a240e');
    }
  });
}
// tres árboles distintos
function tree(v) {
  return paint('arbol' + v, 84, 110, 94, (g, rnd) => {
    el(g, 5, 2, 22, 9, '#0005'); g.fillStyle = lin(g, -6, 6, '#8a6038', '#5a3a1c', '#38220e'); g.beginPath(); g.moveTo(-6, 2); g.quadraticCurveTo(-3, -18, -4, -34); g.lineTo(4, -34); g.quadraticCurveTo(3, -16, 8, 3); g.quadraticCurveTo(0, 5, -6, 2); g.fill();
    const P = [['#2f5618', '#4a7d24', '#6fa535', '#98c850'], ['#24502a', '#357040', '#529a55', '#7cc078'], ['#4e5a16', '#718222', '#97a834', '#c0cc58']][v], L = v === 1 ? [[0, -34, 24, 13], [0, -50, 19, 12], [0, -65, 13, 10], [0, -77, 7, 8]] : [[-13, -42, 16, 14], [13, -43, 16, 14], [0, -36, 18, 12], [-7, -60, 15, 14], [9, -61, 14, 13], [1, -71, 11, 10]];
    for (const [x, y, a, b] of L) el(g, x, y + 2, a + 1.5, b + 1.5, P[0]); for (const [x, y, a, b] of L) el(g, x, y, a, b, P[1]);
    for (const [x, y, a, b] of L) { for (let i = 0; i < 16; i++) { const t = rnd() * 6.28, q = Math.sqrt(rnd()) * 0.85, px = x + Math.cos(t) * a * q, py = y + Math.sin(t) * b * q, up = (py - y) / b + (px - x) / a * 0.6; el(g, px, py, 3.4, 2.5, up < -0.35 ? P[3] : up < 0.3 ? P[2] : P[0]); } }
  });
}
const draw = (c, a, x, y, s) => c.drawImage(a.im, x - a.ox * s, y - a.oy * s, a.w * s, a.h * s);
root.Arte = {build, tree, draw, HB: {nido: 104, guarderia: 58, almacen: 64, cultivo: 16, torre: 104, criadero: 56}};
})(self);
