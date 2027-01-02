/* Super Slop Tenis Spin — barra de golpe: se llena hacia una franja y hay que soltar el botón cuando la alcanza. Vale para golpes, voleas y saques.
   NO ES ORIGINAL (Top Spin 4 pone letreros). Sí lo es lo que mide: la franja sale de la tabla de momento del juego, la misma con la que el motor puntúa. */
(function (G) {
'use strict';
const ANTES = 46, TRAS = 14, SPAN = ANTES + TRAS, DURA = 700, lim = (v, a, b) => v < a ? a : v > b ? b : v; // cuadros que se ven antes y después del momento justo
// a cuántos cuadros del golpe cae el momento m en una tabla original
const cua = (T, m) => { for (const [a, b, x, y] of T) if (m <= x && m >= y) return a + (b - a) * (x - m) / (x - y || 1); return m > 0 ? T[0][0] : T[T.length - 1][1]; };
class Barra {
  constructor(i) { const d = this.d = document.createElement('div'); d.className = 'barra j' + i; d.hidden = true; d.innerHTML = '<div class="riel"><i class="bien"></i><i class="perf"></i><i class="lleno"></i><b></b></div>'; [this.b, this.p, this.l, this.a] = d.querySelectorAll('i, b'); this.i = i; this.nada(); }
  nada() { this.fin = 0; this.off = 0; this.u = null; this.sol = false; this.d.hidden = true; this.z = ''; }
  // un golpe nuevo: barra limpia
  limpia() { this.fin = 0; this.off = 0; this.u = null; this.sol = false; this.d.classList.remove('si', 'casi', 'no', 'va'); }
  zonas(e) { // franja justa y franja buena. Anchos originales (Settings, RallyTiming): sin riesgo ±.2 y ±.5; con riesgo, justo la mitad, ±.1, y ±.4. El saque usa los del riesgo
    const c = cua(e.T, 0), just = e.saque || e.r ? .1 : .2, bien = e.saque || e.r ? .4 : .5, z = [e.T[0][0], e.T.length, just, c].join(); this.c = c; if (z === this.z) return; this.z = z;
    for (const [o, m] of [[this.b, bien], [this.p, just]]) { const a = this.x(cua(e.T, -m)), b = this.x(cua(e.T, m)); o.style.left = a * 100 + '%'; o.style.width = (b - a) * 100 + '%'; }
  }
  x(q) { return lim((this.c + ANTES - q) / SPAN, 0, 1); }
  suelta(ev, t) { // m del motor: ≤ 0 pronto, ≥ 0 tarde
    if (this.sol) return null; const a = Math.abs(ev.m), fino = ev.saque || ev.r, k = ev.toque ? 'casi' : a <= (fino ? .1 : .2) ? 'si' : a <= (fino ? .4 : .5) ? 'casi' : 'no'; this.sol = true; this.fin = t + DURA; const c = this.d.classList; c.remove('si', 'casi', 'no'); void this.d.offsetWidth; c.add(k); this.d.hidden = false; return k;
  }
  cuadro(e, t, dt, resto) { // e: lo que dice el motor; resto: lo que falta de paso (0..1), para que avance suave
    if (this.sol) { if (e && !e.sol && e.pulsa) this.limpia(); else { if (t > this.fin) { this.d.hidden = true; if (!e || !e.sol) this.limpia(); } return; } }
    if (!e) { this.d.hidden = true; this.limpia(); return; }
    this.d.hidden = false; this.zonas(e); this.d.classList.toggle('va', e.pulsa);
    if (e.q === null) { this.u = null; this.pinta(0); return; }
    const u = this.x(e.q + resto), paso = dt * 60 / SPAN; if (this.u !== null && Math.abs(u - this.u - paso) > .05) this.off = this.v - u; this.off *= Math.exp(-dt * 14); this.u = u; this.pinta(u + this.off); this.d.classList.toggle('dentro', e.q <= cua(e.T, e.saque || e.r ? -.1 : -.2) && e.q >= cua(e.T, e.saque || e.r ? .1 : .2));
  }
  pinta(v) { this.v = v = lim(v, 0, 1); this.l.style.transform = `scaleX(${v})`; this.a.style.left = v * 100 + '%'; }
}
G.Barra = Barra;
})(window);
