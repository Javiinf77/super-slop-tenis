/* Super Slop Tenis Spin — «Aprender a jugar»: diez pasos en la pista, con las teclas o los botones de lo que se tenga en la mano.
   NO ES ORIGINAL (Top Spin 4 trae su propia academia con vídeos): los pasos y el entrenador son nuestros; bola, golpes y momento son los del partido. */
(function (G) {
'use strict';
const F = G.TS4F, lim = F.lim, DER = 'derecha', IZQ = 'izquierda';
const mal = g => g.m > .5 ? 'Dentro, pero tarde. Suelta un poco antes.' : g.m < -.5 ? 'Dentro, pero pronto. Suelta un poco después.' : '';
const TIPOS = [['A', 'Plano', 'el más rápido'], ['B', 'Liftado', 'pasa alto y bota con fuerza'], ['X', 'Cortado', 'va lento y bota bajo'], ['Y', 'Globo', 'pasa por encima de quien sube a la red']];
/* cada paso: título, texto (s = dibujo del botón, c = la clase), veces, qué se hace y cuándo vale. vale() devuelve true o qué corregir */
const PASOS = [
  { n: 'Muévete', que: 'anda', veces: 3, x: s => `Lleva a tu jugador a los círculos con ${s('mover')}.`, marcas: [[-10, 2.8], [-13.5, -2.8], [-10, 0]] },
  { n: 'Devuelve la bola', que: 'bola', veces: 3, guia: 1, x: s => `Mantén ${s('A')} cuando golpee el rival: tu jugador va solo hacia la bola. Suéltalo cuando la barra entre en la <b>franja amarilla</b>.`, vale: g => mal(g) || true },
  { n: 'Pega más fuerte', que: 'bola', veces: 2, guia: 1, x: s => `Cuanto más tiempo mantengas ${s('A')}, más fuerte sale. Púlsalo en cuanto golpee el rival. Un toque corto coloca la bola.`, vale: g => g.h < .45 ? 'Más fuerza: pulsa antes y mantén.' : mal(g) || true },
  { n: 'Apunta', que: 'bola', veces: 2, guia: 1, x: (s, c) => `Con ${s('A')} pulsado, apunta con ${s('mover')} hacia la <b>${c.hechos ? IZQ : DER}</b> hasta soltar el golpe.`, marca: c => [7.5, c.hechos ? 2.6 : -2.6], vale: (g, c) => (c.hechos ? g.z > .7 : g.z < -.7) || `Más a la ${c.hechos ? IZQ : DER}: apunta antes de soltar.` },
  { n: 'Los cuatro golpes', que: 'bola', veces: 4, guia: 1, x: (s, c) => { const t = TIPOS[Math.min(3, c.hechos)]; return `${t[1]} con ${s(t[0])}: ${t[2]}.`; }, vale: (g, c, s) => g.b === TIPOS[c.hechos][0] || `Ahora toca con ${s(TIPOS[c.hechos][0])}.` },
  { n: 'Arriesga', que: 'bola', veces: 1, x: s => `Mantén ${s('riesgo')} a la vez que ${s('A')}. Sale más fuerte y más abierto, pero la franja amarilla es más estrecha.`, vale: (g, c, s) => g.r > 0 || `Te ha faltado mantener ${s('riesgo')}.` },
  { n: 'Sube a la red', que: 'red', veces: 1, x: (s, c) => c.J.x > -6 ? `Ya estás en la red. Pulsa ${s('A')} y devuelve la bola antes de que bote.` : `Pulsa ${s('sube')} y golpea con ${s('A')}. Después del golpe, tu jugador corre solo a la red.`, vale: (g, c, s) => g.vol || (g.sube ? 'Bien. Ahora la volea.' : `Pulsa ${s('sube')} antes de golpear.`) },
  { n: 'Vuelve al fondo', que: 'fondo', veces: 1, x: s => `Pulsa ${s('baja')} para volver al fondo de la pista.` },
  { n: 'Saca', que: 'saque', veces: 2, guia: 1, x: s => `Pulsa ${s('A')} para lanzar la bola y suéltalo en la franja amarilla. Con ${s('mover')} eliges el lado.`, vale: () => true },
  { n: 'Juega un punto', que: 'punto', veces: 1, x: () => 'Un punto de verdad contra un rival muy fácil. Sacas tú.' },
];
class Clase {
  constructor(P) {
    this.P = P; this.J = P.J[0]; this.R = P.J[1]; this.fin = false; const c = this; P.fin = null;
    // el entrenador vuelve andando a su sitio entre bola y bola
    this.coach = { nuevo() {}, golpe() {}, piensa() { const j = c.R, x = -12.2 - j.x, z = -j.z, d = Math.hypot(x, z); return d < .35 ? {} : { x: -z / d * .45, y: x / d * .45 }; } };
    this.empieza(0);
  }
  get paso_() { return PASOS[this.n]; }
  empieza(n) {
    if (n >= PASOS.length) { this.fin = true; return; } const P = this.P, p = PASOS[n]; this.n = n; this.hechos = 0; this.msg = ''; this.ok = false; this.g = null; this.lz = null; this.acaba = 0; this.tb = P.t + 110; this.pal = null;
    if (p.que === 'punto') { delete P.punto; P.cpu[1] = new G.IA(P, 1, 'VeryEasy'); P.pts = [0, 0]; P.saca = 0; this.suelta(); P.prepara(true); return; }
    P.punto = (g, m) => this.punto(g, m); P.cpu[1] = this.coach; this.suelta(); if (p.que === 'saque') { P.saca = 0; P.pts = [0, 0]; P.prepara(true); }
  }
  suelta() { const P = this.P; P.fase = 'libre'; P.tf = P.t; for (const j of P.J) { j.carga = j.plan = null; j.sube = false; if (j.est !== 'golpe') { j.est = 'libre'; j.sw = null; } } if (this.paso_.que !== 'fondo' && this.J.x > -9) this.J.fijo = 'fondo'; }
  salta() { this.empieza(this.n + 1); }
  // el motor llama aquí en vez de apuntar el punto
  punto(g, m) {
    const P = this.P; if (P.fase !== 'juego') return; P.fase = 'libre'; P.tf = P.t; for (const j of P.J) j.carga = j.plan = null; if (this.acaba) return; const t = this.g?.m;
    this.dice(m === 'doble' || m === 'red' && !this.g ? 'Fuera. Suelta en la franja amarilla.' : m === 'red' ? 'A la red.' + (t > .5 ? ' Suelta antes.' : t < -.5 ? ' Suelta después.' : ' Otra vez.') : m === 'fuera' ? 'Fuera.' + (t > .5 ? ' Suelta antes.' : t < -.5 ? ' Suelta después.' : ' Otra vez.') : 'Se te ha pasado. Pulsa el golpe en cuanto pegue el rival.'); this.g = null; this.tb = P.t + 75;
  }
  dice(m, ok = false) { this.msg = m; this.ok = ok; }
  bien(m = 'Bien') { this.hechos++; const p = this.paso_; if (this.hechos >= p.veces) { this.dice('Hecho', true); this.acaba = this.P.t + 80; } else this.dice(m, true); this.tb = this.P.t + 60; }
  /* ---------- el entrenador bota una bola y la pega ---------- */
  lanza() {
    const P = this.P, R = this.R, L = this.tiros ??= R.golpes.filter(g => g.fh && !g.vol && !g.ret && !g.net && g.k === 'flat' && g.pas === 0 && g.hy > .7 && g.hy < 1.3), g = L.find(g => !g.pro && /GoodPos/.test(g.a.s)) || L[0], r = G.raizAn(g.a, 0); P.anima(R, 'golpe', g.a);
    R.sw = { g, k: 0, f0: 0, x: R.x, z: R.z, r0: r, ex: 0, ez: 0, dado: true, suelto: true, v: 0, by: 1 }; R.est = 'golpe'; P.bola = null; P.B = null; this.g = null; this.lz = { g, c: [R.x + g.rx - r[0] + g.hx, g.hy, R.z + g.rz - r[1] * R.zz + g.hz], T: Math.min(42, g.imp - 3) };
  }
  lanzando() {
    const P = this.P, R = this.R, { g, c, T } = this.lz, f = R.an.f, q = g.imp - f, s = R.s; if (R.est !== 'golpe') { this.lz = null; return; }
    if (q > 0) { if (q <= T) { const D = T / 60, t = (T - q) / 60, y0 = 1.05, vy = (c[1] - y0) / D + 4.905 * D; P.B = [(c[0] + .12 * (1 - t / D)) * s, y0 + vy * t - 4.905 * t * t, c[2] * s]; } return; }
    const red = this.J.x > -6, J = this.J, z = red ? lim(J.z - .7 * J.zz, -2.6, 2.6) : lim(J.z - J.zz, -2.6, 2.6), D = G.AJ.golpes[red ? 2 : 0], b = F.golpe(D, { de: c, a: [red ? 6.5 : 8.4, 0, z * s], efecto: 1, potencia: red ? .6 : .1, red: red ? 1.2 : 1.35, zurdo: !!R.d.z });
    P.bola = G.recorrido(b, s); P.B = P.bola.P[0]; Object.assign(P, { k: 0, vist: 0, turno: 0, golpeador: 1, peloteo: 2, juz: false, fase: 'juego', tf: P.t }); P.emite('golpe', { i: 1, def: D.n, cal: 1, m: 0, kmh: b.kmh, pot: .1, saque: false, x: P.B[0], y: P.B[1], z: P.B[2], k: 'flat' }); this.lz = null;
  }
  /* ---------- después de cada paso del motor ---------- */
  paso(s) { // s: dibujos de los botones, para los avisos
    if (this.fin) return; const P = this.P, J = this.J, p = this.paso_; this.s = s ?? (k => k);
    if (J.carga) this.c = { b: J.carga.b, r: J.carga.r, h: J.carga.h };
    for (const e of P.ev) {
      if (e.t === 'golpe' && e.i === 0) this.g = { ...this.c, m: e.m, vol: e.vol, sube: J.sube };
      else if (e.t === 'bote' && e.n === 0 && P.fase === 'juego' && P.golpeador === 0 && this.g && p.que !== 'punto' && !this.acaba) { P.fase = 'libre'; P.tf = P.t; const g = this.g; g.z = e.z; this.g = null; this.tb = P.t + 60; const v = p.vale(g, this, this.s); if (v === true) this.bien(Math.abs(g.m) <= .2 ? 'Perfecto' : 'Bien'); else this.dice(v, p.que === 'red' && g.sube); }
      else if (e.t === 'falta' && p.que === 'saque') this.dice('Fuera. Suelta en la franja amarilla.');
      else if (e.t === 'punto' && p.que === 'punto') { this.hechos = 1; this.acaba = P.t + 150; this.dice(e.g ? 'Punto para el rival' : 'Punto para ti', !e.g); }
    }
    if (P.fase === 'libre' && P.bola && P.k < P.bola.P.length - 1) P.B = P.bola.P[++P.k];
    if (this.acaba) { if (P.t >= this.acaba) this.empieza(this.n + 1); return; }
    if (this.lz) { this.lanzando(); return; }
    if (p.que === 'anda') { const [x, z] = p.marcas[this.hechos]; if (Math.hypot(J.x - x, J.z - z) < .85) this.bien(); }
    else if (p.que === 'fondo') { if (J.x < -11) this.bien(); }
    else if (p.que === 'saque') { if (P.fase === 'libre' && P.t > this.tb) { P.pts = [this.hechos % 2, 0]; P.saca = 0; P.prepara(true); } }
    else if (p.que !== 'punto' && P.fase === 'libre' && P.t > this.tb && this.R.est === 'libre' && J.est === 'libre' && !J.fijo) { if (p.que === 'bola' && J.x > -9.5) J.fijo = 'fondo'; else this.lanza(); }
  }
  marca() { const p = this.paso_; if (this.fin || this.acaba) return null; return p.marcas ? p.marcas[this.hechos] : p.marca ? p.marca(this) : null; }
  // qué hacer ahora mismo con el botón: 'pulsa', 'manten', 'suelta' o nada. Se adelanta lo que tarda una persona en reaccionar (0,2 s)
  guia() {
    const P = this.P, J = this.J, w = J.sw, M = G.AJ.momento; if (this.fin || !this.paso_.guia || this.acaba) return ''; if (J.est === 'saque') { if (w.dado || w.sol) return ''; return P.momento(M.saque[w.a.s] || M.saque.Default, w.imp - J.an.f - 12) > -.2 ? 'suelta' : 'manten'; } if (P.fase === 'saque') return J.est === 'saca' && P.t - P.tf > 25 ? 'pulsa' : '';
    if (P.fase !== 'juego' || P.turno !== 0 || w?.dado) return ''; if (!J.carga) return 'pulsa'; if (J.carga.m !== undefined) return ''; const k = w?.k ?? J.plan?.k; if (k === undefined) return 'manten'; return P.momento(w?.g.vol || J.plan?.g.vol ? M.volea : M.fondo, k - P.k - 12) > -.2 ? 'suelta' : 'manten';
  }
}
Object.assign(G, { Clase, PASOS_CLASE: PASOS }); if (typeof document === 'undefined') return;
/* ---------- en pantalla: panel con lo que toca hacer y círculo en el suelo. El momento de soltar lo dice la barra de golpe ---------- */
const $ = s => document.querySelector(s), GUIA = { pulsa: 'Pulsa', manten: 'Mantén' };
G.Escuela = {
  sim: a => G.Mandos.sim(a, G.Mandos.disp(0)),
  cuadro(c, E, pos) {
    const p = c.fin ? null : c.paso_, o = $('#clase'), html = !p ? '' : `<div><small>Paso ${c.n + 1} de ${PASOS.length}</small><h2 class="s-t">${p.n}</h2></div><p>${p.x(this.sim, c)}</p><div class="veces">${Array.from({ length: p.veces }, (_, i) => `<i class="${i < c.hechos ? 'si' : ''}"></i>`).join('')}${c.msg ? `<span class="${c.ok ? 'si' : 'no'}">${c.msg}</span>` : ''}</div>`;
    if (html !== this.h) { this.h = html; o.innerHTML = html; } o.hidden = !p; const g = $('#guia'), k = c.guia(), t = GUIA[k] ? GUIA[k] + ' ' + this.sim(p.que === 'bola' && c.n === 4 ? TIPOS[Math.min(3, c.hechos)][0] : 'A') : ''; if (t !== this.gt) { this.gt = t; g.innerHTML = t; } g.hidden = !t;
    if (!this.aro) { const G3 = new THREE.RingGeometry(.62, .85, 40); G3.rotateX(-Math.PI / 2); this.aro = new THREE.Mesh(G3, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 })); this.aro.position.y = .012; this.aro.renderOrder = -3; E.e.add(this.aro); }
    const m = c.marca(); this.aro.visible = !!m; if (m) { this.aro.position.x = m[1]; this.aro.position.z = m[0]; const q = m[0] > 0 ? 1.5 : 1 + Math.sin(performance.now() / 180) * .06; this.aro.scale.set(q, 1, q); }
  },
  quita() { $('#clase').hidden = $('#guia').hidden = true; this.h = this.gt = null; if (this.aro) this.aro.visible = false; },
};
})(typeof window !== 'undefined' ? window : globalThis);
