'use strict';
// ===== ONLINE: sala con código y partido sincronizado =====
// El anfitrión lleva el partido de verdad y manda su estado 30 veces por segundo. Cada invitado va un poco por delante: simula ya con sus propias
// pulsaciones (por eso responde al instante) y, cuando llega el estado bueno, vuelve a él y repite lo que aún no estaba confirmado.
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'));

const NET_M = ['n', 't', 'phT', 'phase', 'deuce', 'serving', 'rally', 'maxRally', 'srvNo', 'server', 'total', 'pts', 'games', 'sets', 'log', 'tb', 'seed', 'last', 'winner', 'target', 'rt', 'ends'];
const NET_P = ['x', 'z', 'vx', 'vz', 'st', 'stT', 'rec', 'q', 'ct', 'sta', 'tired', 'run', 'human', 'ai', 'stat', 'dash', 'anim', 'lastNet', 'buf', 'dbuf', 'combo', 'roll'];
const NET_EV = new Set(['hit', 'bounce', 'wall', 'net', 'cord', 'dash', 'charge', 'toss', 'tired', 'counter', 'knock', 'roll']); // lo que el invitado enseña sin esperar; puntos y faltas, solo confirmados
const netRound = (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e6) / 1e6 : v;

// ---------- Lado del anfitrión ----------
class HostSync {
  constructor(m, ids) { this.m = m; this.ev = []; this.ei = 0; this.Q = {}; for (const id of ids) this.Q[id] = { at: new Map(), ax: { mx: 0, my: 0, run: false }, top: -1, f: new Set(), late: null }; this.I = m.P.map(() => [0, 0, 0]); }
  // f: lista de [nº de envío, primer tic, cuántos, mx, my, correr, botón, salvada]; llegan repetidos por si alguno se retrasa
  recv(id, f) {
    const Q = this.Q[id], n0 = this.m.n; if (!Q || !Array.isArray(f)) return;
    for (const [i, k, n, mx, my, run, btn, dash] of f.slice(-12)) {
      if (Q.f.has(i) || !Number.isInteger(k) || k > n0 + 400) continue; Q.f.add(i); if (Q.f.size > 400) Q.f = new Set([...Q.f].slice(-100));
      const ax = { mx: clamp(+mx || 0, -1, 1), my: clamp(+my || 0, -1, 1), run: !!run }, b = SHOTS[btn] && btn !== 'smash' ? btn : null, c = Math.min(n | 0, 24);
      for (let j = 0; j < c; j++) if (k + j >= n0) Q.at.set(k + j, { ...ax, btn: j ? null : b, dash: !j && !!dash }); else if (!j && (b || dash)) Q.late = { btn: b, dash: !!dash };
      if (k + c - 1 > Q.top) { Q.top = k + c - 1; Q.ax = ax; }
    }
  }
  inputs(id0, mine) { // las de todos para el tic que toca; si la de alguien no ha llegado, sigue como iba
    const k = this.m.n, out = { [id0]: mine };
    for (const id in this.Q) { const Q = this.Q[id]; let I = Q.at.get(k); Q.at.delete(k); I ??= k - Q.top > 60 ? { mx: 0, my: 0, run: false } : { ...Q.ax }; if (Q.late) { I = { ...I, btn: I.btn || Q.late.btn, dash: I.dash || Q.late.dash }; Q.late = null; } out[id] = I; }
    for (const id in out) this.I[id] = [out[id].mx, out[id].my, out[id].run ? 1 : 0]; return out;
  }
  log(e) { this.ev.push({ ...e, i: ++this.ei, k: this.m.n }); }
  state() {
    const m = this.m, mg = {}; for (const id in this.Q) mg[id] = this.Q[id].top - m.n; this.ev = this.ev.filter(e => e.k > m.n - 120);
    return { n: m.n, mg, m: NET_M.map(k => m[k]), P: m.P.map(p => NET_P.map(k => p[k])), b: m.ball, pb: m.path?.b0 || null, pt: m.path ? m.path.t0 : null, I: this.I, e: this.ev };
  }
  drop(id, lv) { const p = this.m.P[id]; delete this.Q[id]; this.I[id] = [0, 0, 0]; Object.assign(p, { human: false, lv: LEVELS[lv] || LEVELS[1], ai: {}, q: null, buf: null }); } // se ha ido: sigue la máquina
}

// ---------- Lado del invitado ----------
class GuestSync {
  constructor(m, me, lead = 12) { m.ev = []; Object.assign(this, { m, me, lead, acc: 0, sn: -1, snap: null, on: false, H: [], F: [], fi: 0, ei: 0, seen: [], mg: 4, dev: 1, I: [], wait: 0 }); for (const p of m.P) p.ox = p.oz = 0; Object.assign(m.ball, { ox: 0, oy: 0, oz: 0 }); }
  recv(s) { if (s.n > this.sn && (!this.snap || s.n > this.snap.n)) this.snap = s; }
  load(s) {
    const m = this.m; NET_M.forEach((k, i) => { m[k] = s.m[i]; }); m.P.forEach((p, i) => NET_P.forEach((k, j) => { p[k] = s.P[i][j]; })); Object.assign(m.ball, s.b, { ox: m.ball.ox, oy: m.ball.oy, oz: m.ball.oz });
    if (!s.pb) m.path = null; else { const a = m.path?.b0, b = s.pb; if (!a || ['x', 'z', 'vx', 'vz', 't0'].some(k => Math.abs(a[k] - b[k]) > 1e-4)) { m.path = predict(b, m.C); m.path.b0 = b; } m.path.t0 = s.pt; }
    this.I = s.I; this.sn = s.n;
  }
  ins(k) { const out = {}, h = this.H[k % 1024]; this.m.P.forEach((p, i) => { if (!p.human) return; if (i === this.me) out[i] = h && h.k === k ? { ...h } : { mx: 0, my: 0 }; else { const [mx, my, run] = this.I[i] || [0, 0, 0]; out[i] = { mx, my, run: !!run }; } }); return out; }
  dup(e, k) { const y = `${e.type}|${e.p}|${e.n}`; if (this.seen.some(s => s.y === y && Math.abs(s.k - k) < 30)) return true; this.seen.push({ y, k }); if (this.seen.length > 60) this.seen.shift(); return false; }
  // un fotograma: aplica lo último que ha llegado, avanza con mi entrada y devuelve si la ha usado. emit(suceso), send(envíos)
  frame(dt, mine, emit, send) {
    const m = this.m, b = m.ball, f = Math.exp(-dt * 11); for (const p of m.P) { p.ox *= f; p.oz *= f; } b.ox *= f; b.oy *= f; b.oz *= f; this.wait += dt;
    if (this.snap) {
      const s = this.snap, was = m.P.map(p => [p.x, p.z]), wb = [b.x, b.y, b.z], vis = b.vis, ph = m.phase, to = this.on ? Math.max(m.n, s.n) : s.n + this.lead; this.snap = null; this.wait = 0; this.load(s);
      const g = s.mg[this.me] ?? 4; this.mg += (g - this.mg) * .12; this.dev += (Math.abs(g - this.mg) - this.dev) * .08;
      const far = to - s.n > 150; if (far) this.mg = 4; else while (m.n < to && m.phase !== 'over') { m.update(DT, this.ins(m.n)); } m.ev = [];
      if (this.on && ph === m.phase) { m.P.forEach((p, i) => { const x = was[i][0] - p.x, z = was[i][1] - p.z; if (Math.hypot(x, z) < 4) { p.ox += x; p.oz += z; } }); if (vis && b.vis) { const d = [wb[0] - b.x, wb[1] - b.y, wb[2] - b.z]; if (Math.hypot(...d) < 7) { b.ox += d[0]; b.oy += d[1]; b.oz += d[2]; } } }
      this.on = true; for (const e of s.e) if (e.i > this.ei) { this.ei = e.i; if (!this.dup(e, e.k)) emit(e); }
    }
    if (!this.on) return false;
    // margen: cuántos tics antes de tiempo le llega lo mío al anfitrión. Si sobra me freno un poco; si falta, acelero
    const want = 3 + this.dev * 2, rate = clamp(1 - (this.mg - want) * .02, .85, 1.15); let n = 0; const k0 = m.n; this.acc += dt * rate;
    while (this.acc >= DT && n < 14) {
      this.acc -= DT; if (m.n - this.sn > 90 || m.phase === 'over') { this.acc = 0; break; } // sin noticias del anfitrión: esperar
      this.H[m.n % 1024] = { k: m.n, mx: mine.mx, my: mine.my, run: mine.run, btn: n ? null : mine.btn, dash: n ? false : mine.dash }; m.update(DT, this.ins(m.n)); n++;
      if (m.ev.length) { const E = m.ev; m.ev = []; for (const e of E) if (NET_EV.has(e.type) && !this.dup(e, m.n)) emit(e); }
    }
    if (n) { this.F.push([this.fi++, k0, n, mine.mx, mine.my, mine.run ? 1 : 0, mine.btn || 0, mine.dash ? 1 : 0]); if (this.F.length > 8) this.F.shift(); send(this.F); }
    return n > 0;
  }
}

// ---------- Sala ----------
// Los navegadores hablan directamente entre ellos (WebRTC); el servidor público de PeerJS solo los presenta a partir del código.
const WEB = 'https://javiinf77.github.io/super-slop-tenis/'; // donde lo sube publicar.bat; con #CÓDIGO detrás se entra directo a esa sala
const NET_V = 2, NET_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const Net = {
  role: null, P: [], conns: new Map(), id: 0, code: '', seq: 0, gid: 0, sync: null, ms: 0,
  get host() { return this.role === 'host'; },
  ver() { return NET_V + ':' + CAST.map(c => c.id).join(); }, // las dos copias del juego tienen que ser iguales
  me() { return this.P.find(p => p.id === this.id); },
  nick(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Jugador'; },
  fail(m) { this.leave(); Game.stop(); UI.stack = [['main', {}]]; UI.show('online', { m }); },
  open(id, ok) { // conecta con el servidor que presenta a los jugadores
    const p = this.peer = new Peer(id, { secure: true, debug: 0 }); let up = false; p.on('open', () => { if (!up && this.peer === p) { up = true; ok(p); } });
    p.on('disconnected', () => setTimeout(() => { if (this.peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 2000)); // la sala sigue: solo haría falta para que entre alguien más
    p.on('error', e => { if (this.peer !== p) return; if (e.type === 'unavailable-id') { p.destroy(); return this.create(); } if (e.type === 'peer-unavailable') return this.fail('No hay ninguna sala con ese código. Pide que te lo repitan o que no la hayan cerrado.'); if (!up || !this.role) this.fail('No se puede conectar con el servidor de salas. Comprueba tu conexión a internet y vuelve a intentarlo.'); });
    clearInterval(this.beat); this.beat = setInterval(() => this.pulse(), 1000);
  },
  create() {
    this.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => NET_ABC[b % 32]).join('');
    this.open('stn5-' + this.code, p => {
      this.role = 'host'; this.id = 0; this.next = 1; const c = this.last(); this.P = [{ id: 0, n: this.nick(Save.d.nick), c: c.id, rk: rkOf(c), slot: 0, ms: 0 }];
      this.R = { doubles: false, fmt: { games: 2, sets: 1 }, lv: 1, speed: 1, golden: false, ...Save.d.rules, team: 'vs' }; this.court = 'exterior'; this.env = 'estadio';
      p.on('connection', c => this.guest(c)); this.enter();
    });
  },
  join(code) {
    this.code = code; this.open(undefined, p => {
      const c = this.c = p.connect('stn5-' + code, { reliable: false, serialization: 'raw' }), ch = this.last(); this.lim = setTimeout(() => this.role || this.fail('La sala existe, pero no se ha podido llegar a ella. Suele pasar con redes de empresa o datos móviles: probad con otra red.'), 15000);
      c.on('open', () => this.put(c, JSON.stringify({ t: 'hi', v: this.ver(), n: this.nick(Save.d.nick), c: ch.id, rk: rkOf(ch) }))); c.on('data', d => this.peer === p && this.fromHost(this.parse(d))); c.on('close', () => this.peer === p && this.role && this.fail('El anfitrión ha cerrado la sala.')); this.heard = performance.now();
    });
  },
  last() { return byId(Save.d.netC) || GROUPS[0][0]; },
  enter() { UI.stack = [['main', {}], ['online', {}]]; UI.flow = { mode: 'net', picks: [] }; UI.show('lobby'); },
  send(d) { const s = JSON.stringify(d, netRound); for (const g of this.conns.values()) if (g.ok) this.put(g.c, s); },
  put(c, s) { try { if (c.open && !(c.dataChannel?.bufferedAmount > 6e4)) c.send(s); } catch { } }, parse(s) { try { return JSON.parse(s); } catch { return null; } }, // si la red se atasca, mejor saltarse un estado que encolarlo
  // --- anfitrión ---
  guest(c) {
    const g = { c, ok: false, t: performance.now() }; this.conns.set(c.peer, g); c.on('data', d => this.fromGuest(g, this.parse(d))); c.on('close', () => this.gone(c.peer)); c.on('error', () => this.gone(c.peer));
  },
  fromGuest(g, d) {
    if (!d || !this.host) return; g.t = performance.now(); const p = this.P.find(p => p.id === g.id);
    if (d.t === 'i') { if (g.ok && Game.net && this.sync?.recv && d.g === this.gid) this.sync.recv(g.pid, d.f); return; }
    if (d.t === 'p') { this.put(g.c, JSON.stringify({ t: 'p', x: d.x })); if (p && Math.abs(p.ms - (d.ms | 0)) > 4) { p.ms = clamp(d.ms | 0, 0, 999); this.room(); } return; }
    if (d.t === 'hi' && !g.ok) {
      const no = d.v !== this.ver() ? 'Vuestras copias del juego no son iguales. Que quien ha creado la sala vuelva a pasar la carpeta.' : this.P.length >= 4 ? 'La sala ya está llena: caben cuatro.' : ''; if (no) { this.put(g.c, JSON.stringify({ t: 'no', m: no })); return void setTimeout(() => g.c.close(), 800); }
      g.ok = true; g.id = this.next++; if (this.P.length >= 2) this.R.doubles = true; const free = [1, 0, 3, 2].find(s => (this.R.doubles || s < 2) && !this.P.some(p => p.slot === s)); this.P.push({ id: g.id, n: this.nick(d.n), c: byId(d.c) ? d.c : CAST[0].id, rk: rkFix(d.rk), slot: free, ms: 0 }); Snd.ui('nice'); return this.room();
    }
    if (!p) return;
    if (d.t === 'me') { if (byId(d.c)) p.c = d.c; p.rk = rkFix(d.rk); p.busy = !!d.busy; this.room(); } if (d.t === 'slot') this.seat(p, d.i); if (d.t === 'bye') this.gone(g.c.peer);
  },
  gone(peer) {
    const g = this.conns.get(peer); if (!g) return; this.conns.delete(peer); try { g.c.close(); } catch { } const p = this.P.find(p => p.id === g.id && g.ok); if (!p) return; this.P = this.P.filter(q => q !== p);
    if (Game.net && this.sync?.drop && g.pid !== undefined) { this.sync.drop(g.pid, this.R.lv); UI.toast(`${esc(p.n)} se ha ido: sigue la máquina`); } this.room();
  },
  seat(p, i) { i |= 0; if (i < 0 || i > (this.R.doubles ? 3 : 1)) return; const o = this.P.find(q => q.slot === i); if (o && p.id) return; if (o) o.slot = p.slot; p.slot = i; this.room(); }, // a un sitio libre; el anfitrión también puede cambiarse por otro
  room() { // reparte cómo está la sala
    if (!this.host) return; if (this.P.length > 2) this.R.doubles = true; if (!this.R.doubles) for (const p of this.P) if (p.slot > 1) p.slot = [0, 1].find(s => !this.P.some(q => q.slot === s));
    this.seq++; for (const g of this.conns.values()) if (g.ok) this.put(g.c, JSON.stringify({ t: 'room', q: this.seq, me: g.id, P: this.P, R: this.R, court: this.court, env: this.env })); UI.lobbyRefresh();
  },
  start() {
    const n = this.R.doubles ? 4 : 2, S = Array.from({ length: n }, (_, i) => this.P.find(p => p.slot === i)), ai = draw(n, this.P.map(p => byId(p.c).g)); this.gid++;
    const go = { g: this.gid, court: this.court, env: this.env, R: this.R, seed: Math.random() * 1e9 | 0, S: S.map((p, i) => p ? { id: p.id, n: p.n, c: p.c, rk: p.rk } : { c: ai[i].id, rk: rkOf(ai[i]) }) };
    for (const g of this.conns.values()) g.pid = S.findIndex(p => p && p.id === g.id); this.send({ t: 'go', go }); this.launch(go);
  },
  // --- invitado ---
  fromHost(d) {
    if (!d) return; this.heard = performance.now(); if (d.t === 's') { if (d.g === this.gid && this.sync?.frame) this.sync.recv(d); return; } if (d.t === 'p') { this.ms = this.ms ? this.ms * .7 + (performance.now() - d.x) * .3 : performance.now() - d.x; return; }
    if (d.t === 'no') return this.fail(d.m); if (d.t === 'end') return this.fail('El anfitrión ha cerrado la sala.');
    if (d.t === 'room' && d.q > this.seq) { this.seq = d.q; const first = !this.role; clearTimeout(this.lim); this.role = 'guest'; this.id = d.me; this.P = d.P; this.R = d.R; this.court = d.court; this.env = d.env; if (first) this.enter(); else UI.lobbyRefresh(); }
    if (d.t === 'go' && d.go.g > this.gid) { this.gid = d.go.g; this.launch(d.go); }
  },
  update(o) { const p = this.me(); if (!p) return; Object.assign(p, o); if (o.c) { Save.d.netC = o.c; Save.save(); } if (this.host) this.room(); else this.put(this.c, JSON.stringify({ t: 'me', c: p.c, rk: p.rk, busy: !!p.busy })); },
  busy(b) { const p = this.me(); if (p && !!p.busy !== b) this.update({ busy: b, rk: rkOf(byId(p.c)) }); }, // los demás ven quién está todavía eligiendo
  sit(i) { if (this.host) this.seat(this.me(), i); else this.put(this.c, JSON.stringify({ t: 'slot', i })); },
  // --- partido ---
  launch(o) {
    const me = o.S.findIndex(s => s.id === this.id), R = o.R; UI.flow = { mode: 'net', picks: [] }; UI.show(null); if (Game.m) Game.stop(); this.sync = null; const t0 = performance.now();
    Game.start({ court: o.court, env: o.env, doubles: R.doubles, chars: o.S.map(s => byId(s.c)), rk: o.S.map(s => rkFix(s.rk)), names: o.S.map(s => s.id === undefined ? '' : s.n), ctrl: o.S.map(s => s.id === undefined ? R.lv : 'human'), format: R.fmt, golden: R.golden, speed: R.speed, seed: o.seed, net: { me } }, () => {
    Game.intro = Math.max(.01, Game.intro - (performance.now() - t0) / 1000); const m = Game.m; // la presentación acaba a la vez para todos, tarde lo que tarde cada uno en cargar
    for (const p of m.P) if (p.human) p.lv = LEVELS[R.lv]; this.sync = this.host ? new HostSync(m, o.S.flatMap((s, i) => s.id === undefined || i === me ? [] : [i])) : new GuestSync(m, me, Math.round(this.ms * .12) + 5); this.tx = 0; });
  },
  // un fotograma del partido; true si se ha usado la entrada
  frame(dt, mine, emit) {
    const S = this.sync, m = Game.m; if (!this.host) { const u = S.frame(dt, mine, emit, f => this.put(this.c, JSON.stringify({ t: 'i', g: this.gid, f }))); Game.acc = S.acc; return u; }
    Game.acc += dt; let n = 0;
    while (Game.acc >= DT && n < 12) {
      Game.acc -= DT; const I = S.inputs(Game.net.me, n ? { ...mine, btn: null, dash: false } : mine); n++;
      if (m.phase === 'point' && m.phT > 1.3 && Object.values(I).some(i => i.btn || i.dash)) m.phT = 99; m.update(DT, I);
      const E = m.ev; m.ev = []; for (const e of E) { S.log(e); emit(e); }
    }
    this.tx += dt; if (this.tx > .03) { this.tx = 0; this.send({ t: 's', g: this.gid, ...S.state() }); } return n > 0;
  },
  late() { return !this.host && this.sync?.wait > .7; }, // el invitado lleva un rato sin saber del anfitrión
  pulse() {
    const now = performance.now(), lim = Game.m ? 12000 : 30000; // en la sala hay más margen: desde el móvil se sale un momento a pasar el enlace
    if (this.host) { for (const [k, g] of this.conns) if (now - g.t > lim) this.gone(k); return; }
    if (!this.role) return; if (now - this.heard > lim) return this.fail('Se ha perdido la conexión con la sala.'); this.put(this.c, JSON.stringify({ t: 'p', x: now, ms: Math.round(this.ms) }));
  },
  leave() {
    if (this.host) this.send({ t: 'end' }); else if (this.role) this.put(this.c, JSON.stringify({ t: 'bye' })); const p = this.peer; this.peer = null; clearInterval(this.beat); clearTimeout(this.lim); setTimeout(() => p?.destroy(), 300);
    Object.assign(this, { role: null, P: [], conns: new Map(), sync: null, seq: 0, gid: 0, ms: 0, c: null });
  },
};
if (typeof addEventListener !== 'undefined') addEventListener('pagehide', () => { if (Net.role) Net.leave(); });
if (typeof module !== 'undefined') module.exports = { HostSync, GuestSync, netRound };
