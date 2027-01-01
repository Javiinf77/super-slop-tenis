/* Física de la bola de Top Spin 4 (Swing_DLL 0x888aa968–0x888ad1c8 y 0x889c0dc0–0x889c1f70).
   Metros, segundos, newtons; x a lo largo de la pista, y altura, z lateral; red en x=0. */
(function (G) {
'use strict';
const R = 0.04, M = 0.06, GR = 9.81, DT = 1 / 60, MG = M * GR;        // State.bin: MainBallState.Settings
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
// Curvas del juego: [[in0,in1,out0,out1],…]; número = constante; {t:[[altura,curva],…]} = tabla distancia×altura
function curva(c, x) {
  if (typeof c === 'number') return c;
  let r = c[0]; for (const k of c) { if (k[0] > x) break; r = k; }
  const d = r[1] - r[0]; return d ? r[2] + (r[3] - r[2]) * lim((x - r[0]) / d, 0, 1) : r[2];
}
function curva2(c, x, y) {
  if (!c || !c.t) return curva(c, x);
  const t = c.t; let i = 0; while (i < t.length && t[i][0] <= x) i++;
  if (i === 0) return curva(t[0][1], y); if (i === t.length) return curva(t[i - 1][1], y);
  const a = curva(t[i - 1][1], y), b = curva(t[i][1], y); return a + (b - a) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
}
// 889c1868: efecto según la altura de impacto y la cantidad de efecto (0..1)
function efecto(cfg, y, s) { const f = p => { const a = curva(p[0], y), b = curva(p[1], y); return a + (b - a) * s; }; return { alto: f(cfg.ef[0]), frente: f(cfg.ef[1]), lado: f(cfg.ef[2]) }; }
// 889c0dc0: fuerza del efecto a partir de una dirección
function fuerza(ef, dx, dy, dz, zurdo) {
  const l = Math.hypot(dx, dy, dz); if (!l) return [0, 0, 0]; dx /= l; dy /= l; dz /= l;
  const sx = -dz, sz = dx, s = zurdo ? -ef.lado : ef.lado;            // d × arriba
  const ux = -sz * dy, uy = sz * dx - sx * dz, uz = sx * dy;          // (d × arriba) × d
  return [ef.frente * dx + s * sx + ef.alto * ux, ef.frente * dy + ef.alto * uy, ef.frente * dz + s * sz + ef.alto * uz];
}
// Rozamiento lineal: m·v' = −c·v + F − m·g
class Vuelo {
  constructor(c, F, P0, P1) { this.c = c; this.F = [F[0], F[1] - MG, F[2]]; this.P0 = P0; this.P1 = P1; }
  v0(T) { const { c, F, P0, P1 } = this, e = Math.exp(-c * T / M) - 1; return [0, 1, 2].map(i => F[i] / c + ((P0[i] - P1[i]) * c + F[i] * T) / (M * e)); }
  rapidez(T) { const v = this.v0(T); return Math.hypot(v[0], v[1], v[2]); }
  pos(v, t, P) { const { c, F } = this, e = 1 - Math.exp(-c * t / M); P = P || this.P0; return [0, 1, 2].map(i => P[i] + F[i] / c * t + (v[i] - F[i] / c) * M / c * e); }
  vel(v, t) { const { c, F } = this, e = Math.exp(-c * t / M); return [0, 1, 2].map(i => F[i] / c + (v[i] - F[i] / c) * e); }
  apice(T) { const v = this.v0(T), k = this.F[1] / this.c; if (v[1] <= 0) return this.P0[1]; const t = -M / this.c * Math.log(-k / (v[1] - k)); return this.pos(v, t)[1]; }
  red(T) {                                                               // altura al cruzar x=0
    if (this.P0[0] * this.P1[0] >= 0) return Infinity; const v = this.v0(T); let a = 0, b = T, s = Math.sign(this.P0[0]);
    for (let i = 0; i < 24; i++) { const t = (a + b) / 2; if (this.pos(v, t)[0] * s > 0) a = t; else b = t; } return this.pos(v, (a + b) / 2)[1];
  }
}
const biseca = (a, b, f, n = 20) => { for (let i = 0; i < n; i++) { const t = (a + b) / 2; if (f(t)) b = t; else a = t; } return (a + b) / 2; };
/* o: {de, a, efecto 0..1, potencia 0..1, red (altura mínima en m), zurdo, kmh (velocidad fijada)} */
function golpe(cfg, o) {
  const P0 = [o.de[0], o.de[1] - R, o.de[2]], P1 = [o.a[0], 0, o.a[2]], ef = efecto(cfg, o.de[1], o.efecto ?? 1);
  // Con dirección salida−destino el giro de F.alto no cambia; frente y lado sí llevan ese signo en el original.
  const V = new Vuelo(cfg.c, fuerza(ef, P0[0] - P1[0], P0[1] - P1[1], P0[2] - P1[2], o.zurdo), P0, P1);
  const dist = Math.hypot(P1[0] - P0[0], P1[2] - P0[2]) * 100, y = P0[1] * 100;
  const Tm = biseca(.1, 5.1, T => V.rapidez(T + 1e-3) > V.rapidez(T));    // duración de velocidad mínima
  let T, kmh = o.kmh;
  if (cfg.pt === 't' && !kmh) T = curva2(cfg.p, dist, y);
  else { kmh = kmh || curva2(cfg.p, dist, y); T = V.rapidez(Tm) * 3.6 >= kmh ? Tm : biseca(.1, Tm, t => V.rapidez(t) * 3.6 < kmh); }
  const min = (o.red ?? 0) + R + .01; let forzado = false;
  if (o.red != null && V.red(T) < min) { forzado = true; T = biseca(T, T + 2, t => V.red(t) > min); }
  const am = curva2(cfg.a, dist, y); let Tl = T;
  if (cfg.at === 'h') { const h = V.apice(T) + am; Tl = biseca(.1, 5.1, t => V.apice(t) > h); }
  else if (cfg.at === 't') Tl = T + am;
  else if (cfg.at === 'v') { const k = Math.max(V.rapidez(Tm) * 3.6, V.rapidez(T) * 3.6 - am); Tl = V.rapidez(Tm) * 3.6 >= k ? Tm : biseca(.1, Tm, t => V.rapidez(t) * 3.6 < k); }
  T += lim(1 - (o.potencia ?? 1), 0, 1) * (Tl - T);
  const n = Math.max(1, Math.floor(T / DT + 1e-6)); T = n * DT;
  const v = V.v0(T); return { V, v, T, n, ef, cfg, zurdo: !!o.zurdo, kmh: Math.hypot(...v) * 3.6, red: V.red(T), forzado };
}
const giraY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s]; };
// 889c1c80: bote. Devuelve la velocidad de salida y rebaja el efecto
function bote(cfg, ef, v) {
  v = [v[0], -v[1], v[2]]; const h = Math.hypot(v[0], v[2]) || 1e-6; let ang = Math.atan2(v[1], v[0]); if (ang > Math.PI / 2) ang = Math.PI - ang;
  const k = 1 - curva(cfg.b[0], ef.alto), sal = ang + (curva(cfg.b[2], ang) - ang) * Math.abs(ef.alto * 5);
  const giro = curva(cfg.b[3], ef.lado), d = sal - ang, c = Math.cos(d), s = Math.sin(d);
  let r = [v[0] * c - v[1] * s * v[0] / h, v[1] * c + h * s, v[2] * c - v[1] * s * v[2] / h].map(x => x * k);
  r = giraY(r, giro); const q = 1 - curva(cfg.b[1], ef.alto); return { v: r, ef: { alto: ef.alto * q, lado: ef.lado * q, frente: ef.frente * q } };
}
// Bola en juego: avanza por fotogramas de 1/60 y admite fracciones para dibujar
class Bola {
  constructor(g) { this.g = g; this.t = 0; this.botes = 0; this.tr = { V: g.V, v: g.v, P: g.V.P0, t0: 0 }; this.ef = g.ef; this.fin = g.T; this.ultimo = null; }
  en(t) { const r = this.tr, u = t - r.t0, p = r.V.pos(r.v, u, r.P); return { p: [p[0], p[1] + R, p[2]], v: r.V.vel(r.v, u) }; }
  avanza(dt) {
    const t = this.t + dt;
    if (t >= this.fin) {
      const u = this.fin - this.tr.t0, P = this.tr.V.pos(this.tr.v, u, this.tr.P); P[1] = 0; const b = bote(this.g.cfg, this.ef, this.tr.V.vel(this.tr.v, u));
      this.ef = b.ef; const V = new Vuelo(this.g.cfg.c, fuerza(b.ef, b.v[0], 0, b.v[2], this.g.zurdo), P, P);
      this.tr = { V, v: b.v, P, t0: this.fin }; this.botes++; this.ultimo = P;
      const Ta = biseca(.02, 6, T => V.pos(b.v, T, P)[1] < 0, 30); this.fin += Math.max(Ta, .02);
      if (this.botes > 5) this.quieta = true;
    }
    this.t = t; return this.en(t);
  }
  choque(P, v) { P = [P[0], Math.max(0, P[1] - R), P[2]]; const z = { alto: 0, lado: 0, frente: 0 }, V = new Vuelo(this.g.cfg.c, [0, 0, 0], P, P); this.ef = z; this.tr = { V, v, P, t0: this.t }; this.fin = this.t + biseca(.005, 6, T => V.pos(v, T, P)[1] < 0, 30); }
}
G.TS4F = { curva, curva2, efecto, fuerza, Vuelo, golpe, bote, Bola, R, M, GR, DT, lim, biseca };
if (typeof module !== 'undefined') module.exports = G.TS4F;
})(typeof window !== 'undefined' ? window : globalThis);
