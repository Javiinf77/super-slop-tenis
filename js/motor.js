/* Super Slop Tenis Spin — motor del partido, a 60 pasos por segundo y sin nada de pantalla.
   Metros; x a lo largo (red en 0), y altura, z lateral. Cada jugador piensa en su propio espacio: está en x<0, mira a +x
   y su derecha es −z; el del otro lado es el mismo giro de 180° (x,z → −x,−z).
   ORIGINAL: animaciones y sus medidas, vuelo de la bola, zonas, cuadriláteros, momento, tiempos de la IA, atributos, límites.
   APROXIMADO (la fórmula no está en los datos): cómo se mezclan atributos, momento y colocación en una de las cinco calidades. */
(function (G) {
'use strict';
const F = G.TS4F, DT = 1 / 60, lim = F.lim, cv = F.curva, mez = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
const AN = () => ({ h: G.ANIM_h, m: G.ANIM_m });
const LARGO = 11.885, ANCHO = 4.115, SAQUE = 6.4;
const redY = z => Math.abs(z) > 5.6 ? 0 : cv(G.AJ.red, z * 100) / 100;
// raíz de una animación en el fotograma f (guardada cada 4)
function raiz(a, f) { const r = a.r; if (!r) return [0, 0]; const u = lim(f / 4, 0, r.length / 2 - 1), i = Math.min(u | 0, r.length / 2 - 2), t = u - i; return i < 0 ? [r[0], r[1]] : [mez(r[2 * i], r[2 * i + 2], t), mez(r[2 * i + 1], r[2 * i + 3], t)]; }
// recorrido entero de la bola desde un golpe: un punto por fotograma, con sus botes y su paso por la red
function recorrido(g, s) {
  const B = new F.Bola(g), P = [], bot = []; let red = null, q = B.en(0).p, pared = false; P.push(q);
  for (let k = 1; k < 420 && bot.length < 6; k++) {
    const nb = B.botes; let e = B.avanza(DT), p = e.p;
    if (!red && q[0] * p[0] <= 0 && q[0] !== p[0]) {
      const t = q[0] / (q[0] - p[0]), y = mez(q[1], p[1], t), z = mez(q[2], p[2], t), h = redY(z);
      if (y - F.R < h) {
        const cinta = y > h - .035, v = e.v, hondo = lim((h + F.R - y) / (F.R + .035), 0, 1); red = { k, y, z, h, cinta, toca: true };
        B.choque([cinta ? p[0] : Math.sign(q[0]) * .06, cinta ? Math.max(y, h + F.R * .6) : y, z], cinta ? [v[0] * (1 - .72 * Math.sqrt(hondo)), mez(v[1], 1.2, Math.sqrt(hondo)), v[2] * (1 - .5 * hondo)] : [-v[0] * .06, v[1] * .15, v[2] * .12]); p = B.en(B.t).p;
      } else red = { k, y, z, h };
    }
    if (B.botes > nb) bot.push({ k, x: B.ultimo[0], z: B.ultimo[2] });
    if (!pared && (Math.abs(p[0]) > 19.5 || Math.abs(p[2]) > 10.5)) { pared = true; const v = e.v, lx = Math.abs(p[0]) > 19.5; B.choque(p, lx ? [-v[0] * .2, v[1] * .4, v[2] * .4] : [v[0] * .4, v[1] * .4, -v[2] * .2]); }
    P.push(p); q = p;
  }
  if (s < 0) { for (const p of P) { p[0] = -p[0]; p[2] = -p[2]; } for (const b of bot) { b.x = -b.x; b.z = -b.z; } }
  return { P, bot, red, g };
}
const BOT = { B: 0, X: 1, A: 2, Y: 3 }, NV = { MuyFacil: 'VeryEasy', Facil: 'Easy', Normal: 'Normal', Dificil: 'Hard', MuyDificil: 'VeryHard', Experto: 'x61671d50' };
const CAL = ['VeryGood', 'Good', 'Normal', 'Bad', 'VeryBad'];

class Jugador {
  constructor(id, i) {
    const d = G.AJ.jugadores.find(j => j.id === id); this.d = d; this.i = i; this.s = i ? -1 : 1; this.A = AN()[d.sx]; this.zz = d.z ? -1 : 1; this.esc = 1 + (d.cm - 182) * .0055;
    const [sa, re, rf, fh, bh, vo, po, ve, st, me] = d.at.map(v => v / 100); Object.assign(this, { sa, re, rf, fh, bh, vo, po, ve, st, me });
    this.x = -13; this.z = 0; this.vx = this.vz = 0; this.can = 0; this.animo = .75; this.est = 'libre'; this.an = { c: 'quieto', a: this.reposo(), f: 0 }; this.golpes = this.catalogo(); this.saques = this.catSaque(); this.apunta = [0, 0];
  }
  reposo(t = 'fondo') { const q = this.A.quieto, b = n => q.find(a => a.s === n + '_w') || q.find(a => a.s === n);  return t === 'volea' ? b('Idle_Volley') : t === 'resto' ? b('Idle_Return_' + this.d.id) || b('Idle_Return_Style01') : b('Idle_Baseline'); }
  catalogo() { // golpes que este jugador puede usar, ya en su mano y a su tamaño
    const zz = this.zz, e = this.esc, m = this.d.man;
    return this.A.golpes.filter(g => (g.fh || !g.man || g.man === m) && g.h && g.r && g.imp > 20 && (!g.pro || g.pro === this.d.id || !/Nadal|Federer|Djokovic|Roddick|Agassi/.test(g.pro)))
      .map(g => { const R = raiz(g, g.imp); return { a: g, k: g.k, fh: g.fh, vol: g.vol, ret: g.ret, pas: g.pas, imp: g.imp, hx: g.h[0] * e, hy: g.h[1] * e, hz: g.h[2] * e * zz, rx: R[0], rz: R[1] * zz, tol: zz > 0 ? g.tol : [g.tol[0], g.tol[1], g.tol[2], g.tol[3], g.tol[5], g.tol[4]], pro: g.pro === this.d.id, net: /FollowNet/.test(g.s), perf: /_Perfect/.test(g.s), fue: !!g.vol && g.modo === 'Power', gime: g.gime !== undefined }; });
  }
  catSaque() { const S = this.A.saques, n = this.d.saque, de = this.d.sx === 'h' ? 'Swing_Serve_Style02' : 'Swing_Serve_Default'; return { base: S.find(s => s.s === 'Swing_Serve_' + n) || S.find(s => s.s === 'Swing_Serve_' + n + '_OLD') || S.find(s => s.s === de), red: S.filter(s => /AndVolley/.test(s.s) && (/Style02/.test(s.s) || s.s.endsWith(this.d.id))) }; }
  veloc() { return mez(5.1, 6.6, this.ve) * (1 - .16 * this.can); }
}

class Partido {
  /* o: {j:[id,id], cpu:[nivel|null, nivel|null], sets, juegos, semilla, saca, sup: superficie} */
  constructor(o) {
    this.o = o = Object.assign({ sets: 1, juegos: 6, semilla: Date.now() % 1e6, saca: null, sup: null }, o); this.sem = o.semilla; this.t = 0; this.ev = [];
    this.J = o.j.map((id, i) => new Jugador(id, i)); if (o.sup !== 'arcilla') for (const j of this.J) j.golpes = j.golpes.filter(g => !/_Clay/.test(g.a.s)); /* los derrapes, solo en tierra */ this.cpu = [0, 1].map(i => o.cpu[i] && G.IA ? new G.IA(this, i, NV[o.cpu[i]]) : null);
    this.pts = [0, 0]; this.jue = [0, 0]; this.set = [0, 0]; this.hist = []; this.tb = false; this.saca = o.saca ?? (this.az() < .5 ? 0 : 1); this.quien1 = this.saca;
    this.est = [0, 1].map(() => ({ aces: 0, dobles: 0, gan: 0, err: 0, puntos: 0, prim: 0, primT: 0, vmax: 0, bien: 0, golpes: 0 })); this.fin = null; this.prepara(true);
  }
  az() { let t = this.sem += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  emite(t, d) { this.ev.push(Object.assign({ t }, d)); }
  /* ---------- puntos ---------- */
  get lado() { return (this.pts[0] + this.pts[1]) % 2 ? -1 : 1; }                       // 1 = iguales (derecha)
  prepara(nuevo) {
    if (nuevo) this.falta = 0; const S = this.J[this.saca], R = this.J[1 - this.saca], l = this.lado, I = G.AJ.ini;
    this.fase = 'saque'; this.tf = this.t; this.bola = null; this.turno = 1 - this.saca; this.golpeador = this.saca; this.peloteo = 0; this.res = null; this.B = [0, -9, 0]; this.k = 0;
    for (const j of this.J) { Object.assign(j, { vx: 0, vz: 0, est: 'libre', carga: null, plan: null, sw: null, fijo: null, sube: false, pul: null }); }
    S.x = I.saca[0]; S.z = I.saca[1] * l; R.x = I.resta[0]; R.z = I.resta[1] * l; S.est = 'saca'; this.anima(S, 'quieto', S.A.quieto.find(a => a.s === 'Idle_Serve_Loop')); this.anima(R, 'quieto', R.reposo('resto'));
    for (const c of this.cpu) c?.nuevo(); this.emite('prepara', { saca: this.saca, falta: this.falta });
  }
  punto(g, motivo) {
    if (this.fase !== 'juego') return; this.fase = 'punto'; this.tf = this.t; const p = 1 - g, E = this.est; this.res = { g, motivo };
    if (motivo === 'ace') E[g].aces++; else if (motivo === 'doble') E[p].dobles++; else if (motivo === 'ganador') E[g].gan++; else E[p].err++;
    E[g].puntos++; if (this.falta === 0) E[this.saca].prim++;
    for (const j of this.J) { j.carga = null; j.plan = null; j.animo = lim(j.animo + (j.i === g ? .01 : -.01), 0, 1); j.can = Math.max(0, j.can - .1 * (.5 + j.st)); }
    this.pts[g]++; const [a, b] = [this.pts[g], this.pts[p]], meta = this.tb ? 7 : 4; let juego = false, set = false;
    if (a >= meta && a - b >= 2) { juego = true; this.jue[g]++; this.pts = [0, 0]; const [x, y] = [this.jue[g], this.jue[p]], N = this.o.juegos;
      if (this.tb || (x >= N && x - y >= (N === 1 ? 1 : 2))) { set = true; this.hist.push([...this.jue]); this.set[g]++; this.jue = [0, 0]; if (this.set[g] > this.o.sets / 2) this.fin = g; }
      if (this.tb) { this.tb = false; this.saca = 1 - this.saca0; } else this.saca = 1 - this.saca;
      if (this.jue[0] === N && this.jue[1] === N) { this.tb = true; this.saca0 = this.saca; } for (const j of this.J) j.can = Math.max(0, j.can - .15);
    } else if (this.tb && (this.pts[0] + this.pts[1]) % 2 === 1) this.saca = 1 - this.saca;
    this.emite('punto', { g, motivo, juego, set, fin: this.fin, peloteo: this.peloteo });
  }
  marcador() { const N = ['0', '15', '30', '40'], [a, b] = this.pts; if (this.tb) return [a + '', b + '']; if (a >= 3 && b >= 3) return a === b ? ['40', '40'] : a > b ? ['V', '40'] : ['40', 'V']; return [N[a], N[b]]; }
  // punto de juego, set o partido para alguien
  bola_de() { for (const g of [this.saca, 1 - this.saca]) { const a = this.pts[g], b = this.pts[1 - g], m = this.tb ? 6 : 3; if (a >= m && a > b) { const x = this.jue[g] + 1, y = this.jue[1 - g], N = this.o.juegos, s = this.tb || (x >= N && x - y >= (N === 1 ? 1 : 2)); return s ? this.set[g] + 1 > this.o.sets / 2 ? ['partido', g] : ['set', g] : g !== this.saca ? ['break', g] : null; } } return null; }
  /* ---------- animación y movimiento ---------- */
  anima(j, c, a, f = 0) { j.an = { c, a, f, v: 1, id: (j.an?.id || 0) + 1 }; }
  mueve(j, dx, dz, vmax) { // dx,dz: velocidad pedida (m/s) en su espacio
    const l = hyp(dx, dz); if (l > vmax) { dx *= vmax / l; dz *= vmax / l; } const ex = dx - j.vx, ez = dz - j.vz, e = hyp(ex, ez), a = (l > .1 ? 24 : 30) * DT; if (e > a) { j.vx += ex / e * a; j.vz += ez / e * a; } else { j.vx = dx; j.vz = dz; }
    j.x += j.vx * DT; j.z += j.vz * DT; this.limita(j); j.can = lim(j.can + hyp(j.vx, j.vz) * DT * .00125 * (1.5 - j.st), 0, 1);
  }
  limita(j) { const x = lim(j.x, -18, -1.5), z = lim(j.z, -9.1, 9.1); if (x !== j.x) { j.x = x; j.vx = 0; } if (z !== j.z) { j.z = z; j.vz = 0; } }
  corre(j) { // qué paso toca: el de la dirección y la velocidad, sin cambiar de pie
    const v = hyp(j.vx, j.vz), A = j.A; if (v < .35) { const red = j.x > -7, r = this.fase === 'saque' && this.saca !== j.i ? 'resto' : red ? 'volea' : 'fondo', a = j.plan ? this.espera(j) : j.reposo(r); if (j.an.c !== 'quieto' || j.an.a !== a) this.anima(j, 'quieto', a); j.an.f += 1; return; }
    const d = ((Math.round(Math.atan2(j.vz * j.zz, j.vx) / (Math.PI / 4)) + 8) % 8), nm = ['Front', 'FrontLeft', 'Left', 'BackLeft', 'Back', 'BackRight', 'Right', 'FrontRight'][d];
    const pre = j.plan, su = pre && j.carga ? (pre.g.vol ? '_Volley' : '') + (pre.g.fh ? '_FH' : '_BH') : ''; let L = [], rap = v > (j.an.c === 'corre' && /^Jog/.test(j.an.a.s) ? 3.1 : 3.7);
    if (su) L = A.carreras.filter(c => c.s.replace(/_(Flat|New).*/, '') === (rap ? 'Jog_' : 'Steps_') + nm + su); if (!L.length && su) L = A.carreras.filter(c => c.s === 'Jog_' + nm + su);
    if (!L.length) L = rap ? A.carreras.filter(c => c.s.replace(/_Look(Left|Right)|_IK/g, '') === 'Jog_' + nm) : A.carreras.filter(c => c.s === 'Sidesteps_' + nm || c.s === 'Backsteps_' + nm); if (!L.length) L = A.carreras.filter(c => c.s.startsWith('Jog_' + nm));
    let c = L[0]; if (L.includes(j.an.a)) c = j.an.a; const V = c.L.map(l => hyp(...l.av) / (c.n - 1) * 60), m = lim((v - V[0]) / (V[1] - V[0] || 1), 0, 1);
    if (j.an.a !== c) { const fr = j.an.c === 'corre' ? j.an.f / (j.an.a.n - 1) : 0; this.anima(j, 'corre', c, fr * (c.n - 1)); }
    j.an.m = m; j.an.f = (j.an.f + lim(v / mez(V[0], V[1], m), .55, 1.6)) % (c.n - 1);
  }
  espera(j) { const g = j.plan.g, n = g.vol ? 'Stand_Volley_' + (g.fh ? 'FH' : 'BH') : g.fh ? 'Stand_FH_Flat' : j.d.man === 1 ? 'Stand_BH_1H_01' : 'Stand_BH_2H'; return j.A.quieto.find(a => a.s === n) || j.reposo(); }
  /* ---------- elegir golpe ---------- */
  // Prueba cada animación con cada instante de la bola: dónde tendría que estar el cuerpo, a qué altura le queda y si llega
  elige(j, c) {
    const T = this.bola, s = j.s, P = T.P, k0 = this.k, b1 = T.bot[0]?.k ?? 1e9, b2 = Math.min(T.bot[1]?.k ?? P.length - 1, P.length - 1), resto = this.peloteo === 0, bt = c.b, vm = j.veloc(); let mejor = null, mc = 1e9;
    const quiere = bt === 'X' ? 'slice' : bt === 'Y' ? 'flat' : 'flat', drop = bt === 'X' && c.r === 1;
    const cl = quiere + (drop ? 'd' : '') + (c.r ? 'r' : '') + (resto ? 's' : '') + (j.sube ? 'n' : ''), li = (j.listas ??= {})[cl] ??= [0, 1].map(v => j.golpes.filter(g => {
      const q = g.k; if (g.ret && !resto || g.net && !j.sube) return false; if (q === 'smash') return !resto && quiere === 'flat'; if (v !== (g.vol ? 1 : 0)) return false; if (q === 'slice' || q === 'flat') return q === quiere || !!g.vol; if (q === 'drop') return drop; if (q === 'fatal') return c.r && quiere === 'flat'; return true; }));
    for (let k = k0 + 6; k <= b2; k += 2) {
      const p = P[k], bx = p[0] * s, by = p[1], bz = p[2] * s, antes = k < b1; if (bx > -.35 || bx < -18.5 || Math.abs(bz) > 10) continue; if (antes && (resto || bx < -8.2)) continue; const FQ = k - k0, dl = hyp(bx - j.x, bz - j.z); if (dl - 1.6 > vm * 1.25 * FQ * DT + .5) continue;
      for (const g of li[antes ? 1 : 0]) {
        const kk = g.k; if (by - g.hy > g.tol[0] || g.hy - by > g.tol[1]) continue;
        if (kk === 'smash') { if (resto || bt === 'X' || bt === 'Y' || by < 1.9) continue; } else if (antes !== !!g.vol) continue;
        let co = 0; if (kk === 'slice' || kk === 'flat') { if (kk !== quiere && !(g.vol)) continue; } else if (kk === 'drop') { if (!drop) continue; co -= .5; } else if (kk === 'smash') co += by > 2.35 && k > 0 && P[k][1] < P[k - 1][1] ? (bx > -8 ? -.8 : -.1) : .6; else if (kk === 'mal') co += 1.6; else if (kk === 'dive') co += 1.8; else if (kk === 'truco') co += 1.7; else if (kk === 'tarde') co += .9; else if (kk === 'fatal') { if (!c.r || FQ < g.imp * .45 || bt === 'X' || bt === 'Y') continue; co -= 1; } /* Fatality: la primera en el orden original; entra empezada si no da tiempo a toda la carrerilla */ if (g.perf) co += c.r ? -.18 : .5; if (g.fue) co += c.r ? -.3 : .1;
        if (g.ret) { if (!resto) continue; co -= .35; } if (g.net) { if (!j.sube) continue; co -= .6; }
        const ini = FQ >= g.imp, f0 = ini ? 0 : g.imp - FQ; if (!ini && FQ < Math.min(14, g.imp * .4)) continue;
        let rx = g.rx, rz = g.rz; if (!ini) { const r = raiz(g.a, f0); rx -= r[0]; rz -= r[1] * j.zz; }
        const ix = bx - g.hx - rx, iz = bz - g.hz - rz, ex = ix - j.x, ez = iz - j.z, e = hyp(ex, ez), pre = ini ? (FQ - g.imp) * DT : 0, sw = (ini ? g.imp : FQ) * DT * .6, vr = Math.max(0, e - vm * .85 * pre) / sw, v = e / (pre + sw);
        // velocidad media que haría falta: tope por tipo de paso (Reachability: 3 a pasos, 6 corriendo; en la red 4,25 y 4,75)
        const tope = vm * (g.pas === 2 || kk === 'mal' || kk === 'dive' ? 1 : .92); if (v > tope || vr > [3.4, 2.8, 2.2][g.pas] * (kk === 'mal' || kk === 'dive' ? 1.6 : 1)) continue; const x0 = bx - g.hx; if (x0 > -.7 || x0 < -18) continue;
        const D = hyp(x0 - j.x, bz - g.hz - j.z), vt = D / (FQ * DT);
        co += v * .12 + vr * .14 + e * .05 + (ini ? 0 : f0 / g.imp * (kk === 'fatal' ? .3 : .7)) + Math.abs(by - (g.vol ? 1.25 : 1.05)) * .45 + (antes ? -.25 : (k - b1) * DT * .55) + (g.pro ? -.12 : 0) + (g.fh ? 0 : .06);
        if (g.pas === 0) co += Math.max(0, vt - 2.2) * .3; else { const al = hyp(rx, rz); if (al > .4) { const cs = ((x0 - j.x) * rx + (bz - g.hz - j.z) * rz) / (al * (D || 1)); co += (1 - cs) * .35; } co += g.pas === 1 ? Math.max(0, .8 - vt) * .3 + Math.max(0, vt - 3.6) * .2 : Math.max(0, 2.4 - vt) * .3; }
        if (co < mc) { mc = co; mejor = { g, k, f0, ini: [ix, iz], v: vt, e, co, by, antes }; }
      }
    }
    return mejor;
  }
  /* La bola ya está encima y ninguna animación entera llega (APROXIMADO): se coge el golpe original que menos fuerza el cuerpo y se entra en él ya empezado.
     Cuenta como tardío, así que sale flojo, pero la bola nunca atraviesa a quien ha pulsado */
  apura(j, c) {
    const T = this.bola, s = j.s, P = T.P, k0 = this.k, enc = hyp(P[k0][0] * s - j.x, P[k0][2] * s - j.z) < 2 ? 1 : 0, b1 = T.bot[0]?.k ?? 1e9, fin = Math.min(T.bot[1]?.k ?? P.length - 1, P.length - 1, k0 + 18), resto = this.peloteo === 0, quiere = c.b === 'X' ? 'slice' : 'flat'; let mejor = null, mc = 1e9; // enc: última ocasión, se perdona más
    for (let k = k0 + 2; k <= fin; k++) {
      const p = P[k], bx = p[0] * s, by = p[1], bz = p[2] * s, antes = k < b1, FQ = k - k0, t = FQ * DT; if (bx > -.35 || bx < -18.5 || antes && resto || by > 3.2 || hyp(bx - j.x, bz - j.z) > 2.6 + 7 * t) continue;
      for (const g of j.golpes) {
        const q = g.k; if (g.net || q === 'fatal' || g.ret && !resto || by - g.hy > g.tol[0] + enc * .25 || g.hy - by > g.tol[1] + enc * .25 || g.imp < FQ) continue; if (q === 'smash' ? resto || by < 1.9 : antes !== !!g.vol) continue;
        const f0 = g.imp - FQ, r = raiz(g.a, f0), ex = bx - g.hx - (g.rx - r[0]) - j.x, ez = bz - g.hz - (g.rz - r[1] * j.zz) - j.z, fu = hyp(ex - j.vx * t, ez - j.vz * t); const lle = .35 + 4.5 * t; if (fu > lle + enc * .65 || bx - g.hx > -.7) continue;
        const co = fu * 1.4 + Math.max(0, fu - lle) * 2 + f0 / g.imp + Math.abs(by - 1.05) * .3 + (q === quiere || q === 'smash' ? 0 : q === 'tarde' ? .1 : .45); if (co < mc) { mc = co; mejor = { g, k, f0, ini: [j.x, j.z], v: hyp(j.vx, j.vz), e: fu, co, by, antes, ap: true, falta: Math.min(1, lle / (fu || 1)) }; }
      }
    }
    return mejor;
  }
  // el golpe pensado queda detrás y, con la inercia que lleva, ya no llega: la bola está pasando junto al cuerpo
  escapa(j) {
    const p = j.plan, P = this.bola.P, s = j.s, b = P[this.k], n = P[Math.min(this.k + 3, P.length - 1)], bx = b[0] * s - j.x, t = Math.max(1, p.k - this.k - p.g.imp) * DT; if (bx > 2 || bx < -.6 || Math.abs(b[2] * s - j.z) > 1.6 || p.k - this.k < 8) return false;
    const vx = j.vx, vz = j.vz, f = hyp(vx, vz) / 48, d = hyp(p.ini[0] - j.x - vx * f, p.ini[1] - j.z - vz * f), pasa = (n[0] * s - j.x - vx * .05) < .35; return pasa && d / t > j.veloc() * .8;
  }
  arranca(j) { const p = j.plan, f0 = Math.max(0, p.g.imp - (p.k - this.k)), r = raiz(p.g.a, f0); this.anima(j, 'golpe', p.g.a, f0); if (p.ap) j.an.fu = (p.k - this.k) * DT; j.sw = { g: p.g, k: p.k, f0, x: j.x, z: j.z, r0: r, ex: 0, ez: 0, dado: false, v: p.v, by: p.by }; const R = [p.g.rx - r[0], p.g.rz - r[1] * j.zz], b = this.bola.P[p.k]; j.sw.ex = b[0] * j.s - p.g.hx - R[0] - j.x; j.sw.ez = b[2] * j.s - p.g.hz - R[1] - j.z; if (p.ap) { const t = (p.k - this.k) * DT, u = p.falta; j.sw.ex = mez(j.vx * t, j.sw.ex, u); j.sw.ez = mez(j.vz * t, j.sw.ez, u); /* el cuerpo no salta: el último palmo lo pone el brazo */ } j.est = 'golpe'; }
  golpeando(j) { // la raíz original de la animación más lo que falta para llegar justo a la bola
    const w = j.sw, a = w.g ? w.g.a : w.a, f = j.an.f += 1, r = raiz(a, f), imp = w.imp ?? w.g.imp, u = lim((f - w.f0) / Math.max(1, imp - w.f0), 0, 1), e = w.suelto ? 1 : u * u * (3 - 2 * u), x = w.x + r[0] - w.r0[0] + w.ex * e, z = w.z + (r[1] - w.r0[1]) * j.zz + w.ez * e; j.vx = lim((x - j.x) / DT, -7, 7); j.vz = lim((z - j.z) / DT, -7, 7); j.x = x; j.z = z; this.limita(j);
  }
  /* ---------- calidad, puntería y golpe ---------- */
  momento(tab, q) { return q < tab[0][0] ? 1 : cv(tab, q); }
  // ha llegado el impacto sin que soltara. Por la red, j.lag son los cuadros que esa persona aún tenía por delante en su pantalla: no se le cuenta más tarde de eso
  tarde(j, T) { return j.lag ? this.momento(T, j.lag) : 1; }
  // sigue la máquina en el sitio de quien se ha ido
  maquina(i, niv) { this.cpu[i] = new G.IA(this, i, NV[niv]); this.J[i].lag = 0; }
  calidad(n) { return n > .89 ? 0 : n > .79 ? 1 : n > .63 ? 2 : n > .45 ? 3 : 4; }
  disper(P, C, sg, rho, ang) { // punto al azar entre los cuadriláteros originales (perfecto, bueno, dentro, fuera), relativo a su centro
    const c = C.c, u = lim(rho, 0, 3.999), i = u | 0, t = u - i, Q = n => { if (n < 0) return c; const q = C.q[n], a = Math.cos(ang) * .5 + .5, b = Math.sin(ang) * .5 + .5, L = o => [mez(q[0][o], q[2][o], a), mez(q[0][o] + 0, q[1][o], 1)]; const x = mez(q[0][0], q[2][0], a), z0 = mez(q[0][1], q[2][1], a), z1 = mez(q[1][1], q[3][1], a); return [x, mez(z0, z1, b)]; }, A = Q(i - 1), B = Q(i); return [mez(A[0], B[0], t) - c[0], (mez(A[1], B[1], t) - c[1]) * sg];
  }
  // x: {r: riesgo, pf: momento clavado, f: golpe potente, esf: llega forzado}. Clavado nunca se va fuera ni a la red: se queda a un palmo de la línea (regla nuestra; las franjas de momento son las originales, RallyTiming)
  dispara(j, di, cal, pot, m, ap, saque, x = {}) {
    const D = G.AJ.golpes[di], P = this.B, de = [P[0] * j.s, Math.max(P[1], .12), P[2] * j.s], nom = this.peloteo === 1 && D.ret ? D.ret : D.punt, C = G.AJ.punt[nom], w = lim((-de[0] - C.dv) / (C.df - C.dv), 0, 1), ar = G.AJ.area[D.area || (/Lob/.test(nom) ? 'Lob' : /Drop/.test(nom) ? 'DropShot' : 'TopSpinNormal')], zo = ar[saque || w > .5 ? 0 : 1];
    const lado = Math.min(1, Math.abs(de[2]) / C.dl), sg = de[2] >= 0 ? 1 : -1, cen = C.c[w > .5 ? 0 : 2], lat = C.c[w > .5 ? 1 : 3], U = lado > .5 && lat ? lat : cen; let a;
    const rho = (saque ? this.falta ? [.9, 1.4, 2, 2.6, 3.2] : [1.35, 2.15, 2.8, 3.3, 3.7] : [.8, 1.45, 2.5, 3.1, 3.6])[cal] * Math.sqrt(this.az()), dd = this.disper(P, U, saque ? 1 : sg, rho, this.az() * 6.283);
    if (saque) { const l = this.lado, z = G.AJ.area[saque.r ? 'x1a01f803' : D.n.startsWith('Spin') ? 'xa677be1f' : 'ServeFlatNormal'][0]; a = [z.p[0] + ap[1] * z.s[0] / 2 + dd[0] * (saque.r ? 1 : .8), (z.p[1] - ap[0] * l * z.s[1] / 2 + dd[1] * (saque.r ? 1 : .8)) * l]; }
    else { const nz = (lat ? lat.c[1] : 0) * lado * sg; a = [zo.p[0] + ap[1] * zo.s[0] / 2 + dd[0] * .8, nz * (1 - Math.abs(ap[0])) - ap[0] * Math.min(zo.s[1] / 2 * (1 + .3 * pot * (cal < 2)), Math.max(3.5, zo.s[1] / 2)) + dd[1] * .8 + m * .45 * (j.sw?.g?.fh ? -1 : 1) * j.zz * (cal > 1)]; }
    if (x.pf) { const d = (v, L) => v > L ? L - Math.min((v - L) * .6, 1.3) : v; if (saque) { const z = a[1] * this.lado; a = [d(a[0], 6.1), d(-d(z, 3.85), -.25) * -this.lado]; } else a = [d(a[0], 11.5), Math.sign(a[1]) * d(Math.abs(a[1]), 3.8)]; }
    let red = redY(0) + (cal ? mez(x.pf ? .06 : .012, .1, this.az()) : .07); const fr = saque ? [.01, .04, .1, .18, .28][cal] * (this.falta ? .35 : 1) * (saque.r ? 1.5 : 1) : [0, .006, .045, .13, .24][cal] * (di === 3 || di === 7 || di === 11 || di === 15 ? .2 : 1);
    if (this.az() < fr && !x.pf) { a[0] = mez(1.6, 3.2, this.az()); red = null; pot = 1; }
    const kmh = saque && D.pt !== 't' ? cv(D.p.t ? D.p.t[0][1] : D.p, 1700) * mez(.84, 1.1, j.sa * .6 + j.po * .4) * mez(.86, 1, pot) * (saque.r ? 1.07 : 1) : undefined;
    let g = F.golpe(D, { de, a: [a[0], 0, a[1]], efecto: 1, potencia: pot, red, zurdo: !!j.d.z, kmh }); if (red === null && g.red > .9) { g = F.golpe(D, { de, a: [Math.max(.3, a[0] - 1.4), 0, a[1]], efecto: 1, potencia: 1, red: null, zurdo: !!j.d.z, kmh }); }
    this.bola = recorrido(g, j.s); this.k = 0; this.vist = 0; this.turno = 1 - j.i; this.golpeador = j.i; this.peloteo++; this.juz = false; this.destino = a; for (const c of this.cpu) c?.golpe(j.i);
    this.emite('golpe', { i: j.i, def: D.n, cal, m, kmh: g.kmh, pot, saque: !!saque, x: P[0], y: P[1], z: P[2], vol: !!j.sw?.g?.vol, k: j.sw?.g?.k, r: x.r ? 1 : 0, f: x.f ? 1 : 0, esf: x.esf ? 1 : 0, pf: x.pf ? 1 : 0 }); this.est[j.i].golpes++; if (cal < 2) this.est[j.i].bien++; if (saque) this.est[j.i].vmax = Math.max(this.est[j.i].vmax, g.kmh);
  }
  golpea(j) {
    const c = j.carga, w = j.sw, g = w.g, dt = w.by - 1.05, vol = g.vol, m = w.m ?? this.tarde(j, vol ? G.AJ.momento.volea : G.AJ.momento.fondo), red = j.x > -7, inc = this.bola.g.kmh, ap = c.ap || j.apunta, ch = w.ch ?? c.h;
    const am = Math.abs(m), a1 = c.r ? .1 : .2, a2 = c.r ? .4 : .5, nm = am <= a1 ? 1 : am <= a2 ? mez(1, .72, (am - a1) / .3) : mez(.72, .3, (am - a2) / (1 - a2)), at = vol || g.k === 'smash' ? j.vo : mez(g.fh ? j.fh : j.bh, this.peloteo === 1 ? j.re : g.fh ? j.fh : j.bh, .6);
    const col = 1 - lim((w.v - 1.5) / 5, 0, 1) * .42 - Math.max(0, Math.abs(dt) - .35) * .22 - (w.f0 / g.imp) * .3 - ({ mal: .45, dive: .35, truco: .3, tarde: .2 }[g.k] || 0), pre = lim((inc - 95) / 110, 0, 1) * (1 - (this.peloteo === 1 ? j.re : j.rf)) * .28;
    let n = .4 * nm + .28 * at + .34 * col - pre - .22 * j.can * (1.2 - j.st) + (j.animo - .75) * .1; if (ch < .16) n += .06; if (c.r && am > .1) n -= am <= .4 ? .1 : .22; const cal = this.calidad(n);
    let di; const b = BOT[c.b]; if (g.k === 'smash') di = j.x > -9 ? 33 : 34; else if (c.b === 'X' && c.r === 1 && !vol) di = 32; else if (vol) di = c.b === 'Y' ? 11 : c.b === 'X' ? (c.r ? 18 : 17) : c.b === 'B' ? 16 : 19; else if (g.k === 'dive' || g.k === 'mal' && cal === 4) di = 35; else di = b + (c.r ? 12 : ch < .16 ? 0 : ch < .6 ? 4 : 8);
    const q = (G.AJ.golpes[di].q || [[.2, 1], [.2, 1], [0, .8], [0, .5], [0, .3]])[cal], pot = lim(mez(q[0], q[1], .12 + .5 * Math.max(ch, c.r ? .5 : 0) + .38 * j.po * (1 - .3 * j.can)), 0, 1);
    if (c.r) j.can = lim(j.can + .02, 0, 1); this.B = [...this.bola.P[w.k]]; w.dado = true; j.carga = null; j.plan = null; this.dispara(j, di, cal, pot, m, ap, null, { r: c.r, pf: am <= a1, f: c.r || ch >= .6, esf: g.gime || g.k === 'mal' || g.k === 'dive' }); j.ult = { m, cal, t: this.t, r: c.r }; if (j.sube) j.fijo = 'red';
  }
  /* ---------- saque ---------- */
  empiezaSaque(j, b, r) {
    const v = j.sube && j.saques.red.length ? j.saques.red.find(s => s.s.includes(this.lado > 0 ? 'Deuce' : 'Ad')) || j.saques.red[0] : j.saques.base; j.est = 'saque'; this.anima(j, 'saque', v); j.carga = { b, r, t: this.t, h: 0, ap: null }; j.sw = { a: v, f0: 0, x: j.x, z: j.z, r0: [0, 0], ex: 0, ez: 0, imp: v.imp, dado: false, m: null }; this.emite('lanza', { i: j.i });
  }
  sacando(j, e) {
    const w = j.sw, v = w.a, f = j.an.f, c = j.carga, E = j.esc; this.golpeando(j); if (w.dado) return;
    const imp = [w.x + raiz(v, v.imp)[0] + v.h[0] * E, v.h[1] * E, w.z + (raiz(v, v.imp)[1] + v.h[2] * E) * j.zz], q = v.imp - j.an.f + (e.d || 0);
    if (j.an.f >= v.lanza) { const T = (v.imp - v.lanza) * DT, t = (j.an.f - v.lanza) * DT, u = t / T, y0 = 1.62 * E, vy = (imp[1] - y0) / T + 4.905 * T, x0 = j.x + .42; this.B = [mez(w.bx ?? (w.bx = x0), imp[0], u) * j.s, y0 + vy * t - 4.905 * t * t, mez(w.bz ?? (w.bz = j.z + .12 * j.zz), imp[2], u) * j.s]; } else this.B = null;
    if (c) { if (!w.sol) { c.h = lim((this.t - c.t) / 75, 0, 1); if (!e[c.b]) { w.sol = true; w.m = this.momento(G.AJ.momento.saque[v.s] || G.AJ.momento.saque.Default, q); w.toque = this.t - c.t < 14; this.emite('suelta', { i: j.i, m: w.toque ? 0 : w.m, r: c.r, saque: true, toque: w.toque }); } } if (j.an.f >= v.imp - 14 && !c.ap && w.sol) c.ap = [...j.apunta]; }
    if (j.an.f >= v.imp) {
      const m = w.toque ? 0 : w.m ?? this.tarde(j, G.AJ.momento.saque[v.s] || G.AJ.momento.saque.Default), am = Math.abs(m), b = c.b === 'X' ? 23 : c.b === 'B' ? 20 : 26, nm = am <= .1 ? 1 : am <= .4 ? mez(1, .7, (am - .1) / .3) : mez(.7, .25, (am - .4) / .6), seg = this.falta ? .06 : 0;
      let n = .5 * nm + .42 * j.sa + .12 + seg - .1 * j.can; if (w.toque) n += .12; if (c.r) n -= am <= .1 ? .04 : .16; const cal = this.calidad(n), di = c.r ? (c.b === 'X' ? 30 : c.b === 'B' ? 29 : 31) : b + (w.toque ? 2 : am < .25 ? 1 : 0), pot = w.toque ? .25 : lim(1 - am * .7, 0, 1) * mez(.7, 1, j.sa);
      this.B = [imp[0] * j.s, imp[1], imp[2] * j.s]; w.dado = true; this.fase = 'juego'; if (this.falta === 0) this.est[j.i].primT++; this.dispara(j, di, cal, pot, m, c.ap || j.apunta, { r: c.r }, { r: c.r, f: c.r, pf: am <= .1 && !w.toque }); j.ult = { m, cal, t: this.t, r: c.r }; j.carga = null; if (j.sube) j.fijo = 'red';
    }
  }
  /* ---------- un paso (1/60 s). E = [{x,y (−1..1, derecha y hacia la red, desde su lado), A,B,X,Y, r 0..2, sube, baja}, …] ---------- */
  paso(E) {
    this.t++; const ent = [0, 1].map(i => this.cpu[i] ? this.cpu[i].piensa() : E[i] || {});
    if (this.fase === 'juego' || this.fase === 'punto') { if (this.bola) { this.k = Math.min(this.k + 1, this.bola.P.length - 1); this.B = this.bola.P[this.k]; this.arbitra(); } }
    for (const j of this.J) { j.lag = ent[j.i].d || 0; this.jug(j, ent[j.i]); }
    if (this.fase === 'saque' && this.J[this.saca].est === 'saca') this.B = null;
    if (this.fase === 'punto' && this.fin === null && (this.t - this.tf > 200 || this.t - this.tf > 70 && [0, 1].some(i => !this.cpu[i] && ent[i].salta))) this.prepara(true);
    if (this.fase === 'falta' && this.t - this.tf > 75) this.prepara(false);
  }
  jug(j, e) {
    const ax = e.x || 0, ay = e.y || 0, l = hyp(ax, ay), mio = this.turno === j.i && this.fase === 'juego'; j.apunta = l > .2 ? [lim(ax, -1, 1), lim(ay, -1, 1)] : [0, 0];
    if (e.sube) j.sube = true; if (e.baja) { j.sube = false; j.fijo = 'fondo'; } let nb = null, pu = null; for (const b in BOT) { if (e[b] && !j['_' + b]) nb = b; j['_' + b] = !!e[b]; }
    // pulsado cuando aún no valía (acabando el golpe anterior, o antes de que saque el rival): se guarda mientras siga pulsado, o un instante si fue un toque
    if (nb && !this.cpu[j.i]) j.pul = (j.est === 'golpe' || j.est === 'saque' ? j.sw?.dado : j.est === 'libre' && this.fase !== 'juego') ? { b: nb, t: this.t } : null; if (j.pul && !e[j.pul.b] && (!mio || this.t - j.pul.t > 15)) j.pul = null; pu = j.pul;
    if (j.est === 'saca') { if (nb && nb !== 'Y' && this.t - this.tf > 25) { this.empiezaSaque(j, nb, e.r ? 1 : 0); return; } const s = this.lado; this.mueve(j, 0, -ax * 1.8, 1.8); j.x = G.AJ.ini.saca[0]; j.z = lim(j.z * s, -2.25, -.7) * s; if (Math.abs(j.vz) > .3) this.corre(j); else { const a = j.A.quieto.find(q => q.s === 'Idle_Serve_Loop'); if (j.an.a !== a) this.anima(j, 'quieto', a); j.an.f += 1; } return; }
    if (j.est === 'saque' || j.est === 'golpe') {
      const w = j.sw; if (j.est === 'saque') this.sacando(j, e); else { this.golpeando(j); if (!w.dado && !mio) { const u = lim((j.an.f - w.f0) / Math.max(1, w.g.imp - w.f0), 0, 1), q = u * u * (3 - 2 * u); w.ex *= q; w.ez *= q; w.suelto = true; w.dado = true; j.carga = null; } if (!w.dado) { this.carga(j, e); if (this.k >= w.k) this.golpea(j); } }
      if (w.dado) { const a = w.a || w.g.a, f = j.an.f, sal = a.sal || a.imp + 34; if (pu && mio && f >= (w.imp ?? w.g?.imp ?? 0) + 14 || f >= sal && (l > .2 || j.fijo || this.turno === j.i || this.fase !== 'juego') || f >= a.n - 2) { j.est = 'libre'; j.ug = w.g && this.t; j.ufh = w.g?.fh; j.sw = null; j.vx *= .6; j.vz *= .6; } } return;
    }
    if (this.fase === 'punto' && this.reacciona(j)) return;
    // --- botón: empieza la carga
    if (!nb && pu && this.fase === 'juego' && !j.carga) nb = pu.b; if (nb && this.fase === 'juego') j.pul = null;
    if (nb && this.fase === 'juego' && (mio || !j.carga)) j.carga = { b: nb, r: e.r | 0, t: this.t, h: 0, espera: !mio };
    if (j.carga?.espera) { if (!e[j.carga.b]) j.carga = null; else if (mio) { j.carga.espera = false; j.carga.t = this.t; } }
    const vm = j.veloc();
    if (j.carga && !j.carga.espera && mio) {
      this.carga(j, e); const viejo = j.plan; if (!viejo || (this.t + j.i) % 6 === 0) { const p = this.elige(j, j.carga); if (p && (!viejo || p.g !== viejo.g || p.k !== viejo.k)) { if (!viejo || p.co < (viejo.co0 ?? 9) - .12 || viejo.k - this.k < 5) { j.plan = p; p.co0 = p.co; } } else if (p) viejo.co0 = p.co; else if (viejo) j.plan = null; }
      if (!this.cpu[j.i] && (!j.plan || this.escapa(j))) { // solo personas: la máquina sigue con su alcance de siempre
        const p = this.apura(j, j.carga), c = j.carga; if (p) { j.plan = p; if (c.kr !== undefined) c.m = this.momento(p.g.vol ? G.AJ.momento.volea : G.AJ.momento.fondo, p.k - c.kr); this.arranca(j); return; } }
      const p = j.plan; if (p) {
        const q = p.k - this.k, qi = q - p.g.imp, dx = p.ini[0] - j.x, dz = p.ini[1] - j.z, d = hyp(dx, dz);
        if (qi <= 0) { this.arranca(j); return; }
        if (q <= 60 || d < 3 || l < .2) { const v = Math.min(vm, Math.max(d / (qi * DT), d > .3 ? 2.2 : 0), d / DT); this.mueve(j, d > .02 ? dx / d * v : 0, d > .02 ? dz / d * v : 0, vm); this.corre(j); return; } // fijado (LockDelayJog 60, LockDistanceJog 3 m)
      }
    }
    // --- libre: la palanca mueve
    let mx = ay * vm, mz = -ax * vm; if (l < .2) { mx = mz = 0; if (j.fijo === 'red') { mx = lim((-3.4 - j.x) * 4, -vm, vm); if (j.x > -3.5) j.fijo = null; } else if (j.fijo === 'fondo') { mx = lim((-12.6 - j.x) * 4, -vm, vm); if (j.x < -12.4) j.fijo = null; } } else if (!e.sube && Math.abs(ay) > .4) j.fijo = null;
    if (this.fase === 'saque' && j.i !== this.saca) { const s = this.lado; this.mueve(j, mx * .6, mz * .6, vm * .6); j.x = lim(j.x, -17, -10); j.z = lim(j.z * s, -6, -.5) * s; } else this.mueve(j, mx, mz, vm);
    this.corre(j);
  }
  /* ---------- fin del punto: la reacción original que toca según cómo venía moviéndose ---------- */
  reacciona(j) { // true si ya manda la reacción
    const q = this.t - this.tf; if (j.est === 'fin') { const a = j.an.a, f = j.an.f + 1; if (j.an.c !== 'fin') { j.an.f = f; return true; } if (f >= a.n - 1) { j.vx = j.vz = 0; this.anima(j, 'quieto', j.reposo()); return true; }
      j.an.f = f; const r = raiz(a, f), T = .14, k = T * (1 - Math.exp(-f * DT / T)); j.x = j.fx + r[0] + j.fvx * k; j.z = j.fz + r[1] * j.zz + j.fvz * k; this.limita(j); return true; }
    const v = hyp(j.vx, j.vz), d = Math.atan2(j.vz * j.zz, j.vx), ad = Math.abs(d), dir = ad < .8 ? 'Front' : ad > 2.36 ? 'Back' : d > 0 ? 'Left' : 'Right', lat = dir === 'Left' || dir === 'Right';
    // viene corriendo: sigue dando pasos y afloja hasta la velocidad a la que arranca la reacción
    const tope = dir === 'Back' ? v > 3.6 ? 5 : .95 : 3.6; if (v > tope) { const n = Math.max(0, v - 11 * DT) / v; this.mueve(j, j.vx * n, j.vz * n, 9); this.corre(j); return true; }
    if (v < 1 && q < 14 + j.i * 9) { this.mueve(j, 0, 0, 1); this.corre(j); return true; }
    const g = this.res.g === j.i, mo = this.res.motivo, gan = mo === 'ganador' || mo === 'ace', fin = this.fin !== null, A = j.A, nd = j.d.id, cab = fin ? 'EndOfMatch_' : 'EndOfPoint_', PRO = /_(Nadal|Federer|Djokovic|Sampras|Murray|Blake|Simon|Monfils|Roddick|Agassi|Williams|Ivanovic|Jankovic|Safina|Wozniacki)/, vale = a => (!PRO.test(a.s) || a.s.includes(nd)) && this.cabe(j, a);
    const modo = v > 2.5 ? 'Jog_' + dir : v > .9 && lat ? 'Sidesteps_' + dir : j.ug && this.t - j.ug < 25 ? 'Stand_' + (j.ufh ? 'FH' : 'BH') : 'Idle', hum = g ? ['Positive', 'Neutral'] : gan ? ['Neutral', 'Negative'] : ['Negative', 'Neutral']; let L = [];
    if (!g && gan && !fin && v < 1) { const lz = (this.B[2] * j.s - j.z) * j.zz > 0; L = A.fallos.filter(a => (mo === 'ace' ? /^GiveUp_Return/.test(a.s) && a.s.includes(lz ? 'BallLeft' : 'BallRight') : j.x > -7 ? a.s.startsWith('GiveUp_Volley_' + (lz ? 'BH' : 'FH')) : a.s.startsWith('GiveUp_Idle_' + (lz ? 'Left' : 'Right'))) && vale(a)); }
    for (const c of fin ? [cab, 'EndOfPoint_'] : [cab]) for (const m of [modo, 'Idle']) for (const h of hum) if (!L.length) L = A.fin.filter(a => a.s.startsWith(c + h) && a.s.includes('_' + m) && !/Applause/.test(g ? a.s : '') && vale(a));
    const pr = L.filter(a => a.s.includes(nd)), M = pr.length && this.az() < .6 ? pr : L, a = M[this.az() * M.length | 0]; j.est = 'fin'; if (!a) { this.anima(j, 'quieto', j.reposo()); return true; }
    const r0 = raiz(a, 0), r1 = raiz(a, 4); j.fx = j.x - r0[0]; j.fz = j.z - r0[1] * j.zz; j.fvx = j.vx - (r1[0] - r0[0]) * 15; j.fvz = j.vz - (r1[1] - r0[1]) * 15 * j.zz; this.anima(j, 'fin', a); return this.reacciona(j);
  }
  cabe(j, a) { for (let f = 0; f < Math.min(a.n, 200); f += 20) { const r = raiz(a, f), x = j.x + r[0], z = j.z + r[1] * j.zz; if (x > -1.3 || x < -18.2 || Math.abs(z) > 9.4) return false; } return true; }
  carga(j, e) { const c = j.carga; if (!c || c.m !== undefined) return; const w = j.sw, k = w ? w.k : j.plan ? j.plan.k : null; if (e[c.b]) { c.h = lim((this.t - c.t) / 75, 0, 1); c.r = Math.max(c.r, e.r | 0); if (w && w.k - this.k <= 4) w.ch = c.h; } else { if (k === null) { c.pend = (c.pend || 0) + 1; if (!this.elige(j, c)) { c.m = -1; c.kr = this.k - (e.d || 0); return; } } const q = k === null ? 60 : k - this.k + (e.d || 0); c.m = this.momento(w?.g.vol || j.plan?.g.vol ? G.AJ.momento.volea : G.AJ.momento.fondo, q); this.emite('suelta', { i: j.i, m: c.m, r: c.r }); } if (w && c.m !== undefined) w.m = c.m; }
  /* ---------- para la barra: cuadros que faltan hasta el golpe (q; null si aún no se sabe), su tabla original de momento y si ya se ha soltado ---------- */
  barra(i) {
    const j = this.J[i], w = j.sw, c = j.carga, M = G.AJ.momento; if (j.est === 'saque') return w.dado ? null : { saque: true, q: w.imp - j.an.f, T: M.saque[w.a.s] || M.saque.Default, r: c?.r, pulsa: true, sol: !!w.sol };
    if (this.fase !== 'juego' || this.turno !== i || w?.dado) return null; const g = w?.g || j.plan?.g, k = w ? w.k : j.plan?.k; return { q: c && k !== undefined ? k - this.k : null, T: g?.vol ? M.volea : M.fondo, r: c?.r, pulsa: !!c, sol: c?.m !== undefined };
  }
  /* ---------- árbitro ---------- */
  arbitra() {
    const T = this.bola, g = this.golpeador, s = this.J[g].s, k = this.k; if (T.red && T.red.k === k) this.emite('red', T.red.toca ? { cinta: T.red.cinta, z: T.red.z, y: T.red.y } : { pasa: true });
    for (const j of this.J) if (j.sw && j.sw.g && !j.sw.dado && j.carga?.m !== undefined) j.sw.m = j.carga.m;
    const n = T.bot.findIndex(b => b.k === k); if (n < 0) return; const b = T.bot[n], x = b.x * s, z = b.z * s; this.emite('bote', { x: b.x, z: b.z, n }); if (this.fase !== 'juego') return;
    if (n === 0) {
      const saque = this.peloteo === 1, l = this.lado, bien = saque ? x > 0 && x <= SAQUE + .035 && z * l >= -.035 && z * l <= ANCHO + .035 : x > 0 && x <= LARGO + .035 && Math.abs(z) <= ANCHO + .035;
      if (saque && bien && T.red?.toca) { this.fase = 'falta'; this.tf = this.t; if (!this.falta) this.est[g].primT--; this.emite('let'); return; }
      if (!bien) { if (saque) { this.emite('mala', { x: b.x, z: b.z, red: x < 0 }); if (!this.falta) { this.falta = 1; this.fase = 'falta'; this.tf = this.t; this.emite('falta'); for (const j of this.J) { j.carga = null; j.plan = null; } } else this.punto(1 - g, 'doble'); } else { this.emite('mala', { x: b.x, z: b.z, red: x < 0 }); this.punto(1 - g, x < 0 ? 'red' : 'fuera'); } }
    } else if (n === 1) this.punto(g, this.peloteo === 1 ? 'ace' : 'ganador');
  }
}
Object.assign(G, { Partido, raizAn: raiz, CALIDAD: CAL, recorrido }); if (typeof module !== 'undefined') module.exports = { Partido };
})(typeof window !== 'undefined' ? window : globalThis);
