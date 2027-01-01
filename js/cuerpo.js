/* Super Slop Tenis Spin — jugador en pantalla: malla, texturas y animaciones originales de Top Spin 4 sobre su esqueleto de 71 huesos.
   ORIGINAL: todo lo que se ve (malla, pesos, texturas, fotogramas). APROXIMADO: el fundido entre animaciones y el muelle de las coletas. */
(function (G) {
'use strict';
const T = G.THREE, BAS = 1 / (Math.SQRT2 * 16383), FUNDE = .16;
const crudo = (b, K) => typeof b !== 'string' ? new K(b) : new K(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer);
/* ---------- fotogramas ---------- */
// qué fotogramas se guardaron de cada animación: densos cerca del impacto
function marcas(a) {
  if (a._m) return a._m; const n = a.n, imp = a.imp, m = []; if (a.L) { for (let f = 0; f < n - 1; f += 2) m.push(f); m.push(n - 1); return a._m = m; }
  for (let f = 0; f < n;) { m.push(f); f += imp === undefined ? 3 : f < imp - 12 ? Math.min(2, imp - 12 - f) : f < imp + 14 ? 1 : 3; } if (m[m.length - 1] !== n - 1) m.push(n - 1); return a._m = m;
}
const q1 = new T.Quaternion(), q2 = new T.Quaternion();
const VV = Array.from({ length: 12 }, () => new T.Vector3()), QQ = Array.from({ length: 8 }, () => new T.Quaternion()), PASITO = .17;
class Pose { constructor(n) { this.q = new Float32Array(n * 4); this.p = new Float32Array(6); } copia(o) { this.q.set(o.q); this.p.set(o.p); } }
function saca(D, W, fila, i, q) { const o = fila * W + i * 3, a = D[o], b = D[o + 1], c = D[o + 2], k = (a & 1) | (b & 1) << 1, v = [(a >> 1) * BAS, (b >> 1) * BAS, (c >> 1) * BAS], r = Math.sqrt(Math.max(0, 1 - v[0] * v[0] - v[1] * v[1] - v[2] * v[2])); v.splice(k, 0, r); return q.set(v[0], v[1], v[2], v[3]); }
function lee(A, o, M, f, P) { // pose en el fotograma f (con decimales)
  const D = A._d ??= crudo(A.data, Int16Array), W = A.W, n = A.pistas.length; f = Math.max(0, Math.min(f, M[M.length - 1])); let a = 0, b = M.length - 1; while (b - a > 1) { const c = a + b >> 1; if (M[c] <= f) a = c; else b = c; }
  const t = b > a ? (f - M[a]) / (M[b] - M[a]) : 0; for (let i = 0; i < n; i++) { saca(D, W, o + a, i, q1); if (t > 0) q1.slerp(saca(D, W, o + b, i, q2), t); q1.toArray(P.q, i * 4); }
  for (let i = 0; i < 6; i++) P.p[i] = (D[(o + a) * W + n * 3 + i] * (1 - t) + D[(o + b) * W + n * 3 + i] * t) / 8000;
}
function mezcla(P, Q, t) { for (let i = 0; i < P.q.length; i += 4) { q1.fromArray(P.q, i).slerp(q2.fromArray(Q.q, i), t).toArray(P.q, i); } for (let i = 0; i < 6; i++) P.p[i] += (Q.p[i] - P.p[i]) * t; }
const ciclo = (a, f) => a.c1 !== undefined && f > a.c1 ? a.c0 + (f - a.c0) % (a.c1 - a.c0) : Math.min(f, a.n - 1);
/* ---------- malla ---------- */
const imagen = (u, srgb, li) => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => { const t = new T.Texture(i); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; li.push(t); ok(t); }; i.src = u; });
class Cuerpo {
  // d: ficha de AJ.jugadores · J: JUG[id del vestuario] · post: ajuste de imagen del estadio
  static async crea(d, J, uP) { const c = new Cuerpo(); await c.monta(d, J, uP); return c; }
  async monta(d, J, uP) {
    this.d = d; this.A = d.sx === 'h' ? G.ANIM_h : G.ANIM_m; this.zurdo = !!d.z; this.desecha = []; const H = this.A.hues, nb = H.length, g = this.grupo = new T.Group(); this.cuerpo = new T.Group(); g.add(this.cuerpo); const esc = 1 + (d.cm - 182) * .0055; this.cuerpo.scale.set(this.zurdo ? -esc : esc, esc, esc);
    // esqueleto en reposo; las coletas cuelgan de la cabeza
    const B = this.hu = H.map(h => { const b = new T.Bone(); b.name = h[0]; b.position.set(h[2], h[3], h[4]); b.quaternion.set(h[5], h[6], h[7], h[8]).normalize(); return b; }); H.forEach((h, i) => { if (h[1] >= 0) B[h[1]].add(B[i]); }); this.cuerpo.add(B[0]); const raiz = new T.Group(); raiz.add(B[0]); raiz.updateMatrixWorld(true);
    this.coleta = J.extra.map((p, i) => { const pa = i ? B[nb + i - 1] : B[15], b = new T.Bone(), v = new T.Vector3(...p); b.quaternion.copy(pa.getWorldQuaternion(new T.Quaternion()).invert()); if (i) b.quaternion.identity(); b.position.copy(pa.worldToLocal(v)); pa.add(b); b.updateMatrixWorld(true); b.userData.q = b.quaternion.clone(); B.push(b); return b; }); this.mu = { a: 0, b: 0, va: 0, vb: 0 };
    const par = this.zurdo && H.map((h, i) => { const n = h[0].includes('Left') ? h[0].replace('Left', 'Right') : h[0].replace('Right', 'Left'), k = H.findIndex(x => x[0] === n); return k < 0 ? i : k; }); this.telas = J.telas ? new G.Telas(J.telas, H, B, par) : null; if (this.telas) B.push(...this.telas.huesos());
    const inv = B.map(b => b.matrixWorld.clone().invert()); this.cuerpo.add(B[0]);
    // zurdo: la malla se da la vuelta (menos la raqueta) y el grupo entero se refleja, así juega con la izquierda y la ropa se lee bien
    const p0 = J.u ? J.pos : crudo(J.pos, Int16Array), nv = p0.length / 3, P = new Float32Array(nv * 3), N = crudo(J.nor, Int8Array), ji = crudo(J.ji, Uint8Array), jw = crudo(J.jw, Uint8Array), ix = Array.from(crudo(J.idx, nv > 65535 ? Uint32Array : Uint16Array)); for (let i = 0; i < p0.length; i++) P[i] = J.u ? p0[i] : p0[i] / 1e4;
    if (this.zurdo) { const raq = new Uint8Array(nv); for (let i = 0; i < nv; i++) { raq[i] = ji[i * 4] === 30 && jw[i * 4] > 127 ? 1 : 0; if (raq[i]) continue; P[i * 3] *= -1; N[i * 4] *= -1; for (let k = 0; k < 4; k++) if (ji[i * 4 + k] < par.length) ji[i * 4 + k] = par[ji[i * 4 + k]]; } for (let i = 0; i < ix.length; i += 3) if (!raq[ix[i]]) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
    // coronilla: lo que sube la malla (pelo, gorra, cuernos) por encima del hueso de la cabeza, en reposo
    const deCab = B.map(b => { for (let x = b; x; x = x.parent) if (x === B[15]) return true; return false; }), yc = -inv[15].clone().invert().elements[13]; this.coron = .12; for (let i = 0; i < nv; i++) if (deCab[ji[i * 4]] && jw[i * 4] > 100) this.coron = Math.max(this.coron, P[i * 3 + 1] + yc); this.coron *= esc;
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(P, 3)); ge.setAttribute('normal', new T.BufferAttribute(N, 4, true)); ge.setAttribute('uv', new T.BufferAttribute(crudo(J.uv, Float32Array), 2)); ge.setAttribute('skinIndex', new T.BufferAttribute(ji, 4)); ge.setAttribute('skinWeight', new T.BufferAttribute(jw, 4, true)); ge.setIndex(ix);
    const srgb = new Set(J.gr.map(x => x[3])), tx = await Promise.all(J.tex.map((u, i) => imagen(u, srgb.has(i), this.desecha))), mats = []; J.gr.forEach(([a, n, tipo, c, r, s], i) => {
      ge.addGroup(a, n, i); const fino = tipo === 'pelo' || tipo === 'pestana' || tipo === 'cuerdas' || tipo === 'otro'; const m = new T.MeshPhongMaterial({ map: tx[c], shininess: tipo === 'ojo' ? 90 : tipo === 'raqueta' ? 45 : tipo === 'piel' ? 22 : 12, specular: tipo === 'ojo' ? 0x777777 : tipo === 'cuerdas' || tipo === 'pestana' ? 0 : tipo === 'ropa' ? 0x222222 : tipo === 'otro' ? 0x0c0c0c : 0x444444, side: fino ? T.DoubleSide : T.FrontSide });
      if (r >= 0) { m.normalMap = tx[r]; m.normalScale.set(1, this.zurdo ? -1 : 1); } if (s >= 0) m.specularMap = tx[s]; if (tipo === 'pelo' || tipo === 'otro') m.alphaTest = .42; if (tipo === 'pestana' || tipo === 'cuerdas') { m.transparent = true; m.depthWrite = false; m.alphaTest = .05; }
      if (uP) { m.onBeforeCompile = sh => { sh.uniforms.uP = uP; sh.fragmentShader = G.Estadio.POST + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = pow(tsPost(pow(max(outgoingLight, vec3(0.)), vec3(1. / 2.2))), vec3(2.2));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'sst'; } mats.push(m); this.desecha.push(m);
    });
    this.desecha.push(ge); const me = this.malla = new T.SkinnedMesh(ge, mats); me.castShadow = true; me.receiveShadow = true; me.frustumCulled = false; this.cuerpo.add(me); me.bind(new T.Skeleton(B, inv), new T.Matrix4());
    for (const k in this.A.dedos) B[k].quaternion.fromArray(this.A.dedos[k]).normalize(); const n = this.A.pistas.length; this.P = new Pose(n); this.V = new Pose(n); this.X = new Pose(n); this.fu = 1; this.id = -1; this.ay = 0; this.cab = null;
  }
  // an: {c, a, f, m, id} del motor
  pose(an, dt) {
    const a = an.a, A = this.A; this.dt = dt; this.an = an; if (!a) return; if (an.id !== this.id) { if (this.id >= 0) { this.V.copia(this.P); this.fu = 0; } this.id = an.id; } const P = this.P, M = marcas(a);
    if (a.L) { lee(A, a.L[0].o, M, an.f, P); if (a.L[1] && an.m > .01) { lee(A, a.L[1].o, M, an.f, this.X); mezcla(P, this.X, an.m); } } else lee(A, a.o, M, an.c === 'quieto' ? ciclo(a, an.f) : an.f, P);
    if (this.fu < 1) { this.fu = Math.min(1, this.fu + dt / Math.min(FUNDE, an.fu ?? 9)); const u = this.fu, s = u * u * (3 - 2 * u); mezcla(P, this.V, 1 - s); }
    const B = this.hu; A.pistas.forEach((h, i) => B[h].quaternion.fromArray(P.q, i * 4).normalize()); B[0].position.set(P.p[0], P.p[1], P.p[2]); B[30].position.set(P.p[3], P.p[4], P.p[5]); if (this.coleta.length) this.muelle(dt);
  }
  muelle(dt) { // la coleta va con retraso respecto a la cabeza
    const c = this.hu[15]; c.updateWorldMatrix(true, false); const p = new T.Vector3().setFromMatrixPosition(c.matrixWorld), m = this.mu; if (this.cab && dt > 0 && dt < .1) { const q = c.getWorldQuaternion(new T.Quaternion()).invert(), v = p.clone().sub(this.cab).divideScalar(dt).clampLength(0, 8), ac = v.clone().sub(this.cv || v).applyQuaternion(q); this.cv = v; m.va += (-m.a * 90 - m.va * 9) * dt + lim(ac.z, 2) * .9; m.vb += (-m.b * 90 - m.vb * 9) * dt - lim(ac.x, 2) * .9; m.a = lim(m.a + m.va * dt, .5); m.b = lim(m.b + m.vb * dt, .5); } this.cab = p;
    const e = new T.Quaternion().setFromEuler(new T.Euler(m.a * .45, 0, m.b * .45)); for (const b of this.coleta) b.quaternion.copy(b.userData.q).multiply(e);
  }
  // x,z: en el espacio del juego (x a lo largo); s: 1 mira a +x, −1 al revés
  pon(x, z, s) { this.grupo.position.set(z, 0, x); this.grupo.rotation.y = s > 0 ? 0 : Math.PI; if (this.dt > 0) this.pisa(this.dt, s > 0 ? 1 : -1); this.telas?.mueve(this.dt || 0, this.grupo, this.cuerpo.scale.x, this.cuerpo.scale.y); }
  /* Pies en el suelo (APROXIMADO, añadido): las tomas de hombre pisan clavadas, pero las de mujer (adaptadas de aquellas), los fundidos y el tirón hacia
     la bola arrastran el pie. El pie que apoya se clava donde está; si el cuerpo se le va más de un palmo, da un pasito. Cadera, rodilla y tobillo por ángulos. */
  pisa(dt, s) {
    const B = this.hu, G0 = this.grupo.position, e = this.cuerpo.scale.y, mx = this.cuerpo.scale.x * s, mz = e * s, a = this.an?.a, no = a?.k === 'dive', de = a?.desliza !== undefined && this.an.f > a.desliza - 6, st = this.pie ??= [{}, {}];
    for (let k = 0; k < 2; k++) {
      const o = st[k], b = k ? 6 : 1; if (no) { o.ya = false; continue; } QQ[0].copy(B[0].quaternion); VV[0].copy(B[0].position); for (let i = 0; i < 5; i++) { const h = B[b + i]; VV[i + 1].copy(h.position).applyQuaternion(QQ[i]).add(VV[i]); QQ[i + 1].copy(QQ[i]).multiply(h.quaternion); }
      const [, , H, K, A, P] = VV, alto = Math.min(P.y - .017, A.y - .085), x = G0.x + P.x * mx, z = G0.z + P.z * mz; let v = o.ya ? Math.hypot(x - o.x, z - o.z) / dt : 0;
      if (!o.ya || v > 16 || de) { Object.assign(o, { ya: true, cx: 0, cz: 0, dx: 0, dz: 0, t: 9, fijo: false, sube: 0, v: 0 }); v = 0; } o.x = x; o.z = z; o.v += (v - o.v) * Math.min(1, dt * 40);
      if (o.fijo) { o.cx = o.fx - x; o.cz = o.fz - z; if (alto > .05 || Math.hypot(o.cx, o.cz) > .17) { o.fijo = false; o.t = 0; o.dx = o.cx; o.dz = o.cz; } }
      if (!o.fijo) { o.t += dt; const u = Math.min(1, o.t / PASITO), q = 1 - u * u * (3 - 2 * u); o.cx = o.dx * q; o.cz = o.dz * q; if (alto < .04 && o.v < 1.6 && u >= 1) { o.fijo = true; o.fx = x; o.fz = z; o.cx = o.cz = 0; } }
      const q = Math.min(1, o.t / PASITO), va = o.fijo || alto > .06 ? 0 : Math.max(Math.min(.055, (o.v - .8) * .03), q < 1 ? Math.sin(q * Math.PI) * Math.min(.06, Math.hypot(o.dx, o.dz) * .4) : 0); o.sube += (va - o.sube) * Math.min(1, dt * 22);
      const dy = Math.max(0, -alto) + Math.max(0, o.sube - Math.max(0, alto)); if (dy < .0005 && Math.abs(o.cx) + Math.abs(o.cz) < .0005) continue;
      const N = VV[6].set(A.x + o.cx / mx, A.y + dy / e, A.z + o.cz / mz).sub(H), l1 = K.distanceTo(H), l2 = A.distanceTo(K), d = Math.max(Math.abs(l1 - l2) + .02, Math.min(l1 + l2 - .0015, N.length())); N.normalize();
      const m1 = VV[7].copy(K).sub(H), m2 = VV[8].copy(A).sub(K), po = VV[9].copy(m1).addScaledVector(N, -m1.dot(N)); if (po.lengthSq() < 1e-6) po.copy(P).sub(A).addScaledVector(N, -VV[10].copy(P).sub(A).dot(N)); po.normalize();
      const c = (l1 * l1 - l2 * l2 + d * d) / (2 * d), n1 = VV[10].copy(N).multiplyScalar(c).addScaledVector(po, Math.sqrt(Math.max(0, l1 * l1 - c * c))), n2 = VV[11].copy(N).multiplyScalar(d).sub(n1);
      q1.setFromUnitVectors(m1.normalize(), n1.normalize()); m2.applyQuaternion(q1).normalize(); q2.setFromUnitVectors(m2, n2.normalize()); const Q2 = QQ[6].copy(q1).multiply(QQ[2]), Q3 = QQ[7].copy(q2).multiply(q1).multiply(QQ[3]);
      B[b + 1].quaternion.copy(QQ[1]).invert().multiply(Q2); B[b + 2].quaternion.copy(Q2).invert().multiply(Q3); B[b + 3].quaternion.copy(Q3).invert().multiply(QQ[4]);
    }
  }
  cima() { const v = new T.Vector3().setFromMatrixPosition(this.hu[15].matrixWorld); v.y += this.coron; return v; } // punto más alto de la cabeza (tras pintar)
  mano() { const b = this.hu[22]; b.updateWorldMatrix(true, false); return new T.Vector3(.09, .02, 0).applyMatrix4(b.matrixWorld); }
  fuera() { this.grupo.removeFromParent(); for (const x of this.desecha) x.dispose(); this.malla.skeleton.dispose(); }
}
const lim = (v, m) => v < -m ? -m : v > m ? m : v;
Object.assign(G, { Cuerpo, leePose: lee, crudo });
})(window);
