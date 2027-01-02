/* Super Slop Tenis Spin — sonido: bancos originales de golpes y de público (cada estadio, el suyo). Gritos: voces originales, y cuándo grita cada uno, de su ficha (GruntFrequency y GruntVoiceType).
   APROXIMADO: cuándo suena cada golpe y el público, el bote (no tiene banco propio) y el volumen de los gritos. NUESTRO: con golpe arriesgado gritan todos, y la voz de los personajes de otros juegos. */
(function (G) {
'use strict';
const S = G.Sonido = {
  vol: 1, pub: 1, bufs: {},
  abre() { if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; } const A = G.AudioContext || G.webkitAudioContext; if (!A) return; const c = this.c = new A(); this.m = c.createGain(); this.m.connect(c.destination); this.g = c.createGain(); this.g.connect(this.m); this.u = c.createGain(); this.u.connect(this.m); this.ajusta(); this.banco('golpes'); this.voces(this.J || []); if (this.pide) this.ambiente(this.pide); },
  ajusta() { if (this.m) { this.m.gain.value = this.vol; this.u.gain.value = this.pub; } },
  async banco(b) { if (!this.c) return null; return this.bufs[b] ??= (async () => { await Carga.s('datos/sonidos/' + b + '.js'); const o = {}; for (const k in TSON[b]) o[k] = await Promise.all(TSON[b][k].map(x => this.c.decodeAudioData(crudo(x, Uint8Array).buffer).catch(() => null))); delete TSON[b]; return this.bufs['=' + b] = o; })().catch(() => null); },
  toca(b, k, { v = 1, r = 1, p = 0, lazo = false, sal } = {}) { const L = this.bufs['=' + b]?.[k]?.filter(Boolean); if (!this.c || !L?.length) return null; const s = this.c.createBufferSource(), g = this.c.createGain(), q = this.c.createStereoPanner?.(); s.buffer = L[Math.random() * L.length | 0]; s.playbackRate.value = r; s.loop = lazo; g.gain.value = v; s.connect(g); if (q) { q.pan.value = Math.max(-1, Math.min(1, p)); g.connect(q); q.connect(sal || this.g); } else g.connect(sal || this.g); s.start(); return { s, g }; },
  // público de un estadio (null = silencio)
  async ambiente(b) { this.pide = b; if (!this.c) return; await this.banco(b || 'golpes'); if (this.pide !== b) return; const t = this.c.currentTime; for (const l of [this.lz, this.tz]) if (l) { l.g.gain.setTargetAtTime(0, t, .4); l.s.stop(t + 2); } this.lz = this.tz = null; this.b = b; if (!b) return; this.lz = this.toca(b, 'fondo', { v: .5, lazo: true, sal: this.u }); this.tz = this.toca(b, 'tension', { v: 0, lazo: true, sal: this.u }); },
  tension(k) { if (this.tz) this.tz.g.gain.setTargetAtTime(k * .55, this.c.currentTime, 1.2); },
  gente(k, v = 1) { if (this.b) return this.toca(this.b, k, { v, sal: this.u, p: Math.random() * .6 - .3 }); },
  golpe(e) { const n = /Drop/.test(e.def) ? 'drop' : (/Slice/.test(e.def) ? 'slice' : /TopSpin|Spin/.test(e.def) ? 'top' : 'flat') + Math.max(0, Math.min(4, Math.round((e.kmh - 75) / 22))); this.toca('golpes', n, { v: (e.i ? .62 : 1) * (e.cal > 2 ? .75 : 1), p: e.z / 9 }); },
  // al soltar el golpe (sonido nuestro): clavado, campanada que sube con la racha; bien, un toque; mal, un golpe sordo
  clava(k, n = 1) { const c = this.c; if (!c) return; const t = c.currentTime, nota = (f, v, d, tipo = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.m); o.start(t); o.stop(t + d + .02); }; if (k === 'si') { const f = 880 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, n - 1)] / 12); nota(f, .16, .42); nota(f * 2, .07, .3); nota(f * 3, .03, .16); } else if (k === 'casi') nota(620, .07, .12); else nota(150, .1, .12, 'triangle'); },
  voz(d) { return G.GRITOS?.[d.id] || ['PowerfulShot', ([...d.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0) % 3]; },
  voces(J) { this.J = J; return Promise.all(J.map(d => this.banco('grito_' + d.sx + this.voz(d)[1]))); },
  // como en el original: el saque, con Service o Always; el liftado o plano potente, con PowerfulShot o Always; el normal, solo con Always; y el que llega forzado, siempre
  grito(e, d) { const [f, v] = this.voz(d), b = 'grito_' + d.sx + v, o = { v: (e.i ? .6 : .9) * (e.r ? 1 : .75), p: e.z / 9, r: .98 + Math.random() * .04 }, t = /^(Flat|TopSpin|Smash)/.test(e.def); if (e.r || (e.saque ? /Service|Always/ : !t ? /$^/ : e.f ? /Powerful|Always/ : /Always/).test(f)) return this.toca(b, 'tiro', o); if (e.esf) return this.toca(b, 'esfuerzo', o) || this.toca(b, 'tiro', o); },
  bote(x, z, v) { this.toca('golpes', 'flat0', { v: Math.min(.3, .09 + v * .2) * (x > 0 ? .7 : 1), r: .62, p: z / 9 }); },
};
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => S.abre());
})(window);
