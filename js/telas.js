/* Super Slop Tenis Spin — capas, colas, alas, faldones y pelo que cuelgan, en los personajes de los otros juegos.
   Viene del Super Slop Street (js/cuerpo.js, «lo que cuelga»), con sus mismos ajustes. NUESTRO: no es de Top Spin 4. Solo mueve la malla: se calcula con el cuerpo ya
   colocado y no toca golpes, pies ni bola. Cada hueso suelto es un péndulo ligero en el mundo: tira de él su sitio de reposo, pesa según lo que cuelgue, el aire
   lo frena (por eso se queda atrás al correr) y no atraviesa las piernas. Las alas de ALAS no son péndulos: van abiertas y baten. */
(function (G) {
'use strict';
const T = G.THREE, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Qt = () => new T.Quaternion(), de64 = (s, K) => new K(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
const v1 = V3(), v2 = V3(), v3 = V3(), o1 = V3(), dir = V3(), rep = V3(), ac = V3(), p1 = V3(), p2 = V3(), u1 = V3(), u2 = V3(), ax = V3(), vp = V3(), qa = Qt();
// qué huesos cuelgan (n: número en su modelo, pn: el de su padre)
const suelto = (n, pn, id) => n >= 4 && n <= 7 || n >= 71 && n <= 74 || n >= 80 && n <= 90 || n >= 55 && n <= 57 && pn === 47 || n >= 100 && n < 150 && id.startsWith('nar_') || n < 0;
const SEG = [[7, 8], [8, 9], [2, 3], [3, 4]]; // muslos y piernas en el esqueleto de Top Spin 4
const aSeg = (p, a, b, o) => { o.copy(b).sub(a); const t = Math.max(0, Math.min(1, v3.copy(p).sub(a).dot(o) / (o.lengthSq() || 1))); return o.multiplyScalar(t).add(a).sub(p).negate(); }; // de lo más cercano del segmento al punto
// alas que baten: huesos de los que salen, tamaño y cuánto se abre cada articulación, desde la raíz (radianes)
const ALAS = { wc_illidantempestira: [[-4, -5], .5, []], wc_lordkazzak: [[-2, -3], .5, []], wc_malganis: [[-3, -4], .5, [.25]], wc_varimathras: [[-2, -3], .5, [.25]], wc_reinadesangrelanathel: [[-1, -2], .5, [.1]], wc_teronsanguino: [[-1, -2], .6, [-.6, 0, 0, 1.1]] };
// los huesos de SuperSlopStreet/assets/capas.js, para las capas, túnicas y colas que su modelo traía pegadas al tronco
function cose(M, ji, jw, id) {
  const C = typeof CAPAS !== 'undefined' && CAPAS[id]; if (!C) return M.bones; const j = de64(C.j, Uint8Array), w = de64(C.w, Uint8Array);
  de64(C.i, Uint16Array).forEach((v, n) => { for (let q = 0; q < 4; q++) { ji[v * 4 + q] = j[n * 4 + q]; jw[v * 4 + q] = w[n * 4 + q] / 255; } }); return [...M.bones, ...C.bones];
}
// B: huesos del modelo → de cada uno, qué hueso suelto (0, 1, 2…) lo mueve, o −1
function elige(B, ji, jw, id, no) {
  const S = B.map(([n, p]) => p >= 0 && suelto(n, B[p][0], id)), w = B.map(() => 0); if (!S.includes(true)) return null; for (let q = 0; q < ji.length; q++) if (jw[q] > 0) w[ji[q]] += jw[q];
  const t = [...w]; for (let i = B.length; i--;) if (S[i] && S[B[i][1]]) t[B[i][1]] += t[i]; const L = [], num = B.map(() => -1); B.forEach((b, i) => { if (S[i] && t[i] >= 1 && !no.has(i)) { num[i] = L.length; L.push(i); } });
  if (!L.length) return null; return { S, w, t, L, num, id, B, c: B.map(() => [0, 0, 0]) };
}
// at: sitio de cada hueso ya en el reposo de Top Spin 4 · pa: hueso de Top Spin 4 del que cuelga cada uno · R: sus articulaciones. Sale una ficha por hueso suelto
function prepara({ S, w, t, L, num, id, B, c }, at, pa, R) {
  const A = i => v1.fromArray(at[i]).clone(), rs = R.map(r => V3(...r)), AL = ALAS[id];
  return L.map((i, n) => {
    let p = B[i][1]; while (p >= 0 && num[p] < 0) p = B[p][1]; const o = { n, at: at[i], p: p >= 0 ? num[p] : -1, pa: pa[i] }; let r = i; if (AL) { let g = 0; while (r >= 0 && !AL[0].includes(B[r][0])) { r = B[r][1]; g++; }
      if (r >= 0) { const q = A(r), lado = Math.sign(q.x), d = V3(); B.forEach((b, j) => { let a = j; while (a >= 0 && a !== r) a = B[a][1]; if (a === r && at[j] && at[j][0] * lado > .1) { const e = A(j).sub(q).setY(0); if (e.length() > d.length()) d.copy(e); } }); return { ...o, ala: 1, g, lado, abre: AL[2][g] || 0, z: AL[1], d: d.normalize().toArray() }; } } // d: hacia dónde va la punta más lejana, visto desde arriba
    const m = A(i); let h = -1; for (const j of L) if (B[j][1] === i && t[j] > (h < 0 ? 1 : t[h]) && A(j).distanceTo(m) > .015) h = j;
    const d = (h >= 0 ? A(h) : V3(...c[i]).divideScalar(w[i] || 1)).sub(m); let l = d.length(); if (h < 0) l *= 1.6; if (!w[i] && h < 0 || l < .01) return o; d.normalize();
    r = i; while (S[r]) r = B[r][1]; const cab = B[r][0] === 46 || B[r][0] === 47, cae = Math.max(0, -d.y), ala = !cab && cae < .6 && (Math.abs(d.x) > .5 || d.y > .3), punta = d.clone().multiplyScalar(l).add(m), z = punta.z - at[r][2], coleta = cab && B[i][0] >= 100 && d.z > .6;
    // d: hacia dónde apunta en reposo · l: largo · cae (0-1): cuánto cuelga · tira: fuerza hacia su reposo · aire: freno (1/s) · tope: giro máximo · vaiven: las colas se mecen solas · r: hueco con muslos y piernas · s: de qué lado del tronco va (no cruza al otro)
    return { ...o, d: d.toArray(), l, cae: cae > .5 ? cae : cae * .3, ...(cae > .5 ? cab ? { tira: 7, aire: 1.1, tope: .8 } : { tira: 2.5, aire: 1.7, tope: 1.3 } : ala ? { tira: 60, aire: .8, tope: .14 } : coleta ? { tira: 9, cae: .45, aire: 1.1, tope: .8 } : cab ? { tira: 26, aire: 1, tope: .5 } : { tira: 5, cae: .12, aire: 1.3, tope: .9, vaiven: 1.1 }), f: i * 1.7, s: ala || Math.abs(z) < .02 ? 0 : Math.sign(z), r: cab || ala ? null : SEG.map(([a, b]) => Math.min(.1, aSeg(punta, rs[a], rs[b], v2).length() * .95)) };
  });
}
class Telas {
  // F: fichas de prepara · H, B: huesos de Top Spin 4 con B[0] suelto y en reposo · par: el hueso del otro lado (solo zurdos, que van en espejo)
  constructor(F, H, B, par) {
    const nb = H.length, m = par ? -1 : 1, usa = new Set(SEG.flat()); this.H = H; this.B = B; this.nb = nb; this.t = 0; this.aleteo = 0;
    this.L = F.map(f => { const o = { ...f, at: V3(f.at[0] * m, f.at[1], f.at[2]), d: f.d && V3(f.d[0] * m, f.d[1], f.d[2]), pa: par ? par[f.pa] : f.pa, r: f.r && par ? [2, 3, 0, 1].map(j => f.r[j]) : f.r, b: new T.Bone(), q: Qt(), S: V3(), x: V3(), v: V3(), o: V3(), w: V3() }; if (f.ala) { o.lado *= m; o.giro = Qt().setFromUnitVectors(o.d, V3(o.lado * .94, 0, .34).normalize()); o.eje = V3(0, 0, 1).applyQuaternion(o.giro.clone().invert()); } return o; });
    // cada hueso nuevo, en reposo, va recto respecto al modelo; ri: lo que gira su padre en reposo, al revés
    this.ri = {}; for (const o of this.L) { usa.add(o.pa); if (o.p >= 0) { const p = this.L[o.p]; o.b.position.copy(o.at).sub(p.at); p.b.add(o.b); } else { const p = B[o.pa]; this.ri[o.pa] ??= p.getWorldQuaternion(Qt()).invert(); o.b.position.copy(p.worldToLocal(v1.copy(o.at))); o.b.quaternion.copy(this.ri[o.pa]); p.add(o.b); } o.b.updateMatrixWorld(true); }
    for (const o of this.L) this.ri[o.pa] ??= B[o.pa].getWorldQuaternion(Qt()).invert(); for (const u of [...usa]) for (let i = u; i >= 0; i = H[i][1]) usa.add(i); this.cad = [...usa].sort((a, b) => a - b); this.W = {}; this.P = {}; this.D = {}; for (const i of this.cad) { this.W[i] = Qt(); this.P[i] = V3(); if (this.ri[i]) this.D[i] = Qt(); } this.pier = SEG.map(() => [V3(), V3()]);
  }
  huesos() { return this.L.map(o => o.b); }
  // g: grupo en su sitio de la pista · sx, e: escala del cuerpo (sx negativa en los zurdos)
  mueve(dt, g, sx, e) {
    const { H, B, W, P, D } = this, m = Math.sign(sx), Q = g.quaternion, pasos = Math.max(1, Math.min(8, Math.ceil(dt * 75))), h = Math.min(dt, .1) / pasos, mundo = (v, o) => { o.copy(v).multiplyScalar(e); o.x *= m; return o.applyQuaternion(Q).add(g.position); }, gira = (v, o) => { o.copy(v); o.x *= m; return o.applyQuaternion(Q); };
    for (const i of this.cad) { const p = H[i][1]; if (p < 0) { W[i].copy(B[i].quaternion); P[i].copy(B[i].position); } else { W[i].copy(W[p]).multiply(B[i].quaternion); P[i].copy(B[i].position).applyQuaternion(W[p]).add(P[p]); } if (D[i]) D[i].copy(W[i]).multiply(this.ri[i]); }
    SEG.forEach(([a, b], j) => { mundo(P[a], this.pier[j][0]); mundo(P[b], this.pier[j][1]); }); // entre puntos el jugador se recoloca de golpe: lo que cuelga va con él, sin tirón. Si cambia de lado, vuelve a empezar
    let vel = 0; if (this.g0) { u1.copy(g.position).sub(this.g0); const a = u1.length(); if (a > .02 + 14 * dt) for (const t of this.L) t.o.add(u1); else if (dt > 0) vel = a / dt; if (Math.abs(this.q0.dot(Q)) < .7) for (const t of this.L) t.ya = 0; } else { this.g0 = V3(); this.q0 = Qt(); } this.g0.copy(g.position); this.q0.copy(Q); this.t += dt; this.aleteo += dt * (5 + Math.min(4, vel * .6)); qa.copy(Q).invert();
    for (const t of this.L) {
      const pt = t.p >= 0 ? this.L[t.p] : null, qp = pt ? pt.q : D[t.pa], b = t.b;
      if (t.ala) { const a = Math.sin(this.aleteo - t.g * .6) * (t.g ? .12 : .38) + t.abre; b.quaternion.setFromAxisAngle(t.eje, a * t.lado); if (!t.g) { b.quaternion.premultiply(t.giro); b.scale.setScalar(t.z); } t.q.copy(qp).multiply(b.quaternion); if (!pt) b.quaternion.premultiply(this.ri[t.pa]); continue; }
      t.S.copy(b.position).applyQuaternion(pt ? pt.q : W[t.pa]).add(pt ? pt.S : P[t.pa]); if (!t.d) { t.q.copy(qp); if (pt) b.quaternion.identity(); else b.quaternion.copy(this.ri[t.pa]); continue; }
      mundo(t.S, o1); const l = t.l * e, le = Math.max(.09, l); dir.copy(t.d).applyQuaternion(qp); gira(dir, rep); const salto = !t.ya || o1.distanceTo(t.o) > 1.5;
      // x: dirección en el mundo · v: velocidad de la punta en el mundo · o: dónde estaba el hueso. Las muy cortas se calculan como de 9 cm, para que no tiemblen
      if (salto) { t.x.copy(rep); t.v.set(0, 0, 0); t.w.set(0, 0, 0); t.ya = 1; } else if (h > 0) {
        vp.copy(o1).sub(t.o).divideScalar(h * pasos); p1.copy(t.x).multiplyScalar(le).add(t.o); const roce = 1.1 * Math.sqrt((t.tira + 9.8 * t.cae) / le); u2.copy(vp).sub(t.w).multiplyScalar(.55 / (h * pasos)); t.w.copy(vp); // roce: que no rebote más de una vez · u2: parte del tirón que se perdona, para que pese poco
        for (let s = 1; s <= pasos; s++) {
          const br = Math.sin(this.t * 1.9 + t.f) * (t.vaiven || .5 * t.cae); ac.copy(t.x).negate().add(rep).multiplyScalar(t.tira).addScaledVector(t.v, -t.aire).addScaledVector(p2.copy(t.v).sub(vp), -roce).add(u2); ac.x += br; ac.y -= 9.8 * t.cae; ac.z += br * .7; // su reposo, el aire, su propio roce, una brisa leve y el peso
          t.v.addScaledVector(ac, h); p2.copy(p1).addScaledVector(t.v, h); u1.copy(t.o).addScaledVector(vp, h * s); t.x.copy(p2).sub(u1).normalize();
          const co = t.x.dot(rep); if (co < Math.cos(t.tope)) t.x.addScaledVector(rep, -co).normalize().multiplyScalar(Math.sin(t.tope)).addScaledVector(rep, Math.cos(t.tope)).normalize();
          p2.copy(t.x).multiplyScalar(le).add(u1); t.v.copy(p2).sub(p1).divideScalar(h); p1.copy(p2);
        } }
      ac.copy(t.x); if (t.s) { gira(ax.set(0, 0, t.s).applyQuaternion(D[t.pa]), v2); const f = t.d.z * t.s - .12 - t.x.dot(v2); if (f > 0) t.x.addScaledVector(v2, f).normalize(); }
      if (t.r) for (let j = 0; j < 4; j++) { p1.copy(t.x).multiplyScalar(l).add(o1); aSeg(p1, this.pier[j][0], this.pier[j][1], p2); const c = p2.length(), r = t.r[j] * e; if (c < r && c > 1e-4) { p1.addScaledVector(p2, (r - c) / c); t.x.copy(p1).sub(o1).normalize(); } }
      if (h > 0 && !salto) { ac.negate().add(t.x); const c = ac.length(); if (c > 1e-5) { const w = p2.copy(t.v).sub(t.w).dot(ac.divideScalar(c)); if (w < 0) t.v.addScaledVector(ac, -w); } } // al rozar pierna o tronco pierde el empuje contra ellos, para que no tiemble
      t.o.copy(o1); u1.copy(t.x).applyQuaternion(qa); u1.x *= m; t.q.setFromUnitVectors(dir, u1).multiply(qp); b.quaternion.copy(pt ? pt.q : W[t.pa]).invert().multiply(t.q);
    }
  }
}
Object.assign(Telas, { cose, elige, prepara }); G.Telas = Telas;
})(window);
