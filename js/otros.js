/* Super Slop Tenis Spin — personajes de los otros juegos (Dragon Ball, Naruto, fútbol, NBA, WWE, Inazuma y Warcraft).
   ORIGINAL: sus mallas y texturas, y la raqueta, el esqueleto y las animaciones de Top Spin 4. APROXIMADO (nuestro): cómo se ajusta cada cuerpo a ese esqueleto.
   Al cargar, la malla se pasa entera a la postura de reposo del esqueleto de Top Spin 4 y sale con el mismo formato que las de sus jugadores. Así el motor,
   las animaciones, los pies y el punto de contacto con la bola son los del juego, sin tocar nada. */
(function (G) {
'use strict';
const de64 = (s, K) => new K(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), lim = (v, a, b) => v < a ? a : v > b ? b : v, suave = (v, a, b) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sum = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], larg = a => Math.hypot(...a), uni = a => { const l = larg(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// articulaciones del esqueleto de Top Spin 4 en reposo (metros); mira a −z y su izquierda es −x
let REP = null;
function reposo() {
  if (REP) return REP; const H = (G.ANIM_h || G.ANIM_m).hues, T = G.THREE, B = H.map(h => { const b = new T.Object3D(); b.position.set(h[2], h[3], h[4]); b.quaternion.set(h[5], h[6], h[7], h[8]).normalize(); return b; }); H.forEach((h, i) => { if (h[1] >= 0) B[h[1]].add(B[i]); }); B[0].updateMatrixWorld(true); return REP = B.map(b => b.matrixWorld.elements.slice(12, 15));
}
// afines 3×4 por filas
const afin = (L, p, P) => [...L.slice(0, 3), P[0] - esc(L.slice(0, 3), p), ...L.slice(3, 6), P[1] - esc(L.slice(3, 6), p), ...L.slice(6, 9), P[2] - esc(L.slice(6, 9), p)]; // lleva p a P con la parte lineal L
const marco = (u, v) => { const a = uni(u), c = uni(cruz(a, v)), b = cruz(c, a); return [a, b, c]; };
// giro que lleva el marco (u, v) al (U, V), estirando su a lo largo de u, sv a lo largo de v y sc en la otra
const giro = (u, v, U, V, su, sv, sc = sv) => { const A = marco(u, v), B = marco(U, V), S = [su, sv, sc], L = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) L.push(A[0][j] * B[0][i] * S[0] + A[1][j] * B[1][i] * S[1] + A[2][j] * B[2][i] * S[2]); return L; };
const FRE = [0, 0, -1]; // el frente en reposo
// tramo entre dos articulaciones: de a→b a A→B, con grosor k
const tramo = (a, b, A, B, k, v = FRE) => { const u = res(b, a), U = res(B, A), l = larg(u); return l < 1e-4 ? null : afin(giro(u, v, U, v, larg(U) / l, k), a, A); };
// hueso de los modelos → hueso de Top Spin 4: primero el lado derecho (+x en reposo), luego el izquierdo
const LADO = [{ s: 1, cl: 18, br: 19, co: 20, mu: 21, de: [[23, 24], [25, 26], [27, 28], [29, 30]], pu: 22, mz: 9, ro: 10, to: 11, T: { cl: 24, br: 25, co: 27, mu: 29, de: [54, 58, 62, 66], pu: 51, mz: 7, ro: 8, to: 9 } }, { s: -1, cl: 32, br: 33, co: 34, mu: 35, de: [[37, 38], [39, 40], [41, 42], [43, 44]], pu: 36, mz: 13, ro: 14, to: 15, T: { cl: 17, br: 18, co: 20, mu: 22, de: [35, 39, 43, 47], pu: 32, mz: 2, ro: 3, to: 4 } }];
// piezas mal puestas en el modelo de origen: un grupo de malla tirado en el suelo y, en tres, armadura que pesa a la pelvis pero flota por encima o por detrás (desde esa altura del modelo). No se pintan
const SOBRA = { wc_malganis: 4 }, ARRIBA = { wc_malganis: 17, wc_varimathras: 17, wc_archimonde: 15 };
function convierte(M, raq, id = '') {
  const R = reposo(), p = de64(M.pos, Float32Array), no = de64(M.nor, Float32Array), ji = de64(M.ji, Uint8Array), jw = de64(M.jw, Float32Array), ix = de64(M.idx, Uint16Array), nv = p.length / 3, bones = G.Telas.cose(M, ji, jw, id); M = { ...M, bones };
  for (let i = 0; i < p.length; i += 3) { p[i] *= -1; p[i + 2] *= -1; no[i] *= -1; no[i + 2] *= -1; }
  const pos = {}, ind = {}; M.bones.forEach((b, i) => { ind[b[0]] = i; pos[b[0]] = b[9] === undefined ? [-b[2], b[3], -b[4]] : [-b[9], b[10], -b[11]]; });
  /* ---------- medidas ---------- */
  const media = (a, b) => (pos[a][1] + pos[b][1]) / 2, zm = (a, b) => (pos[a][2] + pos[b][2]) / 2, d = (a, b) => larg(res(pos[a], pos[b])), cad = media(9, 13), hom = media(19, 33), pie = (d(9, 10) + d(10, 11) + d(13, 14) + d(14, 15)) / 2, bra = (d(19, 20) + d(20, 21) + d(33, 34) + d(34, 35)) / 2;
  const tL = larg(res(R[2], R[3])) + larg(res(R[3], R[4])), tB = larg(res(R[18], R[20])) + larg(res(R[20], R[22])), alto = R[18][1] - R[2][1], tor = Math.max(hom - cad, pie * .2);
  const k = Math.exp(.35 * Math.log(tL / pie) + .45 * Math.log(alto / tor) + .2 * Math.log(tB / bra)); // metros por unidad: el que menos deforma el cuerpo
  const sy = alto / tor, anc = (Math.abs(pos[19][0]) + Math.abs(pos[33][0])) / 2 * k, hx = -R[18][0], W = lim(hx + (anc - hx) * .6, .15, .3), sx = lim(W / anc, .7, 1.4) * k; // los hombros anchos se quedan algo más anchos
  const inc = (R[18][2] - R[2][2] - (zm(19, 33) - zm(9, 13)) * k) / tor, tron = [sx, 0, 0, 0, 0, sy, 0, R[2][1] - cad * sy, 0, inc, k, R[2][2] - zm(9, 13) * k - inc * cad], ap = (m, q) => [0, 4, 8].map(i => m[i] * q[0] + m[i + 1] * q[1] + m[i + 2] * q[2] + m[i + 3]);
  /* ---------- matriz de cada hueso y a qué hueso va ---------- */
  const mat = {}, a = {}, K3 = [k, 0, 0, 0, k, 0, 0, 0, k]; for (const b of [2, 3, 8, 12]) { mat[b] = tron; a[b] = 'tr0'; } mat[16] = mat[17] = tron; a[16] = a[17] = 'tr'; mat[46] = afin([k, 0, 0, 0, Math.min(sy, k * 1.2), 0, 0, 0, k], pos[46], ap(tron, pos[46])); a[46] = 14; mat[47] = afin(K3, pos[47], ap(mat[46], pos[47])); a[47] = 15;
  const suela = q => { let y = 1e9, z = 1e9; for (let i = 0; i < nv; i++) for (let c = 0; c < 4; c++) if (jw[i * 4 + c] > .5 && M.bones[ji[i * 4 + c]][0] === q) { y = Math.min(y, p[i * 3 + 1]); z = Math.min(z, p[i * 3 + 2]); } return [y, z]; }, ded = {}, eje = {};
  for (const L of LADO) {
    const t = L.T, A = pos, br = [L.s * W, R[t.br][1], R[t.br][2]], ca = [L.s * lim(Math.abs(A[L.mz][0]) * sx, .075, .135), R[t.mz][1], R[t.mz][2]]; mat[L.cl] = tron; a[L.cl] = t.cl;
    mat[L.br] = tramo(A[L.br], A[L.co], br, R[t.co], k) || afin(K3, A[L.br], br); a[L.br] = 'br'; eje[L.br] = [br, R[t.co], t.br, t.br + 1]; mat[L.co] = tramo(A[L.co], A[L.mu], R[t.co], R[t.mu], k) || afin(K3, A[L.co], R[t.co]); a[L.co] = 'br'; eje[L.co] = [R[t.co], R[t.mu], t.co, t.co + 1];
    // mano: la dirección de los nudillos y la del índice al meñique, sobre las de la mano de Top Spin 4
    const nu = L.de.map(x => A[x[0]]), hay = larg(res(nu[1], A[L.mu])) > 1e-2, an = res(nu[0], nu[3]), U = res(R[t.de[1]], R[t.mu]), V = res(R[t.de[0]], R[t.de[3]]), u = hay ? res(nu[1], A[L.mu]) : res(A[L.mu], A[L.co]), v = hay && larg(cruz(uni(u), uni(an))) > .3 ? an : FRE, km = hay ? lim(k, .075 / larg(u), .125 / larg(u)) : lim(k, 0, .13), ma = giro(u, v, U, V, km, km); mat[L.mu] = afin(ma, A[L.mu], R[t.mu]); a[L.mu] = t.mu;
    L.de.forEach(([x, y], i) => { const T1 = R[t.de[i]], T2 = R[t.de[i] + 1], T3 = R[t.de[i] + 2], Q = sum(T2, res(T3, T2), .3), m = hay && larg(res(A[y], A[x])) > 1e-2 ? tramo(A[x], A[y], T1, Q, km, V) : null; mat[x] = m || mat[L.mu]; a[x] = 'de'; eje[x] = [T1, T2, t.de[i], t.de[i] + 1, .75, 1.25]; const w = m && res(A[y], A[x]); mat[y] = m ? afin(giro(w, V, res(T3, T2), V, km, km), A[y], Q) : mat[L.mu]; a[y] = 'de'; eje[y] = [T2, T3, t.de[i] + 1, t.de[i] + 2, .7, 1.3]; });
    mat[L.pu] = mat[L.mu]; a[L.pu] = larg(res(A[L.pu], A[L.mu])) > 1e-2 ? t.pu : t.mu;
    // piernas: cadera algo más ancha si el cuerpo lo es; rodilla, tobillo y suela en su sitio exacto
    mat[L.mz] = tramo(A[L.mz], A[L.ro], ca, R[t.ro], k) || afin(K3, A[L.mz], ca); a[L.mz] = t.mz; mat[L.ro] = tramo(A[L.ro], A[L.to], R[t.ro], R[t.to], k) || afin(K3, A[L.ro], R[t.ro]); a[L.ro] = t.ro;
    const [ys, zs] = suela(L.to), hs = Math.max(1e-3, A[L.to][1] - ys), lp = Math.max(1e-3, A[L.to][2] - zs), ky = ys < 1e8 ? lim(R[t.to][1] / hs, k * .35, k * 2.6) : k, kz = ys < 1e8 ? lim(k, .15 / lp, .31 / lp) : k; mat[L.to] = afin([k, 0, 0, 0, ky, 0, 0, 0, kz], A[L.to], R[t.to]); a[L.to] = 'pi'; eje[L.to] = [t.to, t.to + 1];
  }
  // lo que no es cuerpo va pegado al hueso del que cuelga; si es capa, cola, ala o pelo suelto, con huesos propios (js/telas.js). Lo que se lleva en la mano (bastones, armas) se quita: ahí va la raqueta
  const manos = new Set(), asig = M.bones.map((b, i) => { let j = i, sale = false; while (j >= 0 && !mat[M.bones[j][0]]) { j = M.bones[j][1]; sale = true; } const id = j < 0 ? 2 : M.bones[j][0]; if (sale && (id === 21 || id === 35) && ![31, 45].includes(b[0])) manos.add(i); return [mat[id], sale ? { tr: 13, tr0: 0, pi: eje[id]?.[0], br: eje[id]?.[2], de: eje[id]?.[2] }[a[id]] ?? a[id] : a[id], id]; });
  const tel = G.Telas.elige(bones, ji, jw, id, manos), nb = R.length, mueve = tel && bones.map((b, i) => { let j = i; while (j >= 0 && !mat[bones[j][0]] && tel.num[j] < 0) j = bones[j][1]; return j >= 0 ? tel.num[j] : -1; });
  /* ---------- vértices ---------- */
  const vr = raq ? raq.pos.length / 3 : 0, P = new Float32Array((nv + vr) * 3), N = new Int8Array((nv + vr) * 4), J = new Uint8Array((nv + vr) * 4), Wt = new Uint8Array((nv + vr) * 4), quita = new Uint8Array(nv), acu = new Map(), pon = (h, w) => { if (w > .002) acu.set(h, (acu.get(h) || 0) + w); }, y0 = R[0][1], y1 = R[14][1], mm = new Float64Array(12);
  for (let i = 0; i < nv; i++) {
    let tw = 0, enM = 0; mm.fill(0); acu.clear(); const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; for (let c = 0; c < 4; c++) { const w = jw[i * 4 + c]; if (!(w > 0)) continue; const m = asig[ji[i * 4 + c]][0]; tw += w; if (manos.has(ji[i * 4 + c])) enM += w; for (let q = 0; q < 12; q++) mm[q] += m[q] * w; } if (enM > tw * .5) quita[i] = 1;
    if (tw <= 0) { tw = 1; for (let q = 0; q < 12; q++) mm[q] = tron[q]; } for (let q = 0; q < 12; q++) mm[q] /= tw; const X = mm[0] * x + mm[1] * y + mm[2] * z + mm[3], Y = mm[4] * x + mm[5] * y + mm[6] * z + mm[7], Z = mm[8] * x + mm[9] * y + mm[10] * z + mm[11]; P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; if (tel) for (let c = 0; c < 4; c++) { const w = jw[i * 4 + c], s = tel.c[ji[i * 4 + c]]; if (w > 0) { s[0] += X * w; s[1] += Y * w; s[2] += Z * w; } }
    // normales con los cofactores: el estirado no las tuerce
    const nx = no[i * 3], ny = no[i * 3 + 1], nz = no[i * 3 + 2], [A, B, D, , E, F, H, , I, O, S] = mm, q = [(F * S - H * O) * nx + (H * I - E * S) * ny + (E * O - F * I) * nz, (D * O - B * S) * nx + (A * S - D * I) * ny + (B * I - A * O) * nz, (B * H - D * F) * nx + (D * E - A * H) * ny + (A * F - B * E) * nz], l = larg(q) || 1; for (let c = 0; c < 3; c++) N[i * 4 + c] = Math.round(q[c] / l * 127);
    // pesos: el reparto entre huesos vecinos (tronco, giro del brazo, puntera, falanges) es como el de las mallas de Top Spin 4
    for (let c = 0; c < 4; c++) { const w = jw[i * 4 + c] / tw; if (!(w > 0)) continue; const [, t, id] = asig[ji[i * 4 + c]], su = mueve ? mueve[ji[i * 4 + c]] : -1; if (su >= 0) pon(nb + su, w); else if (typeof t === 'number') pon(t, w); else if (t === 'tr' || t === 'tr0') { const h = (Y - y0) / (y1 - y0), g = [0, .16, .34, .58], e = [0, 11, 12, 13]; if (h <= 0) pon(0, w); else if (h >= .58) pon(13, w); else { const s = h < .16 ? 0 : h < .34 ? 1 : 2, u = suave(h, g[s], g[s + 1]); pon(e[s], w * (1 - u)); pon(e[s + 1], w * u); } }
      else if (t === 'pi') { const u = suave(-Z, .045, .105); pon(eje[id][0], w * (1 - u)); pon(eje[id][1], w * u); } else { const [e0, e1, h0, h1, u0 = .2, u1 = .8] = eje[id], v = res(e1, e0), u = suave(esc(res([X, Y, Z], e0), v) / esc(v, v), u0, u1); pon(h0, w * (1 - u)); pon(h1, w * u); } }
    const L = [...acu].sort((u, v) => v[1] - u[1]).slice(0, 4), s = L.reduce((u, v) => u + v[1], 0) || 1; let r = 255; if (!L.length) L.push([0, 1]); L.forEach(([h, w], c) => { J[i * 4 + c] = h; Wt[i * 4 + c] = Math.round(w / s * 255); r -= Wt[i * 4 + c]; }); Wt[i * 4] += r;
  }
  if (ARRIBA[id]) for (let i = 0; i < nv; i++) { let w = 0; for (let c = 0; c < 4; c++) if (M.bones[ji[i * 4 + c]][0] === 2) w += jw[i * 4 + c]; if (w > .99 && p[i * 3 + 1] > ARRIBA[id]) quita[i] = 1; }
  const uv = new Float32Array((nv + vr) * 2); uv.set(de64(M.uv, Float32Array)); const tex = [...M.tex], gr = [], idx = []; M.groups.forEach(([s, c], g) => { if (SOBRA[id] === g) return; const o = idx.length; for (let q = s; q < s + c; q += 3) if (!(quita[ix[q]] && quita[ix[q + 1]] && quita[ix[q + 2]])) idx.push(ix[q], ix[q + 1], ix[q + 2]); if (idx.length > o) gr.push([o, idx.length - o, 'otro', g, -1, -1]); });
  if (raq) { for (let i = 0; i < raq.pos.length; i++) P[nv * 3 + i] = raq.pos[i] / 1e4; N.set(raq.nor, nv * 4); uv.set(raq.uv, nv * 2); for (let i = 0; i < vr; i++) { J[(nv + i) * 4] = 30; Wt[(nv + i) * 4] = 255; } const t0 = tex.length; tex.push(...raq.tex); let o = idx.length; for (const i of raq.idx) idx.push(nv + i); for (const [s, c, tipo, ...t] of raq.gr) gr.push([o + s, c, tipo, ...t.map(x => x < 0 ? -1 : x + t0)]); }
  // sitio en reposo de cada hueso del modelo y hueso de Top Spin 4 del que cuelga
  const telas = tel && G.Telas.prepara(tel, bones.map((b, i) => ap(asig[i][0], pos[b[0]])), asig.map(([, t, id]) => typeof t === 'number' ? t : t === 'tr' ? 13 : t === 'tr0' ? 0 : eje[id]?.[t === 'pi' ? 0 : 2] ?? 13), R);
  return { u: 1, telas, pos: P, nor: N, uv, ji: J, jw: Wt, idx: new Uint32Array(idx), extra: [], gr, tex, med: { k, sy: sy / k, sx: sx / k, pie: tL / pie / k, bra: tB / bra / k } };
}
let RQ = null; const raqueta = id => { let i = 0; for (const c of id.slice(0, -1)) i = i * 31 + c.charCodeAt(0) >>> 0; RQ ??= G.RAQUETAS.map(r => ({ ...r, pos: de64(r.pos, Int16Array), nor: de64(r.nor, Int8Array), uv: de64(r.uv, Float32Array), idx: de64(r.idx, Uint16Array) })); return RQ[i % RQ.length]; };
// id de vestuario (ficha + número) → archivo del modelo; nada si es un jugador de Top Spin 4
let MO = null; const modelo = id => { if (!MO) { MO = new Map(); for (const d of G.AJ.jugadores) d.mo?.forEach((m, v) => MO.set(d.id + v, m)); } return MO.get(id); };
G.Otros = { convierte, raqueta, modelo };
})(window);
