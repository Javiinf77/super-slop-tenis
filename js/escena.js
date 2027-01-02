/* Super Slop Tenis Spin — escena: luces, cámara de televisión original, bola y sombras.
   ORIGINAL: posición, ángulo, muelles y corte de la cámara SinglesTV y sus variantes; luz del jugador (PlayerLight). APROXIMADO: estela, marcas en la arcilla. */
(function (G) {
'use strict';
const T = G.THREE, lim = (v, a, b) => v < a ? a : v > b ? b : v, S = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
// [x a lo largo, altura, ángulo vertical, ángulo abierto, cuánto sigue a lo ancho]
const CAM = { tele: [-33, 9, .32502, .35106, .3], cerca: [-35, 8, .26846, .29, .4], lejos: [-34.5, 11.5, .36154, .39, .45], baja: [-30, 3.75, .25828, .28, .3] };
class Escena {
  constructor(lienzo) {
    const r = this.r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); r.outputColorSpace = T.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; this.e = new T.Scene(); this.c = new T.PerspectiveCamera(20, 1, 14.5, 900); this.modo = 'tele'; this.mira = new T.Vector3(); this.mv = new T.Vector3(); this.an = .33; this.av = 0; this.jug = [null, null]; this.tipo = 'juego';
    this.sol = new T.DirectionalLight(0xffffff, 3); this.contra = new T.DirectionalLight(0xffffff, 1); this.amb = new T.HemisphereLight(0xffffff, 0x777777, 1.5); const s = this.sol; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -13, right: 13, top: 20, bottom: -20, near: 1, far: 90 }); s.shadow.bias = -.0006; s.shadow.normalBias = .02; s.shadow.radius = 2; this.e.add(s, s.target, this.contra, this.amb);
    this.bola = new T.Mesh(new T.SphereGeometry(.033, 16, 12), new T.MeshLambertMaterial({ color: 0xd9f23a, emissive: 0x4a5a08 })); this.bola.castShadow = true; this.e.add(this.bola); const n = this.nE = 14, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); const al = new Float32Array(n * 8); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) al.set([.93, 1, .45, .42 * (1 - i / (n - 1)) ** 1.5], (i * 2 + k) * 4); g.setAttribute('color', new T.BufferAttribute(al, 4)); const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.estela = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); this.estela.frustumCulled = false; this.e.add(this.estela); this.hist = []; const mg = new T.CircleGeometry(1, 14); mg.rotateX(-Math.PI / 2); this.marcas = Array.from({ length: 24 }, () => { const m = new T.Mesh(mg, new T.MeshBasicMaterial({ color: 0x5a2410, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.y = .006; m.visible = false; m.renderOrder = -4; this.e.add(m); return m; }); this.nm = 0;
  }
  tam(w, h, cal = 1) { this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * cal); this.r.setSize(w, h, false); this.c.aspect = w / h; this.c.updateProjectionMatrix(); }
  async estadio(e) {
    const n = await G.Estadio.crea(e); if (this.es) this.es.fuera(); this.es = n; this.e.add(n.grupo); const d = n.sol, f = (e.I / .8) ** 2.2; this.sol.position.copy(d).multiplyScalar(45); this.sol.color.setRGB(...e.luz.map(S)); this.sol.intensity = 3 * f; this.contra.color.copy(this.sol.color); this.contra.position.set(-d.x, 0, -d.z); this.contra.intensity = 3 * f * e.contra * Math.hypot(d.x, d.z);
    this.amb.color.setRGB(S(e.amb[0]) * S(.945), S(e.amb[1]) * S(.914), S(e.amb[2])); this.amb.groundColor.copy(this.amb.color).multiplyScalar(.6); this.amb.intensity = 1.5; for (const m of this.marcas) m.visible = false; G.Luz.pon({ dir: d, luz: e.luz, I: e.I, contra: e.contra, amb: e.amb, id: e.id }); return n;
  }
  async jugador(i, d, J) { const c = await G.Cuerpo.crea(d, J, this.es?.uP); if (this.jug[i]) this.jug[i].fuera(); this.jug[i] = c; this.e.add(c.grupo); return c; }
  marca(x, z, v) { if (this.es?.e.sup !== 'arcilla') return; const m = this.marcas[this.nm++ % this.marcas.length]; m.visible = true; m.position.x = z; m.position.z = x; m.scale.set(.045, 1, .045 + Math.min(.05, v || 0)); m.material.opacity = .5; }
  // bola en el espacio del juego, o null
  ponBola(b, dt) {
    if (!b || b[1] < -1) { this.bola.visible = this.estela.visible = false; this.hist.length = 0; return; } const p = b.isVector3 ? b : new T.Vector3(b[2], b[1], b[0]); this.bola.visible = true; this.bola.position.copy(p); const H = this.hist; if (dt > 0) { H.unshift(p.clone()); if (H.length > this.nE) H.pop(); } const v = H.length > 2 ? H[0].distanceTo(H[1]) : 0; if (H.length > 1 && v > 3) H.length = 1; this.estela.visible = H.length > 2 && v > .12; if (!this.estela.visible) return;
    const a = this.estela.geometry.attributes.position, d = new T.Vector3(), l = new T.Vector3(); for (let i = 0; i < this.nE; i++) { const q = H[Math.min(i, H.length - 1)], w = H[Math.min(i + 1, H.length - 1)]; if (w !== q) { d.subVectors(q, w); l.subVectors(this.c.position, q).cross(d).normalize().multiplyScalar(.03 * (1 - i / this.nE)); } a.setXYZ(i * 2, q.x + l.x, q.y + l.y, q.z + l.z); a.setXYZ(i * 2 + 1, q.x - l.x, q.y - l.y, q.z - l.z); } a.needsUpdate = true;
  }
  /* muelle críticamente amortiguado, como los de la cámara del juego */
  static muelle(x, v, o, t, dt) { const w = 2 / t, e = Math.exp(-w * dt), d = x - o, q = (v + w * d) * dt; return [o + (d + q) * e, (v - w * q) * e]; }
  camara(a, b, dt, ya) { // a: jugador cercano [x,z], b: el lejano
    const [X, Y, fo, fa, sg] = CAM[this.modo] || CAM.tele, mx = a[0] * .7 + b[0] * .3, mz = a[1] * .7 + b[1] * .3, o = [lim(mz * sg, -3, 3), lim(.35 + (this.modo === 'baja' ? .7 : 0), 0, 2), mx], anch = lim((Math.abs(a[1]) - 4.5) / 3.5, 0, 1), C = this.c, M = this.mira; let an = fo + (fa - fo) * anch;
    // que siempre quepan los pies del cercano y la cabeza del lejano (APROXIMADO: el original lo hace con su propio encuadre)
    let pc = Math.atan((Y - o[1]) / (mx - X)); const pn = Math.atan(Y / Math.max(4, a[0] - .7 - X)), pf = Math.atan((Y - 2.1) / (b[0] - X)); an = lim((pn - pf) / .9, an, .46); pc = Math.max(pc, pn - an * .46); o[2] = X + (Y - o[1]) / Math.tan(pc);
   
    if (ya) { M.set(...o); this.mv.set(0, 0, 0); this.an = an; this.av = 0; this.cx = lim(mz * sg * .5, -2, 2); this.cvx = 0; } else { for (const [k, i] of [['x', 0], ['y', 1], ['z', 2]]) [M[k], this.mv[k]] = Escena.muelle(M[k], this.mv[k], o[i], .35, dt); [this.an, this.av] = Escena.muelle(this.an, this.av, an, .4, dt); [this.cx, this.cvx] = Escena.muelle(this.cx ?? 0, this.cvx ?? 0, lim(mz * sg * .5, -2, 2), .45, dt); }
    this.corre(0); C.position.set(this.cx, Y, X); C.lookAt(M); const asp = Math.max(1, 1.6 / C.aspect); C.fov = 2 * Math.atan(Math.tan(this.an / 2) * asp) * 57.2958; C.near = this.es?.e.corte || 14.5; C.updateProjectionMatrix(); if (this.es?.uG) this.es.uG.uN.value = C.near + 1;
  }
  libre(p, m, fov) { const C = this.c; C.position.set(...p); C.lookAt(...m); C.fov = fov; C.near = .15; C.updateProjectionMatrix(); if (this.es?.uG) this.es.uG.uN.value = 1.5; }
  corre(k) { const s = this.r.domElement, w = s.width, h = s.height; if (k) this.c.setViewOffset(w, h, k * w, 0, w, h); else if (this.c.view?.enabled) this.c.clearViewOffset(); }
  pinta() { this.r.render(this.e, this.c); }
}
Escena.CAM = CAM; G.Escena = Escena;
})(window);
