/* Super Slop Tenis Spin — partido en pantalla: une motor, escena, sonido y marcador. */
(function (G) {
'use strict';
const $ = s => document.querySelector(s), DT = 1 / 60, corto = d => d.c || d.n.split(' ').pop(), fic = id => AJ.jugadores.find(j => j.id === id);
const MOT = { ace: 'Ace', doble: 'Doble falta', ganador: 'Ganador', fuera: 'Fuera', red: 'A la red' }, BOLA = { break: 'Bola de break', set: 'Bola de set', partido: 'Bola de partido' };
const Juego = G.Juego = {
  op: Object.assign({ camara: 'tele', calidad: 1, vol: 1, pub: 1, gente: 1, barra: 1 }, JSON.parse(localStorage.getItem('sst') || '{}')), P: null, pausa: false, acu: 0, demo: true, tk: 0,
  guarda() { localStorage.setItem('sst', JSON.stringify(this.op)); },
  aplica() { const o = this.op; if (this.E) { this.E.modo = o.camara; this.tam(); this.E.es?.calidad(o.gente); } Sonido.vol = o.vol; Sonido.pub = o.pub; Sonido.ajusta(); this.guarda(); },
  tam() { this.E.tam(innerWidth, innerHeight, this.op.calidad); },
  // cfg: {j:[{id,v}], cpu:[..], sets, juegos, est, demo}
  async empieza(cfg, dice) { // red: 'anfitrion' o 'invitado'
    const tk = ++this.tk, F = cfg.j.map(j => fic(j.id)), e = AJ.estadios.find(x => x.id === cfg.est), E = this.E, ids = cfg.j.map(j => j.id + j.v); this.carga = true; if (!cfg.demo) this.templa(); dice?.('Animaciones'); for (const f of F) await Carga.anim(f.sx); if (tk !== this.tk) return false;
    if (this.cfg?.red !== cfg.red || cfg.red) this.P = null; /* el de antes no sigue por detrás */ if (E.es?.e.id !== e.id) { dice?.(e.n); await Carga.mapa(e.id); if (tk !== this.tk) return false; this.P = null; await E.estadio(e); Carga.suelta('m', e.id); this.ids = null; if (tk !== this.tk) return false; }
    for (let i = 0; i < 2; i++) if (this.ids?.[i] !== ids[i]) { dice?.(F[i].n); const J = await Carga.jugador(ids[i]); if (tk !== this.tk) return false; this.P = null; await E.jugador(i, F[i], J); if (tk !== this.tk) return false; (this.ids ??= [])[i] = ids[i]; } for (const id of ids) Carga.suelta('j', id); if (!cfg.demo) Sonido.J = F; if (!cfg.demo && Sonido.c) { dice?.('Sonido'); await Promise.race([Promise.all([Sonido.banco('golpes'), Sonido.banco(e.son), Sonido.voces(F)]), new Promise(r => setTimeout(r, 9000))]); if (tk !== this.tk) return false; } /* preparar el sonido da tirones: antes de empezar */
    this.cfg = cfg; this.demo = !!cfg.demo; this.nombres = cfg.nombres || F.map(corto); this.P = new (cfg.red === 'invitado' ? G.Espejo : Partido)({ j: cfg.j.map(j => j.id), cpu: cfg.cpu, sets: cfg.sets || 1, juegos: cfg.juegos || 6, saca: cfg.saca ?? null, sup: e.sup }); this.clase = cfg.clase ? new G.Clase(this.P) : null; G.Escuela.quita(); $('#hud').classList.toggle('leccion', !!this.clase); this.pausa = false; this.acu = 0; this.ya = true; this.finT = 0; this.ant = null; this.aplica(); Sonido.ambiente(this.demo ? null : e.son); $('#hud').hidden = this.demo; this.marca(); this.carga = false; await this.E.r.compileAsync?.(E.e, E.c); this.t0 = performance.now(); return true;
  },
  // la primera vez que sale la barra, la gráfica tarda en preparar su dibujo y da un tirón: se dibuja una vez, casi invisible, mientras carga
  templa() { if (this.hecha) return; this.hecha = true; const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;opacity:.01;pointer-events:none;z-index:9'; document.body.append(d); ['', 'va', 'va dentro', 'si', 'casi', 'no'].forEach((c, k) => { const b = new G.Barra(0); b.d.hidden = false; b.pinta(.5); b.b.style.cssText = b.p.style.cssText = 'left:60%;width:20%'; b.d.className = 'barra ' + c; b.d.style.cssText = `left:50%;top:${10 + k * 12}%`; d.append(b.d); }); setTimeout(() => d.remove(), 2500); },
  foto() { const P = this.P; return { x: P.J.map(j => [j.x, j.z, j.an.f, j.an.id]), B: P.B && [...P.B] }; },
  // los pasos que tocan; false si el partido ha cambiado
  pasos(dt) { const P = this.P; if (!this.cfg.red && Slop.partido) return true; /* tapado por la pantalla de carga */ if (this.cfg.red && !(Red.va && Red.G.P === P)) { if (this.cfg.red && Red.G) this.rot('Esperando a ' + (Red.rival()?.n || 'tu rival')); this.esp = true; return true; } if (this.esp) { this.esp = false; this.rot(''); } this.acu += dt; let n = 0; while (this.acu >= DT && n++ < 5) { this.acu -= DT; this.ant = this.foto(); P.paso(this.entrada(P)); if (this.cfg.red === 'anfitrion') Red.tras(P); this.clase?.paso(G.Escuela.sim); this.eventos(); if (this.P !== P) return false; } if (n >= 5) this.acu = 0; return true; },
  avanza(t) { if (!this.P || this.carga) return; const dt = Math.min(.1, (t - (this.t0 ?? t)) / 1000); this.t0 = t; this.pasos(dt); }, // sin dibujar
  mia(i) { return this.cfg.red ? i === 0 : !this.P.cpu[i]; }, // la lleva alguien de este ordenador
  cuadro(t) {
    const dt = Math.min(.1, (t - (this.t0 ?? t)) / 1000), P = this.P, E = this.E; this.t0 = t; if (!P || !E.es || this.carga) return; const viva = !this.pausa; if (viva && !this.pasos(dt)) return;
    const a = this.ant || this.foto(), u = Math.min(1, this.acu / DT), M = (x, y) => x + (y - x) * u, pos = []; P.J.forEach((j, i) => { const q = a.x[i], salto = Math.hypot(j.x - q[0], j.z - q[1]) > .6, x = salto ? j.x : M(q[0], j.x), z = salto ? j.z : M(q[1], j.z); pos.push([x * j.s, z * j.s]); const c = E.jug[i]; c.pose(q[3] === j.an.id && j.an.f >= q[2] ? { ...j.an, f: M(q[2], j.an.f) } : j.an, viva ? dt : 0); c.pon(x * j.s, z * j.s, j.s); });
    let B = P.B; if (B && a.B && Math.abs(B[1] - a.B[1]) < 1.2 && Math.hypot(B[0] - a.B[0], B[2] - a.B[2]) < 1.5) B = B.map((v, i) => M(a.B[i], v)); if (!P.B && P.fase === 'saque') { E.jug[P.saca].grupo.updateMatrixWorld(true); B = E.jug[P.saca].mano(); } E.ponBola(B, viva ? dt : 0); if (viva) E.es.paso(dt);
    if (this.toma) this.toma(E, t); else E.camara(pos[0], pos[1], dt, this.ya); this.ya = false; E.pinta(); this.barras(pos, dt, 1 - u); if (this.clase) { G.Escuela.cuadro(this.clase, E, pos); if (this.clase.fin) { this.clase = null; G.Escuela.quita(); G.Menu.claseHecha(); } }
  },
  entrada(P) { if (this.cfg.red) { let e = G.Menu.pant ? { x: 0, y: 0, r: 0 } : Mandos.lee(0, true); if (G.Menu.pant) this.traga = true; else if (this.traga) { if (e.salta) e.A = e.B = e.X = e.Y = e.salta = false; else this.traga = false; } return this.ent = [e, null], [e, this.cfg.red === 'anfitrion' ? Red.mando(P) : null]; } const c = this.cfg.cpu, solo = c.filter(x => !x).length === 1, r = [null, null]; let k = 0; for (let i = 0; i < 2; i++) if (!c[i]) { const e = Mandos.lee(solo ? 0 : k++, solo); if (i === 1) { e.x = -e.x; e.y = -e.y; } if (this.traga) { if (e.salta) { e.A = e.B = e.X = e.Y = false; } else this.traga = false; } r[i] = e; } this.ent = r; return r; },
  eventos() {
    const P = this.P, E = this.E, S = Sonido; for (const e of P.ev.splice(0)) switch (e.t) {
      case 'golpe': if (!this.demo) { S.golpe(e); S.grito(e, P.J[e.i].d); if (e.saque) { this.kmh = Math.round(e.kmh); this.rot(this.kmh + ' km/h', 1300, 'vel'); } const h = this.ent?.[e.i]; if (h) { this.suelta(e); Mandos.vibra(h, e.cal < 2 ? .5 : .25, 70); } if (P.peloteo === 9 || P.peloteo === 16) S.gente('animo', .35); } break;
      case 'suelta': if (this.mia(e.i) && !this.demo) this.suelta(e); break;
      case 'red': if (!e.pasa) { E.es.golpeRed(e.z, e.cinta ? .05 : .16); if (!this.demo) { S.toca('golpes', 'flat0', { v: .35, r: .5 }); if (!e.cinta) S.gente('oh1', .5); } } break;
      case 'bote': E.marca(e.x, e.z, .03); if (!this.demo) S.bote(e.x, e.z, e.n ? .3 : .8); break;
      case 'falta': this.rot('Falta'); break; case 'let': this.rot('Let'); break;
      case 'prepara': { this.marca(); const b = P.bola_de(); S.tension(b ? 1 : 0); if (b && !P.falta) this.rot(BOLA[b[0]], 1900); else if (!P.falta) this.rot(''); break; }
      case 'punto': this.punto(e); break;
    }
    if (P.fin !== null && P.t - P.tf > 260 && !this.finT) { this.finT = 1; if (this.demo) this.empieza({ ...this.cfg, saca: null }); else G.Menu.fin(P); }
  },
  punto(e) {
    const P = this.P, S = Sonido; this.marca(); if (this.demo) return; const larga = e.peloteo > 10 ? 2 : e.peloteo > 5 ? 1 : 0, k = Math.min(4, 1 + larga + (e.motivo === 'ganador' || e.motivo === 'ace' ? 1 : 0)); this.E.es.aplaude(e.fin !== null ? 1.4 : .35 + k * .22);
    if (e.fin !== null) S.gente('final', 1); else { S.gente('punto' + k, .85); if (e.motivo === 'fuera' || e.motivo === 'doble') S.gente('pena' + (1 + (Math.random() * 3 | 0)), .5); else if (k > 2) S.gente(Math.random() < .5 ? 'grito' : 'silbido', .5); }
    const n = this.nombres[e.g]; this.rot(e.fin !== null ? 'Partido para ' + n : e.set ? 'Set para ' + n : e.juego ? 'Juego para ' + n : MOT[e.motivo], 2300, '', e.g);
  },
  /* ---------- marcador y barra de golpe ---------- */
  marca() {
    const P = this.P; if (!P) return; const [p, q] = P.marcador(), f = i => [this.nombres[i], ...P.hist.map(s => s[i]), ...(P.fin === null ? [P.jue[i]] : [])]; this.E.es?.rotula([[...f(0), P.fin === null ? p : ''], [...f(1), P.fin === null ? q : '']]); if (this.demo) return;
    const html = [0, 1].map(i => { const h = f(i), g = P.fin ?? -1; return `<div class="fila f${i}"><i class="${P.saca === i && P.fin === null ? 'saca' : ''}"></i><b>${h[0]}</b>${h.slice(1).map((s, k) => `<span class="${k < P.hist.length ? P.hist[k][i] > P.hist[k][1 - i] ? 'gana' : 'pierde' : ''}">${s}</span>`).join('')}<em>${P.fin === null ? [p, q][i] : g === i ? '✓' : ''}</em></div>`; }).join(''); if (html !== this.hm) { this.hm = html; $('#marcador').innerHTML = html; }
  },
  rot(t, ms = 1500, c = '', g) { if (this.demo) return; const r = $('#rotulo'); clearTimeout(this.rt); r.textContent = t; r.className = (c || 'grande') + (g === undefined ? '' : ' g' + g); r.hidden = !t; if (t) this.rt = setTimeout(() => { r.hidden = true; }, ms); },
  rb: 0, // reloj de la barra, en ms: se para con la pausa
  ve() { return this.clase || this.op.barra; },
  lejos(p) { const c = this.E.c.position; return Math.hypot(c.x - p[1], c.z - p[0]); },
  suelta(e) { // se ha soltado el botón (o la bola ha llegado sin soltarlo)
    const b = this.B?.[e.i]; if (!b || !this.ve()) return; const k = b.suelta(e, this.rb); if (!k) return; this.racha = k === 'si' ? (this.racha || 0) + 1 : 0; Sonido.clava(k, this.racha); if (k === 'si') Mandos.vibra(this.ent?.[e.i], .8, 45);
  },
  barras(pos, dt, resto) {
    if (this.pausa) return; this.rb += dt * 1000; const P = this.P, H = innerHeight, W = innerWidth; this.B ??= [0, 1].map(i => { const b = new G.Barra(i); $('#hud').append(b.d); return b; });
    this.B.forEach((b, i) => {
      if (!this.mia(i) || this.demo || !this.ve()) { if (!b.d.hidden) b.nada(); return; } b.cuadro(P.barra(i), this.rb, dt, resto); b.d.classList.toggle('lejos', this.op.barra !== 2 && pos[i][0] * pos[1 - i][0] < 0 && this.lejos(pos[i]) > this.lejos(pos[1 - i])); if (b.d.hidden) { b.y = null; return; }
      const s = b.d.style, abajo = this.op.barra === 2; if (abajo) { b.y = null; s.left = P.cpu[1 - i] || this.cfg.red ? '50%' : i ? '72%' : '28%'; s.top = ''; s.bottom = this.clase ? H - $('#clase').offsetTop + H * .03 + 'px' : '7%'; return; }
      const v = this.E.jug[i].cima().project(this.E.c), h = b.d.offsetHeight, w = b.d.offsetWidth / 2, x = (v.x + 1) / 2 * W, X = Math.max(w + 12, Math.min(W - w - 12, x)), q = b.y == null ? 1 : 1 - Math.exp(-dt * 12); let Y = Math.max(H * .02, (1 - v.y) / 2 * H - H * .025 - h); // encima de la cabeza
      for (const o of [$('#marcador'), $('#rotulo')]) { const r = o.getBoundingClientRect(); if (r.width && X + w > r.left - 8 && X - w < r.right + 8 && Y < r.bottom + H * .012) Y = r.bottom + H * .012; } // sin tapar el marcador ni el rótulo
      b.X = b.y == null ? X : b.X + (X - b.X) * q; b.y = b.y == null ? Y : b.y + (Y - b.y) * q; s.bottom = ''; s.left = b.X + 'px'; s.top = b.y + 'px';
    });
  },
};
})(window);
