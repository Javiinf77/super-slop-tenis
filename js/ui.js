'use strict';
// ===== MENÚS, TORNEO, ENTRENAMIENTO Y MARCADOR =====
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const svg = p => `<svg viewBox="0 0 48 48" aria-hidden="true">${p}</svg>`, F = 'fill="currentColor"', S_ = 'fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"';
const ICON = {
  pad: svg(`<path d="M15 13h18c8 0 12 8 12 17 0 7-7 8-10 3l-3-4H16l-3 4c-3 5-10 4-10-3 0-9 4-17 12-17z" ${F}/><path d="M12 21h8M16 17v8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="31" cy="24" r="2" fill="#fff"/><circle cx="35" cy="19" r="2" fill="#fff"/>`),
  kb: svg(`<rect x="3" y="12" width="42" height="25" rx="5" ${F}/><path d="M10 20h2M18 20h2M27 20h2M36 20h2M10 29h2M18 29h12M36 29h2" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`),
  racket: svg(`<ellipse cx="29" cy="17" rx="12" ry="14" transform="rotate(38 29 17)" ${S_}/><path d="M19 27 8 40" ${S_}/><path d="m22 12 14 11M28 7l9 8M20 19l10 9" ${S_} style="stroke-width:2"/>`),
  cup: svg(`<path d="M14 7h20v12a10 10 0 0 1-20 0zM14 11H7c0 8 3 11 8 11M34 11h7c0 8-3 11-8 11M24 29v7M15 41h18" ${S_}/>`),
  two: svg(`<circle cx="16" cy="15" r="7" ${F}/><circle cx="33" cy="17" r="6" ${F}/><path d="M4 40c0-10 5-15 12-15s12 5 12 15zM31 40c0-6-1-9-3-12 9-4 16 2 16 12z" ${F}/>`),
  train: svg(`<circle cx="24" cy="24" r="17" ${S_}/><circle cx="24" cy="24" r="8" ${S_}/><circle cx="24" cy="24" r="2.5" ${F}/>`),
  gear: svg(`<circle cx="24" cy="24" r="7" ${S_}/><path d="M24 5v7M24 36v7M5 24h7M36 24h7M10.500 10.500l5 5M32.500 32.500l5 5M37.500 10.500l-5 5M15.500 32.500l-5 5" ${S_}/>`),
  dice: svg(`<rect x="7" y="7" width="34" height="34" rx="9" ${S_}/><circle cx="17" cy="17" r="3" ${F}/><circle cx="31" cy="31" r="3" ${F}/><circle cx="24" cy="24" r="3" ${F}/>`),
  net: svg(`<circle cx="24" cy="24" r="18" ${S_}/><path d="M6 24h36M24 6c-10 10-10 26 0 36M24 6c10 10 10 26 0 36" ${S_} style="stroke-width:3.5"/>`),
  brush: svg(`<path d="M41 7 22 26l-1 0c1 1 2 2 2 3L42 9z" ${S_}/><path d="M19 27c-6 0-8 4-8 8 0 3-2 5-5 6 8 3 19 1 19-7 0-4-2-7-6-7z" ${F}/>`),
  lock: svg(`<rect x="10" y="21" width="28" height="20" rx="5" ${F}/><path d="M16 21v-6a8 8 0 0 1 16 0v6" ${S_}/>`),
};
ICON.shuttle = svg(`<circle cx="13" cy="35" r="6.500" ${F}/><path d="m14 25 9-19M23 34l19-9M18 29 34 13M23 6c8 2 17 11 19 19" ${S_}/>`);
const COLOR = { top: '#ff4a3d', slice: '#3d8bff', flat: '#b455ff', lob: '#ffa31a', drop: '#8d9ab5' };
const CUPS = {
  brisa:  { n: 'Copa Brisa', c: '#35c48d', d: 'Para calentar la muñeca', lv: [0, 0, 1], courts: ['exterior', 'cesped', 'arcilla'], f: { games: 0, sets: 1 } },
  trueno: { n: 'Copa Trueno', c: '#2b8cff', d: 'Rivales que no regalan nada', lv: [1, 2, 2], courts: ['interior', 'arcilla', 'exterior'], f: { games: 2, sets: 1 }, need: 'brisa' },
  cristal: { n: 'Copa Cristal', c: '#ff5fa8', d: 'Todo en la pista de pádel', lv: [1, 2, 3], courts: ['padel', 'padel', 'padel'], f: { games: 2, sets: 1 }, need: 'brisa' },
  pluma:  { n: 'Copa Pluma', c: '#17b3a0', d: 'Tres rondas de bádminton', lv: [0, 1, 2], courts: ['badminton', 'badminton', 'badminton'], f: { games: 2, sets: 1 } },
  corona: { n: 'Copa Corona', c: '#ffb300', d: 'Omega Shenron te espera en la final', lv: [3, 3, 4], courts: ['arcilla', 'interior', 'cesped'], f: { games: 2, sets: 1 }, need: 'trueno' },
};
const ROUND = ['Cuartos de final', 'Semifinal', 'Final'];
const RULES = [
  ['doubles', 'Modalidad', [['Individual', false], ['Dobles', true]]], ['team', 'Jugáis como', [['Rivales', 'vs'], ['Compañeros', 'co']], 'two'],
  ['fmt', 'Duración', [['Tie-break', { games: 0, sets: 1 }], ['2 juegos', { games: 2, sets: 1 }], ['4 juegos', { games: 4, sets: 1 }], ['6 juegos', { games: 6, sets: 1 }], ['3 sets', { games: 6, sets: 3 }]]],
  ['lv', 'Nivel de la máquina', LEVELS.map((l, i) => [l.n, i])],
  ['speed', 'Velocidad', [['Tranquila', .85], ['Normal', 1], ['Rápida', 1.12]]], ['golden', 'Con 40 iguales', [['Ventaja', false], ['Punto de oro', true]]],
];
const LESSONS = [
  ['Muévete por la pista con <k>WASD / flechas</k>.', (e, m, L) => (L.d = (L.d || 0) + Math.hypot(m.P[0].vx, m.P[0].vz) * e.dt) > 5, 1],
  ['<b style="color:#ff4a3d">Liftado</b> con <k>J</k>: bote alto. Púlsalo pronto y espera la bola: tu personaje la golpea solo.', e => e.type === 'hit' && e.shot === 'top'],
  ['<b style="color:#3d8bff">Cortado</b> con <k>K</k>: bote bajo y con curva.', e => e.type === 'hit' && e.shot === 'slice'],
  ['<b style="color:#b455ff">Plano</b> con <k>L</k>: el más rápido.', e => e.type === 'hit' && e.shot === 'flat'],
  ['<b style="color:#ffa31a">Globo</b> con <k>I + ↑</k>: pasa por encima del rival.', e => e.type === 'hit' && e.shot === 'lob'],
  ['<b>Dejada</b> con <k>I + ↓</k>: el mismo botón, tirando hacia abajo. Muere junto a la red.', e => e.type === 'hit' && e.shot === 'drop'],
  ['<b>Carga máxima</b>: prepara el golpe en cuanto el rival devuelva y mantén la posición. Un golpe a tope empuja al rival.', e => e.type === 'hit' && e.max],
  ['<b style="color:#ff9d00">Parry</b>: prepara el golpe y vuelve a pulsarlo cuando el anillo se ponga dorado, justo al impactar.', e => e.type === 'hit' && e.perf],
  ['Dirige la bola: mantén <k>←</k> o <k>→</k> mientras golpeas y mándala a un lateral.', (e, m) => e.type === 'hit' && Math.abs(m.target.x) > 2.4],
  ['<b>Corre</b> manteniendo <k>Mayús</k>. Gasta estamina, y corriendo no se carga el golpe: guárdala para cuando haga falta.', (e, m, L) => m.P[0].run && (L.z = (L.z || 0) + e.dt) > 1, 1],
  ['<b>Salvada</b> con <k>Espacio</k>: cuando no llegues, tírate a por la bola. El anillo se pone <b style="color:#1fb866">verde</b> cuando solo se llega así. Si vienes corriendo, alcanzas más; y desde el suelo, marca una dirección para levantarte rodando.', e => e.type === 'hit' && e.dash && !e.auto, 0, 'sta'],
  ['<b style="color:#ff9d00">Salvadón</b>: el golpe forzado sale flojo y a veces falla. Tírate con <k>Espacio</k> y pulsa el golpe <b>una sola vez</b>, cuando el anillo se cierre.', e => e.type === 'hit' && e.dash && !e.auto && e.g > 0, 0, 'sta'],
];
const LESSONS_B = [
  ['Muévete por la pista con <k>WASD / flechas</k>. El volante no bota: hay que cogerlo en el aire.', LESSONS[0][1], 1],
  ['<b style="color:#ffa31a">Clear</b> con <k>I + ↑</k>: alto y al fondo. Te da tiempo a volver al centro.', e => e.type === 'hit' && e.shot === 'lob'],
  ['<b style="color:#b455ff">Remate</b> con <k>L</k> cuando el volante venga alto. Cuanto más arriba lo cojas, más pica.', e => e.type === 'hit' && e.shot === 'smash'],
  ['<b>Dejada</b> con <k>I + ↓</k>: cae justo detrás de la red.', e => e.type === 'hit' && e.shot === 'drop'],
  ['<b style="color:#3d8bff">Cortada</b> con <k>K</k>: arriba es una dejada rápida; junto a la red, un toque pegado a la cinta. También es la mejor defensa contra un remate.', e => e.type === 'hit' && e.shot === 'slice'],
  ['<b style="color:#ff4a3d">Drive</b> con <k>J</k>: tenso y al cuerpo.', e => e.type === 'hit' && e.shot === 'top'],
  ['<b style="color:#ff9d00">Parry</b>: prepara el golpe y vuelve a pulsarlo cuando el anillo se ponga dorado.', e => e.type === 'hit' && e.perf],
  ['<b>Remate en salto</b>: con el volante alto, <k>Espacio</k> para saltar y <k>L</k> una sola vez al cerrarse el anillo.', e => e.type === 'hit' && e.dash === 'jump', 0, 'sta'],
  ['<b>Salvada</b> con <k>Espacio</k>: si el anillo se pone verde, andando no llegas, pero tirándote sí. En el suelo, marca una dirección para levantarte rodando.', e => e.type === 'hit' && e.dash && e.dash !== 'jump' && !e.auto, 0, 'sta'],
];
// Rótulos de cada mando: la clave es la tecla que se vería con teclado
const lab = (n, J, K, L, I, Espacio, Mayús, Esc) => ({ n, J, K, L, I, 'I + ↑': `${I} + ↑`, 'I + ↓': `${I} + ↓`, Espacio, Mayús, Esc, 'WASD / flechas': 'la palanca' });
const PADS = {
  ps: lab('Mando de PS4', '✕', '○', '□', '△', 'R1 ×2', 'R1', 'Options'), ps5: lab('Mando de PS5', '✕', '○', '□', '△', 'R1 ×2', 'R1', 'Options'),
  xb: lab('Mando de Xbox', 'A', 'B', 'X', 'Y', 'RB ×2', 'RB', 'Menú'), sw: lab('Mando de Switch', 'A', 'B', 'Y', 'X', 'R ×2', 'R', '+'),
  touch: lab('Modo táctil', 'el botón rojo', 'el botón azul', 'el botón morado', 'el botón naranja', 'el botón verde', 'la palanca hasta el borde', '❚❚'),
  gen: lab('Mando', 'A', 'B', 'X', 'Y', 'R1 ×2', 'R1', 'Start'),
};
const stars = n => '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i>';

// una casilla por personaje, con todas sus formas dentro
const GROUPS = [...new Set(CAST.map(c => c.g))].map(g => CAST.filter(c => c.g === g)), BOSS = 'omega', byId = id => CAST.find(c => c.id === id), any = a => a[Math.random() * a.length | 0];
const draw = (n, no = []) => GROUPS.filter(G => !no.includes(G[0].g)).sort(() => Math.random() - .5).slice(0, n).map(any); // n personajes distintos, cada uno en una de sus formas

const UI = {
  stack: [], flow: null, cur: null,
  get share() { return Input.dev === 'touch' && !!navigator.share; }, // en el móvil, directo a WhatsApp o lo que sea
  $: null,
  show(name, d = {}, keep) {
    this.cur = name; this.data = d; const el = $('#ui'); if (!name) { el.innerHTML = ''; el.className = ''; return; }
    el.className = 's-' + name; el.innerHTML = this[name](d); if (Net.role) setTimeout(() => this.cur && Net.busy(['select', 'rackets'].includes(this.cur))); if (!keep) el.firstElementChild?.classList.add('in'); this.after?.[name]?.call(this, d);
    const f = el.querySelector('[data-f]') || el.querySelector('button:not(:disabled)'); f?.focus({ preventScroll: true });
  },
  go(name, d) { if (this.cur) this.stack.push([this.cur, this.data]); this.show(name, d); },
  back() { const o = this.closeForms(); if (o) { Snd.ui('back'); return o.focus(); } if (this.cur === 'title' || this.cur === 'results' || this.cur === 'bracket' && this.flow?.playing) return; if (this.cur === 'pause') return this.act('resume'); if (this.cur === 'lobby') return this.go('leave'); if (this.cur === 'online') Net.leave(); if (this.cur === 'select' && this.flow.picks.length) { this.flow.picks.pop(); Snd.ui('back'); return this.show('select'); } const p = this.stack.pop(); Snd.ui('back'); this.show(...(p || ['main'])); },
  any() { if (this.cur === 'title') this.act('main'); },
  press() { if (this.cur !== 'title') document.activeElement?.click(); },
  key(e) {
    if (this.cur === 'title') { e.preventDefault(); return this.any(); } const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code], r = document.activeElement?.type === 'range';
    if (D && !(r && D[0])) { e.preventDefault(); this.move(...D); } if (['Escape', 'Backspace'].includes(e.code) || e.code === 'Tab' && this.cur === 'pause') { e.preventDefault(); this.back(); } if (e.code === 'KeyJ') this.press();
  },
  move(dx, dy) {
    const L = [...document.querySelectorAll($('.forms') ? '.forms button' : '#ui button:not(:disabled), #ui input')].filter(b => b.offsetParent), a = document.activeElement; if (!L.includes(a)) return L[0]?.focus(); if (a.type === 'range' && dx) { a.value = +a.value + dx * .05; a.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const A = a.getBoundingClientRect(), cx = A.x + A.width / 2, cy = A.y + A.height / 2; let best, bs = 1e9;
    for (const b of L) { if (b === a) continue; const B = b.getBoundingClientRect(), x = B.x + B.width / 2 - cx, y = B.y + B.height / 2 - cy, m = x * dx + y * dy; if (m < 6) continue; const o = dx ? Math.max(0, Math.abs(y) - (A.height + B.height) * .3) : Math.max(0, Math.abs(x) - (A.width + B.width) * .3), s = m + o * 3; if (s < bs) { bs = s; best = b; } }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  },

  // ---------- pantallas ----------
  head(t, s = '') { return `<header><button class="bk" data-a="back" aria-label="Volver">${svg(`<path d="M29 10 15 24l14 14" ${S_}/>`)}</button><h2>${t}</h2><p>${s}</p></header>`; },
  title() { return `<div class="title"><h1 class="logo" aria-label="Super Slop Tenis"><span>S</span><span>U</span><span>P</span><span>E</span><span>R</span><br><b>SLOP</b><br><em>TENIS</em></h1><p class="press">${Input.dev === 'touch' ? 'Toca la pantalla' : 'Pulsa cualquier botón'}</p>${Input.dev ? '' : `<p class="rec">${ICON.pad}<span><b>Recomendado jugar con mando.</b> Conéctalo y pulsa un botón.</span></p>`}</div>`; },
  main() {
    const T = [['free', 'Partido libre', 'racket', 'rd', 'Individual o dobles, en la pista que quieras.'], ['cup', 'Torneo', 'cup', 'yl', 'Tres rondas hasta levantar la copa.'], ['bad', 'Bádminton', 'shuttle', 'tq', 'Volante, remates en salto y red alta. A 11, 15 o 21 puntos.'], ['two', 'Dos jugadores', 'two', 'bl', 'En el mismo ordenador: uno contra otro o en equipo.'], ['online', 'En línea', 'net', 'pk', 'Crea una sala y juega con tus amigos, cada uno en su casa.'], ['rackets', 'Raquetas', 'brush', 'or', 'Diseña la raqueta de cada personaje.'], ['train', 'Entrenamiento', 'train', 'gr', 'Aprende todos los golpes paso a paso.'], ['opts', 'Opciones', 'gear', 'gy', 'Sonido, marcador, gráficos y controles.']];
    return `<div class="main"><nav>${T.filter(t => t[0] !== 'two' || Input.dev !== 'touch').map(([a, n, i, c, d], k) => `<button class="tile ${c}" data-a="${a}" data-d="${d}" ${k ? '' : 'data-f'} style="--i:${k}"><i>${ICON[i]}</i><span>${n}</span></button>`).join('')}</nav><p class="desc" id="desc"></p><h1 class="logo sm"><span>S</span><span>U</span><span>P</span><span>E</span><span>R</span> <b>SLOP</b> <em>TENIS</em></h1></div>`;
  },
  rules() {
    const R = this.flow.rules, two = this.flow.mode === 'two', net = this.flow.mode === 'net', bad = !!this.flow.sport || net && Net.court === 'badminton', RN = bad ? { fmt: ['Duración', ['7 puntos', '11 puntos', '15 puntos', '21 puntos', '3 juegos a 21']], golden: ['Con empate al final', ['Dos de ventaja', 'Punto de oro']] } : {};
    return `<div class="page">${this.head(net ? 'Reglas de la sala' : bad ? 'Bádminton' : two ? 'Dos jugadores' : 'Partido libre', net ? '' : 'Elige las reglas')}<section class="card rows">${RULES.filter(r => (!r[3] || two) && !(two && r[0] === 'lv' && R.team === 'vs' && !R.doubles) && !(two && r[0] === 'doubles' && R.team === 'co')).map(([k, n, o]) => `<div class="row"><label>${RN[k]?.[0] || n}</label><div class="seg" role="group" aria-label="${RN[k]?.[0] || n}">${o.map(([t], i) => `<button data-a="rule" data-k="${k}" data-i="${i}" aria-pressed="${JSON.stringify(o[i][1]) === JSON.stringify(R[k])}">${RN[k]?.[1][i] || t}</button>`).join('')}</div></div>`).join('')}</section><footer><p>${bad ? 'Saca quien gana el punto. Coge el volante arriba para rematar.' : 'Corre y tírate a por las bolas, pero cuida la estamina.'}</p>${bad && !net ? '<button class="sec" data-a="trainBad">Aprender los golpes</button>' : ''}<button class="go" data-a="${net ? 'lobby' : 'toSelect'}" data-f>${net ? 'Volver a la sala' : 'Elegir personaje'}</button></footer></div>`;
  },
  slots() { const f = this.flow, d = f.rules.doubles; if (['cup', 'train', 'net', 'rk'].includes(f.mode)) return [['Elige tu personaje', 0]]; if (f.mode === 'two') return f.rules.team === 'co' ? [['Jugador 1', 0], ['Jugador 2', 2], ['Rival 1', 1], ['Rival 2', 3]] : d ? [['Jugador 1', 0], ['Jugador 2', 1], ['Compañero de J1', 2], ['Compañero de J2', 3]] : [['Jugador 1', 0], ['Jugador 2', 1]]; return d ? [['Elige tu personaje', 0], ['Elige compañero', 2], ['Elige rival 1', 1], ['Elige rival 2', 3]] : [['Elige tu personaje', 0], ['Elige rival', 1]]; },
  select() {
    const f = this.flow, S = this.slots(), n = f.picks.length;
    return `<div class="page sel ${S.length > 1 ? '' : 'solo'}">${this.head(S[n][0], S.length > 1 ? `${n + 1} de ${S.length}` : '')}<aside class="who"></aside><section class="slab"><div class="grid">${GROUPS.map((G, i) => `<button class="pic" data-a="pick" data-i="${i}" aria-label="${esc(G[0].g)}" ${G.length > 1 ? 'aria-haspopup="menu"' : ''} ${i === (f.focus ?? 0) ? 'data-f' : ''} style="--c:${hex(PAL.cloth[G[0].look.shirt])}"><img alt="" data-p="${G[0].id}">${G.length > 1 ? `<span>${'<b></b>'.repeat(G.length)}</span>` : ''}${f.picks.map((p, k) => p.g === G[0].g ? `<em>${k + 1}</em>` : '').join('')}</button>`).join('')}<button class="pic alt" data-a="pickRnd" aria-label="Al azar">${ICON.dice}</button></div></section><aside class="who r"></aside></div>`;
  },
  // desplegable con las formas del personaje, al lado de su casilla
  forms(el, G) {
    const was = this.closeForms(); if (was === el) return el.focus();
    const m = document.createElement('div'), slab = $('.slab'), g = $('.grid'); m.className = 'forms'; m.setAttribute('role', 'menu'); m.innerHTML = G.map(c => `<button role="menuitem" data-a="form" data-k="${c.id}"><img alt="" data-p="${c.id}"><span>${esc(c.form || 'Normal')}</span></button>`).join(''); slab.append(m); el.setAttribute('aria-expanded', true);
    const x = el.offsetLeft, r = x + el.offsetWidth; m.style.left = (x >= m.offsetWidth ? x - m.offsetWidth : r) + 'px'; m.style.top = clamp(el.offsetTop - g.scrollTop, 0, Math.max(0, slab.clientHeight - m.offsetHeight)) + 'px'; this.faces(); m.firstChild.focus({ preventScroll: true });
  },
  closeForms() { $('.forms')?.remove(); const el = $('[aria-expanded]'); el?.removeAttribute('aria-expanded'); return el; },
  picked(c) { const f = this.flow; if (f.mode === 'rk') { this.rkC = c; Save.d.netC = c.id; Save.save(); this.flow = null; return this.show(...this.stack.pop()); } if (f.mode === 'net') { Net.update({ c: c.id, rk: rkOf(c), busy: false }); return Net.enter(); } f.picks.push(c); f.focus = GROUPS.findIndex(G => !f.picks.some(p => p.g === G[0].g)); if (f.picks.length < this.slots().length) return this.show('select'); if (f.mode === 'cup') return this.cupNew(f.cup, c); if (f.mode === 'train') return this.train(c, f.sport); f.last = f.picks; this.go(f.sport ? 'envs' : 'courts'); },
  // retratos: vienen hechos (models/caras.js); si falta alguno, se dibuja aquí mismo
  faces() { for (const i of document.querySelectorAll('[data-p]:not([src])')) { const l = byId(i.dataset.p).look; i.onerror = () => { i.onerror = null; Carga.model(l.model).then(() => { i.src = Portrait.get(l); }, () => {}); }; i.src = `assets/caras/${l.model}.webp`; } },
  statBars(s) { return `<dl class="stats">${STATS.map(k => `<dt>${STAT_N[k]}</dt><dd><i style="--v:${s[k] * 10}%"></i><b>${s[k]}</b></dd>`).join('')}</dl>`; },
  // a cada lado, los ya elegidos y el que se está mirando (c; sin él, al azar)
  info(c) {
    const f = this.flow, S = this.slots(), n = f.picks.length, W = document.querySelectorAll('.who'); if (!W[0]) return; const P = [...f.picks, c].map((c, k) => ({ c, s: S[k][1] % 2, j: S[k][1] >> 1, now: k === n }));
    W.forEach((el, s) => { el.innerHTML = P.filter(q => q.s === s).map(({ c, now }) => c ? `<h3>${esc(c.g)}</h3>${c.form ? `<p>${esc(c.form)}</p>` : ''}${now ? `<div class="st"><b>${esc(c.type)}</b>${this.statBars(c.stats)}</div>` : ''}` : '<h3>Al azar</h3>').join(''); });
    Game.showcase(P.filter(q => q.c).map(({ c, s, j }) => ({ look: c.look, rk: rkOf(c), x: S.length > 1 ? (s ? 1 : -1) * (.7 + j * .18) : -.46, z: -j * .9, ry: s ? -.35 : .35 })), { zoom: 'sel' });
  },
  // ---------- taller de raquetas ----------
  rackets() {
    const c = this.rkC ??= Net.last(), r = rkOf(c), op = (k, L) => L.map((n, i) => { const at = `data-a="rk" data-k="${k}" data-i="${i}" aria-pressed="${r[k] === i}" aria-label="${n}" title="${n}" ${k === 'sh' && r[k] === i ? 'data-f' : ''}`; return L === COL_N ? `<button class="sw" ${at} style="--c:${hex(PAL.cloth[i])}"></button>` : k === 'fi' ? `<button class="tx" ${at}>${n}</button>` : `<button class="ic ${k}" ${at}><img alt="" src="${rkIcon(k, i, r)}"></button>`; }).join('');
    return `<div class="page sel rkt">${this.head('Taller de raquetas')}<aside class="who"><h3>${esc(c.g)}</h3>${Net.role ? '' : `<div class="sw2"><button data-a="rkWho" data-i="-1" aria-label="Personaje anterior">${svg(`<path d="M29 10 15 24l14 14" ${S_}/>`)}</button><button data-a="rkWho" data-i="1" aria-label="Personaje siguiente">${svg(`<path d="m19 10 14 14-14 14" ${S_}/>`)}</button><button data-a="rkPick">Elegir personaje</button></div>`}<div class="sw2"><button data-a="rkRnd">Al azar</button><button data-a="rkDef">De serie</button><button data-a="rkPad">${this.rkP ? 'Ver tenis' : 'Ver pádel'}</button></div></aside><section class="slab"><div class="tools">${RK.map(([k, n, L]) => `<div role="group" aria-label="${n}"><b>${n}</b>${op(k, L)}</div>`).join('')}</div></section></div>`;
  },
  rkSet(o, sel) { const c = this.rkC, D = Save.d.rk ??= {}; if (o) D[c.g] = rkFix({ ...rkOf(c), ...o }); else delete D[c.g]; Save.save(); this.redo('rackets', sel); },
  redo(name, sel) { this.quiet = true; this.show(name, {}, true); if (sel) document.querySelector(sel)?.focus({ preventScroll: true }); this.quiet = false; }, // vuelve a dibujar sin perder el sitio

  // ---------- en línea ----------
  online({ m, w, link } = {}) {
    return `<div class="page">${this.head('Jugar en línea')}<section class="card onl"><label>Tu nombre <input type="text" id="nick" maxlength="14" value="${esc(Save.d.nick || '')}" placeholder="Jugador" autocomplete="off" spellcheck="false" data-go="${link ? 'netJoin' : 'netNew'}"></label>${m ? `<p class="err" role="alert">${esc(m)}</p>` : ''}<div><section><h3>Crear una sala</h3><p>Sale un enlace para pasárselo a tus amigos. Cabéis cuatro.</p><button class="go" data-a="netNew" ${w ? 'disabled' : 'data-f'}>${w === 'new' ? 'Creando la sala…' : 'Crear sala'}</button></section><section><h3>Entrar en una sala</h3><p>Escribe el código que te han pasado.</p><div class="cod"><input type="text" id="code" maxlength="5" value="${esc(this.code || '')}" aria-label="Código de la sala" autocomplete="off" autocapitalize="characters" spellcheck="false" data-go="netJoin"><button class="go" data-a="netJoin" ${w ? 'disabled' : ''}>${w === 'join' ? 'Entrando…' : 'Entrar'}</button></div></section></div></section></div>`;
  },
  lobby() {
    const R = Net.R, me = Net.me(), H = Net.host, wait = Net.P.find(p => p.busy), seat = i => {
      const p = Net.P.find(p => p.slot === i), c = p && byId(p.c), at = `data-a="sit" data-i="${i}"`; if (!p) return `<button class="seat no" ${at}><i>${ICON.pad}</i><b>Sitio libre</b><span>Juega la máquina</span><em>Ponerme aquí</em></button>`;
      return `<button class="seat" ${at} ${H && p !== me ? '' : 'disabled'}><img alt="" data-p="${esc(p.c)}"><b>${esc(p.n)}</b><span>${p.busy ? 'Eligiendo…' : esc(c?.name || '')}</span><em>${p === me ? 'Tú' : H ? 'Cambiar sitio' : p.id ? '' : 'Anfitrión'}${p.ms && p !== me ? ` (${p.ms | 0} ms)` : ''}</em></button>`;
    }, tm = s => `<div class="tm t${s}">${(R.doubles ? [s, s + 2] : [s]).map(seat).join('')}</div>`, ct = COURTS[Net.court].n + (Net.env === 'estadio' ? '' : ', ' + ENV[Net.env].n), bi = RULES.find(r => r[0] === 'fmt')[2].findIndex(o => JSON.stringify(o[1]) === JSON.stringify(R.fmt)), fm = Net.court === 'badminton' ? ['7 puntos', '11 puntos', '15 puntos', '21 puntos', '3 juegos a 21'][bi] || '' : RULES.find(r => r[0] === 'fmt')[2][bi]?.[0] || '';
    return `<div class="page lob">${this.head('Sala', `${ct}. ${fm}. Máquina: ${LEVELS[R.lv].n.toLowerCase()}.`)}<button class="code" data-a="netCopy" aria-label="Copiar el enlace de la sala ${Net.code}">${[...Net.code].map(l => `<b>${l}</b>`).join('')}<small>${this.copied ? 'Copiado' : this.share ? 'Enviar enlace' : 'Copiar enlace'}</small></button><section class="room">${tm(0)}<strong>VS</strong>${tm(1)}</section><footer><button class="sec" data-a="netPick">Personaje</button><button class="sec" data-a="netRk">Raqueta</button>${H ? `<button class="sec" data-a="netRules">Reglas</button><button class="sec" data-a="netCourt">Pista</button><button class="go" data-a="netStart" data-f ${wait ? 'disabled' : ''}>${wait ? `Esperando a ${esc(wait.n)}` : 'Empezar'}</button>` : '<p class="hs">Empieza el anfitrión</p>'}</footer></div>`;
  },
  lobbyRefresh() { if (this.cur !== 'lobby') return; const D = document.activeElement?.dataset || {}; this.redo('lobby', D.a && `[data-a="${D.a}"]${D.i ? `[data-i="${D.i}"]` : ''}:not(:disabled)`); },
  leave() { return `<div class="modal"><section class="card"><h2>¿Salir de la sala?</h2><p>${Net.host ? 'La sala se cierra para todos.' : 'Podrás volver a entrar con el mismo código.'}</p><button class="go" data-a="back" data-f>Quedarme</button><button class="sec" data-a="netLeave">Salir</button></section></div>`; },

  courts() { return `<div class="page">${this.head('Elige pista')}<section class="cts">${Object.values(COURTS).map((c, i) => `<button class="ct" data-a="court" data-k="${c.id}" ${c.id === (this.flow.court || 'exterior') ? 'data-f' : ''} style="--i:${i}"><img src="assets/${c.id}.jpg" alt=""><h3>${c.n}</h3><p>${c.sub}</p><small>${c.tag}</small><dl>${['Velocidad', 'Bote', 'Peloteo'].map((n, k) => `<dt>${n}</dt><dd>${stars(c.bars[k])}</dd>`).join('')}</dl></button>`).join('')}</section></div>`; },
  cups() { return `<div class="page">${this.head('Torneo', Save.d.run ? '' : 'Elige copa')}${Save.d.run ? `<section class="card resume"><p>Tienes la <b>${CUPS[Save.d.run.id].n}</b> a medias (${ROUND[Save.d.run.r]}).</p><button class="go" data-a="cupResume" data-f>Continuar</button></section>` : ''}<section class="cups">${Object.entries(CUPS).map(([k, c], i) => { const l = c.need && !Save.d.cups[c.need]; return `<button class="cup" data-a="cupPick" data-k="${k}" ${l ? 'disabled' : ''} ${i || Save.d.run ? '' : 'data-f'} style="--c:${c.c};--i:${i}"><i>${l ? ICON.lock : ICON.cup}</i><h3>${c.n}</h3><p>${l ? `Gana la ${CUPS[c.need].n}` : c.d}</p>${Save.d.cups[k] ? '<em>¡Ganada!</em>' : ''}</button>`; }).join('')}</section></div>`; },
  envs() { return `<div class="page">${this.head('Elige escenario', COURTS[this.flow.court].n)}<section class="cts envs">${Object.entries(ENV).map(([k, e], i) => `<button class="ct" data-a="env" data-k="${k}" title="${e.sub}. ${e.tag}" ${k === (this.flow.env || 'estadio') ? 'data-f' : ''} style="--i:${i}"><img src="assets/${k === 'estadio' ? this.flow.court : k}.jpg" alt=""><h3>${e.n}</h3></button>`).join('')}</section></div>`; },
  bracket() {
    const r = Save.d.run, c = CUPS[r.id], by = id => byId(id), cell = (id, lose) => id ? `<div class="bp ${id === r.me.id ? 'me' : ''} ${lose ? 'out' : ''}"><img alt="" data-p="${id}"><span>${esc(by(id).name)}</span></div>` : '<div class="bp no"><span>?</span></div>', L = r.rounds;
    const col = (k, n) => `<div class="bc">${Array.from({ length: n / 2 }, (_, i) => `<div class="bm">${[0, 1].map(j => { const id = L[k]?.[i * 2 + j]; return cell(id, id && L[k + 1] && !L[k + 1].includes(id)); }).join('')}</div>`).join('')}</div>`, court = COURTS[c.courts[r.r]];
    return `<div class="page">${this.head(c.n, r.done ? '' : ROUND[r.r])}<section class="card brk" style="--c:${c.c}">${col(0, 8)}${col(1, 4)}${col(2, 2)}<div class="bc"><div class="champ">${ICON.cup}${r.win ? cell(r.win) : ''}</div></div></section><footer>${r.done ? `<p>${r.win === r.me.id ? '¡Has ganado la copa! Enhorabuena, campeón de la pista.' : 'Hasta aquí ha llegado el torneo. ¡A por la revancha!'}</p><button class="go" data-a="cupEnd" data-f>Terminar</button>` : `<p>Próximo partido: ${esc(by(this.foe()).name)}, nivel ${LEVELS[c.lv[r.r]].n.toLowerCase()}, en ${court.n.toLowerCase()} (${court.sub}).</p><button class="go" data-a="cupPlay" data-f>¡A jugar!</button>`}</footer></div>`;
  },
  opts() { const o = Save.d.opt, tg = (k, n) => `<div class="row"><label>${n}</label><div class="seg"><button data-a="opt" data-k="${k}" data-v="1" aria-pressed="${!!o[k]}">Sí</button><button data-a="opt" data-k="${k}" data-v="" aria-pressed="${!o[k]}">No</button></div></div>`; return `<div class="page">${this.head('Opciones')}<section class="card rows"><div class="row"><label>Música</label><input type="range" min="0" max="1" step=".05" value="${o.mus}" data-v="mus" aria-label="Música" data-f></div><div class="row"><label>Efectos</label><input type="range" min="0" max="1" step=".05" value="${o.sfx}" data-v="sfx" aria-label="Efectos"></div><div class="row"><label>Marcador</label><div class="seg"><button data-a="boards">${BOARDS[o.board]?.n || 'Según la pista'}</button></div></div>${tg('land', 'Marcar bote y ritmo')}${tg('hq', 'Gráficos altos')}${tg('vib', 'Vibración del mando')}<div class="row"><label>Botones del mando</label><div class="seg">${[['auto', 'Automático'], ['ps', 'PlayStation'], ['xb', 'Xbox'], ['sw', 'Switch']].map(([v, n]) => `<button data-a="opt" data-k="pad" data-v="${v}" aria-pressed="${o.pad === v}">${n}</button>`).join('')}</div></div></section><footer><button class="go" data-a="help">Ver controles</button></footer></div>`; },
  boards() { // cada estilo, dibujado de verdad con un tanteo de muestra
    const o = Save.d.opt.board, D = { names: ['GARZÓN', 'PLUMA'], cols: ['#ff4b3a', '#2b7bff'], sets: [1, 0], log: [[6], [4]], games: [3, 2], pts: ['40', '15'], srv: 0 }, L = [['auto', { n: 'Según la pista', d: 'Cada pista con el suyo' }], ...Object.entries(BOARDS)];
    return `<div class="page">${this.head('Marcador')}<section class="bds">${L.map(([k, b], i) => `<button data-a="board" data-k="${k}" aria-pressed="${(BOARDS[o] ? o : 'auto') === k}" ${(BOARDS[o] ? o : 'auto') === k ? 'data-f' : ''} style="--i:${i}"><div>${k === 'auto' ? `<em>${Object.keys(COURTS).map(c => `<i style="background:${BOARDS[BOARD_OF[c]].p[0]};color:${BOARDS[BOARD_OF[c]].p[BOARDS[BOARD_OF[c]].f === 'card' ? 1 : 2]}">40</i>`).join('')}</em>` : Board.html(k, D)}</div><h3>${b.n}</h3><p>${b.d}</p></button>`).join('')}</section></div>`;
  },
  help() {
    const P = PADS[Input.dev] || PADS.ps, R = [['Moverse y apuntar', 'WASD / flechas', 'WASD', 'Flechas', 'Palanca / cruceta'], ['Liftado', 'J', 'F', ', / Num 1', P.J, 'top'], ['Cortado', 'K', 'G', '. / Num 2', P.K, 'slice'], ['Plano', 'L', 'H', '- / Num 3', P.L, 'flat'], ['Globo', 'I + arriba', 'R + arriba', 'M / Num 4 + arriba', P.I + ' + arriba', 'lob'], ['Dejada', 'I + abajo', 'R + abajo', 'M / Num 4 + abajo', P.I + ' + abajo', 'drop'], ['Correr (mantener)', 'Mayús', 'Mayús izq.', 'Mayús der. / Intro num.', P.Mayús], ['Salvada', 'Espacio', 'Espacio', 'Intro / Num 0', P.Espacio], ['Estadísticas y pausa', 'Esc / Tab', 'Esc / Tab', 'Esc / Tab', P === PADS.touch ? P.Esc : P.Esc + ' / Select']];
    return `<div class="page">${this.head('Controles')}<section class="card tb"><table><thead><tr><th></th><th>En solitario</th><th>Jugador 1</th><th>Jugador 2</th><th>${P.n}</th></tr></thead><tbody>${R.map(r => `<tr><th ${r[5] ? `style="color:${COLOR[r[5]]}"` : ''}>${r[0]}</th>${r.slice(1, 5).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><ul><li>Pulsa el golpe <b>antes</b> de que llegue la bola: cuanto más tiempo lo cargues, más fuerte sale.</li><li><b>Parry:</b> vuelve a pulsar justo al impactar, cuando el anillo se pone dorado. Encadénalos.</li><li>Contragolpes: responde a un liftado cargado con cortado, a un cortado con liftado y a un plano con plano.</li><li><b>Estamina:</b> correr y tirarse la gastan. Se recupera despacio durante el punto, algo más entre puntos y del todo al acabar cada juego.</li><li><b>Golpe forzado:</b> al tirarte sale flojo y puede fallar. Si pulsas una sola vez justo al impactar, es un golpazo.</li><li><b>Salvada:</b> con el anillo verde solo llegas tirándote. Con carrerilla alcanzas más; en el suelo, marca una dirección para levantarte antes.</li><li><b>Bádminton:</b> liftado, drive; plano, remate; cortado, red o bloqueo; globo, clear.</li><li>En el saque, pulsa una vez para lanzar la bola y otra en el punto más alto.</li><li>A dos jugadores: con un mando, lo usa el jugador 2; con dos mandos, uno cada uno.</li></ul></section></div>`;
  },
  // Tablero de la pista central: relojes arriba, sets anteriores, nombres y tanteo; debajo, jugadores y estadísticas
  nb(p) { return esc((Game.cfg?.names?.[p.id] || p.char.g).replace(/\S+$/, w => w.toUpperCase())); },
  sheet(m) {
    const T = s => m.P.filter(p => p.side === s), sum = (s, k) => T(s).reduce((a, p) => a + p.stat[k], 0), pc = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–', over = m.phase === 'over', d = new Date(), two = n => String(n).padStart(2, '0'), sec = m.n / 120 | 0, bad = !!m.C.drag;
    const R = [['Puntos ganados', s => m.P[s].stat.pt], ['Aces', s => sum(s, 'ace')], [bad ? 'Faltas de saque' : 'Dobles faltas', s => sum(s, 'df'), 1], ['Primer saque dentro', s => pc(sum(s, 's1'), sum(s, 'sn'))], ['Puntos con primer saque', s => pc(sum(s, 'w1'), sum(s, 's1'))], ['Puntos con segundo saque', s => pc(sum(s, 'w2'), sum(s, 'sn') - sum(s, 's1'))], ['Saque más rápido, km/h', s => Math.max(...T(s).map(p => p.stat.kmh)) || '–'], ['Golpes ganadores', s => sum(s, 'win')], ['Remates ganadores', s => sum(s, 'sm')], ['Errores no forzados', s => sum(s, 'ue'), 1], ['Bolas de break', s => `${m.P[s].stat.bk}/${m.P[s].stat.bp}`], ['Parrys', s => sum(s, 'perf')], ['Salvadas', s => sum(s, 'save')]].filter(([n]) => !(bad ? /primer saque|Primer|segundo|break/ : /Salvadas/).test(n));
    const row = s => `<span class="q">${m.log.map(g => `<i>${g[s]}</i>`).join('')}</span><b class="${T(s).length > 1 ? 'dos' : ''}">${T(s).map(p => this.nb(p)).join(' / ')}<i class="srv ${!over && m.P[m.server].side === s ? 'on' : ''}"></i></b><span>${m.sets[s]}</span><span>${over || bad ? '' : m.games[s]}</span><span>${over ? '' : m.label(s)}</span>`, who = s => `<div>${T(s).map(p => `<img alt="" data-p="${p.char.id}"><small>${esc(p.char.form || p.char.type)}</small>`).join('')}</div>`;
    return `<section class="brd"><div class="top"><time class="led">${d.getHours()}.${two(d.getMinutes())}</time><b>${ICON.racket}SUPER SLOP TENIS${ICON.racket}</b><time class="led">${sec / 60 | 0}.${two(sec % 60)}</time></div><div class="mid led"><small>${bad ? 'JUEGOS ANTERIORES' : 'SETS ANTERIORES'}</small><small></small><small>${bad ? 'JUEGOS' : 'SETS'}</small><small>${bad ? '' : 'JUEGOS'}</small><small>PUNTOS</small>${row(0)}<em>v</em>${row(1)}</div><div class="bot led">${who(0)}<table><tbody>${R.map(([n, f, low]) => { const a = f(0), b = f(1), x = parseFloat(a), y = parseFloat(b), k = x === y || isNaN(x + y) ? -1 : (x > y) === !low ? 0 : 1; return `<tr><td class="${k === 0 ? 'hi' : ''}">${a}</td><th>${n}</th><td class="${k === 1 ? 'hi' : ''}">${b}</td></tr>`; }).join('')}</tbody></table>${who(1)}</div></section>`;
  },
  pause() { return `<div class="modal sheet">${this.sheet(Game.m)}${Game.net ? '<p>El partido sigue en marcha.</p>' : ''}<nav><button class="go" data-a="resume" data-f>Seguir jugando</button><button class="sec" data-a="help">Controles</button><button class="sec" data-a="opts">Opciones</button><button class="sec" data-a="quit">${Game.net ? 'Salir de la sala' : 'Salir al menú'}</button></nav></div>`; },
  results({ w, m }) {
    const nm = s => m.P.filter(p => p.side === s).map(p => esc(this.pn(p))).join(' y '), net = !!Net.role;
    return `<div class="page res"><section><h2>¡${m.P.length > 2 ? 'Ganan' : 'Gana'} ${nm(w)}!</h2>${this.sheet(m)}</section><footer>${net ? `<button class="sec" data-a="netLeave">Salir de la sala</button><button class="${Net.host ? 'sec' : 'go'}" data-a="lobby" ${Net.host ? '' : 'data-f'}>Volver a la sala</button>${Net.host ? '<button class="go" data-a="netStart" data-f>Revancha</button>' : ''}` : '<button class="sec" data-a="toMain">Menú principal</button><button class="sec" data-a="again">Cambiar personajes</button><button class="go" data-a="rematch" data-f>Revancha</button>'}</footer></div>`;
  },
  pn(p) { return Game.cfg?.names?.[p.id] || p.char.name; }, // en línea, el nombre de quien juega
  trained() { return `<div class="modal"><section class="card"><h2>¡Entrenamiento completado!</h2><p>Ya dominas todos los golpes. A la pista.</p><button class="go" data-a="toMain" data-f>Volver al menú</button></section></div>`; },
  after: {
    title() { Game.show = null; Game.clearChars(); Snd.play('menu'); clearTimeout(this.idle); this.idle = setTimeout(() => this.cur === 'title' && this.demo(), 25000); },
    main() { this.stack = []; this.flow = null; Snd.play('menu'); const c = any(CAST); Game.showcase([{ look: c.look, rk: rkOf(c), x: -.2 }], { pop: true }); },
    rackets() { const c = this.rkC, rk = rkOf(c); Snd.play('menu'); Game.showcase([{ look: c.look, rk, x: -.74, z: -.6, ry: .3 }], { zoom: 'rk', big: rk, padel: !!this.rkP }); },
    online() { Game.showcase([], {}); }, lobby() { Snd.play('menu'); this.faces(); Game.showcase([], {}); },
    boards() { if (!Game.m) Game.showcase([], {}); }, select() { const f = this.flow; Snd.play('menu'); this.faces(); this.info(GROUPS[f.focus ?? 0][0]); },
    courts() { Game.showcase([], {}); }, envs() { Game.showcase([], {}); }, cups() { Game.showcase([], {}); }, bracket() { this.faces(); Game.showcase([], {}); }, rules() { Game.showcase([], {}); }, pause() { this.faces(); }, results({ w, m }) { this.faces(); const P = m.P.filter(p => p.side === w); Game.stop(); Game.showcase(P.map((p, i) => ({ look: p.char.look, rk: Game.cfg.rk?.[p.id] || rkOf(p.char), mode: 'win', x: -.3 + i * 1.5 - (P.length - 1) * .4 })), { cut: true }); },
  },
  demo() { const ids = Object.keys(COURTS), d = Math.random() < .4; this.show(null); Game.start({ court: ids[Math.random() * ids.length | 0], env: any(Object.keys(ENV)), doubles: d, chars: draw(d ? 4 : 2), ctrl: [2, 2, 2, 2], format: { games: 0, sets: 1 }, demo: true, onEnd: () => this.endDemo() }); },
  endDemo() { Game.stop(); this.show('title'); },

  // ---------- acciones ----------
  act(a, el) {
    const D = el?.dataset || {}, f = this.flow; if (!['back', 'rule', 'opt', 'rk', 'rkPad'].includes(a)) Snd.ui('ok'); else if (a !== 'back') Snd.ui('tick');
    const base = { doubles: false, team: 'vs', fmt: { games: 2, sets: 1 }, lv: 1, speed: 1, golden: false, ...Save.d.rules };
    switch (a) {
      case 'main': { // si se ha llegado con el enlace de una sala, directo a ella
        const code = location.hash.slice(1).toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(code)) return this.show('main');
        history.replaceState(null, '', location.pathname); this.code = code; this.stack = [['main', {}]]; this.show('online', { link: true }); return Save.d.nick ? this.act('netJoin') : $('#nick').focus();
      }
      case 'toMain': Game.stop(); this.stack = []; return this.show('main');
      case 'back': return this.back();
      case 'free': case 'two': this.flow = { mode: a, rules: { ...base, team: a === 'two' ? base.team : 'vs' }, picks: [] }; return this.go('rules');
      case 'train': this.flow = { mode: 'train', rules: { ...base, doubles: false }, picks: [] }; return this.go('select');
      case 'bad': this.flow = { mode: 'free', sport: 'bad', court: 'badminton', rules: { ...base, team: 'vs' }, picks: [] }; return this.go('rules');
      case 'trainBad': this.flow = { mode: 'train', sport: 'bad', rules: { ...base, doubles: false }, picks: [] }; return this.go('select');
      case 'cup': return this.go('cups');
      case 'opts': case 'help': case 'online': case 'boards': return this.go(a);
      case 'board': { Save.d.opt.board = D.k; Save.save(); if (Game.m) { const e = $('.sb'); if (e && !e.hidden) e.outerHTML = this.sb(Game.m, Game.cfg); this.last = {}; Game.board(); } this.show('boards', {}, true); return $(`[data-a=board][data-k=${D.k}]`).focus(); }
      case 'rackets': this.rkC = Net.last(); return this.go('rackets');
      case 'rk': return this.rkSet({ [D.k]: +D.i }, `[data-a=rk][data-k=${D.k}][data-i="${D.i}"]`);
      case 'rkRnd': return this.rkSet(rkRnd(), '[data-a=rkRnd]');
      case 'rkDef': return this.rkSet(null, '[data-a=rkDef]');
      case 'rkPad': this.rkP = !this.rkP; return this.redo('rackets', '[data-a=rkPad]');
      case 'rkPick': this.flow = { mode: 'rk', rules: {}, picks: [], focus: GROUPS.findIndex(G => G[0].g === this.rkC.g) }; return this.go('select');
      case 'rkWho': { const n = GROUPS.length, i = GROUPS.findIndex(G => G[0].g === this.rkC.g); this.rkC = GROUPS[(i + +D.i + n) % n][0]; Save.d.netC = this.rkC.id; Save.save(); return this.redo('rackets', `[data-a=rkWho][data-i="${D.i}"]`); }
      case 'netNew': case 'netJoin': {
        const nw = a === 'netNew'; Save.d.nick = $('#nick').value.trim() ? Net.nick($('#nick').value) : ''; Save.save(); this.code = $('#code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!nw && this.code.length !== 5) return this.show('online', { m: 'El código tiene cinco letras o números.' }, true);
        this.show('online', { w: nw ? 'new' : 'join' }, true); return nw ? Net.create() : Net.join(this.code);
      }
      case 'netCopy': if (this.share) return void navigator.share({ url: WEB + '#' + Net.code }).catch(() => {}); navigator.clipboard?.writeText(WEB + '#' + Net.code).then(() => { this.copied = true; this.lobbyRefresh(); setTimeout(() => { this.copied = false; this.lobbyRefresh(); }, 1600); }).catch(() => {}); return;
      case 'sit': return Net.sit(+D.i);
      case 'lobby': return Net.enter();
      case 'netPick': { const c = byId(Net.me().c); this.flow = { mode: 'net', rules: Net.R, picks: [], focus: GROUPS.findIndex(G => G[0].g === c.g) }; return this.go('select'); }
      case 'netRk': this.rkC = byId(Net.me().c); return this.go('rackets');
      case 'netRules': case 'netCourt': this.flow = { mode: 'net', rules: Net.R, picks: [], court: Net.court, env: Net.env }; return this.go(a === 'netRules' ? 'rules' : 'courts');
      case 'netStart': return Net.start();
      case 'netLeave': Net.leave(); if (Game.m) Game.stop(); this.stack = [['main', {}]]; return this.show('online');
      case 'rule': { const r = RULES.find(r => r[0] === D.k); f.rules[D.k] = r[2][D.i][1]; Save.d.rules = f.rules; Save.save(); if (f.mode === 'net') Net.room(); this.show('rules', {}, true); return document.querySelector(`[data-k="${D.k}"][data-i="${D.i}"]`)?.focus(); }
      case 'toSelect': if (f.rules.team === 'co' && f.mode === 'two') f.rules.doubles = true; f.picks = []; return this.go('select');
      case 'pick': { const G = GROUPS[D.i]; return G.length > 1 ? this.forms(el, G) : this.picked(G[0]); }
      case 'form': return this.picked(byId(D.k));
      case 'pickRnd': return this.picked(any(any(GROUPS)));
      case 'court': f.court = D.k; return this.go('envs');
      case 'env': f.env = D.k; if (f.mode === 'net') { Net.court = f.court; Net.env = f.env; Net.room(); return Net.enter(); } return this.play();
      case 'rematch': return this.play();
      case 'again': f.picks = []; this.stack = [['main', {}], ['rules', {}]]; return this.show('select');
      case 'resume': return Game.resume();
      case 'quit': if (Net.role) return this.act('netLeave'); Game.stop(); this.stack = []; Game.paused = false; return this.show('main');
      case 'cupPick': this.flow = { mode: 'cup', cup: D.k, rules: base, picks: [] }; return this.go('select');
      case 'cupResume': this.flow = { mode: 'cup', cup: Save.d.run.id, rules: base, picks: [] }; return this.go('bracket');
      case 'cupPlay': return this.cupPlay();
      case 'cupEnd': Save.d.run = null; Save.save(); this.stack = []; return this.show('main');
      case 'opt': { const o = Save.d.opt; o[D.k] = D.k === 'pad' ? D.v : !!D.v; Save.save(); if (D.k === 'hq') Game.size(); this.show('opts', {}, true); return document.querySelector(`[data-k="${D.k}"][data-v="${D.v}"]`).focus(); }
    }
  },
  play() {
    const f = this.flow, R = f.rules, S = this.slots(), chars = []; S.forEach(([, i], k) => chars[i] = f.last[k]); const human = f.mode === 'two' ? (R.team === 'co' ? [0, 2] : [0, 1]) : [0], doubles = f.mode === 'two' && R.team === 'co' ? true : R.doubles;
    this.show(null); Game.start({ court: f.court, env: f.env, doubles, chars, ctrl: chars.map((_, i) => human.includes(i) ? 'human' : R.lv), format: R.fmt, golden: R.golden, speed: R.speed });
  },
  // --- torneo ---
  cupNew(id, me) { const pool = draw(7, [me.g, byId(BOSS).g]); if (id === 'corona' && me.id !== BOSS) pool[6] = byId(BOSS); Save.d.run = { id, r: 0, me, rounds: [[me.id, ...pool.map(c => c.id)]] }; Save.save(); this.stack = [['main', {}], ['cups', {}]]; this.show('bracket'); },
  foe() { const r = Save.d.run, L = r.rounds[r.r]; return L[L.indexOf(r.me.id) ^ 1]; },
  cupPlay() {
    const r = Save.d.run, c = CUPS[r.id], foe = byId(this.foe()); this.show(null);
    Game.start({ court: c.courts[r.r], doubles: false, chars: [r.me, foe], ctrl: ['human', c.lv[r.r]], format: c.f, title: `${c.n}: ${ROUND[r.r]}`, onEnd: w => {
      const L = r.rounds[r.r], next = []; for (let i = 0; i < L.length; i += 2) { const [a, b] = [L[i], L[i + 1]]; next.push([a, b].includes(r.me.id) ? (w === 0 ? r.me.id : foe.id) : a === BOSS || b === BOSS ? BOSS : Math.random() < .5 ? a : b); }
      r.rounds.push(next); if (next.length === 1) r.win = next[0]; if (w === 0 && r.r < 2) r.r++; else { r.done = true; if (w === 0) Save.d.cups[r.id] = true; } Save.save(); Game.stop(); this.show('bracket'); if (r.done && w === 0) { Snd.play('win'); Game.loadCourt('exterior'); Game.showcase([]); }
    } });
  },
  // --- entrenamiento guiado ---
  train(ch, bad) {
    const LS = bad ? LESSONS_B : LESSONS; let i = 0, L = {}, wait = 0; const draw = ok => { $('#lesson').innerHTML = `<small>Lección ${i + 1} de ${LS.length}</small><p>${ok ? '¡Muy bien!' : LS[i][0]}</p><div><i style="width:${(i + (ok ? 1 : 0)) / LS.length * 100}%"></i></div>`; $('#lesson').classList.toggle('ok', !!ok); this.keys(); };
    const done = () => { if (wait) return; wait = 1.3; Snd.ui('nice'); draw(true); }; this.show(null);
    Game.start({ court: bad ? 'badminton' : 'exterior', doubles: false, chars: [ch, byId('saibaman')], ctrl: ['human', 0], format: { games: 2, sets: 1 }, free: true, speed: .9, onEvent: (e, m) => { const s = LS[i]; if (!s || s[2] || wait) return; if (e.type === 'hit' && e.p === 0 && s[1](e, m, L)) done(); },
      tick: (m, dt) => { const s = LS[i], p = m.P[0]; if (wait) { wait -= dt; if (wait <= 0) { wait = 0; i++; L = {}; if (i >= LS.length) { Game.playing = false; Game.stop(); this.stack = []; Game.showcase([{ look: ch.look, mode: 'win', x: 0 }], { cut: true, zoom: 'wide' }); return this.show('trained'); } draw(); } return; } if (!s) return;
        if (s[3] === 'sta') p.sta = 1;
        if (s[2] && s[1]({ dt }, m, L)) done(); } }, () => { draw(); $('#lesson').hidden = false; });
  },

  // ---------- marcador y mensajes ----------
  keys() { const P = PADS[Input.dev]; for (const e of document.querySelectorAll('k')) { e.dataset.k ??= e.textContent; e.textContent = P?.[e.dataset.k] || e.dataset.k; } },
  device(msg) { // cartel de «mando detectado»; en el título y el menú se queda fijo
    const P = PADS[Input.dev], e = $('#dev'); e.innerHTML = `${ICON[P ? 'pad' : 'kb']}<span>${msg || (P ? P.n : 'Teclado')}</span>`; e.className = P ? 'pad' : ''; this.keys();
    if (msg) { e.classList.add('on'); clearTimeout(this.dt); this.dt = setTimeout(() => this.device(), 2600); if (this.cur === 'help' || this.cur === 'title') this.show(this.cur, this.data, true); }
  },
  sb(m, cfg) { return Board.html(Board.key(m.C.id), Board.data(m, p => this.nb(p)), cfg.title || ''); },
  stakeName(m) { const k = m.phase === 'over' || m.o.free ? '' : m.stake(); return { match: 'PUNTO DE PARTIDO', set: m.C.drag ? 'PUNTO DE JUEGO' : 'PUNTO DE SET', break: 'PUNTO DE BREAK' }[k] || ''; },
  hud(m, cfg) {
    const h = $('#hud'), H = Game.humans, bad = !!m.C.drag; this.last = {};
    for (const [k, t] of Object.entries(bad ? { lob: 'Clear<br>Dejada', flat: 'Remate', slice: 'Cortada', top: 'Drive' } : { lob: 'Globo<br>Dejada', flat: 'Plano', slice: 'Cortado', top: 'Liftado' })) $(`#pad [data-k=${k}]`).innerHTML = t;
    h.innerHTML = `${cfg.demo ? '<p class="demo">DEMO · Pulsa cualquier botón</p>' : ''}${m.o.free ? '' : this.sb(m, cfg)}${H.map((p, i) => `<section class="pl h${i} p${p.id}">${this.two() ? `<b>J${i + 1}</b>` : ''}<div class="en"><i></i><u></u></div></section>`).join('')}<div id="lesson" hidden></div><div id="big"></div><div id="toast"></div>`;
    h.className = Game.split ? 'split' : ''; h.hidden = false; this.keys();
  },
    two() { return Game.humans.length > 1; }, hudOff() { $('#hud').hidden = true; $('#hud').innerHTML = ''; $('#vs').hidden = true; },
  set(sel, k, v, fn) { if (this.last[k] === v) return; this.last[k] = v; const e = $(sel); if (e) fn ? fn(e) : e.textContent = v; },
  tick(m) {
    const K = Board.key(m.C.id), hot = m.phase === 'rally' || m.phase === 'point', kv = Game.kmh;
    for (const s of [0, 1]) {
      const T = `#hud .t${s}`, dig = (c, v) => this.set(`${T} .${c}`, c + s, v, e => { const first = !e.dataset.v, h = Board.digits(K, v); if (e.dataset.v === String(v)) return; e.dataset.v = v; if (e.innerHTML !== h) e.innerHTML = h; if (!first) { e.classList.remove('ch'); void e.offsetWidth; e.classList.add('ch'); } }); // la cifra que cambia se nota
      dig('g', m.games[s]); dig('p', m.label(s)); dig('s', m.sets[s]); this.set(T + ' .q', 'q' + s, m.log.map(g => g[s]).join(' ')); this.set(T + ' .srv', 'v' + s, m.P[m.server].side === s, e => e.classList.toggle('on', m.P[m.server].side === s));
    }
    // línea de debajo: qué se juega; en juego, la velocidad del saque o lo largo del peloteo
    this.set('#hud .tag', 'tag', !hot ? this.stakeName(m) : kv && m.t - kv.t < 2 && m.t >= kv.t ? `SAQUE A ${kv.v} KM/H` : m.rally >= 10 ? `PELOTEO DE ${m.rally}` : '');
    if (Game.net && this.cur === 'pause') this.set('.brd', 'brd', m.n / 120 | 0, e => { e.outerHTML = this.sheet(m); this.faces(); }); // en línea el partido sigue mientras se mira
    for (const p of m.P) { const e = Math.round(p.sta * 100), c = p.tired || p.sta < STA.dash ? 'low' : e < 50 ? 'mid' : ''; this.set(`.p${p.id} .en`, 'e' + p.id, e + c, x => { x.firstChild.style.width = e + '%'; x.className = 'en ' + c; }); }
  },
  pop(id, html, cls, t) { const e = $(id); if (!e) return; clearTimeout(e.t); e.innerHTML = html; e.className = ''; void e.offsetWidth; e.className = 'on ' + (cls || ''); e.t = setTimeout(() => { e.className = ''; }, t * 1000); },
  big(t, c, s) { this.pop('#big', [...t].map((l, i) => `<span style="--i:${i}">${l === ' ' ? '&nbsp;' : l}</span>`).join(''), c, s); },
  toast(t) { this.pop('#toast', t, '', 1.4); },
  fly(p, t, cls) { // texto que salta desde el jugador
    const i = Math.max(0, Game.split ? Game.humans.indexOf(p) : 0), n = Game.split ? 2 : 1, v = V3(p.x, 2.7, p.z).project(Game.cams[i]), e = document.createElement('div'); if (!Game.split) document.querySelectorAll('.fly').forEach(o => o.remove()); e.className = 'fly ' + cls; e.textContent = t; e.style.left = clamp(((v.x + 1) / 2 + i) / n * 100, 12, 88) + '%'; e.style.top = clamp((1 - v.y) / 2 * 100, 14, 80) + '%'; $('#hud').append(e); setTimeout(() => e.remove(), 900);
  },
  ready(m, e) { const k = this.stakeName(m); if (k && k !== 'PUNTO DE BREAK') this.big(k, 'yl', 1.3); else if (e.second) this.toast('Segundo saque'); },
  vs(m, cfg) { const T = s => m.P.filter(p => p.side === s), e = $('#vs'), c = COURTS[cfg.court]; e.innerHTML = `<p class="where"><b>${c.n}</b>${cfg.env && cfg.env !== 'estadio' ? ENV[cfg.env].n : c.sub}</p>${[0, 1].map(s => `<div class="v v${s} ${T(s).length > 1 ? 'dos' : ''}" style="--c:${hex(PAL.cloth[T(s)[0].char.look.shirt])}">${T(s).map(p => `<img alt="" data-p="${p.char.id}">`).join('')}<h3>${T(s).map(p => esc(this.pn(p))).join(' y ')}</h3></div>`).join('')}<strong>VS</strong>`; this.faces(); e.hidden = false; e.className = ''; void e.offsetWidth; e.className = 'on'; },
  vsOff() { $('#vs').hidden = true; if (Game.m) this.ready(Game.m, { server: Game.m.server }); },
  init() {
    if (Save.d.run?.rounds.flat().some(id => !byId(id))) Save.d.run = null; // copa a medias con personajes que ya no están
    const u = $('#ui'); u.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) this.act(b.dataset.a, b); else if (this.cur === 'title') this.any(); else if ($('.forms')) this.back(); });
    u.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && !b.disabled && document.activeElement?.type !== 'text' && (!$('.forms') || b.closest('.forms'))) b.focus({ preventScroll: true }); });
    u.addEventListener('focusin', e => { const b = e.target, D = b.dataset; if (b !== this.fc) { this.fc = b; if (b.tagName === 'BUTTON' && !this.quiet) Snd.ui('move'); } if (D.d) $('#desc').textContent = D.d; if (['pick', 'form', 'pickRnd'].includes(D.a)) { clearTimeout(this.ft); this.ft = setTimeout(() => b.isConnected && this.info(D.k ? byId(D.k) : GROUPS[D.i]?.[0]), 90); } });
    u.addEventListener('keydown', e => { if (e.target.type !== 'text') return; if (e.key === 'Enter') $(`[data-a=${e.target.dataset.go}]`)?.click(); else if (e.key === 'Escape') this.back(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); this.move(0, e.key === 'ArrowDown' ? 1 : -1); } });
    u.addEventListener('focusout', e => { if (e.target.type === 'text') scrollTo(0, 0); }); // el teclado del móvil deja la página desplazada
    u.addEventListener('input', e => { const D = e.target.dataset; if (D.v && e.target.type === 'range') { Save.d.opt[D.v] = Snd.vol[D.v] = +e.target.value; Snd.setVol(); Save.save(); } });
  },
};
UI.init();
document.fonts.load('700 40px Fredoka').finally(() => Game.init());
