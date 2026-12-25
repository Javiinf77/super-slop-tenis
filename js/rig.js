'use strict';
// ===== MODELOS IMPORTADOS: un esqueleto de verdad movido por las mismas poses que los muñecos =====
// Huesos (node_N): 2 pelvis · 16-17 tronco · 46-47 cuello y cabeza · 18-21 / 32-35 clavícula, brazo, codo y muñeca derechos / izquierdos · 9-11 / 13-15 muslo, rodilla y tobillo
const QI = new THREE.Quaternion(), ZF = new THREE.Vector3(0, 0, 1), unb64 = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
class Rig {
  constructor(id) {
    const M = this.M = MODELS[id], at = {}; M.bones.forEach(([n, , x, y, z], i) => { at[n] = V3(x, y, z); at[n].i = i; }); this.at = at;
    if (!M.geo) {
      const g = M.geo = new THREE.BufferGeometry(), set = (n, s, T, c) => g.setAttribute(n, new THREE.BufferAttribute(unb64(s, T), c)); set('position', M.pos, Float32Array, 3); set('normal', M.nor, Float32Array, 3); set('uv', M.uv, Float32Array, 2); set('skinIndex', M.ji, Uint8Array, 4); set('skinWeight', M.jw, Float32Array, 4);
      g.setIndex(new THREE.BufferAttribute(unb64(M.idx, Uint16Array), 1)); M.groups.forEach(([s, c], i) => g.addGroup(s, c, i));
    }
    M.geo.computeBoundingBox(); const top = M.geo.boundingBox.max.y;
    const H = Math.min(1.365 * Math.sqrt(at[19].y / 14.57), 3.1 * at[19].y / top), k = this.k = H / at[19].y; this.r = H / .955; this.top = top * k; // Goku (14,57 hasta el hombro) mide lo de un adulto con esta raqueta; el resto según su modelo, con la raíz para que Freezer llegue a la bola Broly quepa en la pista; los gigantes, 3,1 m como mucho
    const B = this.b = M.bones.map(() => new THREE.Bone()); this.q = B.map(() => new THREE.Quaternion()); this.p = B.map(() => V3());
    this.rest = M.bones.map(([n, p]) => p < 0 ? at[n].clone() : at[n].clone().sub(at[M.bones[p][0]])); B.forEach((b, i) => { const p = M.bones[i][1]; b.position.copy(this.rest[i]); if (p >= 0) B[p].add(b); });
    const ms = M.img.map(im => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return mat(0xffffff, { map: t, alphaTest: .4, side: 2, roughness: .75, rim: .3 }); });
    const m = this.mesh = new THREE.SkinnedMesh(M.geo, ms); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; M.bones.forEach(([, p], i) => { if (p < 0) m.add(B[i]); });
    m.bind(new THREE.Skeleton(B, M.bones.map(([n, , , , , ...f]) => f.length ? new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(...f)).multiply(new THREE.Matrix4().makeTranslation(-f[4], -f[5], -f[6])) : new THREE.Matrix4().makeTranslation(-at[n].x, -at[n].y, -at[n].z))), new THREE.Matrix4()); m.scale.setScalar(k);
    // (f: los brazos de los modelos de convertir_dae.js vienen en A: giro que los pone en T y dónde estaba el hueso)
    // lo que cuelga (colas, pelo, faldones, capa) no lo mueve ninguna pose: tiende a caer recto
    this.loose = new Set(M.bones.map(([n]) => n).filter(n => n >= 4 && n <= 7 || n >= 71 && n <= 74 || n >= 80 && n <= 90 || n >= 100 && n < 150)); this.finger = n => n >= 23 && n <= 30 ? 1 : n >= 37 && n <= 44 ? -1 : 0;
    this.len = (a, b) => at[a].distanceTo(at[b]) * k; this.palm = this.len(21, 25) * .75; this.mw = 0; this.g = null;
  }
  // rotación que lleva el hueso a→b a la dirección d partiendo del marco q0, con el mínimo giro
  aim(q0, a, b, d) { const v = this.at[b].clone().sub(this.at[a]).normalize().applyQuaternion(q0); return new THREE.Quaternion().setFromUnitVectors(v, d.clone().normalize()).multiply(q0); }
  // s: lo que ya ha calculado Character.pose, en coordenadas del cuerpo. mo: golpe capturado { k, t, fast, ball, cw }
  pose({ c, hip, hq, tq, nq, A, R, A2, L, rq, feet, fq, arm, vs, vf, hw, mo, dt, rLen }) {
    const k = this.k, at = this.at, Q = {}, leg = (at[9].y - at[11].y) * k / .52, piv = V3(hip.x * this.r, at[2].y * k + c.hy * leg, hip.z * this.r), D = (a, b, q) => at[b].clone().sub(at[a]).multiplyScalar(k).applyQuaternion(q), mix = (a, b, w) => a.clone().slerp(b, w), E = V3();
    this.follow(mo, dt); const w = this.mw, g = this.g, dn = this.dn = w && GOLPES[this.mk].len ? w : 0, wl = w * (1 - smooth(.8, 2.6, Math.hypot(vs, vf))), F = w ? this.fk(g) : null; // wl: corriendo mandan las piernas de correr
    if (w) { hq = mix(hq, g.q[0], w * .45 + wl * .55); tq = mix(tq, g.q[1], w); nq = mix(nq, g.q[2], dn || w * .5); rq = mix(rq, g.q[6].clone().multiply(this.grip), w); piv.lerp(F.piv, wl);
      // en las capturas la raqueta llega a apuntar hacia el codo, y la muñeca no da para tanto: como mucho 100° con el antebrazo
      const d = V3(0, 1, 0).applyQuaternion(rq), fa = V3(arm, 0, 0).applyQuaternion(g.q[arm < 0 ? 5 : 9]), a = d.angleTo(fa) - 1.75; if (a > 0) rq = new THREE.Quaternion().setFromAxisAngle(d.cross(fa).normalize(), a * w).multiply(rq); }
    const dir = V3(0, 1, 0).applyQuaternion(rq), T0 = mo?.ball ? mo.ball.clone().addScaledVector(dir, -rLen) : R, push = V3(), rest = V3(); // T0: dónde tiene que estar la mano en el impacto
    if (mo?.ball) { // la bola nunca está justo donde la del jugador capturado: una parte la pone el cuerpo y el resto el brazo
      rest.copy(mo.ball).sub(this.tip(mo.k)).multiplyScalar(mo.cw); push.set(clamp(rest.x * .55, -.35, .35), clamp(rest.y > 0 ? rest.y * .5 : Math.min(0, rest.y + .16) * .8, -.34 * leg, .07), clamp(rest.z * .6, -.3, .3)); rest.sub(push); piv.add(push);
    }
    Q[2] = Q[3] = Q[8] = Q[12] = hq; Q[16] = mix(hq, tq, .6); Q[17] = tq; Q[18] = w ? mix(tq, g.q[3], w) : tq; Q[32] = w ? mix(tq, g.q[7], w) : tq; Q[46] = mix(tq, nq, .5); Q[47] = nq;
    const chest = piv.clone().add(D(2, 3, hq)).add(D(3, 16, hq)).add(D(16, 17, Q[16])), sho = u => chest.clone().add(D(17, u - 1, tq)).add(D(u - 1, u, Q[u - 1]));
    if (hw) { const u = arm < 0 ? 19 : 33, d = T0.clone().sub(sho(u)), far = d.length() - (this.len(u, u + 1) + this.len(u + 1, u + 2)) * .9; if (far > 0) { d.setLength(far * hw); piv.add(d); chest.add(d); } } // si el brazo no llega a la bola, el cuerpo baja o se estira hacia ella
    // piernas
    for (const [a, b, e, x, j] of [[9, 10, 11, -1, 11], [13, 14, 15, 1, 14]]) {
      const i = x * arm < 0 ? 0 : 1, h = piv.clone().add(D(2, a, hq)), f = feet[i].clone().multiplyScalar(this.r), pole = V3(x * .18, 0, 1); f.x += x * Math.max(0, Math.abs(at[a].x) * k - .075); f.y += at[e].y * k - .005;
      if (wl) { const l = F.legs[x < 0 ? 0 : 1]; f.lerp(l.foot, wl); pole.lerp(l.pole, wl); }
      ik(h, f, this.len(a, b), this.len(b, e), pole, E); Q[a] = this.aim(wl ? mix(hq, g.q[j], wl) : hq, a, b, E.clone().sub(h)); Q[b] = this.aim(wl ? mix(Q[a], g.q[j + 1], wl) : Q[a], b, e, f.clone().sub(E)); Q[e] = wl ? mix(fq[i], g.q[j + 2], wl) : fq[i];
    }
    // brazos: arm = lado de la raqueta (-1 derecha del personaje). Primero el de la raqueta: en el revés la otra mano va detrás de ella
    let grip = null, free = null; for (const [u, x, j] of arm < 0 ? [[19, -1, 4], [33, 1, 8]] : [[33, 1, 8], [19, -1, 4]]) {
      const hit = x === arm, f = u + 1, e = u + 2, sh = sho(u), T = (hit ? R : L).clone().sub(hit ? A : A2).multiplyScalar(this.r).add(sh), l1 = this.len(u, f), l2 = this.len(f, e), pole = V3(x * .55, -.8, -.42); let hand = null;
      if (w) { const el = V3(x * l1, 0, 0).applyQuaternion(g.q[j]), wr = V3(x * l2, 0, 0).applyQuaternion(g.q[j + 1]).add(el); pole.normalize().lerp(el.clone().addScaledVector(wr, -.5).normalize(), w); T.lerp(wr.add(sh).add(hit && !dn ? V3().copy(dir).multiplyScalar(.02).add(rest) : V3()), w); }
      if (hit) T.lerp(T0, hw); else if (w && GOLPES[this.mk].two) T.lerp(grip.clone().addScaledVector(dir, .1 * this.r), w * this.g.two);
      let t = T.clone();
      if (hit) for (let z = 0; z < 3; z++) { ik(sh, t, l1, l2, pole, E); hand = this.hand(dir, t.clone().sub(E).normalize(), x); t = T.clone().sub(V3(x * this.palm, -.035, 0).applyQuaternion(hand).multiplyScalar(1 - dn)); } // la mano mueve el antebrazo y el antebrazo la mano: tres vueltas y encajan
      ik(sh, t, l1, l2, pole, E); Q[u] = this.aim(w ? mix(tq, g.q[j], w) : tq, u, f, E.clone().sub(sh)); Q[f] = this.aim(w ? mix(Q[u], g.q[j + 1], w) : Q[u], f, e, t.clone().sub(E)); if (hand && dn) hand.slerp(mix(Q[f], g.q[j + 2], .7), dn); /* bailando no hay raqueta: la mano, como la otra */ Q[e] = hand || (w ? mix(Q[f], g.q[j + 2], w * .7) : Q[f]); if (hit) grip = t.add(V3(x * this.palm, -.035, 0).applyQuaternion(hand)); else free = t;
      if (hit) { // el giro de la mano sobre el eje del brazo no cabe en la muñeca: se reparte con el codo y el hombro, como en un brazo de verdad
        const roll = (n, m, k) => { const ax = this.at[m].clone().sub(this.at[n]).normalize(), q = Q[f].clone().invert().multiply(hand); let r = 2 * Math.atan2(ax.x * q.x + ax.y * q.y + ax.z * q.z, q.w); if (n === f) { r -= Math.round((r - (this.tw || 0)) / 6.28318) * 6.28318; if (Math.abs(r) > 4) r -= Math.sign(r) * 6.28318; this.tw = r; } else r = this.tw; return new THREE.Quaternion().setFromAxisAngle(ax, r * k); };
        const a = roll(f, e, .62), b = roll(u, f, .28); Q[f].multiply(a); Q[u].multiply(b);
      }
    }
    // de rotaciones en el cuerpo a rotaciones locales, de padre a hijo
    const sway = new THREE.Quaternion().setFromEuler(new THREE.Euler(clamp(vf * .06, -.2, .5), 0, clamp(vs * .05, -.35, .35)));
    this.M.bones.forEach(([n, p], i) => {
      const P = p < 0 ? QI : this.q[p], q = this.q[i], fi = this.finger(n);
      if (Q[n]) q.copy(Q[n]); else if (fi) q.copy(P).multiply(new THREE.Quaternion().setFromAxisAngle(ZF, fi * (fi === -arm ? 1.25 - .9 * dn : .35))); else if (this.loose.has(n)) q.copy(P).slerp(sway, .35); else if (n >= 150) q.copy(Q[n < 170 ? 9 : 13]).slerp(Q[n < 170 ? 10 : 14], .5); /* bajo delantero de faldas y capas largas */ else q.copy(P);
      this.b[i].quaternion.copy(P).invert().multiply(q); if (n === 2) this.b[i].position.copy(piv).divideScalar(k).sub(p < 0 ? V3() : this.at[this.M.bones[p][0]]);
    });
    return { grip, free, rq, neck: chest.add(D(17, 46, tq)) };
  }
  // la mano cierra sobre el mango: el pulgar mira hacia la cabeza de la raqueta y los dedos siguen al antebrazo
  // si la raqueta queda casi en línea con el brazo, la muñeca no se dobla hasta romperse: el mango se cruza en la palma, como al coger una de verdad
  hand(dir, fd, x) {
    const X = fd.clone().addScaledVector(dir, -fd.dot(dir)); if (X.lengthSq() < .01) X.set(0, -1, 0).addScaledVector(dir, dir.y); X.normalize();
    const a = Math.acos(clamp(X.dot(fd), -1, 1)), over = clamp(a - .25, 0, .8), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(x), V3().crossVectors(dir, X).multiplyScalar(x), dir));
    return over ? QI.clone().slerp(new THREE.Quaternion().setFromUnitVectors(X, fd), over / a).multiply(Q) : Q;
  }

  // --- golpes capturados a jugadores de verdad (assets/golpes.js) ---
  // sigue al golpe con un poco de retardo, que hace de transición entre uno y otro; mw = cuánto manda sobre la pose normal
  follow(mo, dt = 0) {
    this.mw += ((mo ? 1 : 0) - this.mw) * (1 - Math.exp(-(mo ? 16 : 8) * dt)); if (!mo && this.mw < .01) this.mw = 0; if (!mo) return;
    const n = golpe(mo.k, mo.t), a = this.g && this.mw > .1 ? 1 - Math.exp(-(mo.fast ? 70 : 16) * dt) : 1; this.mk = mo.k; this.g ??= n; this.g.q.forEach((q, i) => q.slerp(n.q[i], a)); this.g.v = this.g.v.map((v, i) => lerp(v, n.v[i], a)); this.g.two = lerp(this.g.two ?? 0, n.two, a);
    this.grip ??= new THREE.Quaternion().fromArray(GOLPES[mo.k].grip); this.grip.slerp(new THREE.Quaternion().fromArray(GOLPES[mo.k].grip), a);
  }
  // cadera y piernas del golpe con las medidas de este modelo; el pie más bajo queda apoyado
  fk(g) {
    const at = this.at, k = this.k, L = this.len(9, 10) + this.len(10, 11), legs = [[9, 10, 11, 11, 2], [13, 14, 15, 14, 3]].map(([a, b, e, j, v]) => { const h = at[a].clone().sub(at[2]).multiplyScalar(k).applyQuaternion(g.q[0]), kn = V3(0, -this.len(a, b), 0).applyQuaternion(g.q[j]).add(h), foot = V3(0, -this.len(b, e), 0).applyQuaternion(g.q[j + 1]).add(kn); return { h, kn, foot, y: at[e].y * k + g.v[v] * L }; });
    const piv = V3(g.v[0] * L, Math.max(...legs.map(l => l.y - l.foot.y)), g.v[1] * L); for (const l of legs) { l.pole = l.kn.clone().addScaledVector(l.h, -.5).addScaledVector(l.foot, -.5); if (l.pole.lengthSq() < 1e-4) l.pole.set(0, 0, 1).applyQuaternion(g.q[0]); l.pole.normalize(); l.foot.add(piv); l.foot.y = l.y; } return { piv, legs };
  }
  // cabeza de la raqueta en el impacto capturado, para este modelo
  tip(id) {
    const T = this.tips ??= {}; if (T[id]) return T[id]; const g = golpe(id, 0), at = this.at, D = (a, b, q) => at[b].clone().sub(at[a]).multiplyScalar(this.k).applyQuaternion(q), d = V3(0, 1, 0).applyQuaternion(g.q[6].clone().multiply(new THREE.Quaternion().fromArray(GOLPES[id].grip))), wr = V3(-this.len(20, 21), 0, 0).applyQuaternion(g.q[5]);
    return T[id] = this.fk(g).piv.add(D(2, 3, g.q[0])).add(D(3, 16, g.q[0])).add(D(16, 17, g.q[0].clone().slerp(g.q[1], .6))).add(D(17, 18, g.q[1])).add(D(18, 19, g.q[3])).add(V3(-this.len(19, 20), 0, 0).applyQuaternion(g.q[4])).add(wr).addScaledVector(d, this.rLen + .02);
  }
}
// postura del golpe k a t segundos del impacto: 17 giros (cadera, tronco, cabeza, brazo derecho e izquierdo, pierna derecha e izquierda) y v = cadera x, z, altura de cada pie
function golpe(k, t) {
  const G = GOLPES[k], W = 72, d = G.d ??= unb64(G.data, Int16Array), f = clamp((t + G.pre) * G.fps, 0, d.length / W - 1.001), a = (f | 0) * W, u = f - (f | 0), q = Array.from({ length: 17 }, (_, j) => new THREE.Quaternion().fromArray(d, a + j * 4).normalize().slerp(new THREE.Quaternion().fromArray(d, a + W + j * 4).normalize(), u));
  return { q, v: [0, 1, 2, 3].map(i => lerp(d[a + 68 + i], d[a + W + 68 + i], u) / 8192), two: G.two ? smooth(.5, .2, t) : 0 };
}
