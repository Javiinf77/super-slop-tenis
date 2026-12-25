'use strict';
// ===== AUDIO: efectos sintetizados con WebAudio y música de la carpeta musica =====
const Snd = {
  ctx: null, vol: { mus: .5, sfx: .8 }, song: null,
  init() {
    if (this.ctx) return this.ctx.resume(); const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = A.createDynamicsCompressor(); this.out.connect(A.destination); this.sfx = A.createGain(); const lp = this.lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.connect(this.out); this.sfx.connect(lp);
    const n = this.noiseB = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // murmullo continuo del público
    const c = A.createBufferSource(), f = A.createBiquadFilter(); c.buffer = n; c.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .5; this.crowdG = A.createGain(); this.crowdG.gain.value = 0; c.connect(f).connect(this.crowdG).connect(this.sfx); c.start();
    for (const k in SONIDOS) A.decodeAudioData(Uint8Array.from(atob(SONIDOS[k]), c => c.charCodeAt(0)).buffer, b => { this.buf[k] = b; }, () => {});
    this.setVol(); if (this.want) this.play(this.want);
  },
  buf: {}, // los efectos que ha puesto el usuario (models/convertir_sonidos.js)
  sample(k, v = .5) { const b = this.buf[k]; if (!b) return false; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(this.sfx); s.start(); return true; },
  setVol() { if (this.el) this.el.volume = this.vol.mus; if (this.ctx) this.sfx.gain.value = this.vol.sfx; },
  tone(f, d = .1, { type = 'sine', v = .2, to, at = 0, bus } = {}) {
    if (!this.ctx) return; const A = this.ctx, t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(bus || this.sfx); o.start(t); o.stop(t + d + .02);
  },
  noise(d = .1, { f = 2000, q = 1, v = .2, type = 'bandpass', at = 0, to, bus, atk = .003 } = {}) {
    if (!this.ctx) return; const A = this.ctx, t = A.currentTime + at, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.noiseB; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(bus || this.sfx); s.start(t, Math.random()); s.stop(t + d + .02);
  },
  // golpe por capas: chasquido de cuerdas + cuerpo + grave según potencia. El tono sube con el peloteo y los perfectos encadenan notas
  hit(shot, pow = .7, { perf, combo = 0, rally = 0, vol = 1, bad } = {}) {
    if (bad) { const v = clamp(pow, .3, 1.3) * vol; this.noise(.012, { f: 5200, v: .5 * v, type: 'highpass' }); this.tone(shot === 'smash' ? 620 : 880, .05, { type: 'triangle', v: .42 * v, to: 300 }); this.tone(240, .06, { v: .3 * v, to: 110 }); if (shot === 'smash') { this.noise(.22, { f: 2600, to: 700, v: .22 * v }); this.tone(120, .16, { v: .4 * v, to: 50 }); } if (perf && !this.sample('parry', .7 * vol)) this.tone(1319, .25, { type: 'triangle', v: .15 }); return; } // el volante suena seco: corcho contra cuerda
    const p = clamp(pow, .3, 1.4), k = (1 + Math.min(rally, 14) * .018), f = k * ({ top: 330, slice: 470, flat: 280, lob: 300, drop: 560, smash: 230 }[shot] || 300), v = p * vol;
    this.noise(.02, { f: 4200, v: .5 * v, type: 'highpass' }); this.noise(.06 + p * .03, { f: shot === 'slice' ? 3400 : 1700, v: .42 * v, q: .8 });
    this.tone(f * 2, .08 + p * .05, { type: 'triangle', v: .36 * v, to: f * .6 }); this.tone(190 * k, .13 + p * .06, { v: .42 * v, to: 58 }); this.tone(f * 3.1, .16, { v: .035 * v });
    if (shot === 'slice') this.noise(.26, { f: 5600, to: 1300, v: .13 * vol }); if (shot === 'top') this.noise(.16, { f: 700, to: 2400, v: .1 * vol }); if (p > .85 || perf) this.tone(100, .3, { v: .55 * vol, to: 38 });
    if (perf && !this.sample('parry', .7 * vol)) { const s = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(combo, 8) - 1] || 0, n = 1047 * 2 ** (s / 12); this.tone(n, .22, { type: 'triangle', v: .16 }); this.tone(n * 1.5, .32, { type: 'triangle', v: .13, at: .05 }); this.tone(n * 3, .3, { v: .04, at: .05 }); }
  },
  full() { this.tone(1568, .1, { type: 'triangle', v: .14 }); this.tone(2349, .22, { type: 'triangle', v: .13, at: .05 }); },
  step(k) { this.noise(.035, { f: 420 + Math.random() * 260, v: .07 * k }); }, // pisada
  skid(id) { id === 'cesped' || id === 'arcilla' ? this.noise(.24, { f: 1300, to: 500, v: .16 }) : this.tone(1500 + Math.random() * 500, .09, { type: 'triangle', v: .05, to: 2500 }); },
  bounce(v = 6, id) { if (id === 'badminton') return this.tone(520, .05, { v: .1, to: 240 }); const k = clamp(v / 9, .2, 1); this.tone(id === 'interior' ? 210 : id === 'cesped' ? 130 : 170, .08, { v: .2 * k, to: 80 }); this.noise(.05, { f: id === 'arcilla' ? 900 : 1500, v: .16 * k }); },
  wall(glass) { glass ? (this.tone(900, .1, { v: .1, type: 'triangle', to: 500 }), this.tone(180, .12, { v: .22, to: 90 })) : this.noise(.25, { f: 3000, v: .22, q: 3 }); },
  net() { this.noise(.18, { f: 700, v: .3 }); },
  ui(k) { const f = { move: ['move', .3], ok: ['ok', .5], tick: ['ok', .5], back: ['ok', .5] }[k]; if (f && this.sample(...f)) return; const T = { move: [[660, .05]], ok: [[784, .07], [1175, .12]], back: [[587, .07], [392, .1]], start: [[523, .09], [659, .09], [784, .09], [1047, .3]], bad: [[196, .14]], star: [[1319, .07], [1760, .15]], nice: [[988, .07], [1319, .07], [1976, .18]], tick: [[880, .04]] }[k]; let t = 0; for (const [f, d] of T || []) { this.tone(f, d + .06, { type: 'triangle', v: .16, at: t }); this.tone(f * 2, d, { v: .04, at: t }); t += d * .8; } },
  whoosh() { this.noise(.35, { f: 400, to: 2600, v: .2, atk: .12 }); }, tired() { [0, .32].forEach(at => this.noise(.26, { f: 900, to: 420, q: .8, v: .16, atk: .1, at })); }, charge() { this.tone(300, .22, { type: 'triangle', v: .05, to: 620 }); },
  crowd(level) { if (this.crowdG) this.crowdG.gain.setTargetAtTime(level * .16, this.ctx.currentTime, .4); },
  cheer(k = 1) { this.noise(1.4 + k, { f: 1100, q: .4, v: .26 * k, atk: .18 }); for (let i = 0; i < 34 * k; i++) this.noise(.035, { f: 1400 + Math.random() * 1600, v: .1 * k, q: 2, at: .1 + Math.random() * (1.2 + k) }); for (let i = 0; i < 3 * k; i++) this.tone(900 + Math.random() * 500, .25, { v: .025, to: 1600, at: .2 + Math.random() }); },
  aww() { this.noise(.9, { f: 620, to: 320, q: 1.2, v: .22, atk: .15 }); },
  // --- música: los archivos de la carpeta musica\, que apunta en musica/lista.js el programa actualizar.bat ---
  // si en el nombre o la subcarpeta pone «menu», «partido» o «victoria», suena solo ahí; lo demás, en todas partes. Orden aleatorio
  tracks(id) { const L = typeof MUSICA === 'undefined' ? [] : MUSICA, R = { menu: /(^|\/)men[uú]/i, match: /(^|\/)partido/i, win: /(^|\/)victoria/i }, own = L.filter(f => R[id].test(f)); return own.length ? own : id === 'win' ? [] : L.filter(f => !Object.values(R).some(r => r.test(f))); },
  play(id) {
    this.want = id; if (!this.ctx) return; const L = this.tracks(id); if (this.el && L.includes(this.song) || !L.length && id === 'win') return; // si lo que suena también vale aquí, que siga
    this.stopMus(); if (!L.length) return; const rest = L.filter(f => f !== this.past), f = this.song = this.past = rest.length ? rest[Math.random() * rest.length | 0] : L[0];
    const a = this.el = new Audio('musica/' + f.split('/').map(encodeURIComponent).join('/')); a.volume = this.vol.mus; a.loop = L.length === 1; a.onended = () => { if (this.el === a) { this.el = this.song = null; this.play(this.want); } };
    a.onerror = () => { if (this.el !== a) return; this.el = this.song = null; const i = MUSICA.indexOf(f); if (i >= 0) MUSICA.splice(i, 1); this.play(this.want); }; a.play().catch(() => {}); // un archivo que no se puede tocar se quita de la lista
  },
  stopMus() { const a = this.el; this.el = this.song = null; if (!a) return; a.onerror = a.onended = null; const v = a.volume; let k = 1; const t = setInterval(() => { k -= .1; if (k <= 0) { clearInterval(t); a.pause(); a.removeAttribute('src'); } else a.volume = v * k; }, 50); },
};
