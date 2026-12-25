'use strict';
// ===== MOTOR DE JUEGO: física, golpes, reglas e IA. Sin DOM ni three.js (se prueba con: node test.js) =====
// Ejes: x lateral, y arriba, z largo. Equipo 0 en z>0 (cámara), equipo 1 en z<0. dir = hacia dónde mira en z.
const DT = 1 / 120, BR = .07;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const netH = (x, C) => C?.drag ? 1.524 + .026 * Math.min(1, Math.abs(x) / 3) : .92 + .15 * Math.min(1, Math.abs(x) / 5);

// e = rebote vertical, f = velocidad que conserva al botar, bars = velocidad / bote / efecto para el menú
const COURTS = {
  cesped:   { n: 'Césped', sub: 'Jardín Real', e: .56, f: .88, slip: 0, tag: 'Bote bajo y muy rápido', bars: [5, 2, 3] },
  arcilla:  { n: 'Tierra batida', sub: 'Arena Terracota', e: .70, f: .68, slip: 1, tag: 'Bote alto y lento, ¡con derrapes!', bars: [2, 5, 5] },
  interior: { n: 'Interior', sub: 'Superdomo Neón', e: .60, f: .83, slip: 0, tag: 'Rápida y regular', bars: [4, 3, 3] },
  exterior: { n: 'Exterior', sub: 'Bahía Azul', e: .64, f: .77, slip: 0, tag: 'Pista dura equilibrada', bars: [3, 4, 4] },
  padel:    { n: 'Pádel', sub: 'Club Cristal', e: .60, f: .74, slip: 0, tag: '¡Las paredes también juegan!', bars: [3, 3, 4], padel: true },
  badminton: { n: 'Bádminton', sub: 'Pabellón Pluma', e: 0, f: 0, slip: 0, tag: 'El volante no bota: si cae, es punto', bars: [5, 0, 5], drag: .2 }, // drag = rozamiento del volante, 1/m
};
for (const k in COURTS) {
  const c = COURTS[k]; c.id = k;
  Object.assign(c, c.padel ? { L: 10, svc: 6.95, bx: 5, bz: 10, wS: 5, wD: 5 } : c.drag ? { L: 6.7, LD: 5.94, svc: 1.98, bx: 6, bz: 10, wS: 2.59, wD: 3.05 } : { L: 11.885, svc: 6.4, bx: 10, bz: 18.2, wS: 4.115, wD: 5.485 });
}
// Jaula de pádel: fondo 4 m; laterales escalonados 4 → 3 m; cristal en los últimos 4 m y malla en el resto
const wallH = z => Math.abs(z) > 8 ? 4 : 3;
const isGlass = z => Math.abs(z) > 6;

// v = velocidad, g = gravedad en vuelo, be/bf = cómo altera el efecto el bote, dep = profundidad, col = estela
const SHOTS = {
  top:   { n: 'Liftado',  v: 20, g: 17,  be: .18,  bf: .07, dep: .80, col: 0xff4a3d },
  slice: { n: 'Cortado',  v: 17, g: 9, be: -.36, bf: .05, dep: .74, col: 0x3d8bff },
  flat:  { n: 'Plano',    v: 24.5, g: 11,  be: -.05, bf: .03, dep: .82, col: 0xb455ff },
  lob:   { n: 'Globo',    v: 0,    g: 12,  be: .05,  bf: -.2, dep: .86, col: 0xffb020 },
  drop:  { n: 'Dejada',   v: 0,    g: 11,  be: -.5,  bf: -.5, dep: .20, col: 0xffffff },
  smash: { n: 'Remate',   v: 30,   g: 10,  be: .12,  bf: 0,   dep: .66, col: 0xffe23d },
};
const PERFECT = .13; // segundos antes del impacto en los que volver a pulsar da un golpe perfecto
const RUN = 1.42; // cuánto multiplica la velocidad correr
const STA = { run: .34, move: .09, rest: .17, point: .3, dash: .2, cost: { step: .08, jump: .13, slide: .15, dive: .25 }, roll: .06 }; // estamina (0–1): gasto por segundo al correr, lo que se recupera moviéndose, parado y entre puntos, y coste del esfuerzo
const DASH_V = 10, DASH_REC = { step: .34, slide: .42, jump: .4, dive: .85 }; // velocidad máxima del esfuerzo y tiempo que se tarda en recomponerse
const DASH_T = .78, DASH_OK = [.16, .36], ROLL = .46; // con cuánta antelación se puede lanzar, márgenes de «clavado» y «a tiempo», y cuánto tarda en levantarse rodando
const FAIL = [.36, .17]; // probabilidad base de fallar un golpe forzado: sin acertar el momento / a tiempo
const COUNTER = { top: 'slice', slice: 'top', flat: 'flat', smash: 'flat' };

const STATS = ['vel', 'gol', 'efe', 'con', 'alc'];
const STAT_N = { vel: 'Velocidad', gol: 'Golpeo', efe: 'Efecto', con: 'Control', alc: 'Alcance' };
const derive = s => {
  const k = n => (clamp(s[n], 1, 10) - 1) / 9;
  return { speed: lerp(4.3, 6.7, k('vel')), pow: lerp(.88, 1.16, k('gol')), spin: lerp(.5, 1.5, k('efe')), ctl: k('con'), reach: lerp(1.15, 1.65, k('alc')), lunge: lerp(.8, 1.4, k('alc')), dash: lerp(2.4, 3.5, k('alc')) };
};
const LEVELS = [
  { n: 'Novato',     react: .50, spd: .66, chg: .15, aim: .25, err: .75, run: .15, save: .03, serve: .25, flub: .14 },
  { n: 'Intermedio', react: .34, spd: .73, chg: .45, aim: .50, err: .50, run: .35, save: .08, serve: .16, flub: .10 },
  { n: 'Avanzado',   react: .22, spd: .78, chg: .75, aim: .70, err: .32, run: .55, save: .16, serve: .10, flub: .065 },
  { n: 'Experto',    react: .13, spd: .82, chg: 1,   aim: .85, err: .18, run: .8, save: .28, serve: .06, flub: .04 },
  { n: 'Leyenda',    react: .06, spd: .88, chg: 1,  aim: .97, err: .08, run: 1, save: .45, serve: .03, flub: .022 },
];

// Qué hace cada botón en bádminton según la altura a la que se coge el volante. v = salida en m/s, apex = altura del arco, dep = profundidad
const FEATHER = {
  top:   { high: { apex: 3.7, dep: .9 },  mid: { v: 27, dep: .78 }, low: { apex: 3.8, dep: .86 } },   // clear plano, drive, levantada
  flat:  { high: { v: 57, dep: .62 },     mid: { v: 33, dep: .8 },  low: { apex: 3.1, dep: .84 } },   // remate, drive fuerte, latigazo
  slice: { high: { v: 19, dep: .34 },     mid: { v: 13, dep: .3 },  low: { apex: 1.86, dep: .13 } },  // dejada cortada, bloqueo, red
  lob:   { high: { apex: 5.6, dep: .91 }, mid: { apex: 5.4, dep: .9 }, low: { apex: 5.2, dep: .89 } }, // clear alto y globo
  drop:  { high: { v: 12, dep: .25 },     mid: { apex: 2.1, dep: .17 }, low: { apex: 2, dep: .15 } },
};

// ---------- Pelota ----------
const SWAP = 3.2; // segundos que se ve el cambio de campo
// Integración exacta para aceleración constante: predict() y la partida coinciden siempre.
function stepBall(b, dt, C, ev) {
  const px = b.x, py = b.y, pz = b.z;
  if (C.drag) { if (b.bn > 2) return; const f = 1 / (1 + C.drag * Math.hypot(b.vx, b.vy, b.vz) * dt); b.vx *= f; b.vz *= f; b.vy = (b.vy - b.g * dt) * f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } else {
  b.x += b.vx * dt + .5 * b.ax * dt * dt; b.y += b.vy * dt - .5 * b.g * dt * dt; b.z += b.vz * dt;
  b.vx += b.ax * dt; b.vy -= b.g * dt; }
  if (pz * b.z < 0) {
    const k = pz / (pz - b.z), y = py + (b.y - py) * k, x = px + (b.x - px) * k, h = netH(x, C);
    if (Math.abs(x) < (C.padel ? 5 : C.drag ? 3.1 : 6.2) && y < h + BR * .4) {
      if (y > h - .07 && !b.cord) { b.cord = 1; b.vz *= .5; b.vx *= .6; b.vy = C.drag ? .7 : 1.8; b.y = h + BR; ev && ev('cord'); }
      else { b.x = x; b.z = Math.sign(pz) * .1; b.vz *= -.08; b.vx *= .15; b.vy = Math.min(0, b.vy * .2); b.ax = 0; ev && ev('net'); }
    }
  }
  const lx = C.bx - BR, lz = C.bz - BR;
  if (Math.abs(b.x) > lx && Math.abs(px) <= lx && (!C.padel || b.y < wallH(b.z))) {
    const g = !C.padel || isGlass(b.z); b.x = Math.sign(b.x) * lx; b.vx *= g ? -.72 : -.45; b.ax = 0;
    if (!g) { b.vz *= .8; b.vy *= .8; } ev && ev('wall', g);
  }
  if (Math.abs(b.z) > lz && Math.abs(pz) <= lz && b.y < 4) { b.z = Math.sign(b.z) * lz; b.vz *= C.padel ? -.74 : -.3; b.vx *= .9; ev && ev('wall', true); }
  if (C.drag && b.y < BR && b.vy < 0) { const v = -b.vy; b.y = BR; b.vy = Math.min(1.1, v * .14); b.vx *= .22; b.vz *= .22; if (++b.bn > 2) b.vx = b.vy = b.vz = 0; ev && ev('bounce', v); }
  else if (b.y < BR && b.vy < 0) {
    const S = SHOTS[b.type], s = b.bn ? 0 : b.spin, imp = -b.vy;
    b.y = BR;
    let up = imp * clamp(C.e * (1 + s * S.be), .15, .9);
    if (!b.bn) up = Math.max(up, b.type === 'drop' ? 2.3 : 3.4); // que nunca sea injugable
    b.vy = up < .5 ? 0 : up;
    const f = clamp(C.f * (1 + s * S.bf), .2, .97); b.vx *= f; b.vz *= f;
    b.ax *= b.bn ? 0 : .35; b.g = 12; b.bn++;
    ev && ev('bounce', imp);
  }
}
// Trayectoria futura a 60 muestras/s hasta el segundo bote o la red
function predict(ball, C) {
  const b = { ...ball }, out = []; let stop = false, wall = false;
  out.first = null;
  const ev = e => {
    if (e === 'bounce') { if (b.bn === 1) out.first = { x: b.x, z: b.z, t: out.length / 60 }; if (b.bn >= (C.drag ? 1 : 2)) stop = true; }
    if (e === 'net') stop = out.net = true;
    if (e === 'wall') { if (!b.bn && Math.sign(b.z) !== Math.sign(ball.z)) out.fly = true; wall = true; }
  };
  for (let i = 0; i < 300 && !stop; i++) {
    out.push({ x: b.x, y: b.y, z: b.z, bn: b.bn, w: wall });
    stepBall(b, DT, C, ev); if (!stop) stepBall(b, DT, C, ev);
  }
  return out;
}
// Velocidad inicial para caer en (tx,tz). Si rozaría la red, eleva el arco.
function solveShot(from, tx, tz, o) {
  const dx = tx - from.x, dz = tz - from.z, d = Math.hypot(dx, dz), g = o.g, ax = o.ax || 0;
  let T, vy;
  const byT = t => { T = t; vy = (BR - from.y) / t + .5 * g * t; };
  if (o.apex) { const H = Math.max(o.apex, from.y + .3); byT(Math.sqrt(2 * (H - from.y) / g) + Math.sqrt(2 * (H - BR) / g)); }
  else byT(d / o.v);
  if (from.z * tz < 0) for (let i = 0; i < 60; i++) {
    const tn = T * from.z / (from.z - tz), y = from.y + vy * tn - .5 * g * tn * tn;
    if (y >= netH(from.x + dx * tn / T) + (o.clear ?? .22)) break;
    byT(T * 1.04);
  }
  return { vx: dx / T - .5 * ax * T, vy, vz: dz / T, T };
}

// Lo mismo para el volante: con rozamiento no hay fórmula, así que se prueban tiros con el mismo paso que stepBall hasta que caen en (tx,tz)
function solveFeather(from, tx, tz, o, C) {
  const dx = tx - from.x, dz = tz - from.z, D = Math.hypot(dx, dz) || .01, dn = from.z * tz < 0 ? D * Math.abs(from.z / dz) : 0, need = netH(from.x + dx * dn / D, C) + (o.clear ?? .12); let R;
  const fly = (a, v) => { let x = 0, y = from.y, u = Math.cos(a) * v, w = Math.sin(a) * v, n = 0, top = y, net = dn ? -9 : 9; while (y > BR && n++ < 600) { const f = 1 / (1 + C.drag * Math.hypot(u, w) * DT), x0 = x, y0 = y; u *= f; w = (w - o.g * DT) * f; x += u * DT; y += w * DT; if (y > top) top = y; if (x0 < dn && x >= dn) net = y0 + (y - y0) * (dn - x0) / (x - x0); } R = { net, top, T: n * DT }; return x; };
  const find = (f, a, b, n = 15) => { for (let i = 0; i < n; i++) { const m = (a + b) / 2; f(m) ? a = m : b = m; } return (a + b) / 2; }; // f crece: último valor que aún se queda corto
  let a, v, apex = o.apex, sp = o.v;
  for (let i = 0; i < 24; i++) {
    if (apex) { const H = Math.max(apex, from.y + .06); a = find(a => { v = find(v => fly(a, v) < D, 1, 90, 14); fly(a, v); return R.top < H; }, .02, 1.5, 12); v = find(v => fly(a, v) < D, 1, 90, 18); } else { while (fly(.55, sp) < D && sp < 95) sp *= 1.12; v = sp; a = find(a => fly(a, v) < D, -1.4, .55, 18); }
    fly(a, v); if (R.net >= need) break; if (apex) apex = Math.max(apex, from.y) + .15; else sp *= .9;
  }
  const u = Math.cos(a) * v; return { vx: u * dx / D, vy: Math.sin(a) * v, vz: u * dz / D, T: R.T, v };
}

// ---------- Partido ----------
// o: { court, doubles, chars:[2|4], ctrl:['human' | 0-4], format:{games,sets}, golden, speed, seed, free, pause }
// Orden de jugadores: [equipo0, equipo1, equipo0b, equipo1b]
class Match {
  constructor(o) {
    this.o = o; this.C = COURTS[o.court]; this.W = o.doubles ? this.C.wD : this.C.wS;
    this.ends = 0; this.seed = o.seed ?? (Math.random() * 1e9 | 0);
    this.t = 0; this.n = 0; this.ev = []; this.K = o.speed || 1; // n = tics jugados, para el online
    this.P = o.chars.map((c, i) => ({
      id: i, side: i % 2, dir: i % 2 ? 1 : -1, char: c, D: derive(c.stats), human: o.ctrl[i] === 'human',
      lv: LEVELS[o.ctrl[i]] || LEVELS[3], x: 0, z: 0, vx: 0, vz: 0, st: 'move', stT: 0, q: null, ct: null, sta: 1, tired: false, run: false, ai: {},
      stat: { pt: 0, win: 0, ace: 0, df: 0, ue: 0, sm: 0, sn: 0, s1: 0, w1: 0, w2: 0, kmh: 0, bp: 0, bk: 0, perf: 0, save: 0 }, // pt, bp y bk son del equipo; lo demás, de cada uno
    }));
    if (this.C.drag) for (const p of this.P) { p.D.speed *= .74; p.D.reach *= .9; } // pista corta: pasos más cortos y raqueta más pequeña
    this.ball = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, g: 12, spin: 0, type: 'flat', bn: 0, cord: 0, side: 0, by: 0, force: 0, weak: false, vis: false, t0: 0 };
    this.F = o.format || { games: 2, sets: 1 };
    this.pts = [0, 0]; this.games = [0, 0]; this.sets = [0, 0]; this.log = []; this.tb = !this.F.games; this.rt = [0, 0]; // rt: en bádminton por parejas, quién está en el lado derecho de cada equipo
    this.to = { 0: 7, 2: 11, 4: 15, 6: 21 }[this.F.games] || 21; // bádminton: puntos por juego
    this.server = o.free ? 1 : 0; this.srvNo = 1; this.total = 0; this.rally = 0; this.maxRally = 0;
    this.setupPoint();
  }
  rnd() { let t = this.seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  gauss() { return (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.15; }
  emit(type, d) { this.ev.push({ type, ...d }); }
  opps(p) { return this.P.filter(q => q.side !== p.side); }
  mate(p) { return this.P.length > 2 ? this.P[(p.id + 2) % 4] : null; }
  at(s, right) { return this.P[this.P.length > 2 && (right ? this.rt[s] : 1 - this.rt[s]) ? s + 2 : s]; } // bádminton: quién ocupa ese lado
  receiver() { const s = 1 - this.P[this.server].side; if (this.C.drag) return this.at(s, this.deuce); return this.P.length === 2 ? this.P[s] : this.P[this.deuce ? s : s + 2]; }

  // --- saque y colocación ---
  setupPoint(wait = 0) { // wait: lo que se tarda en cambiar de campo; mientras, phT va en negativo
    const C = this.C, S = this.P[this.server];
    this.deuce = (this.C.drag ? this.pts[S.side] : this.pts[0] + this.pts[1]) % 2 === 0;
    this.phase = 'serve'; this.phT = -wait; this.path = null; this.target = null; this.serving = true; this.rally = 0;
    const lat = this.deuce ? 1 : -1; // derecha local = -dir en x de mundo
    for (const p of this.P) {
      Object.assign(p, { st: 'move', stT: 0, q: null, ct: null, vx: 0, vz: 0, ai: {}, run: false, tired: false, dash: null, anim: null, lastNet: false, buf: null, dbuf: 0, roll: null, combo: 0, sta: Math.min(1, p.sta + STA.point) });
      const srv = p.side === S.side, r = -p.dir;
      if (C.drag) { const R = p === this.receiver(); p.x = r * (p === S ? lat * .55 : R ? lat * 1.25 : -lat * .5); p.z = r * (p === S ? C.svc + .35 : R ? C.svc + (this.o.doubles ? 1 : 1.5) : 4.6); }
      else if (p === S) { p.x = r * lat * (C.padel ? 2.2 : 1.1); p.z = r * (C.padel ? C.svc + .35 : C.L + .35); }
      else if (p === this.receiver()) { p.x = r * lat * (C.padel ? 2.7 : 3.1); p.z = r * (C.padel ? 8.3 : C.L + 1.1); }
      else { p.x = r * -lat * 2.5; p.z = r * (srv ? 3 : C.padel ? 6.4 : 5.6); }
    }
    Object.assign(this.ball, { vx: 0, vy: 0, vz: 0, ax: 0, bn: 0, cord: 0, force: 0, weak: false, vis: false, side: S.side });
    this.emit('ready', { server: S.id, second: this.srvNo === 2 });
  }
  // Tenis: lanzamiento al aire (golpear arriba). Pádel: se deja botar (golpear en lo alto del bote).
  // Bádminton: se suelta el volante y se golpea por debajo de la cintura.
  tossInfo() { return this.C.drag ? { y0: 1.12, peak: .4 } : this.C.padel ? { y0: 1.05, fall: Math.sqrt(2 * .98 / 12), peak: .72 } : { y0: 1.35, v: 5.7, peak: 5.7 / 11 }; }
  tossY(t) {
    const T = this.tossInfo(); if (this.C.drag) return Math.max(BR, T.y0 - 5.2 * Math.max(0, t - .16) ** 2);
    if (!this.C.padel) return T.y0 + T.v * t - 5.5 * t * t;
    if (t < T.fall) return T.y0 - 6 * t * t;
    const u = t - T.fall, v = 12 * (T.peak - T.fall); return Math.max(BR, BR + v * u - 6 * u * u);
  }
  serveBox() { // en el lado del resto, x va de 0 a sx*w
    const S = this.P[this.server];
    return { sx: (this.deuce ? 1 : -1) * S.dir, w: this.C.padel ? 5 : this.C.drag ? this.W : this.C.wS, z: S.dir * this.C.svc };
  }
  // saque de bádminton: corto y pegado a la cinta, o alto al fondo con el globo. El momento decide lo ajustado que sale
  serveFeather(p, type, t, inp) {
    const C = this.C, err = Math.abs(t - this.tossInfo().peak), nice = err < .055, B = this.serveBox(), ax = inp.ax ?? inp.mx * -p.dir, long = type === 'lob', fast = type === 'flat', slop = Math.max(0, err - .055) * 3.2, end = this.o.doubles ? C.LD : C.L;
    const from = { x: p.x - p.dir * .2, y: clamp(this.tossY(t), .6, 1.05), z: p.z + p.dir * .5 }, tx = B.sx * B.w * .5 + ax * B.w * .42 + this.gauss() * (.08 + slop), tz = p.dir * (long ? end - .5 + this.gauss() * slop * 1.6 : fast ? end - .9 + this.gauss() * slop * 1.6 : C.svc + .42 + slop * .9 + this.gauss() * (.1 + slop * .7));
    this.serving = true; this.phase = 'rally'; const s = this.launch(p, from, tx, tz, { type: long ? 'lob' : fast ? 'flat' : 'drop', apex: long ? 5.6 : fast ? 2.7 : 1.76 + slop * 1.4, g: 10.5 * this.K * this.K, clear: nice ? .05 : .1 - Math.abs(this.gauss()) * slop * .5, force: 0 });
    Object.assign(p, { st: 'swing', stT: 0, rec: .24, q: null, anim: { k: 'bserve', fh: false, y: from.y, at: { ...from }, hitT: this.t } }); this.ball.press = false; this.emit('hit', { p: p.id, shot: this.ball.type, serve: true, nice, pow: .35, ...from, kmh: Math.round(s.v * 6.2) });
  }
  doServe(p, type, t, inp) {
    if (this.C.drag) return this.serveFeather(p, type, t, inp);
    const C = this.C, err = Math.abs(t - this.tossInfo().peak), nice = err < .055, B = this.serveBox(), S = SHOTS[type], second = this.srvNo === 2;
    const from = { x: p.x - p.dir * .25, y: C.padel ? .72 : 2.65, z: p.z + p.dir * .3 }, ax = inp.ax ?? inp.mx * -p.dir;
    let tx = B.sx * B.w * .5 + ax * B.w * .43, tz = B.z * (.84 + .08 * (inp.az ?? inp.my));
    const slop = Math.max(0, err - .055) * (second ? 2.2 : 4.5);
    tx += this.gauss() * slop; tz += this.gauss() * slop * 1.3;
    const v = (C.padel ? 16 : type === 'flat' ? 28 : type === 'top' ? 23.5 : 22) * p.D.pow * this.K * (nice ? 1.14 : err < .16 ? 1 : .8) * (second ? .92 : 1);
    const curve = type === 'slice' ? p.dir * 5 * p.D.spin : type === 'top' ? -p.dir * 1.5 * p.D.spin : 0;
    this.serving = true; this.phase = 'rally';
    this.launch(p, from, tx, tz, { type, v, g: S.g * this.K * this.K, ax: curve, clear: .1, spin: p.D.spin * (nice ? 1.1 : .8), force: nice ? .5 : 0 });
    p.st = 'swing'; p.stT = 0; p.rec = .3; p.anim = C.padel ? { k: 'slice', fh: true, y: .8, hitT: this.t } : { k: 'serve', y: 2.6, hitT: this.t }; p.q = null;
    this.ball.press = false; p.stat.kmh = Math.max(p.stat.kmh, Math.round(v * 6.2)); this.emit('hit', { p: p.id, shot: type, serve: true, nice, pow: v / 30, ...from, kmh: Math.round(v * 6.2) });
  }
  launch(p, from, tx, tz, o) {
    const b = this.ball, s = this.C.drag ? solveFeather(from, tx, tz, o, this.C) : solveShot(from, tx, tz, o);
    Object.assign(b, from, { vx: s.vx, vy: s.vy, vz: s.vz, ax: o.ax || 0, g: o.g, spin: o.spin ?? 1, type: o.type, bn: 0, cord: 0, side: p.side, by: p.id, force: o.force || 0, weak: !!o.weak, vis: true, t0: this.t });
    this.path = predict(b, this.C); this.path.t0 = this.t; this.path.b0 = { ...b }; this.target = { x: tx, z: tz };
    for (const q of this.P) { if (q.side !== p.side) q.ai = {}; q.ct = null; } return s;
  }
  early(s) { return this.serving && !this.C.drag && !s.bn; } // el resto tiene que dejar botar el saque, menos en bádminton

  // --- punto de impacto sobre la trayectoria prevista ---
  contact(p, reach, minT = this.t) {
    const path = this.path; if (!path || this.ball.side === p.side || this.phase !== 'rally') return null;
    let best = null;
    for (let i = Math.max(0, Math.ceil((minT - path.t0) * 60 - .01)); i < path.length; i++) {
      const s = path[i]; if (s.z * p.dir > -.12 || this.early(s)) continue;
      const ah = (s.z - p.z) * p.dir, dx = s.x - p.x;
      if (Math.abs(dx) <= reach && ah > -.6 && ah < 1 && s.y < 2.85) { best = { t: path.t0 + i / 60, x: s.x, y: s.y, z: s.z, dx, ah }; if (ah <= .5) break; }
      else if (best) break;
    }
    return best;
  }


  press(p, btn) {
    const now = this.t, q = p.q, d = p.st === 'dash' && p.dash.ct ? p.dash : null; p.buf = null;
    if (d) { if (!d.n++) d.t1 = now; d.btn = btn; return; } // en pleno esfuerzo solo cuenta el primer toque: es el que decide si sale clavado
    if (q) {
      q.n++; if (q.tri && btn === 'lob') { q.t1 = now; return; } q.tri = btn === 'lob';
      const combo = q.shot === 'top' && btn === 'slice' ? 'lob' : q.shot === 'slice' && btn === 'top' ? 'drop' : null; // combos clásicos
      if (q.shot === btn) { if (now - q.t0 < .4) q.dbl = true; } else { q.shot = combo || btn; if (!combo) q.c *= .6; }
      q.t1 = now;
    } else if (p.st === 'move' || (p.st === 'swing' && p.stT > .2)) { p.q = { shot: btn, t0: now, t1: now, c: 0, dbl: false, n: 1, tri: btn === 'lob' }; p.st = 'move'; this.emit('charge', { p: p.id, shot: btn }); }
    else if (p.human) p.buf = { btn, t: now }; // pulsado durante otro gesto: se guarda y sale en cuanto pueda
  }

  // o.dash = golpe forzado. Su calidad depende del momento en que se pulsa: g 2 clavado, 1 a tiempo, 0 tarde o sin pulsar
  hit(p, ct, o = {}) {
    const b = this.ball, d = o.dash, q = p.q || { shot: 'slice', c: 0, dbl: false, n: 0, t0: this.t, t1: -9 }, C = this.C, D = p.D, inp = p.inp || { mx: 0, my: 0 }, late = this.t - q.t1;
    const g = d ? d.g ?? (q.n === 1 && late < DASH_OK[0] ? 2 : q.n && late < DASH_OK[1] ? 1 : 0) : 2, forced = g < 2, perf = d ? !forced : p.human && q.n <= 3 && late < PERFECT, shot = q.shot, chg = d ? 0 : q.c; let Q = 1;
    if (Math.abs(ct.dx) > D.reach * .8) Q -= .25;
    if (ct.y < .32) Q -= .12;
    Q -= .34 * clamp(Math.hypot(p.vx, p.vz) / 6 - chg * .4, 0, 1.4); // golpear a la carrera, y más esprintando
    // empuje de los golpes cargados, anulado por el contragolpe correcto
    let knock = 0;
    if (C.drag) { if (b.type === 'smash' && !d) Q -= .5 * b.force * (shot === 'flat' || shot === 'top' ? 1 : .55); } // un remate se devuelve mejor bloqueando que pegándole
    else if (b.force > .55 && !d) {
      if (COUNTER[b.type] === shot) this.emit('counter', { p: p.id, x: ct.x, y: ct.y, z: ct.z });
      else {
        knock = clamp(b.force - chg * .55 - (D.pow - 1) * 1.5, 0, 1);
        if (knock > .15) { Q -= knock * .55; p.vz = -p.dir * 7 * knock; this.emit('knock', { p: p.id, k: knock }); } else knock = 0;
      }
    }
    if (forced) Q = [.15, .36][g]; else if (perf) Q = Math.max(Q + .2, .85);
    const smash = ct.y > (C.drag ? 1.75 : 1.9) && (C.drag ? shot === 'flat' : shot !== 'lob' && shot !== 'drop') && !forced, from = { x: ct.x, y: ct.y, z: ct.z }, side = -p.dir;
    const lowq = Q < .42, S = SHOTS[smash ? 'smash' : shot], ix = inp.ax ?? inp.mx * side, iz = q.tri ? 0 : inp.az ?? inp.my; // con △ la palanca elige globo o dejada, no la profundidad
    let tx = ix ? ix * this.W * lerp(.76, .95, D.ctl) : clamp(p.x * .25, -1.5, 1.5), tz = p.dir * C.L * clamp(S.dep + iz * (shot === 'drop' ? .06 : .13), .13, .94);
    const sig = lerp(.5, .14, D.ctl) * (.9 + 2.6 * (1 - clamp(Q, 0, 1)) ** 2) + (Math.abs(ix) > .8 ? .12 : 0); // apuntar a la línea sin control se puede ir fuera
    tx += this.gauss() * sig; tz += this.gauss() * sig * .8;
    if (inp.flub && !d) { if (inp.flub > 0) tx = Math.sign(tx || 1) * (this.W + .3 + this.rnd() * .7); else tz = p.dir * (C.L + .3 + this.rnd() * 1.2); }
    let force = chg > .95 ? 1 : chg * .5; if (perf) force += .3; if (q.dbl) force += .1; if (lowq) force = 0;
    const v = S.v * D.pow * this.K * (1 + .33 * chg + (q.dbl ? .06 : 0) + (perf ? .12 : 0)) * clamp(.62 + Q * .4, .6, 1.02) * (1 + clamp((this.rally - 5) * .025, 0, .4)); // los peloteos largos se aceleran
    const sp = { type: smash ? 'smash' : shot, v, g: S.g * this.K * this.K, spin: D.spin * (.75 + .35 * chg), force, weak: lowq, ax: 0 };
    if (shot === 'lob') sp.apex = lowq ? 4.2 : 6.2 + chg * .8;
    else if (shot === 'drop') { sp.apex = Math.max(1.75, from.y + .35); if (lowq) { tz = p.dir * C.L * .42; sp.apex = 2.8; } }
    else if (lowq) { sp.apex = forced && !g ? 4.6 : 3.4; tz = p.dir * C.L * (g ? .66 : .56); if (!g) tx *= .5; }
    else if (shot === 'slice' && !smash) sp.ax = (ix || Math.sign(ct.dx) || 1) * -4.2 * D.spin; // curva lateral
    else if (shot === 'top' && !smash) sp.ax = ix * 1.8 * D.spin;
    if (C.drag) { // el volante: cada botón hace una cosa según a qué altura se coja
      const H = ct.y > 1.75 ? 'high' : ct.y > .95 ? 'mid' : 'low', T = FEATHER[shot][H], back = clamp(Math.abs(ct.z) / C.L, 0, 1), jump = d?.kind === 'jump', kk = this.K; let dep = T.dep + iz * (T.dep > .5 ? .09 : .05);
      if (smash) dep = lerp(.5, .84, back) - (jump ? .1 : 0) + iz * .08;
      const e = sig * .62; tx = (ix ? ix * this.W * lerp(.74, .93, D.ctl) : clamp(p.x * .2, -.7, .7)) + this.gauss() * e; tz = p.dir * C.L * clamp(dep, .1, .95) + this.gauss() * e * .8;
      Object.assign(sp, { g: 10.5 * kk * kk, spin: 0, ax: 0, clear: Math.max(-.2, .1 + (T.dep < .4 ? this.gauss() * e * .3 : 0)), v: T.v ? T.v * D.pow * kk * (1 + .3 * chg + (perf ? .14 : 0) + (jump ? .18 : 0)) : 0, apex: T.apex ? T.apex + (T.apex > 3 ? chg * .5 : 0) : 0 }); if (T.apex && T.apex < 2.2) sp.apex = Math.max(T.apex, Math.min(from.y, 1.7) + .12); if (smash) force = Math.max(force, .6);
      if (lowq) { sp.apex = g ? 3.4 : 4; sp.v = 0; tz = p.dir * C.L * (g ? .62 : .5); }
      if (inp.flub && !d) { if (inp.flub > .15) tx = Math.sign(tx || 1) * (this.W + .2 + this.rnd() * .5); else if (inp.flub > -.15) tz = p.dir * (C.L + .2 + this.rnd() * .6); else Object.assign(sp, { apex: 0, v: 11, clear: -.6 }); }
    }
    if (forced && this.rnd() < (C.drag ? .6 : 1) * (FAIL[g] + .16 * d.need / D.dash + (d.weak ? .12 : 0) - .14 * D.ctl)) { // llegar no es devolverla: a la red o fuera
      if (from.y < 1.1 && this.rnd() < .55) Object.assign(sp, C.drag ? { apex: 0, v: 10, clear: -.9 } : { apex: 0, v: 16, clear: -.4 });
      else { sp.apex = 3.4; if (this.rnd() < .5) tx = Math.sign(tx || 1) * (this.W + .3 + this.rnd()); else tz = p.dir * (C.L + .3 + this.rnd() * 1.4); }
    }
    this.serving = false; this.rally++; this.maxRally = Math.max(this.maxRally, this.rally);
    const sol = this.launch(p, from, tx, tz, sp); if (C.drag) sp.v = sol.v * .7; b.press = !!d || knock > 0 || Math.abs(ct.dx) > D.reach * .8; // golpe apurado: si se falla, no cuenta como error no forzado
    p.combo = perf ? p.combo + 1 : 0; if (perf) p.stat.perf++; if (d && !d.auto) p.stat.save++;
    if (d) { const v = Math.hypot(p.vx, p.vz), k = Math.min(1, (d.kind === 'dive' ? 4.4 : 3.5) / (v || 1)); p.vx *= k; p.vz *= k; }
    p.st = d ? 'lunge' : 'swing'; p.stT = 0; p.rec = d ? DASH_REC[d.kind] : .26 + knock * .35;
    p.anim = { ...(p.anim || {}), hitT: this.t, dash: d || null, k: smash ? 'smash' : shot, fh: ct.dx * side * (p.char.look?.lefty ? -1 : 1) >= -.12, at: ct, y: ct.y };
    p.q = p.ct = p.dash = null;
    this.emit('hit', { p: p.id, shot: smash ? 'smash' : shot, chg, dash: d?.kind, g, auto: !!d?.auto, weak: lowq, perf, combo: p.combo, pow: sp.v / 30, max: chg > .95, kmh: Math.round(Math.hypot(b.vx, b.vz) * 6.2), ...from });
  }

  // --- esfuerzo: zancada, derrape, plancha o salto, según lo lejos y lo alta que quede la bola ---
  // busca el mejor punto de la trayectoria al que se llega tirándose, sin gastar nada: también lo usa el anillo verde
  findDash(p, mx = 0, mz = 0) {
    const P = this.path, now = this.t, C = this.C, l = Math.hypot(mx, mz); let best = null, bs = 1e9; if (!P || this.phase !== 'rally' || this.ball.side === p.side) return null;
    for (let k = Math.max(0, Math.ceil((now + .07 - P.t0) * 60)); k < P.length; k++) {
      const s = P[k], tm = P.t0 + k / 60 - now; if (tm > DASH_T) break;
      if (s.z * p.dir > -.3 || this.early(s) || s.y > (C.drag ? 3.1 : 2.7) || s.y < .1) continue;
      const dx = s.x - p.x, dz = s.z - p.dir * .35 - p.z, dd = Math.hypot(dx, dz) || .001, need = Math.max(0, dd - .8), run = clamp((p.vx * dx + p.vz * dz) / dd, 0, 8) * .11; // con carrerilla se llega más lejos
      if (need > (p.tired ? 1.1 : p.D.dash + run) || need / tm > DASH_V || (l > .35 && dd > .9 && (dx * mx + dz * mz) / (dd * l) < .2)) continue; // va hacia donde apuntas; sin fuelle, solo una zancada
      const sc = need + (C.drag && s.y > 1.9 ? (3.1 - s.y) * .35 - .5 : Math.abs(s.y - .9) * .3) + Math.max(0, tm - .5) * .5; if (sc < bs) { bs = sc; best = { ct: { t: now + tm, x: s.x, y: s.y, z: s.z }, dx: dx / dd, dz: dz / dd, dd, need, tm }; }
    }
    return best;
  }
  tryDash(p) {
    if (p.st !== 'move') return false;
    const P = this.path, now = this.t, C = this.C, i = p.inp, mx = i.mx * -p.dir, mz = i.my * p.dir, l = Math.hypot(mx, mz), inc = P && this.ball.side !== p.side, best = this.findDash(p, mx, mz), left = inc ? P.t0 + P.length / 60 - now : 0;
    if (!best && (p.tired || p.sta < STA.cost.slide || !p.human || l < .3 || left > .5)) return false; // sin bola a tiro no se gasta nada: la pulsación espera por si se pone a tiro
    const kind = !best ? (inc && p.sta > STA.cost.dive ? 'dive' : 'slide') : best.ct.y > 1.95 ? 'jump' : best.need < .55 ? 'step' : best.need < (C.slip ? 2.2 : 1.7) || best.dz * p.dir < -.75 ? 'slide' : 'dive'; // si se escapa, plancha al aire; hacia atrás no hay quien se tire en plancha
    const ux = best ? best.dx : mx / l, uz = best ? best.dz : mz / l, go = best ? Math.max(0, best.dd - (kind === 'dive' ? 1.2 : .8)) : p.D.dash * .75, T = best ? best.tm : .34, cost = STA.cost[kind], weak = p.sta < cost;
    const D = p.dash = { kind, weak, x0: p.x, z0: p.z, x1: p.x + ux * go, z1: p.z + uz * go, T, Tm: Math.min(T, .14 + go / 7), ct: best?.ct, need: best?.need || 0, n: 0, t1: -9, btn: p.q?.shot, vs: ux * -p.dir, vf: uz * p.dir };
    if (!p.human) { const r = this.rnd(), s = p.lv.save; if (r < s) { D.n = 1; D.t1 = best.ct.t - .05; } else if (r < .3 + s) { D.n = 1; D.t1 = best.ct.t - .25; } if (C.drag && kind === 'jump') D.btn = p.ai.shot; }
    p.st = 'dash'; p.stT = 0; p.q = p.ct = null; p.dbuf = 0; p.run = false; p.sta = Math.max(0, p.sta - cost); if (weak && !p.tired) { p.tired = true; this.emit('tired', { p: p.id }); } p.anim = { k: 'dash', dash: D };
    this.emit('dash', { p: p.id, kind }); return true;
  }
  bounds(p) { const C = this.C, bx = C.bx - .45, bz = C.bz - (C.padel ? .4 : 1); p.x = clamp(p.x, -bx, bx); p.z = -p.dir * clamp(p.z * -p.dir, C.drag ? .5 : .75, bz); }
  updateDash(p, dt, inc) {
    const D = p.dash, i = p.inp, x = p.x, z = p.z; p.stT += dt; if (i.btn && p.human) this.press(p, i.btn);
    const k = 1 - (1 - clamp(p.stT / D.Tm, 0, 1)) ** 2; p.x = lerp(D.x0, D.x1, k); p.z = lerp(D.z0, D.z1, k); this.bounds(p); p.vx = (p.x - x) / dt; p.vz = (p.z - z) / dt;
    if (D.ct && inc) { if (this.t >= D.ct.t - DT) this.dashHit(p, D); }
    else if (D.ct || p.stT >= D.T) this.endDash(p);
  }
  dashHit(p, D) {
    const i = p.inp, tri = D.btn === 'lob' || D.btn === 'drop'; p.vx = D.vs * -p.dir * 3.5; p.vz = D.vf * p.dir * 3.5;
    p.q = { shot: tri ? (i.my < -.35 ? 'drop' : 'lob') : D.btn || 'slice', c: 0, dbl: false, n: D.n, t0: this.t, t1: D.t1, tri }; this.hit(p, { ...D.ct, dx: D.ct.x - p.x }, { dash: D });
  }
  endDash(p) { const D = p.dash; p.dash = null; p.stT = 0; if (D.kind === 'dive') { p.st = 'lunge'; p.rec = DASH_REC.dive; } else p.st = 'move'; }
  stamina(p, dt) {
    const v = Math.hypot(p.inp.mx, p.inp.my); p.run = !!p.inp.run && v > .3 && p.st === 'move' && !p.tired && this.phase === 'rally';
    if (this.phase !== 'rally' || p.st === 'dash') return;
    if (p.run) { p.sta = Math.max(0, p.sta - dt * STA.run); if (!p.sta) { p.tired = true; p.run = false; this.emit('tired', { p: p.id }); } }
    else { p.sta = Math.min(1, p.sta + dt * (v < .2 ? STA.rest : STA.move)); if (p.sta > .25) p.tired = false; }
  }

  // --- movimiento ---
  move(p, dt) {
    const i = p.inp, C = this.C; let mx = i.mx * -p.dir, mz = i.my * p.dir; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    let sp = p.D.speed * (p.human ? 1.06 : p.lv.spd), acc = p.human ? 46 : 34;
    if (p.st !== 'move') {
      p.stT += dt;
      if (p.st === 'swing') { sp *= .45; if (p.stT > (p.rec || .26)) p.st = 'move'; }
      else if (p.st === 'lunge') {
        if (!p.roll && l > .5 && p.anim?.dash?.kind === 'dive' && p.stT > .14 && p.stT < .45 && p.sta > STA.roll && this.phase === 'rally') { p.roll = { t: this.t, x: mx / l, z: mz / l }; p.rec = p.stT + ROLL; p.sta -= STA.roll; this.emit('roll', { p: p.id }); } // en el suelo, marcar una dirección es levantarse rodando hacia allí
        sp = p.roll ? 3.3 : 0; acc = p.roll ? 40 : 9; if (p.roll) { mx = p.roll.x; mz = p.roll.z; } if (p.stT > p.rec) { p.st = 'move'; p.roll = null; }
      }
    }
    if (p.run) { sp *= RUN; acc *= 1.2; } else if (p.tired) sp *= .88;
    if (p.q) { sp *= p.run ? .85 : p.human ? .5 : .38; if (p.q.tri) mz *= .3; } // con △ la palanca elige golpe: que no arrastre al jugador
    if (C.slip) acc *= .55; // derrape en tierra batida
    let tx = mx * sp; const tz = mz * sp;
    // ayuda de colocación al preparar el golpe
    if (p.q && p.ct && p.st === 'move') { const off = p.ct.dx - (Math.sign(p.ct.dx) || 1) * .72; const a = p.human ? 3.8 : 2.6; if (Math.abs(off) > .06) tx += clamp(off * 6, -a, a); }
    const dx = tx - p.vx, dz = tz - p.vz, d = Math.hypot(dx, dz), k = d > acc * dt ? acc * dt / d : 1;
    p.vx += dx * k; p.vz += dz * k; p.x += p.vx * dt; p.z += p.vz * dt;
    this.bounds(p);
    const o = this.mate(p); if (o) { const ex = p.x - o.x, ez = p.z - o.z, e = Math.hypot(ex, ez); if (e < .8 && e > .001) { p.x += ex / e * (.8 - e) * .5; p.z += ez / e * (.8 - e) * .5; } }
  }

  update(dt, inputs = []) {
    const none = { mx: 0, my: 0 };
    for (const p of this.P) p.inp = p.human ? inputs[p.id] || none : none;
    if (this.phase === 'over') return;
    this.n++; this.t += dt; this.phT += dt;
    for (const p of this.P) {
      if (!p.human) p.inp = this.think(p, dt);
      this.stamina(p, dt);
    }
    if (this.phase === 'serve' || this.phase === 'toss') this.updateServe(dt); else this.updatePlay(dt);
  }
  updateServe(dt) {
    const S = this.P[this.server], i = S.inp, b = this.ball; if (this.phase === 'serve' && this.phT < 0) { if (this.P.some(p => p.human && (p.inp.btn || p.inp.dash))) this.phT = 0; return; } // cambiando de campo: un botón lo salta
    for (const p of this.P) if (p !== S) this.move(p, dt);
    if (this.phase === 'serve') {
      const lat = (this.deuce ? 1 : -1) * -S.dir; S.vx = clamp(i.mx, -1, 1) * -S.dir * 2.6; S.x = lat * clamp((S.x + S.vx * dt) * lat, .25, this.C.drag ? 1.7 : this.W - .3);
      if (i.btn && this.phT > .35) { this.phase = 'toss'; this.phT = 0; S.vx = 0; this.emit('toss', { p: S.id }); }
      return;
    }
    b.vis = true; b.x = S.x - S.dir * .25; b.z = S.z + S.dir * .35; b.y = this.tossY(this.phT);
    if (i.btn && this.phT > .12) this.doServe(S, SHOTS[i.btn].v || this.C.drag ? i.btn : 'slice', this.phT, i);
    else if (this.phT > this.tossInfo().peak + (this.C.padel || this.C.drag ? .3 : .42)) { this.phase = 'serve'; this.phT = 0; b.vis = false; S.ai = {}; this.emit('retoss'); }
  }
  updatePlay(dt) {
    const b = this.ball;
    for (const p of this.P) {
      if (this.phase !== 'rally') { p.inp = { mx: 0, my: 0 }; p.q = p.ct = null; if (p.st === 'dash') this.endDash(p); this.move(p, dt); continue; }
      const i = p.inp, inc = b.side !== p.side;
      if (p.st === 'dash') { this.updateDash(p, dt, inc); continue; }
      if (i.cancel) p.q = null;
      if (i.dash) p.dbuf = this.t; if (p.dbuf && this.t - p.dbuf < .45 && this.tryDash(p)) continue; // pulsado justo antes de poder: se guarda
      if (i.btn) this.press(p, i.btn); else if (p.buf && p.st === 'move') { if (this.t - p.buf.t < .45) this.press(p, p.buf.btn); p.buf = null; }
      if (p.q?.tri) p.q.shot = i.my < -.35 ? 'drop' : 'lob';
      p.ct = null;
      if (p.q && p.st === 'move') {
        if (inc) p.q.c = Math.min(1, p.q.c + dt * (p.run ? 0 : 1.05)); /* corriendo no se carga */ else if (this.t - p.q.t0 > 1.2) p.q = null;
        if (inc) {
          p.ct = this.contact(p, p.D.reach + (p.human ? .3 : 0), Math.max(this.t, p.q.t0 + .05));
          if (p.ct && p.ct.t <= this.t + DT) { this.hit(p, p.ct); this.move(p, dt); continue; }
          if (!p.ct) { // estirada automática
            const c = this.contact(p, p.D.reach + p.D.lunge, this.t + .02);
            if (c && c.t - this.t < .16) { p.x += Math.sign(c.dx) * Math.max(0, Math.abs(c.dx) - p.D.reach) * .6; p.vx = Math.sign(c.dx) * 4.5; c.dx = c.x - p.x; this.hit(p, c, { dash: { kind: 'step', auto: true, g: 1, need: .4, vs: Math.sign(c.dx) * -p.dir, vf: 0 } }); }
          }
        }
      }
      this.move(p, dt);
    }
    stepBall(b, dt, this.C, (e, v) => this.ballEvent(e, v));
    if (this.phase === 'rally' && this.t - b.t0 > 6) this.endPoint(b.side, 'winner'); // red de seguridad
    if (this.phase === 'point' && this.phT > (this.o.pause ?? (this.last.game && !this.last.over ? 7 : 2.9))) this.next(); // al ganar un juego hay tiempo para el baile
    else if (this.phase === 'fault' && this.phT > (this.o.pause ?? 1.3)) this.setupPoint();
  }
  ballEvent(e, v) {
    const b = this.ball, C = this.C, s = b.side, live = this.phase === 'rally', mine = Math.sign(b.z) === (s ? -1 : 1), tol = BR + .02;
    if (e === 'net') return this.emit('net', { x: b.x, y: b.y });
    if (e === 'cord') return this.emit('cord', { x: b.x });
    if (e === 'bounce') {
      this.emit('bounce', { x: b.x, z: b.z, v, n: b.bn, shot: b.type });
      if (!live) return;
      if (C.drag) { // en bádminton el primer toque con el suelo acaba el punto
        const B = this.serveBox(), out = Math.abs(b.x) > this.W + tol || Math.abs(b.z) > C.L + tol; if (mine) return this.serving ? this.fault('net') : this.endPoint(1 - s, 'net');
        if (this.serving && (out || b.x * B.sx < -tol || Math.abs(b.z) < C.svc - tol || Math.abs(b.z) > (this.o.doubles ? C.LD : C.L) + tol)) return this.fault('out'); return out ? this.endPoint(1 - s, 'out') : this.endPoint(s, this.serving ? 'ace' : 'winner');
      }
      if (b.bn === 2) return this.endPoint(s, this.serving ? 'ace' : 'winner');
      if (b.bn > 2) return;
      if (mine) return this.serving ? this.fault('net') : this.endPoint(1 - s, 'net');
      if (this.serving) {
        const B = this.serveBox();
        if (b.x * B.sx < -tol || b.x * B.sx > B.w + tol || Math.abs(b.z) > C.svc + tol) return this.fault('out');
        if (b.cord) { this.phase = 'fault'; this.phT = 0; this.emit('let'); }
      } else if (Math.abs(b.x) > this.W + tol || Math.abs(b.z) > C.L + tol) this.endPoint(1 - s, 'out');
      return;
    }
    this.emit('wall', { x: b.x, y: b.y, z: b.z, glass: v });
    if (!live) return;
    if (C.padel) { // directo a la pared rival sin botar = fuera; saque que toca malla = falta
      if (!b.bn && !mine) this.serving ? this.fault('out') : this.endPoint(1 - s, 'out'); else if (this.serving && b.bn === 1 && !v) this.fault('out');
    } else if (b.bn) this.endPoint(s, this.serving ? 'ace' : 'winner'); else this.serving ? this.fault('out') : this.endPoint(1 - s, 'out');
  }
  fault(why) {
    if (this.C.drag) return this.endPoint(1 - this.ball.side, 'fault'); // un solo saque
    if (this.srvNo === 1) { this.srvNo = 2; this.phase = 'fault'; this.phT = 0; this.emit('fault', { why }); }
    else this.endPoint(1 - this.ball.side, 'double');
  }

  // --- marcador ---
  endPoint(w, why) {
    if (this.phase === 'point' || this.phase === 'over') return;
    const sv = this.P[this.server], s1 = this.srvNo === 1, r = 1 - sv.side, a0 = this.pts[r] + 1, brk = !this.C.drag && !this.tb && a0 >= 4 && (a0 - this.pts[sv.side] >= 2 || !!this.o.golden);
    this.phase = 'point'; this.phT = 0; this.srvNo = 1; this.total++;
    const by = this.P[this.ball.by], good = by.side === w && (why === 'winner' || why === 'ace'); if (good) { by.stat.win++; if (why === 'ace') by.stat.ace++; if (this.ball.type === 'smash') by.stat.sm++; }
    sv.stat.sn++; if (s1) sv.stat.s1++; if (why === 'double' || why === 'fault') sv.stat.df++; else if (!good && !this.ball.press) by.stat.ue++; if (w === sv.side) sv.stat[s1 ? 'w1' : 'w2']++;
    for (const p of this.P) { if (p.side === w) p.stat.pt++; if (brk && p.side === r) { p.stat.bp++; if (w === r) p.stat.bk++; } }
    let game = false, set = false, over = false;
    if (!this.o.free) {
      const a = this.pts, l = 1 - w, g = this.games, G = this.F.games; a[w]++;
      if (this.C.drag) { if (this.won(a[w], a[l])) { game = set = true; this.log.push([...a]); this.sets[w]++; over = this.sets[w] > this.F.sets / 2; } }
      else if (this.tb ? a[w] >= 7 && a[w] - a[l] >= 2 : a[w] >= 4 && (a[w] - a[l] >= 2 || this.o.golden)) {
        game = true; g[w]++;
        if (this.tb || (g[w] >= G && g[w] - g[l] >= 2)) { set = true; this.log.push([...g]); this.sets[w]++; if (this.sets[w] > this.F.sets / 2) over = true; }
        this.tb = !set && g[w] === G && g[l] === G;
      }
    }
    this.last = { w, why, game, set, over, by: by.id };
    this.emit('point', this.last);
  }
  won(a, l) { return a >= this.to && (a - l >= 2 || !!this.o.golden || a >= this.to + 9); } // bádminton: dos de ventaja, con tope (30 en un juego a 21)
  next() {
    const L = this.last;
    if (L.over) { this.phase = 'over'; this.winner = L.w; this.emit('over', { w: L.w, why: L.why }); return; }
    const n = this.P.length, sum = a => a[0] + a[1], half = Math.ceil(this.to / 2);
    // cambio de campo: tenis y pádel, tras los juegos impares de cada set y cada 6 puntos de tie-break; bádminton, tras cada juego y a mitad del que decide
    const turn = !this.o.free && (this.C.drag ? L.set || sum(this.sets) === this.F.sets - 1 && this.pts[L.w] === half && this.pts[1 - L.w] < half : L.game ? sum(L.set ? this.log.at(-1) : this.games) % 2 === 1 : this.tb && sum(this.pts) % 6 === 0);
    if (turn) this.ends ^= 1; // solo dice en qué extremo está cada uno: la simulación sigue igual y quien gira es la pista
    if (this.C.drag) { // saca quien gana el punto; por parejas, los que sacan cambian de lado y los que restan no
      if (L.set) { this.pts = [0, 0]; this.rt = [0, 0]; this.server = L.w; for (const p of this.P) p.sta = 1; this.emit('changeover'); } else if (!this.o.free) { if (this.P[this.server].side === L.w) this.rt[L.w] ^= 1; else this.server = this.at(L.w, this.pts[L.w] % 2 === 0).id; }
    } else if (L.game) { this.pts = [0, 0]; if (L.set) { this.games = [0, 0]; this.tb = !this.F.games; } this.server = (this.server + 1) % n; for (const p of this.P) p.sta = 1; this.emit('changeover'); }
    else if (this.tb && (this.pts[0] + this.pts[1]) % 2 === 1) this.server = (this.server + 1) % n;
    if (this.o.free) this.server = 1;
    this.setupPoint(turn ? SWAP : 0);
  }
  label(s) { const a = this.pts[s], b = this.pts[1 - s]; if (this.tb || this.C.drag) return '' + a; return a >= 3 && b >= 3 ? (a > b ? 'V' : '40') : ['0', '15', '30', '40'][Math.min(a, 3)]; }
  stake() { // qué se juega en el próximo punto: 'match' | 'set' | 'break' | 'game' | ''
    let best = ''; for (const w of [0, 1]) {
      if (this.C.drag) { if (this.won(this.pts[w] + 1, this.pts[1 - w]) && best !== 'match') best = this.sets[w] + 1 > this.F.sets / 2 ? 'match' : 'set'; continue; }
      const a = this.pts[w] + 1, l = this.pts[1 - w]; if (!(this.tb ? a >= 7 && a - l >= 2 : a >= 4 && (a - l >= 2 || this.o.golden))) continue;
      const G = this.games[w] + 1, set = this.tb || (G >= this.F.games && G - this.games[1 - w] >= 2), k = set ? (this.sets[w] + 1 > this.F.sets / 2 ? 'match' : 'set') : w !== this.P[this.server].side ? 'break' : 'game';
      if (k === 'match' || !best || best === 'game' || best === 'break') best = k;
    } return best;
  }

  // ---------- IA: devuelve la misma entrada que un mando ----------
  think(p) {
    const out = { mx: 0, my: 0 }, A = p.ai, L = p.lv, b = this.ball, now = this.t;
    const go = (h, tol = .12) => { const dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz); if (d < tol) return d; const k = Math.min(1, d / .45) / d; out.mx = dx * k * -p.dir; out.my = dz * k * p.dir; return d; };
    const rest = () => { go(this.home(p), .3); return out; };
    if (this.server === p.id && this.phase === 'serve') { A.wait ??= .9 + this.rnd() * .7; if (this.phT > A.wait) out.btn = 'flat'; return out; }
    if (this.server === p.id && this.phase === 'toss') {
      if (A.tt === undefined) { A.tt = Math.max(.15, this.tossInfo().peak + this.gauss() * L.serve); A.sh = (this.C.drag ? this.o.doubles ? ['slice', 'slice', 'slice', 'flat'] : ['slice', 'slice', 'lob', 'flat'] : ['flat', 'flat', 'top', 'slice'])[this.rnd() * 4 | 0]; A.ax = (this.rnd() < .5 ? -1 : 1) * this.rnd() * (.3 + L.aim * .7); }
      if (this.phT >= A.tt) { out.btn = A.sh; out.ax = A.ax; out.az = this.rnd() - .3; } return out;
    }
    if (this.phase !== 'rally') return out;
    if (b.side === p.side) return rest();
    A.t0 ??= now; const react = this.C.drag ? Math.max(.16, L.react) + (b.type === 'smash' ? .17 : 0) : L.react; if (now - A.t0 < react) return now - A.t0 > .1 ? rest() : out;
    if (A.plan === undefined || now > A.re) { A.plan = this.intercept(p); A.re = now + .12; A.ex ??= this.gauss() * L.err * .9; A.ez ??= this.gauss() * L.err * .7; }
    const I = A.plan, mate = this.mate(p); if (!I) return rest();
    if (mate) { // dobles: ¿quién va a por ella?
      if (this.serving) { if (p !== this.receiver()) return rest(); }
      else { const J = this.intercept(mate); if (J && I.sc - J.sc + (mate.human ? (mate.q ? -3 : -.35) : p.id < 2 ? .05 : 0) < 0) return rest(); }
    }
    A.run ??= this.rnd() < L.run; // hay bolas que da por perdidas
    if (A.run && I.mg < 0 && p.sta > .08) out.run = true;
    if (A.run && I.mg < -.05 && I.t - now < .5) out.dash = true;
    if (this.C.drag && A.shot === 'flat' && I.y > 2.1 && !p.q && p.sta > .4 && I.t - now < .34 && (A.jump ??= this.rnd() < L.save * 1.3)) out.dash = true; // remate en salto
    const d = go({ x: I.x + A.ex, z: I.z + A.ez });
    if (!A.shot) this.choose(p, A);
    out.ax = A.ax; out.az = A.az; out.flub = A.flub;
    if (!p.q) {
      if ((d < 1 && I.t - now < .25 + L.chg * .8) || I.t - now < .18) out.btn = A.shot;
    }
    return out;
  }
  home(p) {
    const C = this.C, b = this.ball, s = -p.dir, ours = b.side === p.side, mate = this.mate(p), aim = this.target && ours ? this.target.x : 0;
    if (C.drag) { // base en el centro; por parejas, uno delante y otro detrás al atacar, y en paralelo al defender
      if (!mate) return { x: clamp(aim * -.12, -.4, .4), z: s * (ours && (b.type === 'drop' || b.type === 'slice') ? 2.9 : 3.7) };
      const hx = Math.abs(p.x - mate.x) < .3 ? (p.id < 2 ? 1 : -1) : Math.sign(p.x - mate.x); if (this.serving || ours && ['smash', 'slice', 'drop'].includes(b.type)) return Math.abs(p.z) > Math.abs(mate.z) ? { x: 0, z: s * 4.9 } : { x: aim * .2, z: s * 2.3 }; return { x: hx * 1.45, z: s * 3.9 };
    }
    if (!mate) return ours && p.lastNet ? { x: aim * .3, z: s * 3.6 } : { x: -aim * .16, z: s * (C.padel ? 7.4 : C.L + .5) };
    const hx = Math.abs(p.x - mate.x) < .6 ? (p.id < 2 ? 1 : -1) : Math.sign(p.x - mate.x); // dobles: cada uno su mitad
    if (C.padel) return { x: hx * 2.4 + b.x * .12, z: s * (ours && b.type !== 'drop' && b.force > .2 ? 3.2 : 6.8) };
    return { x: hx * 2.6 + b.x * .15, z: s * (Math.abs(p.z) < Math.abs(mate.z) ? 3.6 : C.L + .2) };
  }
  intercept(p) {
    const P = this.path, b = this.ball, now = this.t, sp = p.D.speed * (p.human ? 1 : p.lv.spd), C = this.C, f = P && P.first; let best = null;
    if (!P || P.net) return null;
    // deja pasar las que se van fuera (con más o menos ojo según nivel)
    if (!this.serving && f && !p.human && (P.fly || Math.max(Math.abs(f.x) - this.W, Math.abs(f.z) - C.L) > .15 + p.lv.err * .9)) return null;
    for (let i = Math.max(0, Math.ceil((now - P.t0) * 60)); i < P.length; i += 3) {
      const s = P[i]; if (s.z * p.dir > (C.drag ? -.35 : -.7) || this.early(s)) continue;
      const top = C.drag ? s.y > 1.8 : (b.weak || b.type === 'lob') && s.y > 1.95 && Math.abs(s.z) < C.L * .75; if (s.y > (top ? 2.5 : 1.9) || s.y < .25) continue; // globos y bolas flojas: a rematar
      const fh = (s.x - p.x) * -p.dir > -.5 ? 1 : -1, x = s.x - fh * -p.dir * (C.drag && top ? .4 : .72), z = s.z - p.dir * .45;
      if (Math.abs(z) > C.bz - .4 || Math.abs(x) > C.bx - .4) continue;
      const t = P.t0 + i / 60, mg = t - now - Math.max(0, Math.hypot(x - p.x, z - p.z) - .35) / sp;
      const sc = Math.min(mg, .45) * 3 - Math.abs(s.y - (C.drag ? 2.3 : 1.05)) * .7 - (s.bn || Math.abs(p.z) < 6 ? 0 : .8) - (s.w ? .1 : 0) + (top ? 1.6 : 0);
      if (!best || sc > best.sc) best = { x, z, t, mg, sc, y: s.y };
    }
    return best;
  }
  choose(p, A) {
    if (this.C.drag) return this.pickFeather(p, A);
    const L = p.lv, b = this.ball, O = this.opps(p), r = this.rnd(), C = this.C, padel = !!C.padel, top = A.plan.y > 1.9;
    const near = O.every(q => Math.abs(q.z) < 5), deep = O.every(q => Math.abs(q.z) > C.L - (padel ? 3 : -.3)), inside = Math.abs(p.z) < C.L * .75;
    let s = r < .46 ? 'top' : r < .68 ? 'slice' : 'flat';
    if (b.force > .8 && this.rnd() < L.aim) s = COUNTER[b.type] || s;
    if (near && this.rnd() < .45) s = 'lob'; else if (deep && inside && this.rnd() < .32 * L.aim + .05) s = 'drop'; else if (this.rnd() < (padel ? .14 : .05)) s = 'lob';
    if (top) s = 'flat';
    const ox = O.length > 1 ? this.rnd() - .5 : O[0].x || this.rnd() - .5;
    let ax = -Math.sign(ox) * (.4 + .3 * L.aim + .3 * this.rnd()); if (this.rnd() < .28) ax *= -.8; if (this.rnd() > L.aim + .25) ax = (this.rnd() - .5) * .7;
    A.flub = this.rnd() < L.flub * (b.force > .8 ? 1.8 : 1) * (A.plan.mg < .1 ? 2.2 : 1) * (1.5 - p.sta * .5) ? this.rnd() - .5 : 0;
    A.shot = s; A.ax = clamp(ax, -.95, .95); A.az = this.rnd() * 1.1 - .55; p.lastNet = s === 'drop' || (top && Math.abs(p.z) < 6);
  }
  pickFeather(p, A) { // arriba se ataca, abajo se levanta o se juega a la red; y siempre lejos del rival
    const L = p.lv, b = this.ball, O = this.opps(p), r = this.rnd(), y = A.plan.y, deep = Math.abs(p.z) > 4.6, near = Math.abs(p.z) < 3, up = O.some(q => Math.abs(q.z) < 2.8);
    let s = y > 1.75 ? (deep ? (r < .34 + L.aim * .14 ? 'flat' : r < .62 ? 'lob' : r < .74 ? 'top' : r < .88 ? 'slice' : 'drop') : r < .74 ? 'flat' : r < .9 ? 'slice' : 'top') : y > .95 ? (b.type === 'smash' ? (r < .55 ? 'slice' : r < .8 ? 'lob' : 'top') : r < .4 ? 'top' : r < .62 ? 'flat' : r < .82 ? 'slice' : 'lob') : near ? (r < .5 ? 'slice' : 'lob') : r < .75 ? 'lob' : 'top';
    if (up && y < 1.75 && this.rnd() < .5 + L.aim * .3) s = 'lob';
    const ox = O.length > 1 ? this.rnd() - .5 : O[0].x || this.rnd() - .5; let ax = -Math.sign(ox) * (.35 + .35 * L.aim + .3 * this.rnd()); if (this.rnd() < .3) ax *= -.8; if (this.rnd() > L.aim + .25) ax = (this.rnd() - .5) * .8;
    A.flub = this.rnd() < L.flub * 1.2 * (b.type === 'smash' ? 2.4 : 1) * (A.plan.mg < .1 ? 1.8 : 1) * (1.5 - p.sta * .5) ? this.rnd() - .5 : 0;
    A.shot = s; A.ax = clamp(ax, -.95, .95); A.az = this.rnd() - .5; p.lastNet = false;
  }
}

if (typeof module !== 'undefined') module.exports = { Match, COURTS, SHOTS, LEVELS, STATS, predict, solveShot, solveFeather, stepBall, derive, DT, BR, netH, clamp, lerp };
