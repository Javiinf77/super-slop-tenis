/* Super Slop Tenis Spin — jugar online: salas de dos con código, con el método del Super Slop Street.
   Quien crea la sala ejecuta el partido y reparte 30 fotos por segundo; el invitado las dibuja y manda sus mandos. Los navegadores hablan entre ellos (WebRTC);
   el servidor público de PeerJS solo los presenta. El canal puede perder mensajes: el estado se repite entero y lo que pasa (golpes, puntos) se manda hasta que el otro dice que lo tiene.
   El invitado ve la pista girada: en su ordenador él es siempre el jugador 0. NO ES ORIGINAL. */
(function (G) {
'use strict';
const V = 1, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', BOT = ['A', 'B', 'X', 'Y', 'sube', 'baja'], FASE = ['saque', 'juego', 'punto', 'falta'], MOV = ['quieto', 'corre', 'golpe', 'saque', 'fin'];
const lim = (v, a, b) => v < a ? a : v > b ? b : v, num = (x, a, b) => Number.isFinite(x) ? lim(x, a, b) : 0, ent = (x, a, b) => Math.round(num(x, a, b));
// tablas de momento y animaciones, con un número para cada una (las dos copias del juego son iguales: lo comprueba ver())
const TAB = [G.AJ.momento.fondo, G.AJ.momento.volea, ...Object.values(G.AJ.momento.saque)], LIS = new Map(), lista = A => { let L = LIS.get(A); if (!L) { L = ['golpes', 'saques', 'quieto', 'fin', 'fallos', 'carreras'].flatMap(k => A[k]); L.n = new Map(L.map((a, i) => [a, i])); LIS.set(A, L); } return L; };

/* ---------- foto del partido en 81 bytes ---------- */
const Foto = {
  TAM: 81,
  a(P, g) {
    const D = new DataView(new ArrayBuffer(this.TAM)); let o = 0; const u8 = v => { D.setUint8(o, v); o += 1; }, u16 = v => { D.setUint16(o, v); o += 2; }, u32 = v => { D.setUint32(o, v); o += 4; }, f = v => { D.setFloat32(o, v); o += 4; };
    u8(g); u8(FASE.indexOf(P.fase)); u32(P.t); u8(P.saca); u8(P.B ? 1 : 0); for (let i = 0; i < 3; i++) f(P.B ? P.B[i] : 0);
    for (const j of P.J) { const n = j.an; f(j.x); f(j.z); f(n.f); f(n.m ?? -1); f(n.fu ?? -1); u16(lista(j.A).n.get(n.a) ?? 65535); u32(n.id); u8(Math.max(0, MOV.indexOf(n.c))); }
    const b = P.barra(1); u8(b ? 1 | (b.pulsa ? 2 : 0) | (b.sol ? 4 : 0) | (b.saque ? 8 : 0) | (b.q === null ? 16 : 0) | (b.r ? 32 : 0) : 0); u8(b ? TAB.indexOf(b.T) : 0); u8(Math.max(0, BOT.indexOf(P.J[1].carga?.b))); f(b?.q ?? 0); return D.buffer;
  },
  // lo mismo, ya girado para el invitado; null si no vale
  de(x, A) {
    if (x.byteLength !== this.TAM) return null; const D = new DataView(x); let o = 0; const u8 = () => D.getUint8(o++), u16 = () => (o += 2, D.getUint16(o - 2)), u32 = () => (o += 4, D.getUint32(o - 4)), f = () => (o += 4, num(D.getFloat32(o - 4), -1e6, 1e6));
    const r = { g: u8(), fase: FASE[u8()], t: u32(), saca: u8() ? 0 : 1 }, hay = u8(), B = [f(), f(), f()]; r.B = hay ? [-B[0], B[1], -B[2]] : null; r.J = [0, 1].map(i => { const q = { x: f(), z: f(), f: f(), m: f(), fu: f(), a: lista(A[1 - i])[u16()], id: u32(), c: MOV[u8()] }; if (q.m < 0) q.m = undefined; if (q.fu < 0) q.fu = undefined; return q; }).reverse();
    const k = u8(), T = TAB[u8()], b = BOT[u8()], q = f(); r.ba = k & 1 && T ? { pulsa: !!(k & 2), sol: !!(k & 4), saque: !!(k & 8), q: k & 16 ? null : q, r: k & 32 ? 1 : 0, T, b } : null; return r.fase && r.J.every(j => j.a && j.c) ? r : null;
  },
};

/* ---------- el partido visto por el invitado: mismas preguntas que Partido, pero lo que contesta viene de las fotos ---------- */
class Espejo extends G.Partido {
  constructor(o) { super(o); this.ev = []; this.F = []; this.Q = []; this.D = []; this.ult = 0; this.td = null; this.ba = null; this.antes = {}; this.desde = {}; this.solto = null; }
  recibe(f) { if (this.F.length && f.t <= this.F[this.F.length - 1].t) return; this.F.push(f); if (this.F.length > 90) this.F.shift(); this.D.push(f.t - performance.now() * .06); if (this.D.length > 90) this.D.shift(); const s = [...this.D].sort((a, b) => a - b); this.mejor = s[s.length - 1]; this.cola = lim(this.mejor - s[s.length * .05 | 0], 0, 14) + 2.2; } // cola: lo que se espera para que la irregularidad de la red no se note
  // lo que va pasando, en orden y sin huecos
  sucesos(L) { for (const e of L.slice(0, 24)) if (e && e.n === this.ult + 1 && Number.isFinite(e.T) && typeof e.t === 'string') { this.ult = e.n; this.Q.push(e); } }
  pon(m) { const D = (a, t = 99) => Array.isArray(a) ? [ent(a[1], 0, t), ent(a[0], 0, t)] : [0, 0]; this.pts = D(m.pts, 999); this.jue = D(m.jue); this.set = D(m.set); this.hist = (Array.isArray(m.hist) ? m.hist : []).slice(0, 5).map(s => D(s)); this.tb = !!m.tb; this.saca = m.saca ? 0 : 1; this.falta = m.falta ? 1 : 0; this.fin = m.fin === 0 || m.fin === 1 ? 1 - m.fin : null; if (Array.isArray(m.est)) this.est = [1, 0].map(i => Object.fromEntries(Object.keys(this.est[0]).map(k => [k, num(m.est[i]?.[k], 0, 1e5)]))); }
  suceso(e) { // girado: sus índices y sus posiciones
    if (e.M) this.pon(e.M); const r = { ...e }; if (e.t === 'suelta' && e.i === 1 && this.td - (this.avisado ?? -99) < 70) return; /* ya lo vio al soltar */ for (const k of ['i', 'g', 'fin', 'saca']) if (r[k] === 0 || r[k] === 1) r[k] = 1 - r[k]; for (const k of ['x', 'z']) if (k in r) r[k] = -num(r[k], -40, 40); if ('kmh' in r) r.kmh = num(r.kmh, 0, 400); if (e.pe) this.peloteo = ent(e.pe, 0, 999); if (e.t === 'punto') this.tf = this.t;
    if (this.td - e.T > 40 && /golpe|bote|red|suelta/.test(e.t)) return; this.ev.push(r); // de vuelta de otra pestaña no suena todo de golpe
  }
  paso(E) {
    const F = this.F, e = E?.[0] || {}; if (!F.length) return; const fin = F[F.length - 1], obj = performance.now() * .06 + this.mejor - this.cola;
    if (this.td === null || Math.abs(obj - this.td) > 25) this.td = obj; else this.td += 1 + lim((obj - this.td) * .05, -.2, .2); this.td = lim(this.td, F[0].t, fin.t); const t = this.td; this.t = Math.round(t); while (F.length > 2 && F[1].t <= t) F.shift();
    const a = F[0], b = F[1] && F[0].t <= t ? F[1] : a, u = b === a ? 0 : lim((t - a.t) / (b.t - a.t), 0, 1), c = u < .5 ? a : b, M = (x, y) => x + (y - x) * u; this.fase = c.fase; if (this.fin === null) this.saca = c.saca;
    this.J.forEach((j, i) => { const p = a.J[i], q = b.J[i], r = c.J[i], lejos = Math.hypot(p.x - q.x, p.z - q.z) > 1.5; j.x = lejos ? r.x : M(p.x, q.x); j.z = lejos ? r.z : M(p.z, q.z); let f = r.f, m = r.m; if (p.id === q.id) { if (q.f >= p.f) f = M(p.f, q.f); else if (p.a.L) { const L = p.a.n - 1; f = (p.f + u * (((q.f - p.f) % L + L) % L)) % L; } if (p.m !== undefined && q.m !== undefined) m = M(p.m, q.m); } j.an = { c: r.c, a: r.a, f, v: 1, id: r.id, m, fu: r.fu }; });
    this.B = a.B && b.B && Math.hypot(a.B[0] - b.B[0], a.B[1] - b.B[1], a.B[2] - b.B[2]) < 4 ? a.B.map((v, i) => M(v, b.B[i])) : c.B && [...c.B];
    while (this.Q.length && this.Q[0].T <= t) this.suceso(this.Q.shift()); this.barraDe(c.ba && { ...c.ba, q: c.ba.q === null ? null : c.ba.q - (t - c.t) }, e, t); Red.manda(e, t);
  }
  // su barra contesta en cuanto suelta, sin esperar al anfitrión, que juzga con este mismo instante
  barraDe(b, e, t) {
    const A = this.antes; for (const k of 'ABXY') if (e[k] && !A[k]) this.desde[k] = t;
    if (b && b.pulsa && !b.sol && b.q !== null && A[b.b] && !e[b.b]) { const toque = b.saque && t - this.desde[b.b] < 14; this.solto = this.avisado = t; this.ev.push({ t: 'suelta', i: 0, m: toque ? 0 : this.momento(b.T, b.q), r: b.r, saque: b.saque, toque }); }
    if (this.solto !== null) { if (!b || b.sol || t - this.solto > 60) this.solto = null; else b.sol = true; } this.antes = { A: e.A, B: e.B, X: e.X, Y: e.Y }; this.ba = b;
  }
  barra(i) { return i ? null : this.ba; }
}

/* ---------- salas ---------- */
const Red = G.Red = {
  rol: null, codigo: '', id: 0, P: [], R: null, ms: 0, con: new Set(), G: null, g: 0, q: 0, partido: false, alCambiar: null, alVolver: null, alFallo: null, carga: null, alIrse: null, retraso: 0, // retraso: solo para las pruebas, en ms por viaje
  limpia(s, n = 14, d = 'Jugador') { return [...String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim() || d; },
  ju(j, d) { const f = j && AJ.jugadores.find(x => x.id === j.id); return f ? { id: f.id, v: ent(j.v, 0, Math.max(0, (f.vest || 1) - 1)) } : d; },
  reglas(r, a) { const R = { ...a }; if ([1, 3, 5].includes(r?.sets)) R.sets = r.sets; if ([1, 2, 3, 4, 6].includes(r?.juegos)) R.juegos = r.juegos; if (AJ.estadios.some(e => e.id === r?.est)) R.est = r.est; return R; },
  INI: { sets: 1, juegos: 3, est: 'rome' },
  ver() { let h = 0; for (const c of JSON.stringify([AJ.jugadores.map(j => [j.id, j.at, j.cm]), AJ.estadios.map(e => e.id), AJ.momento])) h = h * 31 + c.charCodeAt() | 0; return V + ':' + h; }, // las dos copias tienen que ser iguales
  lee(s) { try { const d = typeof s === 'string' && s.length < 14000 && JSON.parse(s); return d && typeof d === 'object' ? d : null; } catch { return null; } },
  pon(c, s, tope = 6e4) { const ya = () => { try { if (c?.open && !(c.dataChannel?.bufferedAmount > tope)) c.send(typeof s === 'string' || s instanceof ArrayBuffer ? s : JSON.stringify(s)); } catch { /* cerrado */ } }; if (this.retraso) setTimeout(ya, this.retraso * (1 + Math.random() * .2)); else ya(); }, // si la red se atasca, mejor saltárselo que encolarlo

  // --- entrar y salir ---
  abre(id, ok) {
    const mal = 'No se puede conectar con el servidor de salas. Comprueba tu conexión a internet y vuelve a intentarlo.'; if (typeof Peer === 'undefined') return this.falla(mal); const p = this.peer = new Peer(id, { secure: true, debug: 0 }); let up = false;
    this.lim = setTimeout(() => this.falla(mal), 15000); p.on('open', () => { if (!up && this.peer === p) { up = true; clearTimeout(this.lim); ok(p); } });
    p.on('disconnected', () => setTimeout(() => { if (this.peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 2000));
    p.on('error', e => { if (this.peer !== p) return; if (e.type === 'unavailable-id') { clearTimeout(this.lim); p.destroy(); return this.nueva(); } if (e.type === 'peer-unavailable') return this.falla('No hay ninguna sala con ese código. Pide que te lo repitan o que no la hayan cerrado.'); if (!up || !this.rol) this.falla(mal); });
    clearInterval(this.pulso); this.pulso = setInterval(() => this.late(), 500);
  },
  crea(nombre, j, R) { this.sal(); this.nombre = this.limpia(nombre); this.j = this.ju(j, { id: 'Federer', v: 0 }); this.R = this.reglas(R, this.INI); this.nueva(); },
  nueva() {
    const cod = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % 32]).join('');
    this.abre('ssts1-' + cod, p => { this.codigo = cod; this.rol = 'anfitrion'; this.id = 0; this.sig = 1; this.P = [{ id: 0, n: this.nombre, j: this.j, ms: 0 }]; p.on('connection', c => this.llega(c)); this.sala(); });
  },
  entra(codigo, nombre, j) {
    this.sal(); this.nombre = this.limpia(nombre); this.j = this.ju(j, { id: 'Nadal', v: 0 }); const cod = String(codigo ?? '').trim().toUpperCase(); if (!/^[A-HJ-NP-Z2-9]{5}$/.test(cod)) return this.falla('Ese código no es válido: son cinco letras o números.');
    this.abre(undefined, p => {
      const c = this.c = p.connect('ssts1-' + cod, { reliable: false, serialization: 'raw' }); this.codigo = cod; this.oido = performance.now();
      this.lim = setTimeout(() => this.falla('La sala existe, pero no se ha podido llegar a ella. Suele pasar con redes de empresa o datos móviles: probad con otra red.'), 15000);
      c.on('open', () => this.late()); c.on('data', d => this.peer === p && this.delAnfitrion(d)); c.on('close', () => this.peer === p && this.falla('Quien creó la sala la ha cerrado.'));
    });
  },
  sal() {
    if (this.rol === 'anfitrion') for (const g of this.con) this.pon(g.c, { t: 'fin' }); else if (this.c) this.pon(this.c, { t: 'adios' });
    const p = this.peer; clearInterval(this.pulso); clearTimeout(this.lim); if (p) setTimeout(() => p.destroy(), 300 + this.retraso * 2);
    Object.assign(this, { peer: null, c: null, rol: null, codigo: '', id: 0, P: [], con: new Set(), g: 0, q: 0, ms: 0, partido: false, G: null });
  },
  falla(m) { this.sal(); this.alFallo?.(m); },

  // --- los dos ---
  yo() { return this.P.find(p => p.id === this.id); }, rival() { return this.P.find(p => p.id !== this.id); },
  elige(j) { const p = this.yo(); this.j = this.ju(j, this.j); if (!p) return; p.j = this.j; if (this.rol === 'anfitrion') this.sala(); else this.late(); },
  late() { // dos veces por segundo, y en cuanto cambia algo
    const now = performance.now(), L = this.G?.va ? 12000 : 30000;
    if (this.rol === 'anfitrion') { for (const g of [...this.con]) if (now - g.t > L) this.fuera(g); else if (g.ok) this.pon(g.c, this.estado(g)); return this.listos(); }
    if (!this.c) return; if (!this.rol) return this.pon(this.c, { t: 'hola', v: this.ver(), n: this.nombre, j: this.j }); if (now - this.oido > L) return this.falla('Se ha perdido la conexión con la sala.');
    this.pon(this.c, { t: 'p', x: now, ms: Math.round(this.ms), j: this.j, ya: this.G?.listo ? this.G.g : 0, e: this.G?.P?.ult || 0 });
  },
  async lanza(g, o, rol, rid) { // carga el partido; si mientras tanto se sale, this.G cambia y esto se descarta
    const X = this.G = { g, o, rid, listo: false, va: false, n: 0, F: [], E: [], ne: 0, ac: 0, M: [], um: {}, sin: 0 }, inv = rol === 'invitado', gira = L => inv ? [L[1], L[0]] : L;
    const P = await this.carga({ j: gira(o.j), cpu: [null, inv ? 'Normal' : null], sets: o.sets, juegos: o.juegos, est: o.est, saca: inv ? 1 - o.saca : o.saca, red: rol }); if (this.G !== X) return; if (!P) return this.falla('No se ha podido cargar el partido.');
    X.P = P; X.listo = true; if (inv) this.late(); else { if (!this.P.some(p => p.id === rid)) this.sustituye(); this.listos(); }
  },
  get va() { return !!this.G?.va; },

  // --- anfitrión ---
  llega(c) { const g = { c, ok: false, id: -1, t: performance.now(), ya: 0 }; this.con.add(g); c.on('data', d => this.con.has(g) && this.delInvitado(g, this.lee(d))); c.on('close', () => this.fuera(g)); c.on('error', () => this.fuera(g)); },
  estado(g) { const X = this.G, en = X && X.rid === g.id; return { t: 's', q: this.q, me: g.id, P: this.P, R: this.R, g: X ? X.g : 0, va: !!X?.va, o: en ? X.o : null }; },
  sala() { if (this.rol !== 'anfitrion') return; this.q++; this.partido = !!this.G; for (const g of this.con) if (g.ok) this.pon(g.c, this.estado(g)); this.alCambiar?.(); },
  delInvitado(g, d) {
    if (!d) return; g.t = performance.now(); const p = g.ok && this.P.find(p => p.id === g.id);
    if (d.t === 'hola' && !g.ok) { const no = d.v !== this.ver() ? 'v' : this.P.length >= 2 ? 'llena' : ''; if (no) { this.pon(g.c, { t: 'no', c: no }); setTimeout(() => this.fuera(g), 800); return; } g.ok = true; g.id = this.sig++; this.P.push({ id: g.id, n: this.limpia(d.n), j: this.ju(d.j, { id: 'Nadal', v: 0 }), ms: 0 }); return this.sala(); }
    if (!p) return; const X = this.G, suyo = X?.rid === g.id; if (suyo && Number.isInteger(d.e) && d.e > X.ac && d.e <= X.ne) { X.ac = d.e; X.E = X.E.filter(e => e.n > d.e); }
    if (d.t === 'm') return suyo && this.mandos(X, d); if (d.t === 'adios') return this.fuera(g); if (d.t !== 'p') return;
    this.pon(g.c, { t: 'p', x: d.x }); if (suyo && d.ya === X.g && g.ya !== d.ya) { g.ya = d.ya; this.listos(); }
    const ms = ent(d.ms, 0, 999), j = this.ju(d.j, p.j), otro = j.id !== p.j.id || j.v !== p.j.v; if (otro || !X && Math.abs(ms - p.ms) > 15) { p.j = j; p.ms = ms; this.sala(); }
  },
  mandos(X, d) { // llegan los ocho últimos: solo valen los nuevos, en orden
    if (!X.va || d.g !== X.g || !Number.isInteger(d.n) || !Array.isArray(d.f)) return; const f = d.f.slice(-8), ult = X.nm ?? d.n - 1;
    f.forEach((a, i) => { const n = d.n - f.length + 1 + i; if (n <= ult || !Array.isArray(a)) return; const m = { x: num(a[0], -1, 1), y: num(a[1], -1, 1), r: ent(a[3], 0, 2), v: num(a[4], 0, 4e9), k: a[2] & 63 }, l = Math.hypot(m.x, m.y); if (l > 1) { m.x /= l; m.y /= l; } BOT.forEach((b, q) => { if (m.k >> q & 1) m[b] = true; }); m.salta = !!(m.k & 15); X.M.push(m); X.nm = n; }); if (X.M.length > 60) X.M.splice(0, X.M.length - 60);
    if (document.hidden) G.Juego.avanza(performance.now()); // con la pestaña tapada el navegador no dibuja: el partido sigue al ritmo del invitado
  },
  mando(P) { // lo que hace el invitado en este paso; d: cuadros que iba por detrás cuando lo hizo
    const X = this.G, M = X?.M; if (!M) return {}; if (!M.length) { if (++X.sin > 30) X.um = {}; else if (X.um.v) X.um = { ...X.um, d: lim(P.t + 1 - X.um.v, 0, 30) }; return X.um; } X.sin = 0; let m = M.shift(); while (M.length > 2 && M[0].k === m.k) m = M.shift(); m.d = lim(P.t + 1 - m.v, 0, 30); return X.um = m; // +1: paso() adelanta el reloj antes de mirar los mandos
  },
  tras(P) { // después de cada paso del anfitrión
    const X = this.G; if (!X?.va || X.P !== P) return; const g = [...this.con].find(c => c.id === X.rid); if (!g) return;
    for (const e of P.ev) { const s = { ...e, n: ++X.ne, T: P.t }; if (e.t === 'golpe') s.pe = P.peloteo; if (/punto|prepara|falta|let/.test(e.t)) s.M = { pts: P.pts, jue: P.jue, set: P.set, hist: P.hist, tb: P.tb, saca: P.saca, falta: P.falta, fin: P.fin, est: P.fin === null ? undefined : P.est }; X.E.push(JSON.parse(JSON.stringify(s, (k, v) => typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v))); } if (X.E.length > 2000) X.E.length = 2000;
    if (P.t % 2) return; this.pon(g.c, Foto.a(P, X.g), 2500); if (X.E.length) this.pon(g.c, { t: 'e', g: X.g, L: X.E.slice(0, 16) }, 2e4);
  },
  sustituye() { const P = this.G?.P; if (P && P.fin === null && !P.cpu[1]) { P.maquina(1, 'Normal'); this.alIrse?.(); } },
  fuera(g) { // se ha ido o no se sabe de él: en el partido sigue la máquina
    if (!this.con.delete(g)) return; try { g.c.close(); } catch { /* ya cerrado */ } if (!g.ok) return; const p = this.P.find(p => p.id === g.id); this.P = this.P.filter(p => p.id !== g.id); if (this.G?.rid === g.id) { this.ido = p?.n; if (this.G.listo) this.sustituye(); } this.sala(); this.listos();
  },
  cambia(r) { if (this.rol !== 'anfitrion') return; const R = this.reglas(r, this.R); if (JSON.stringify(R) === JSON.stringify(this.R)) return; this.R = R; this.sala(); },
  empieza() { // también la revancha, con el partido anterior terminado
    const r = this.rival(); if (this.rol !== 'anfitrion' || !r || this.G && this.G.P?.fin == null) return; const a = this.yo().j, b = { ...r.j }, f = AJ.jugadores.find(x => x.id === a.id); if (a.id === b.id && a.v === b.v && f.vest > 1) b.v = (a.v + 1) % f.vest;
    const o = { ...this.R, j: [{ ...a }, b], saca: Math.random() < .5 ? 0 : 1 }; this.g = this.g % 255 + 1; this.lanza(this.g, o, 'anfitrion', r.id); this.sala();
  },
  listos() { const X = this.G; if (this.rol !== 'anfitrion' || !X?.listo || X.va || [...this.con].some(c => c.id === X.rid && c.ya !== X.g)) return; X.va = true; this.sala(); },
  ala() { if (this.rol !== 'anfitrion' || !this.G) return; this.G = null; this.sala(); this.alVolver?.(); },

  // --- invitado ---
  manda(e, t) { const X = this.G; if (!X?.va) return; const r = v => Math.round(v * 100) / 100; X.F.push([r(e.x || 0), r(e.y || 0), BOT.reduce((s, b, i) => s | !!e[b] << i, 0), e.r || 0, r(t)]); if (X.F.length > 8) X.F.shift(); if (X.n++ % 2) this.pon(this.c, { t: 'm', g: X.g, n: X.n, f: X.F, e: X.P.ult }, 6000); },
  delAnfitrion(s) {
    this.oido = performance.now(); const X = this.G; if (s instanceof ArrayBuffer) { const f = X?.listo && Foto.de(s, X.P.J.map(j => j.A)); if (f && f.g === X.g) { X.va = true; X.P.recibe(f); } return; }
    const d = this.lee(s); if (!d) return; if (d.t === 'p') { const t = this.oido - d.x; if (t >= 0) this.ms = this.ms ? this.ms * .7 + t * .3 : t; return; } if (d.t === 'e') { if (X?.listo && d.g === X.g && Array.isArray(d.L)) X.P.sucesos(d.L); return; }
    if (d.t === 'fin') return this.falla('Quien creó la sala la ha cerrado.'); if (d.t === 'no') return this.falla(d.c === 'llena' ? 'La sala ya está llena: caben dos.' : 'Vuestras copias del juego no son iguales. Tenéis que tener los dos la misma versión.');
    if (d.t !== 's' || !Array.isArray(d.P) || d.q < this.q || d.q === this.q && this.rol) return; clearTimeout(this.lim); this.q = d.q; this.rol = 'invitado'; this.id = ent(d.me, 0, 1e6); this.partido = !!d.g;
    this.P = d.P.slice(0, 2).map(p => ({ id: ent(p?.id, 0, 1e6), n: this.limpia(p?.n), j: this.ju(p?.j, { id: 'Federer', v: 0 }), ms: ent(p?.ms, 0, 999) })); const yo = this.yo(); if (yo) yo.j = this.j; this.R = this.reglas(d.R, this.INI); this.alCambiar?.(); if (!this.rol) return;
    if (!d.o) { if (X) { this.G = null; this.alVolver?.(); } return; }
    if (X?.g !== d.g) { const a = this.ju(d.o.j?.[0]), b = this.ju(d.o.j?.[1]); if (a && b) this.lanza(d.g, { ...this.reglas(d.o, this.R), j: [a, b], saca: d.o.saca ? 1 : 0 }, 'invitado'); } else if (d.va && X.listo) X.va = true;
  },
};
Object.assign(G, { Espejo, Foto }); addEventListener('pagehide', () => { if (Red.peer) Red.sal(); });
})(window);
