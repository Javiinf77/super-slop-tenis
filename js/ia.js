/* Rival de la máquina: mueve la palanca y pulsa los mismos botones que una persona. Tiempos de reacción, recolocación y reparto del momento: originales (Settings.AI). Táctica: aproximada con sus pesos. */
(function (G) {
'use strict';
const lim = (v, a, b) => v < a ? a : v > b ? b : v, NIVEL = ['VeryEasy', 'Easy', 'Normal', 'Hard', 'VeryHard', 'x61671d50'];
class IA {
  constructor(P, i, niv) { this.P = P; this.i = i; this.n = NIVEL.indexOf(niv); this.f = G.AJ.ia.a.find(l => l.id === niv); this.g = G.AJ.ia.b.find(l => l.id === niv) || this.f; this.nuevo(); }
  nuevo() { this.pl = null; this.tg = -999; this.col = null; this.sq = null; this.red = false; }
  golpe(i) { const P = this.P; this.tg = P.t; this.pl = null; if (i === this.i) { this.rec = this.f.fondo[1]; this.col = null; } else { const r = P.peloteo === 1 ? this.f.resto : null, j = P.J[this.i]; this.rea = r ? G.TS4F.curva(r, j.re) : (j.x > -7 ? this.f.volea : this.f.fondo)[0]; } }
  // cuándo suelta, con el reparto original: fallo, pronto, bien, tarde
  cuando() { const a = this.P.az(), [f, p, b] = this.g.t, R = this.g.r; if (a < f) return -1; if (a < f + p) return -.8; if (a < f + p + b) { let q = this.P.az(); for (const [x, y, o] of R) { if (q < o) return x === -1 ? -.5 + .3 * this.P.az() : x + (y - x) * this.P.az(); q -= o; } return 0; } return .35 + .4 * this.P.az(); }
  aFrames(m, vol) { const T = vol ? G.AJ.momento.volea : G.AJ.momento.fondo; for (const [a, b, x, y] of T) if (m <= x && m >= y) return Math.round(a + (b - a) * (x - m) / (x - y || 1)); return m > 0 ? 9 : 45; }
  piensa() {
    const P = this.P, j = P.J[this.i], r = P.J[1 - this.i], e = { x: 0, y: 0, r: 0 }, rx = -r.x, rz = -r.z; // el rival, visto desde mi lado
    if (P.fase === 'saque' && P.saca === this.i) return this.saque(j, e);
    if (P.fase === 'saque') { this.va(j, e, -13.9 + (j.d.est === 'VolleyFinessePlayer' ? 1 : 0), -3.5 * P.lado, .25); return e; }
    if (P.fase !== 'juego') return e;
    if (P.turno === this.i) {
      if (P.t - this.tg < this.rea) return e; const T = P.bola;
      if (!this.pl) { // decide golpe, dirección y momento
        const b1 = T.bot[0], fuera = b1 && (P.peloteo === 1 ? false : Math.abs(b1.z) > 4.35 || Math.abs(b1.x) > 12.15); if (fuera && P.az() < .35 + this.n * .11 && !(j.x > -6 && P.az() < .3)) { this.pl = { deja: true }; return e; }
        const arr = r.x > -7, az = () => P.az(), cor = P.az(); let b = az() < .52 ? 'B' : 'A'; if (az() < .17) b = 'X'; if (j.d.est === 'VolleyFinessePlayer' && az() < .2) b = 'X'; if (arr && az() < .28) b = 'Y';
        const largo = P.k > 0 ? 1 : 1, ab = rz > .3 ? -1 : rz < -.3 ? 1 : az() < .5 ? 1 : -1, listo = .45 + this.n * .09; let x = az() < listo ? ab * (.55 + .45 * az()) : (az() * 2 - 1) * .7; const corta = b1 && Math.abs(b1.x) < 5.4;
        x = -x * -1; const rg = this.n > 1 && az() < .05 + this.n * .035 + (corta ? .15 : 0) ? 1 : 0; let dr = 0; if (this.n > 1 && r.x < -13.6 && corta && az() < .2) { b = 'X'; dr = 1; }
        this.pl = { b, x: lim(x, -1, 1), y: az() * 1.1 - .35, r: b === 'X' ? dr : rg, m: this.cuando(), ch: az() * .7 + .2, t0: P.t }; if (corta && az() < (j.d.est === 'VolleyFinessePlayer' ? .75 : .08 + j.vo * .22)) this.pl.sube = true;
      }
      const p = this.pl; if (p.deja) return e; const c = j.carga, k = j.sw ? j.sw.k : j.plan?.k, q = k === undefined ? 99 : k - P.k;
      if (c && !c.espera) { e.x = p.x; e.y = p.y; e.r = p.r; if (p.sube) e.sube = true; if (!j.plan && !j.sw) { this.busca(j, e, T); } else if (Math.hypot(j.x - (j.plan?.ini[0] ?? j.x), j.z - (j.plan?.ini[1] ?? j.z)) > 3 && q > 60) { this.va(j, e, j.plan.ini[0], j.plan.ini[1], .2); } if (c.m === undefined && q > this.aFrames(p.m, j.plan?.g.vol || j.sw?.g?.vol)) e[c.b] = true; return e; }
      if (!c) { const pr = P.t % 4 === 0 ? P.elige(j, { b: p.b, r: p.r }) : null; if (pr && pr.k - P.k < 100) { e[p.b] = true; e.r = p.r; e.x = p.x; e.y = p.y; return e; } } this.busca(j, e, T); return e;
    }
    // recolocarse: bisectriz del ángulo que deja el golpe
    if (P.t - this.tg < (this.rec ?? 5) || j.sw) { if (j.sube) e.sube = true; return e; } if (j.sube) { const d = P.destino; this.va(j, e, -3.2, d ? d[1] * .3 : 0, .3); e.sube = true; return e; }
    const d = P.destino || [9, 0]; this.va(j, e, j.d.est === 'BaselineController' ? -13.4 : -12.9, -d[1] * .22, .35); return e;
  }
  busca(j, e, T) { const P = this.P, b = T.bot[0]; if (!b) return; const k = Math.min(b.k + 20, T.P.length - 1), p = T.P[k], x = p[0] * j.s, z = p[2] * j.s; this.va(j, e, lim(x - .6, -17, -2), z + (z > j.z ? -.95 : .95), .25); }
  va(j, e, x, z, tol) { const dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz); if (d < tol) return; const v = Math.min(1, d / .9); e.y = dx / d * v; e.x = -dz / d * v; }
  saque(j, e) {
    const P = this.P; if (!this.sq) { const s2 = P.falta, az = () => P.az(); this.sq = { t: 60 + az() * 50, b: s2 ? (az() < .7 ? 'B' : 'X') : az() < .6 ? 'A' : az() < .5 ? 'X' : 'B', r: !s2 && this.n > 1 && az() < .15 + this.n * .06 ? 1 : 0, x: az() < .25 ? 0 : az() < .5 ? .9 : -.9, y: az() * .7 - .1, toque: s2 && az() < .55, m: (() => { const v = this.cuando(); return s2 ? v * .5 : v * .8; })(), sube: j.d.est === 'VolleyFinessePlayer' ? az() < .6 : az() < .04 + .1 * j.vo * (j.d.est === 'AllAround') }; }
    const q = this.sq; e.r = q.r; if (q.sube) e.sube = true; if (j.est === 'saca') { if (P.t - P.tf > q.t) { e[q.b] = true; } return e; } e.x = q.x; e.y = q.y;
    const w = j.sw; if (w && !w.sol) { const v = w.a, T = G.AJ.momento.saque[v.s] || G.AJ.momento.saque.Default; let f = 20; for (const [a, b, x, y] of T) if (q.m <= x && q.m >= y) { f = a + (b - a) * (x - q.m) / (x - y || 1); break; } e[q.b] = q.toque ? j.an.f < 6 : v.imp - j.an.f > f; } return e;
  }
}
G.IA = IA; if (typeof module !== 'undefined') module.exports = IA;
})(typeof window !== 'undefined' ? window : globalThis);
