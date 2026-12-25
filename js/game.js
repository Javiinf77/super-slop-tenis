'use strict';
// ===== BUCLE, CONTROLES, CÁMARAS, EFECTOS Y VISTA DEL PARTIDO =====
const $ = s => document.querySelector(s);
const Save = { key: 'supersloptenis', d: { cups: {}, opt: { mus: .5, sfx: .8, land: true, hq: true, vib: true, pad: 'auto', board: 'auto' } }, load() { try { const s = JSON.parse(localStorage.getItem(this.key) || localStorage.getItem('supersettennis')); if (s) this.d = { ...this.d, ...s, opt: { ...this.d.opt, ...s.opt } }; } catch { } }, save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch { } } };
Save.load();

// ---------- Controles ----------
const KEYS = {
  one: [{ KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyJ: 'top', KeyK: 'slice', KeyL: 'flat', KeyI: 'lob', Space: 'dash', ShiftLeft: 'run', ShiftRight: 'run' }],
  two: [{ KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', KeyF: 'top', KeyG: 'slice', KeyH: 'flat', KeyR: 'lob', Space: 'dash', ShiftLeft: 'run' },
    { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Comma: 'top', Period: 'slice', Slash: 'flat', KeyM: 'lob', Enter: 'dash', ShiftRight: 'run', Numpad1: 'top', Numpad2: 'slice', Numpad3: 'flat', Numpad4: 'lob', Numpad0: 'dash', NumpadEnter: 'run' }],
};
const BTN = new Set(['top', 'slice', 'flat', 'lob', 'drop']);
const Input = {
  phone: matchMedia('(pointer: coarse)').matches, // sus píxeles CSS son muy pequeños: la misma calidad pide más resolución
  held: {}, q: [{}, {}], pads: [], r1: [], two: false, dev: null, // dev: '' teclado, 'touch' pantalla táctil, o la familia del mando en uso (clave de PADS)
  init() {
    addEventListener('keydown', e => {
      Snd.init(); if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
      this.device(false); if (!e.repeat) { this.held[e.code] = true; this.edge(e.code); }
      if (!Game.playing) return UI.key(e);
      if (['Escape', 'KeyP', 'Tab'].includes(e.code)) Game.pause(); if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'Enter', 'Slash'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { this.held[e.code] = false; }); addEventListener('blur', () => { this.held = {}; if (Game.playing) Game.pause(); });
    this.touch(); addEventListener('pointerdown', () => Snd.init()); addEventListener('gamepaddisconnected', e => { delete this.pads[e.gamepad?.index]; if (this.dev === 'touch' || !this.dev && !this.two) return; Game.pause(); this.dev = ''; UI.device('Mando desconectado'); });
  },
  // ---------- Pantalla táctil: palanca que nace donde se apoya el pulgar izquierdo y botones a la derecha ----------
  tc: { mx: 0, my: 0, run: false, v: { playEffect: async (_, o) => { navigator.vibrate?.(o.duration); } } },
  touch() {
    const pad = $('#pad'), st = $('#st'), T = this.tc, B = [...pad.querySelectorAll('[data-k]')], on = new Map(); let x0, y0, id = null; // on: dedo → botón que pisa
    const put = (x, y) => { // hasta WALK la velocidad es proporcional; pasado RUNR, corre; más allá de MAXR la palanca sigue al dedo
      const w = st.offsetWidth, WALK = w * .3, RUNR = w * .45, MAXR = w * .62; let dx = x - x0, dy = y - y0, d = Math.hypot(dx, dy); if (d > MAXR) { const k = 1 - MAXR / d; x0 += dx * k; y0 += dy * k; dx = x - x0; dy = y - y0; d = MAXR; }
      const k = d < WALK * .2 ? 0 : 1 / Math.max(d, WALK); T.mx = dx * k; T.my = -dy * k; T.run = d > RUNR; st.className = T.run ? 'on run' : 'on'; st.style.left = x0 + 'px'; st.style.top = y0 + 'px'; st.firstChild.style.translate = `${dx}px ${dy}px`;
    };
    const free = () => { id = null; T.mx = T.my = 0; T.run = false; st.className = ''; st.style.left = st.style.top = st.firstChild.style.translate = ''; };
    if (this.phone) { this.dev = 'touch'; document.body.classList.add('tc'); }
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; this.device('touch'); if (!Game.playing) return; if (Game.cfg.demo) UI.endDemo(); else if (Game.intro > 0) Game.pause(); }); // en la presentación, pausar es saltársela
    pad.addEventListener('pointerdown', e => {
      e.preventDefault(); if (!Game.playing) return; const x = e.clientX, y = e.clientY, hit = e.target.closest('[data-k]')?.dataset.k; if (hit === 'pause') return Game.pause();
      if (x < innerWidth / 2 && !hit) { if (id === null) { id = e.pointerId; x0 = x; y0 = y; put(x, y); } return; }
      let b, m = 1e9; for (const c of B) { if (c.dataset.k === 'pause') continue; const r = c.getBoundingClientRect(), d = Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y) / r.width; if (d < m) { m = d; b = c; } } // sin mirar no se acierta de lleno: vale el más cercano
      if (m < 1.5) { this.push(0, b.dataset.k); b.classList.add('on'); on.set(e.pointerId, b); }
    });
    addEventListener('pointermove', e => { if (e.pointerId === id) put(e.clientX, e.clientY); });
    const up = e => { if (e.pointerId === id) free(); on.get(e.pointerId)?.classList.remove('on'); on.delete(e.pointerId); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    // el sonido, la pantalla completa y girar solo se permiten al levantar el dedo. En iPhone no hay pantalla completa: ahí, «Añadir a pantalla de inicio»
    addEventListener('pointerup', e => {
      if (e.pointerType !== 'touch') return; Snd.init(); if (!this.wake || this.wake.released) navigator.wakeLock?.request('screen').then(l => { this.wake = l; }, () => {});
      if (!document.fullscreenElement && e.target.type !== 'text') document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && Game.playing) Game.pause(); }); // al cambiar de aplicación no siempre llega blur
    matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches && this.dev === 'touch' && Game.playing) Game.pause(); });
  },
  maps() { return this.two ? KEYS.two : KEYS.one; },
  edge(code) { this.maps().forEach((m, i) => this.push(i, m[code])); },
  push(i, a) { if (BTN.has(a)) this.q[i].btn = a; else if (a === 'dash') this.q[i].dash = true; },
  // DS4Windows y Steam disfrazan cualquier mando de Xbox: para ese caso está Opciones → Botones del mando
  kind(g) { const s = Save.d.opt.pad, t = g.id.toLowerCase(); return s && s !== 'auto' ? s : /054c|dualshock|dualsense|playstation/.test(t) ? (/0ce6|0df2|dualsense/.test(t) ? 'ps5' : 'ps') : /057e|nintendo|joy-con|pro controller/.test(t) ? 'sw' : /045e|xbox|xinput/.test(t) ? 'xb' : 'gen'; },
  // Botones por posición: abajo liftado, derecha cortado, izquierda plano, arriba globo o dejada según la palanca, R1 correr, R1 dos veces salvada
  poll() {
    let gp = [...(navigator.getGamepads?.() || [])].filter(Boolean); this.pad = [null, null];
    const all = gp.map(g => { // Firefox entrega el DualShock 4 sin mapeo estándar: □ ✕ ○ △
      const raw = g.buttons.map(b => b.pressed), b = !g.mapping && /054c/i.test(g.id) ? [raw[1], raw[2], raw[0], ...raw.slice(3, 12)] : raw, kind = this.kind(g), ax = k => Math.abs(g.axes[k] || 0) > .22 ? g.axes[k] : 0;
      if (kind === 'sw') [b[0], b[1]] = [b[1], b[0]]; // en Nintendo, A (derecha) acepta y B vuelve
      return { b, kind, pr: this.pads[g.index] || [], id: g.index, x: clamp(ax(0) + (b[15] || 0) - (b[14] || 0), -1, 1), y: clamp(-ax(1) + (b[12] || 0) - (b[13] || 0), -1, 1) };
    });
    // DS4Windows puede duplicar el mando: en solitario solo cuenta el que se está usando
    const busy = a => a.x || a.y || a.b.some(Boolean), use = this.two ? all.slice(0, 2) : all.length ? [all.find(busy) || all[0]] : [];
    for (const a of all) this.pads[a.id] = a.b;
    const on = use.find(a => Math.hypot(a.x, a.y) > .5 || a.b.some(Boolean)); if (on) this.device(on.kind); // el roce de la palanca no cuenta
    use.forEach((a, i) => {
      const { b, pr, x, y } = a, hit = n => b[n] && !pr[n], who = this.two && use.length === 1 ? 1 : i;
      this.pad[who] = { mx: x, my: y, run: b[5], v: gp.find(g => g.index === a.id).vibrationActuator };
      if (Game.playing) {
        if (Game.cfg.demo) { if (b.some((v, n) => v && !pr[n])) UI.endDemo(); return; }
        [[0, 'top'], [1, 'slice'], [2, 'flat'], [3, 'lob']].forEach(([n, k]) => hit(n) && this.push(who, k)); if (hit(5)) { const t = performance.now(); if (t - (this.r1[who] || 0) < 300) { this.push(who, 'dash'); this.r1[who] = 0; } else this.r1[who] = t; } if (hit(8) || hit(9)) Game.pause(); return; // Select u Options
      }
      if (UI.cur === 'title') { if (b.some((v, n) => v && !pr[n])) UI.any(); return; }
      if (hit(0)) return UI.press(); if (hit(1) || (hit(8) || hit(9)) && UI.cur === 'pause') return UI.back();
      const d = Math.abs(x) > .5 ? [Math.sign(x), 0] : Math.abs(y) > .5 ? [0, -Math.sign(y)] : null; if (d && performance.now() > (this.nav || 0)) { UI.move(...d); this.nav = performance.now() + 190; } if (!d) this.nav = 0;
    });
    if (this.dev === 'touch') this.pad[0] = this.tc;
  },
  device(d) { if (this.dev === d || this.two && Game.playing) return; this.dev = d; document.body.classList.toggle('tc', d === 'touch'); UI.device(d ? `${PADS[d].n} detectado` : 'Teclado detectado'); },
  read(i) {
    const h = {}, m = this.maps()[i]; for (const k in m) if (this.held[k]) h[m[k]] = true; const p = this.pad?.[i];
    let mx = (h.right || 0) - (h.left || 0), my = (h.up || 0) - (h.down || 0); if (mx && my) { mx *= .7071; my *= .7071; } if (p && !mx && !my) ({ mx, my } = p);
    return { mx, my, run: !!(h.run || p?.run), btn: this.q[i].btn || null, dash: !!this.q[i].dash };
  },
  rumble(p, strong, weak, ms) { const i = Game.humans.indexOf(p), v = i >= 0 && Save.d.opt.vib && (this.dev || this.two) && this.pad?.[i]?.v; if (v?.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); },
  used() { this.q = [{}, {}]; },
};

// ---------- Partículas y calcas ----------
const FXT = {}, WHITE = new THREE.Color(0xffffff), ZAX = new THREE.Vector3(0, 0, 1);
const starPath = (g, x, y, R, r, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
function fxTextures() {
  const rad = st => canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); st.forEach(([o, a]) => q.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  FXT.dot = rad([[0, 1], [.35, .8], [1, 0]]); FXT.glow = rad([[0, .9], [.25, .4], [1, 0]]); FXT.puff = rad([[0, .7], [.6, .5], [1, 0]]);
  FXT.ring = canvasTex(128, 128, g => { g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); });
  FXT.star = canvasTex(128, 128, g => { g.fillStyle = '#fff'; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 10; starPath(g, 64, 68, 48, 23); g.fill(); g.stroke(); });
  FXT.hit = canvasTex(256, 256, g => { g.translate(128, 128); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 2 ? 34 : [122, 74, 98][i / 2 % 3]; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
}
class FX {
  constructor() {
    this.g = new THREE.Group(); this.pool = []; const decal = (t, c, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: t, color: c, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.visible = false; m.renderOrder = 2; this.g.add(m); return m; };
    for (let i = 0; i < 260; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); s.visible = false; s.life = 0; this.g.add(s); this.pool.push(s); } this.i = 0;
    this.ball = new THREE.Group(); this.g.add(this.ball); this.sq = 0; // el grupo se estira con la velocidad; la malla gira dentro
    this.ballM = new THREE.Mesh(new THREE.SphereGeometry(.115, 24, 18), Object.assign(mat(0xe4f53c, { roughness: .7, emissive: 0x9fb810, emissiveIntensity: .35 }))); this.ballM.castShadow = true; this.ballM.material.fog = false; this.ball.add(this.ballM);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(.113, .008, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); seam.rotation.x = .8; this.ballM.add(seam);
    // volante: corcho delante (+z) y falda de plumas detrás
    const S = this.bird = new THREE.Group(), wh = mat(0xffffff, { roughness: .8 }), fe = new THREE.MeshStandardMaterial({ color: 0xffffff, side: 2, roughness: .9, emissive: 0xffffff, emissiveIntensity: .18, map: canvasTex(256, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#c9d2ea'; for (let i = 0; i < 16; i++) g.fillRect(i * 16, 0, 2.5, 64); g.fillStyle = '#e2493f'; g.fillRect(0, 44, 256, 5); }) });
    const co = new THREE.Mesh(new THREE.SphereGeometry(.052, 18, 14), wh); co.position.z = .06; co.scale.z = 1.15; const cr = new THREE.CylinderGeometry(.118, .044, .2, 20, 1, true); cr.rotateX(-Math.PI / 2); const sk = new THREE.Mesh(cr, fe); sk.position.z = -.06; S.add(co, sk); S.traverse(o => { o.castShadow = true; if (o.material) o.material.fog = false; }); S.visible = false; this.ball.add(S);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: FXT.glow, transparent: true, depthWrite: false, blending: 2, fog: false })); this.g.add(this.halo);
    this.shadow = decal(FXT.dot, 0x000000, .62); this.land = decal(FXT.ring, 0xffffff, 1); this.aura = [0, 1, 2, 3].map(() => decal(FXT.glow, 0xffffff, 3)); this.aura.forEach(a => a.material.blending = 2);
    // estamina sobre la cabeza de cada humano: fondo y relleno
    this.sta = [0, 1].map(() => [0x1c2350, 0x52e08a].map((c, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, transparent: true, opacity: k ? 1 : .7, depthWrite: false, depthTest: false, fog: false })); s.visible = false; s.renderOrder = 6 + k; s.scale.set(.92, k ? .075 : .13, 1); this.g.add(s); return s; }));
    // anillo de ritmo: se cierra sobre el punto de impacto
    this.cue = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: FXT.ring, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.visible = false; s.renderOrder = 5; this.g.add(s); return s; });
    // barrido de la raqueta
    this.sw = [0, 1, 2, 3].map(() => { const R = 22, g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(R * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(R * 8), 4)); for (let i = 0; i < R - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: 2, depthWrite: false, fog: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; this.g.add(m); return { m, g, R, h: [], c: new THREE.Color() }; });
    const N = this.N = 30, tg = this.tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 8), 4)); const ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix);
    this.trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: 2, depthWrite: false, fog: false })); this.trail.frustumCulled = false; this.trail.renderOrder = 3; this.g.add(this.trail); this.hist = []; this.tc = new THREE.Color(); this.tw = .1;
  }
  sport(bad) { this.bad = bad; this.bird.visible = bad; this.ballM.visible = !bad; }
  p(o) { const s = this.pool[this.i = (this.i + 1) % this.pool.length]; s.material.map = FXT[o.t || 'dot']; s.material.color.set(o.c ?? 0xffffff); s.material.blending = o.add ? 2 : 1; s.material.rotation = o.r || 0; s.position.set(o.x, o.y, o.z); Object.assign(s, { vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, gr: o.g || 0, s0: o.s || .3, s1: o.s1 ?? 0, life: o.l || .5, L: o.l || .5, op: o.o ?? 1, w: o.w || 0 }); s.scale.setScalar(s.s0); s.visible = true; }
  burst(n, o, sp = 3) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.random() * 1.4 - .3, v = sp * (.4 + Math.random() * .8); this.p({ ...o, vx: Math.cos(a) * Math.cos(b) * v, vz: Math.sin(a) * Math.cos(b) * v, vy: Math.sin(b) * v + (o.vy || 0), s: (o.s || .25) * (.6 + Math.random() * .8), l: (o.l || .5) * (.7 + Math.random() * .6), r: Math.random() * 6, w: (Math.random() - .5) * 8 }); } }
  swoosh(i, c, on, col) { // guarda base y punta de la raqueta y dibuja la cinta que dejan
    const s = this.sw[i], H = s.h; if (on) { c.racket.updateWorldMatrix(true, false); H.unshift([c.racket.localToWorld(V3(0, .1, 0)), c.racket.localToWorld(V3(0, c.rMid + .17, 0))]); if (H.length > 8) H.pop(); s.c.set(col).lerp(WHITE, .35); } else if (H.length) H.pop();
    if (!(s.m.visible = H.length > 2)) return; const P = s.g.attributes.position.array, Q = s.g.attributes.color.array, L = H.length - 1, a = V3();
    for (let r = 0; r < s.R; r++) { const u = r / (s.R - 1), f = u * L, k = Math.min(L - 1, f | 0), t = f - k; for (const e of [0, 1]) { const p0 = H[Math.max(0, k - 1)][e], p1 = H[k][e], p2 = H[k + 1][e], p3 = H[Math.min(L, k + 2)][e], t2 = t * t, t3 = t2 * t; a.set(0, 0, 0).addScaledVector(p0, (-t3 + 2 * t2 - t) / 2).addScaledVector(p1, (3 * t3 - 5 * t2 + 2) / 2).addScaledVector(p2, (-3 * t3 + 4 * t2 + t) / 2).addScaledVector(p3, (t3 - t2) / 2); a.toArray(P, r * 6 + e * 3); const c4 = r * 8 + e * 4; Q[c4] = s.c.r; Q[c4 + 1] = s.c.g; Q[c4 + 2] = s.c.b; Q[c4 + 3] = (1 - u) ** 1.5 * (e ? .8 : .12); } }
    s.g.attributes.position.needsUpdate = s.g.attributes.color.needsUpdate = true;
  }
  confetti(x, z) { for (let i = 0; i < 90; i++) this.p({ x: x + (Math.random() - .5) * 7, y: 4 + Math.random() * 4, z: z + (Math.random() - .5) * 5, vx: (Math.random() - .5) * 2, vy: -1 - Math.random(), vz: (Math.random() - .5) * 2, c: PAL.cloth[Math.random() * 10 | 0], t: Math.random() < .3 ? 'star' : 'dot', s: .16, s1: .14, l: 3.4, w: 5 }); }
  update(dt, cam) {
    for (const s of this.pool) if (s.visible) { s.life -= dt; if (s.life <= 0) { s.visible = false; continue; } const k = s.life / s.L; s.vy -= s.gr * dt; s.position.x += s.vx * dt; s.position.y = Math.max(.04, s.position.y + s.vy * dt); s.position.z += s.vz * dt; s.scale.setScalar(lerp(s.s1, s.s0, k)); s.material.opacity = s.op * Math.min(1, k * 2); s.material.rotation += s.w * dt; }
    // estela: cinta orientada a cámara
    const P = this.tg.attributes.position.array, Q = this.tg.attributes.color.array, H = this.hist, N = this.N, d = V3(), v = V3(), w = V3(); let last = H[0];
    for (let i = 0; i < N; i++) { const a = H[Math.min(i, H.length - 1)] || last, b = H[Math.min(i + 1, H.length - 1)] || a; if (!a) { P.fill(0); break; } if (a.distanceToSquared(b) > 1e-6) d.subVectors(a, b); v.subVectors(cam.position, a); w.crossVectors(d, v).normalize(); const k = 1 - i / (N - 1), r = this.tw * k ** .7; for (const s of [0, 1]) { const o = i * 6 + s * 3, e = s ? r : -r; P[o] = a.x + w.x * e; P[o + 1] = a.y + w.y * e; P[o + 2] = a.z + w.z * e; const c = i * 8 + s * 4; Q[c] = this.tc.r; Q[c + 1] = this.tc.g; Q[c + 2] = this.tc.b; Q[c + 3] = i < H.length ? k * k * .85 : 0; } }
    this.tg.attributes.position.needsUpdate = this.tg.attributes.color.needsUpdate = true; this.trail.visible = H.length > 2;
  }
}

// ---------- Juego ----------
const b0 = m => m.ball.vis ? m.ball : null;
const live0 = m => m.phase === 'rally' || m.phase === 'point' || m.phase === 'fault';
const Game = {
  playing: false, chars: [], slow: 1, slowT: 0, shake: 0, acc: 0, menuT: 0,
  init() {
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02;
    // empieza en la calidad que ya funcionó (un nivel mejor, por si aquel día el equipo iba cargado); con gráfica integrada, sin brillos
    const gl = r.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info'), gpu = ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : ''; this.ad = { n: 0, t: 0, lv: Save.d.lv !== undefined ? Math.max(0, Save.d.lv - 1) : /intel|vega|radeon\(tm\) graphics|iris|uhd/i.test(gpu) || Input.phone ? 2 : 0 };
    fxTextures(); this.fx = new FX(); this.cams = [0, 1].map(() => { const c = new THREE.PerspectiveCamera(40, 1, .1, 1e4); c.look = V3(); return c; });
    this.size(); addEventListener('resize', () => this.size()); Input.init(); Object.assign(Snd.vol, Save.d.opt);
    this.loadCourt('exterior'); UI.show('title'); this.last = performance.now(); r.setAnimationLoop(t => this.frame(t));
  },
  size() {
    const w = innerWidth, h = innerHeight, r = this.r, lv = this.ad?.lv || 0; r.setPixelRatio(Math.min(devicePixelRatio, Save.d.opt.hq ? 2 : 1, [2, 1.5, 1, .8, .65][lv] * (Input.phone ? 1.6 : 1))); r.setSize(w, h); if (this.comp) { this.comp.passes.forEach(q => q.dispose?.()); this.comp.dispose(); this.comp = null; } // el compositor no libera sus pasadas
    if (Save.d.opt.hq && !lv) { const pr = r.getPixelRatio(), t = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 }), c = this.comp = new THREE.EffectComposer(r, t); this.rp = new THREE.RenderPass(null, null); c.addPass(this.rp); c.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .2, .7, .96)); c.addPass(new THREE.OutputPass()); }
    this.court?.quality(lv); this.fit();
  },
  fit() { const s = this.split ? 2 : 1; for (const c of this.cams) { c.aspect = innerWidth / s / innerHeight; c.updateProjectionMatrix(); } },
  loadCourt(id, env = 'estadio') { if (this.court?.id === id && this.court.env === env) return; const o = this.court; this.court = new Court(id, this.r, env); this.court.scene.add(this.fx.g); this.court.quality(this.ad.lv); o?.dispose(); },
  // trae los modelos y el mapa que falten y entonces llama a go; si mientras tanto se pide otra cosa, se olvida
  need(looks, env, go) {
    const k = this.want = (this.want || 0) + 1; if (looks.every(l => Carga.has(l)) && Carga.has(null, env)) return true;
    Promise.all([Carga.looks(looks), Carga.env(env)]).then(() => { if (k === this.want) go(); }, e => { if (k !== this.want) return; const m = `Falta un archivo del juego (${e.message.split('/').pop()}). Vuelve a copiar la carpeta entera.`; if (!UI.cur) { if (Net.role) return Net.fail(m); UI.stack = []; UI.show('main'); } UI.device(m); }); return false;
  },
  clearChars() { this.want = (this.want || 0) + 1; for (const s of this.fx.sw) { s.h.length = 0; s.m.visible = false; } this.fx.sta.flat().forEach(s => { s.visible = false; }); this.chars.forEach(c => c.dispose()); this.chars = []; this.prop(null); },
  prop(rk, padel) { if (this.big) { dropTree(this.big); this.big = null; } if (!rk) return; const g = this.big = new THREE.Group(), r = buildRacket(rk, padel); r.position.y = -.24; g.add(r); g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) m.fog = false; }); this.court.scene.add(g); }, // la raqueta gigante del taller

  // --- escaparate de menús ---
  showcase(looks, o = {}) { // looks: [{look, rk, mode, x}]
    if (!this.need(looks.map(l => l.look), null, () => this.showcase(looks, o))) return;
    const old = this.chars; this.show = { ...o, looks }; this.prop(o.big, o.padel); // el que no cambia sigue donde estaba
    this.chars = looks.map((l, i) => { const p = old[i]; const pd = o.padel ?? rkKind(this.court.C), key = JSON.stringify(l.rk) + pd; if (p?.src === l.look) { old[i] = null; if (p.rkey !== key) { p.rkey = key; p.padel = pd; p.setRacket(l.rk || rkFix({})); } return p; } const c = new Character(l.look, { padel: pd, rk: l.rk }); c.src = l.look; c.rkey = key; c.pop = 1; this.court.scene.add(c.root); return c; }); old.forEach(c => c?.dispose());
  },
  menuFrame(dt) {
    const S = this.show, cam = this.cams[0], Z = this.court.C.padel ? 5 : this.court.C.drag ? 4.6 : 8; this.fx.ball.visible = this.fx.halo.visible = this.fx.shadow.visible = this.fx.land.visible = false; this.fx.hist.length = 0; this.fx.aura.forEach(a => a.visible = false);
    this.menuT += dt; const n = this.chars.length, big = Math.max(1, ...this.chars.map(c => (c.top || 0) / 2.9)); // con un gigante, la cámara se aleja
    if (n && S.looks.some(l => l.mode === 'win')) (this.dance ||= this.newDance()).t += dt; // en los resultados sigue el baile con el que acabó el partido
    this.chars.forEach((c, i) => { const l = S.looks[i]; c.pop = Math.max(0, (c.pop || 0) - dt * 3); const s = 1 + Math.sin(c.pop * 6) * c.pop * .12; c.root.scale.set(2 - s, s, 2 - s); c.root.position.set((l.x ?? (i - (n - 1) / 2) * 1.5) * (S.zoom === 'sel' || S.zoom === 'rk' ? cam.aspect * 1.95 * big : 1), 0, Z + (l.z || 0)); c.root.rotation.y = l.ry ?? .12; c.update(dt, { mode: l.mode || 'menu', wave: this.menuT % 9 < 1.6, dance: this.dance, now: 0 }); });
    const a = Math.sin(this.menuT * .18) * .06; let P, L, f = 32;
    if (S?.zoom === 'wide') { P = V3(a * 9, 1.75, Z + 7.6); L = V3(0, 1.15, Z); } else if (S?.zoom === 'sel' || S?.zoom === 'rk') { P = V3(a, 1.3, Z + 6.8); L = V3(0, .85, Z); } else { P = V3(-1.75 + a, 1.75, Z + 6.3); L = V3(-1.75, 1.15, Z); }
    if (big > 1) { P.y *= big; P.z = Z + (P.z - Z) * big; L.y *= big; }
    if (this.big) { this.spin = (this.spin || 0) + dt * .7; this.big.position.set(-.3 * cam.aspect * 1.95 * big, 1.08 * big + Math.sin(this.menuT * 1.3) * .03, Z + 1.5); this.big.scale.setScalar(2.35 * big); this.big.rotation.set(0, Math.sin(this.spin) * .95, -.2, 'ZYX'); }
    if (!S || !n) { const t = this.menuT * .07; P = V3(Math.sin(t) * 17, 6.5 + Math.sin(t * 1.7) * 1.5, 13 + Math.cos(t) * 4); L = V3(0, 1, -2); f = 42; }
    this.camTo(cam, P, L, f, dt, S?.cut ? 99 : 5); if (S) S.cut = false; this.court.update(dt, null);
  },
  camTo(c, P, L, f, dt, k) { const a = 1 - Math.exp(-k * dt); c.position.lerp(P, a); c.look.lerp(L, a); c.fov += (f - c.fov) * a; c.updateProjectionMatrix(); c.lookAt(c.look); },

  // --- partido ---
  start(cfg, then) { // cfg: { court, env, doubles, chars, ctrl, humans:[ids], format, golden, speed, onEnd, free, demo }
    if (!this.need(cfg.chars.map(c => c.look), cfg.env, () => this.start(cfg, then))) { if (!UI.cur) $('#ui').innerHTML = '<p class="load" role="status">Cargando…</p>'; return; }
    if (!UI.cur) $('#ui').innerHTML = '';
    this.cfg = cfg; this.show = null; this.loadCourt(cfg.court, cfg.env); this.clearChars(); const m = this.m = new Match(cfg); this.net = cfg.net || null; this.humans = this.net ? [m.P[this.net.me]] : m.P.filter(p => p.human); Input.two = this.humans.length > 1;
    this.split = this.humans.length === 2 && this.humans[0].side !== this.humans[1].side; this.fit(); this.views = this.split ? this.humans.map(p => p) : [this.humans[0] || m.P[0]];
    this.chars = m.P.map((p, i) => { const c = new Character(p.char.look, { padel: rkKind(m.C), rk: cfg.rk?.[i] || rkOf(p.char) }); this.court.scene.add(c.root); return c; });
    this.playing = true; this.paused = false; this.acc = 0; this.slow = 1; this.slowT = 0; this.intro = cfg.free ? 0 : 6.4; this.cut = true; this.endT = 0; this.ended = false; this.dance = null; this.dseed = cfg.seed ?? Math.random() * 1e9 | 0; this.fx.ball.visible = true; this.fx.sport(!!m.C.drag); Input.used(); this.court.excite = .6;
    UI.hud(m, cfg); Snd.play('match'); Snd.crowd(1); if (!cfg.demo) Snd.sample('start', .6); if (this.intro) UI.vs(m, cfg); this.board(); then?.();
  },
  mine(p) { return this.humans.includes(p); }, // un jugador de este ordenador
  stop() { this.playing = false; this.paused = false; this.m = null; this.net = null; this.split = false; Input.two = false; this.fit(); this.clearChars(); this.court.turn(0); Snd.crowd(0); UI.hudOff(); this.slow = 1; },
  pause() { if (!this.playing || this.ended) return; if (this.intro > 0) { if (!this.net) this.intro = .01; return; } this.playing = false; this.paused = true; UI.show('pause'); Snd.ui('ok'); },
  resume() { this.paused = false; this.playing = true; Input.used(); UI.show(null); },
  board() { const m = this.m, D = Board.data(m, p => UI.nb(p)); D.plain = [0, 1].map(s => m.P.filter(p => p.side === s).map(p => UI.pn(p)).join(' / ')); this.court.score(Board.key(m.C.id), D, this.cfg.title || (m.o.free ? 'ENTRENAMIENTO' : UI.stakeName(m) || m.C.sub.toUpperCase())); },

  frame(now) {
    const raw = (now - this.last) / 1000, dt = clamp(raw, 0, .05); this.adapt(raw); this.last = now; Input.poll(); this.step(dt); this.render();
  },
  // calidad adaptativa: si el equipo no llega a ~50 fps baja primero el brillo y luego la resolución
  adapt(raw) {
    if (raw <= 0 || raw > .2 || document.hidden) return; const A = this.ad; A.n++; A.t += raw; if (A.t < 1.6) return;
    const fps = A.n / A.t; A.n = A.t = 0; if (this.skipAd) { this.skipAd--; return; } if (A.cap) { if (fps > 34) A.cap = null; return; }
    // clavado en 30 aunque se dibuje menos: es el navegador ahorrando batería, no falta de potencia
    if (A.was && Math.abs(fps - 30) < 1.5 && Math.abs(A.was.fps - 30) < 1.5) { A.cap = true; A.lv = Save.d.lv = A.was.lv; A.was = null; Save.save(); this.size(); this.skipAd = 1; UI.device('El navegador limita a 30 fps para ahorrar batería'); return; }
    A.was = fps < 52 ? { lv: A.lv, fps } : null;
    if (fps < 52 && A.lv < 4) { A.lv = Math.min(4, A.lv + (fps < 38 ? 2 : 1)); Save.d.lv = A.lv; Save.save(); this.size(); this.skipAd = 1; }
  },
  step(dt) {
    if (this.m && (!this.paused || this.net)) this.matchFrame(dt); else if (!this.m) this.menuFrame(dt);
    this.fx.update(this.paused && !this.net ? 0 : dt, this.cams[0]);
  },
  render() {
    this.r.shadowMap.autoUpdate = false; if (!this.ad?.lv || (this.odd = !this.odd)) this.r.shadowMap.needsUpdate = true; // con calidad reducida, sombras a media frecuencia
    const r = this.r, sc = this.court.scene, w = innerWidth, h = innerHeight; if (this.comp && !this.split) { this.rp.scene = sc; this.rp.camera = this.cams[0]; this.court.view(this.cams[0]); this.comp.render(); return; }
    if (!this.split) { r.setScissorTest(false); r.setViewport(0, 0, w, h); this.court.view(this.cams[0]); r.render(sc, this.cams[0]); return; }
    r.setScissorTest(true); this.cams.forEach((c, i) => { const x = i * w / 2; r.setViewport(x, 0, w / 2, h); r.setScissor(x, 0, w / 2, h); this.court.view(c); r.render(sc, c); }); r.setScissorTest(false); r.setViewport(0, 0, w, h);
  },

  matchFrame(dt) {
    const m = this.m, fx = this.fx; if (this.net) { this.slow = 1; this.slowT = 0; } else if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slow = 1; } // en línea el tiempo no se para: los demás siguen jugando
    if (this.intro > 0) { this.intro -= dt; if (this.net && !Net.host) this.intro = Net.sync.snap ? 0 : Math.max(this.intro, .01); else if (!this.net && this.humans.some((_, i) => this.anyBtn(i)) && this.intro > .1) this.intro = .1; if (this.intro <= 0) { this.cut = true; UI.vsOff(); Input.used(); m.phT = 0; } }
    else if (this.net) {
      const mine = this.paused ? { mx: 0, my: 0, run: false, btn: null, dash: false } : Input.read(0), used = Net.frame(dt, mine, e => this.event(e)); if (!this.m) return; if (used && !this.paused) Input.used(); if (Net.late() && performance.now() > (this.lateT || 0)) { this.lateT = performance.now() + 1200; UI.toast('Esperando al anfitrión…'); }
    } else if (this.playing) {
      const ins = {}; this.humans.forEach((p, i) => ins[p.id] = Input.read(i)); if (m.phase === 'point' && m.phT > 1.3 && this.humans.some((_, i) => this.anyBtn(i))) m.phT = 99;
      if (this.cfg.demo && Object.values(Input.held).some(Boolean)) return UI.endDemo();
      this.acc += dt * this.slow; let n = 0;
      while (this.acc >= DT && n++ < 12) { this.acc -= DT; m.update(DT, ins); for (const k in ins) { ins[k].btn = null; ins[k].dash = false; } if (m.ev.length) { const E = m.ev; m.ev = []; for (const e of E) this.event(e); } if (!this.m) return; }
      if (n) Input.used();
      this.cfg.tick?.(m, dt);
    }
    this.sync(dt); this.camera(dt); this.court.update(dt, b0(m)); UI.tick(m, dt);
    if (this.ended && (this.playing || this.net)) { this.endT += dt; if (this.endT > 3.6) { this.playing = false; const c = this.cfg, w = m.winner; c.onEnd ? c.onEnd(w, m) : UI.show('results', { w, m }); } }
  },
  // baile al azar para quien gana un juego, sin repetir el último; en línea sale el mismo a todos porque la semilla es común
  newDance() { const L = Object.keys(BAILES).filter(k => k !== this.dlast); this.dseed = Math.imul(this.dseed, 1664525) + 1013904223 >>> 0; return this.dance = { k: this.dlast = L[(this.dseed >>> 8) % L.length], t: 0 }; },
  anyBtn(i) { const q = Input.q[i]; return q.btn || q.dash; },

  // cambio de campo: cada uno cruza por su lado de la red, por detrás del juez; en pádel, por la puerta de la jaula
  swapping() { return this.intro <= 0 && this.m.phase === 'serve' && this.m.phT < 0; },
  lane(p, u) { const C = this.m.C, s = p.side ? -1 : 1, z = u * 12 - 6 - (p.id > 1 ? 1.7 : 0), k = Math.sqrt(z * z + .03); return [s * (C.padel ? 5.9 - 1.6 * Math.min(1, k) - .25 * Math.max(0, k - 1) : C.drag ? 5.75 : 8.5 - .07 * z * z), z * s]; },
  sync(dt) { // simulación → escena
    const m = this.m, fx = this.fx, b = m.ball, bp = fx.ball.position, wdt = dt * this.slow, walk = this.swapping(); if ((this.court.flip || 0) !== m.ends) this.court.turn(m.ends);
    if (b.vis) bp.set(b.x + b.vx * this.acc + (b.ox || 0), Math.max(.115, b.y + b.vy * this.acc + (b.oy || 0)), b.z + b.vz * this.acc + (b.oz || 0)); fx.ball.visible = b.vis; const srv = m.P[m.server], sbt = m.phase === 'serve' && !m.C.drag && this.intro <= 0 && !walk ? m.phT % .58 / .58 : 0; // el que saca bota la bola: 0 en la mano, .5 en el suelo
    if (this.dance && (m.phase === 'over' || m.phase === 'point' && m.phT > .55)) this.dance.t += wdt;
    m.P.forEach((p, i) => {
      const c = this.chars[i]; let mode = '', T, vr, vs = p.vx * -p.dir, vf = p.vz * p.dir; const isS = p === srv;
      if (this.intro > 0) mode = 'vs'; else if (m.phase === 'serve') mode = isS ? 'serveIdle' : 'ready'; else if (m.phase === 'toss') mode = isS ? 'toss' : 'ready';
      else if (m.phase === 'point' || m.phase === 'over') { const d = m.phase === 'over' ? 9 : m.phT; if (p.st === 'lunge') { mode = 'lunge'; T = p.rec; } else if (d > .55) mode = p.side === m.last.w ? 'win' : 'lose'; vr = m.phase === 'over' ? (p.side === m.last.w ? undefined : 1) : (m.total * 3 + p.id * 5 + c.sty) % 7; }
      else if (p.st === 'dash') { mode = 'dash'; T = p.dash.Tm; } else if (p.st === 'lunge') { mode = 'lunge'; T = p.rec; } else if (p.st === 'swing' && p.stT < .25) mode = 'swing';
      c.root.position.set(p.x + (p.ox || 0), 0, p.z + (p.oz || 0)); c.root.rotation.y = p.dir > 0 ? 0 : Math.PI;
      if (walk) { const u = m.phT / SWAP + 1, [x, z] = this.lane(p, u), [x1, z1] = this.lane(p, u + .01); c.root.position.set(x, 0, z); c.root.rotation.y = Math.atan2(x1 - x, z1 - z); mode = ''; vs = 0; vf = 12 / SWAP; }
      c.update(wdt, { mode, vs, vf, now: m.t, ct: p.ct, q: p.q, anim: p.anim, stT: m.phase === 'toss' ? m.phT : p.stT, T, ball: b.vis ? bp : null, x: p.x, z: p.z, dir: p.dir, padel: m.C.padel, sport: m.C.drag ? 'bad' : '', vr, dance: this.dance, roll: p.roll, bt: sbt, hop: m.phase === 'rally' && b.side !== p.side ? m.t - b.t0 : 9 });
      // pisadas, derrapes, aterrizajes, barrido de raqueta y siluetas
      const v = Math.hypot(p.vx, p.vz), pv = c.pv || (c.pv = [0, 0]), v0 = Math.hypot(...pv), brk = (p.vx - pv[0]) * pv[0] + (p.vz - pv[1]) * pv[1]; c.cd = (c.cd || 0) - dt; const dust = { cesped: 0xcfeaa8, arcilla: 0xf5b284 }[this.court.id] || 0xffffff;
      if (wdt > 0) { if (v0 > 3.4 && brk < -.25 * v0 && c.cd <= 0 && m.phase === 'rally') { c.cd = .35; c.kick(-1.1); Snd.skid(this.court.id); fx.burst(5, { x: p.x + pv[0] * .06, y: .08, z: p.z + pv[1] * .06, t: 'puff', c: dust, s: .26, l: .38, o: .6 }, 1.6); } pv[0] = p.vx; pv[1] = p.vz; }
      if (c.step) { c.step = false; if (v > 2.6 && this.playing) { if (this.mine(p)) Snd.step(v / 6); fx.p({ x: p.x, y: .06, z: p.z, vy: .3, c: dust, t: 'puff', s: .12, s1: .36, l: .28, o: .4 }); } }
      if (c.land) { c.land = false; fx.burst(6, { x: p.x, y: .06, z: p.z, t: 'puff', c: dust, s: .24, l: .35, o: .6 }, 1.8); }
      const an = p.anim, sn = an?.hitT !== undefined ? m.t - an.hitT : 9, sk = p.q ? p.q.shot : an?.k; if (wdt > 0) fx.swoosh(i, c, (p.q && p.ct && p.ct.t - m.t < .1) || sn < .2, (SHOTS[m.ball.by === p.id && sn < .3 ? m.ball.type : sk] || SHOTS.flat).col);
      if (p.q && p.q.c > .95 && !(Math.abs(c.fq - p.q.t0) < .05)) { c.fq = p.q.t0; if (this.mine(p)) { Snd.full(); Input.rumble(p, 0, .6, 60); fx.p({ x: p.x, y: 1, z: p.z, t: 'ring', c: SHOTS[p.q.shot].col, s: 2.6, s1: .4, l: .22, o: .8 }); } }
      // aura de carga
      const a = fx.aura[i]; a.visible = !!p.q; if (a.visible) { const k = p.q.c, col = SHOTS[p.q.shot].col; a.position.set(p.x, .03, p.z); a.material.color.set(col); a.material.opacity = .3 + k * .5; a.scale.setScalar(.5 + k * .55 + Math.sin(m.t * 20) * .04 * k); }
      const sp = Math.hypot(p.vx, p.vz); const eff = (p.st === 'dash' && p.dash.kind !== 'jump') || p.st === 'lunge'; if ((m.C.slip || eff) && sp > (eff ? .8 : 2.5) && Math.random() < dt * (eff ? 60 : 22)) fx.p({ x: p.x, y: .1, z: p.z, vx: -p.vx * .1, vy: .5, vz: -p.vz * .1, c: dust, t: 'puff', s: .25, s1: .75, l: .55, o: .5 });
    });
    if (m.phase === 'serve' && this.intro <= 0) { this.chars[srv.id].hands[1].getWorldPosition(bp); bp.y += m.C.drag ? -.04 : .06; fx.ball.visible = true; const h = bp.y; if (sbt) { bp.y = lerp(.115, h, (1 - 2 * Math.min(sbt, 1 - sbt)) * (1 + 2 * Math.min(sbt, 1 - sbt))); if (sbt > .5 && !(this.sb0 > .5)) { Snd.bounce(3, this.court.id); } } this.sb0 = sbt; this.sbp = bp.clone(); }
    else if (m.phase === 'toss' && m.phT < .14 && this.sbp) bp.lerpVectors(this.sbp, bp, smooth(0, .14, m.phT)); // de la mano al lanzamiento sin saltos
    fx.sta.forEach(([bg, fg], i) => { const p = this.humans[i], on = p && this.intro <= 0 && m.phase === 'rally' && p.sta < .97; bg.visible = fg.visible = !!on; if (!on) return; const w = .86 * Math.max(.02, p.sta); fg.scale.x = w; fg.center.x = .43 / w; fg.material.color.set(p.tired || p.sta < STA.dash ? 0xff5a4a : p.sta < .5 ? 0xffc53a : 0x52e08a); fg.material.opacity = p.tired ? .55 + Math.sin(m.t * 16) * .45 : 1; bg.position.set(p.x, Math.max(2.45, (this.chars[p.id].top || 0) + .3), p.z); fg.position.copy(bg.position); });
    // anillo de ritmo de cada humano
    fx.cue.forEach((s, i) => { const p = this.humans[i], ct = p && Save.d.opt.land && this.intro <= 0 && m.phase === 'rally' && b.side !== p.side && (p.st === 'dash' ? p.dash.ct : p.st === 'move' && m.contact(p, p.D.reach + .3)), far = p && !ct && p.st === 'move' && Save.d.opt.land && this.intro <= 0 && m.findDash(p)?.ct, tt = ct ? ct.t - m.t : 9; if (!(s.visible = tt < .5 || !!far)) return; if (far) { s.position.set(far.x, far.y, far.z); s.scale.setScalar(.62 + Math.sin(m.t * 24) * .07); s.material.color.set(0x3df08a); s.material.opacity = .9; return; } /* verde: andando no se llega, tirándose sí */ const ok = tt < PERFECT; s.position.set(ct.x, ct.y, ct.z); s.scale.setScalar(.42 + tt * 3.6); s.material.color.set(ok ? 0xffe03a : 0xffffff); s.material.opacity = ok ? 1 : .75 - tt; });
    // bola: giro, estiramiento, estela, sombra y marcadores
    fx.sq = Math.max(0, fx.sq - wdt * 9); if (fx.bad) { const v = m.phase === 'serve' || m.phase === 'toss' ? V3(0, -1, .25 * srv.dir) : V3(b.vx, b.vy, b.vz); if (v.lengthSq() > .3) fx.ball.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(ZAX, v.normalize()), 1 - Math.exp(-dt * 45)); fx.ball.scale.setScalar(1.25); } // el volante se da la vuelta y va siempre con el corcho por delante
    else if (fx.sq > 0) { fx.ball.quaternion.identity(); fx.ball.scale.set(1.2 + fx.sq * .5, 1.2 - fx.sq * .55, 1.2 + fx.sq * .5); } else { const sp = b.vis ? Math.hypot(b.vx, b.vy, b.vz) : 0, k = live0(m) ? clamp((sp - 8) / 45, 0, .75) : 0; if (k) fx.ball.quaternion.setFromUnitVectors(ZAX, V3(b.vx, b.vy, b.vz).normalize()); fx.ball.scale.set(1.2 - k * .3, 1.2 - k * .3, 1.2 + k * 1.3); }
    fx.ballM.rotation.x += wdt * 16 * (b.type === 'slice' || b.type === 'drop' ? 1 : -1); const col = new THREE.Color(SHOTS[b.type].col), live = m.phase === 'rally' || m.phase === 'point' || m.phase === 'fault';
    if (live && b.vis) { fx.hist.unshift(bp.clone()); if (fx.hist.length > 20) fx.hist.pop(); } else fx.hist.length = 0;
    fx.tc.copy(col); fx.tw = .1 + b.force * .15; fx.halo.visible = live && b.vis; fx.halo.position.copy(bp); fx.halo.material.color.copy(col); fx.halo.scale.setScalar(.7 + b.force * .8); if (fx.bad) { fx.halo.material.opacity = .5; fx.tw = .05 + b.force * .1; } else fx.halo.material.opacity = 1;
    fx.shadow.visible = fx.ball.visible; fx.shadow.position.set(bp.x, .022, bp.z); const sh = clamp(1.2 - bp.y * .1, .5, 1.2); fx.shadow.scale.setScalar(sh); fx.shadow.material.opacity = .55 * sh;
    const f1 = m.path?.first, inc = m.phase === 'rally' && !b.bn && f1 && !m.path.net && this.humans.some(p => p.side !== b.side); fx.land.visible = !!inc && Save.d.opt.land; if (fx.land.visible) { const k = clamp(1 - (m.t - m.path.t0) / Math.max(.1, f1.t), 0, 1); fx.land.position.set(f1.x, .024, f1.z); fx.land.scale.setScalar(.5 + k * 1.5); fx.land.material.color.copy(col); fx.land.material.opacity = .85 - k * .5; }
  },

  camera(dt) {
    const m = this.m, C = m.C, b = m.ball, cut = this.cut; this.cut = false; this.shake *= Math.exp(-dt * 9);
    this.views.forEach((p0, i) => {
      const co = this.split ? [p0] : this.humans.filter(q => q.side === p0.side), p = co.length > 1 ? { ...p0, x: (co[0].x + co[1].x) / 2, z: -p0.dir * Math.max(Math.abs(co[0].z), Math.abs(co[1].z)) } : p0, cam = this.cams[i], s = p.side ? -1 : 1, srv = m.P[m.server]; let P, L, fov = this.split ? 52 : 40, k = 5.5;
      if (this.intro > 0) { const t = 6.4 - this.intro; if (t < 3) { const u = t / 3, a = lerp(-1.1, .15, u * u * (3 - 2 * u)); P = V3(Math.sin(a) * (C.padel ? 14 : 23), lerp(13, 6.5, u), Math.cos(a) * (C.padel ? 15 : 24)); L = V3(0, 1, -3 * u); } else { P = V3(0, 9, C.L + 14); L = V3(0, 1, 0); } fov = 42; k = 99; }
      else if (this.swapping()) { const X = C.padel ? 7 : C.drag ? 6.6 : 8.7; P = V3(Math.sin(m.phT * .4) * 1.6, X * .62, s * X * (C.padel ? 1.5 : 1.85)); L = V3(this.split ? s * X * .5 : 0, .9, 0); fov = 44; k = this.wk ? 6 : 99; this.close = true; }
      else if ((m.phase === 'point' && m.phT > 1.15) || m.phase === 'over') { const w = m.phase === 'over' ? m.P.find(q => q.side === m.winner) : m.P[m.last.by].side === m.last.w ? m.P[m.last.by] : m.P.find(q => q.side === m.last.w), a = Math.sin((m.phase === 'over' ? this.endT : m.phT) * .5) * .35 + .3, D = m.phase === 'over' ? 4.6 : 5; P = V3(w.x + Math.sin(a) * D, 1.7, w.z + Math.cos(a) * D * w.dir); if (P.z * w.dir > -.4) P.y = 3.3; /* al otro lado de la red: por encima, que no lo tape */ L = V3(w.x, 1.35, w.z); fov = 38; k = this.close ? 6 : 99; this.close = true; }
      else {
        const pz = Math.abs(p.z), bx = b.vis ? b.x : 0; if (this.close) { k = 99; if (i === this.views.length - 1) this.close = false; }
        if (m.phase === 'serve' || m.phase === 'toss') { const mine = srv.side === p.side; P = V3(p.x * .75 + (mine ? 0 : p.x * .1), mine ? 4.4 : 5.4, s * (pz + (mine ? 8.6 : 9.4) - (C.drag ? 1.4 : 0))); L = V3(mine ? p.x * .1 : p.x * .35, .9, s * -1); k = k > 50 ? k : 4; }
        else if (C.drag) { P = V3(p.x * .4 + bx * .08, 5.5, s * (C.L + 7 + Math.max(0, pz - 5) * .8)); L = V3(p.x * .22 + bx * .14, 1.25 + clamp((b.y - 4) * .12, 0, .3), s * .2); } // más baja y más cerca, con aire por arriba para los globos
        else { P = V3(p.x * .42 + bx * .1, C.padel ? 7.2 : 7.4, s * (C.L + 9.5 + Math.max(0, pz - C.L + 1.2) * 1.05)); L = V3(p.x * .24 + bx * .16, .2, s * (C.padel ? .6 : 1.2)); }
        if (p.q && p.q.c > .4 && m.phase === 'rally') fov -= 1.2; if (p.run) fov += 1.6;
      }
      if (i === this.views.length - 1) { const w = this.swapping(); if (this.wk && !w) UI.ready(m, {}); this.wk = w; }
      this.camTo(cam, P, L, fov, dt, cut ? 999 : k); if (this.shake > .003) { cam.position.x += (Math.random() - .5) * this.shake; cam.position.y += (Math.random() - .5) * this.shake; }
    });
  },

  event(e) { // reacción audiovisual a cada suceso del motor
    const m = this.m, fx = this.fx, p = e.p !== undefined ? m.P[e.p] : null, c = p && this.chars[e.p], at = { x: e.x, y: e.y, z: e.z }; this.cfg.onEvent?.(e, m);
    switch (e.type) {
      case 'ready': fx.hist.length = 0; this.board(); if (m.phT < 0) UI.big('CAMBIO DE CAMPO', 'cy', 1.7); else UI.ready(m, e); break;
      case 'toss': Snd.tone(440, .08, { v: .06, to: 660 }); break;
      case 'charge': if (this.mine(p)) Snd.charge(); break;
      case 'hit': {
        const big = e.max || e.perf || e.shot === 'smash', hum = this.mine(p) || !this.humans.length, col = e.perf ? 0xffe03a : SHOTS[e.shot].col, lvl = e.shot === 'smash' ? .85 : e.perf ? (e.dash ? .95 : .75) : e.max ? .6 : e.nice ? .55 : .2 + (e.chg || 0) * .3;
        Snd.hit(e.shot, e.pow, { bad: !!m.C.drag, perf: e.perf, combo: e.combo, rally: m.rally, vol: hum ? 1 : .7 }); c.kick(1.4 + lvl * 2.2); fx.p({ ...at, t: 'hit', c: 0xffffff, s: .8 + lvl * 1.9, s1: .3, l: .1 + lvl * .06, r: Math.random() * 6 }); if (hum) Input.rumble(p, lvl * .9, .35 + lvl * .6, 50 + lvl * 130);
        fx.p({ ...at, t: 'ring', c: col, s: .3, s1: big ? 2.6 : 1.3, l: .3, o: .9 }); fx.burst(big ? 16 : 6, { ...at, t: 'dot', c: col, s: big ? .34 : .2, l: .45 }, big ? 6 : 3.5); if (big) fx.p({ ...at, t: 'glow', c: 0xffffff, s: 3, s1: 1, l: .16, add: true });
        this.shake = e.shot === 'smash' || e.perf && e.dash ? .24 : e.perf || e.max ? .14 : 0;
        this.slow = 0; this.slowT = (.015 + lvl * .1) * (hum || big ? 1 : .5); // parada de impacto: el mundo se detiene un instante, más cuanto más fuerte
        if (hum) { const v = this.cams[this.split ? this.humans.indexOf(p) : 0]; v.fov -= lvl * 3.2; } if (this.mine(p)) { const t = e.perf ? `Parry!${e.combo > 1 ? ` ×${e.combo}` : ''}` : ''; if (t) UI.fly(p, t, 'pf'); } c.setMood('effort', .5); this.court.excite = Math.max(this.court.excite, Math.min(.45, .04 + m.rally * .02) + (big ? .15 : 0));
        if (e.nice) Snd.ui('nice'); if (e.serve) this.kmh = { v: e.kmh, t: m.t }; break;
      }
      case 'bounce': if (e.n > 3) break; fx.sq = clamp(e.v / 12, .3, .9); Snd.bounce(e.v, this.court.id); fx.p({ x: e.x, y: .03, z: e.z, t: 'puff', c: { cesped: 0xcdeea0, arcilla: 0xf5b284, interior: 0xb6fff8, exterior: 0xffffff, padel: 0xffeccb }[this.court.id], s: .3, s1: 1.1, l: .35, o: .7 }); if (this.court.id !== 'interior') fx.burst(e.n === 1 ? 6 : 3, { x: e.x, y: .06, z: e.z, t: 'puff', c: { cesped: 0x7fc85a, arcilla: 0xe88a55, exterior: 0xe8f4ff, padel: 0xffe2b0 }[this.court.id], s: .14, l: .4, g: 6, vy: 1.2 }, 1.5); break;
      case 'wall': Snd.wall(e.glass); if (m.C.padel) fx.p({ ...at, t: 'ring', c: 0xffffff, s: .2, s1: 1.3, l: .3, o: .7 }); break;
      case 'net': Snd.net(); this.court.hitNet(e.x, e.y); break;
      case 'cord': Snd.net(); this.court.hitNet(e.x); break;
      case 'dash': Snd.whoosh(); if (e.kind !== 'jump') Snd.skid(this.court.id); c.kick(-1.2); Input.rumble(p, .25, .5, 90); fx.burst(7, { x: p.x, y: .08, z: p.z, t: 'puff', c: { cesped: 0xcfeaa8, arcilla: 0xf5b284 }[this.court.id] || 0xffffff, s: .28, l: .4, o: .7 }, 2.2); break;
      case 'roll': Snd.noise(.22, { f: 700, to: 300, v: .16 }); fx.burst(5, { x: p.x, y: .08, z: p.z, t: 'puff', c: 0xffffff, s: .24, l: .4, o: .6 }, 1.8); break;
      case 'tired': if (this.mine(p)) Snd.tired(); break;
      case 'counter': fx.p({ ...at, t: 'ring', c: 0x36f0ff, s: .3, s1: 2.2, l: .35 }); Input.rumble(p, .5, .8, 130); break;
      case 'knock': fx.burst(8, { x: p.x, y: .15, z: p.z, t: 'puff', c: 0xffffff, s: .3, l: .45 }, 3); this.shake = .15 * e.k; break;
      case 'retoss': UI.toast('Otra vez…'); break;
      case 'let': UI.big('NET', 'cy', 1); break;
      case 'fault': this.court.ump?.call('fault'); UI.big('¡FALTA!', 'rd', 1); Snd.ui('bad'); break;
      case 'point': {
        const h = this.humans, good = !h.length || h.some(q => q.side === e.w), txt = { ace: '¡ACE!', double: '¡DOBLE FALTA!', fault: '¡FALTA DE SAQUE!', out: '¡FUERA!', net: '¡A LA RED!', winner: '¡PUNTO!' }[e.why]; UI.big(txt, good ? 'yl' : 'bl', 1.05); if (e.why === 'winner' || e.why === 'ace') { this.slow = .35; this.slowT = .4; }
        this.court.ump?.call(e.why === 'out' ? 'out' : e.why === 'double' || e.why === 'fault' ? 'fault' : 'in', .9, e.w ^ m.ends); this.court.excite = 1; good ? Snd.cheer(e.game ? 1.8 : 1) : (Snd.aww(), Snd.cheer(.6)); m.P.forEach((q, i) => this.chars[i].setMood(q.side === e.w ? 'happy' : 'sad', 3)); this.board(); if (e.game) this.newDance(); else this.dance = null; break;
      }
      case 'over': this.ended = true; this.endT = 0; this.close = false; Snd.play('win'); Snd.cheer(3); this.court.excite = 1.4; { const w = m.P.find(q => q.side === e.w); fx.confetti(w.x, w.z); setTimeout(() => this.m === m && fx.confetti(w.x, w.z), 1300); UI.big(this.humans.some(q => q.side === e.w) || !this.humans.length ? '¡VICTORIA!' : 'FIN DEL PARTIDO', 'yl', 3); } break;
    }
  },
};

// ---------- Retratos para los menús ----------
const Portrait = {
  cache: {},
  get(look) {
    const k = JSON.stringify(look); if (this.cache[k]) return this.cache[k];
    if (!this.r) { this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); this.r.setSize(208, 208); this.r.toneMapping = THREE.NeutralToneMapping; this.s = new THREE.Scene(); this.s.add(new THREE.HemisphereLight(0xffffff, 0xd8c8e8, 2.4)); const d = new THREE.DirectionalLight(0xfff4e0, 2.6); d.position.set(-2, 3, 4); this.s.add(d); this.c = new THREE.PerspectiveCamera(17, 1, .1, 20); }
    const c = new Character(look); c.racket.visible = false; c.update(5, { mode: 'menu', now: 0 }); c.head.userData.face('normal'); this.s.add(c.root); const [Y, f] = { pilaf_machine: [1.28, 1.75], dr_wheelo: [2.3, 2.3], janemba: [2.6, 1.8] }[look.model] || [0, Math.max(1, c.rig ? c.rig.r / 1.65 : 1)], y = Y ? Y * c.S : c.neck.position.y * c.S + .27 * f; /* los que no tienen la cabeza donde toca, a mano */ this.c.position.set(.35 * f, y + .13 * f, 3 * f); this.c.lookAt(0, y, 0); this.r.render(this.s, this.c); const u = this.r.domElement.toDataURL('image/webp', .9); this.s.remove(c.root); this.old?.dispose(); this.old = c; return this.cache[k] = u;
  },
};
