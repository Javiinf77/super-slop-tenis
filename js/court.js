'use strict';
// ===== PISTAS: suelo, red, gradas con público, decorado, luz y cielo de los 5 escenarios =====
const THEME = {
  cesped:   { sky: [0x3f9bff, 0xa9dcff, 0xeafaff], sun: [0xfff1d8, 2.7, [-8, 16, 13]], hemi: [0xfff8f0, 0xb9c89a, 1.35], fog: 0xcfeaff, court: '#5cbf4a', out: '#3f9a3c', wall: 0x1f6b45, stand: 0xf0ead8, seat: [0x2f8f5b, 0x277a4d], ad: ['#1f6b45', '#ffffff'] },
  arcilla:  { sky: [0x4a86e8, 0xffd9a8, 0xfff0d2], sun: [0xffe0b4, 2.8, [11, 14, 13]], hemi: [0xfff2e2, 0xe0a27c, 1.25], fog: 0xffe2bd, court: '#e07a42', out: '#c9632f', wall: 0x8c3f22, stand: 0xf6dcb6, seat: [0xd9693b, 0xc2552c], ad: ['#fff3dd', '#b3431f'] },
  interior: { sky: [0x0b0d24, 0x1a1c48, 0x2b2360], sun: [0xfff4ea, 2.5, [4, 17, 12]], hemi: [0xc9ccff, 0x7a62b0, 1.1], fog: 0x15163a, court: '#16a6a0', out: '#5a37b5', wall: 0x1b1d47, stand: 0x2a2c63, seat: [0x3d3f8c, 0x34367a], ad: ['#12133a', '#5ff2ff'], dark: true },
  exterior: { sky: [0x1f86f0, 0x7fd0ff, 0xe6fbff], sun: [0xfff3dc, 2.7, [-9, 16, 13]], hemi: [0xfffaf2, 0xb3c4d6, 1.35], fog: 0xc4ecff, court: '#2f78e0', out: '#2fa98a', wall: 0x1a4f9c, stand: 0xf5f8fc, seat: [0xffb52e, 0xff9a1f], ad: ['#1a4f9c', '#ffffff'] },
  padel:    { sky: [0x4c5bd6, 0xff9f8a, 0xffe0b0], sun: [0xffd9b2, 2.7, [10, 14, 13]], hemi: [0xffeef0, 0xc79fae, 1.25], fog: 0xffc9ae, court: '#2a6fe8', out: '#3a4a78', wall: 0x2c3560, stand: 0xf4ead9, seat: [0xff6f7d, 0xf0596a], ad: ['#ff5f72', '#ffffff'] },
};
// Escenario alrededor de la pista: el estadio propio de cada una o un mapa importado. map: [mapa de assets/mapas/, metros por unidad, x, y, z del punto del mapa que queda en el centro de la pista, giro, brillo]. La y va un poco por encima del suelo: si no, court.map quita terreno que asoma y deja huecos al lado
const DAY = { sun: [0xfff3dc, 2.7, [-9, 16, 13]], dark: false }, ENV = {
  estadio: { n: 'Estadio', sub: 'Gradas y público', tag: 'El de siempre, distinto en cada pista' },
  celula:  { n: 'Ring de Célula', sub: 'Torneo de Célula', tag: 'Al aire libre, sobre las losas del ring', T: { ...DAY, map: ['cell_games_arena', .105, 0, 15, 0], sky: [0x2f7fe0, 0x9fd4ff, 0xf2f6e8], hemi: [0xfffaf2, 0xc9bfa4, 1.35], fog: 0xe8ecd8 } },
  nave:    { n: 'Nave de Freezer', sub: 'Espacio profundo', tag: 'Sobre el casco, entre las estrellas', T: { map: ['frieza_s_spaceship', .15, 0, 2, 0], sky: [0x05040f, 0x120c2a, 0x1c1436], sun: [0xfff4ea, 2.6, [9, 16, 13]], hemi: [0xd6d2ff, 0x7a6ab0, 1.2], fog: 0x120c2a, dark: true } },
  glaciar: { n: 'Glaciar', sub: 'Polo Norte', tag: 'En una placa de hielo rodeada de icebergs', T: { ...DAY, map: ['glacier', .13, 40, 0, 20], sky: [0x3f8fe0, 0xb4e0ff, 0xf4fbff], hemi: [0xf4faff, 0xbcd6e8, 1.4], fog: 0xe4f4ff } },
  kame:    { n: 'Kame House', sub: 'Isla de la Tortuga', tag: 'En la playa, delante de la casa', T: { ...DAY, map: ['kame_house', .13, 168, 0, -10, -Math.PI / 2], sky: [0x1f86f0, 0x7fd0ff, 0xe6fbff], hemi: [0xfffaf2, 0xe0cfa0, 1.35], fog: 0xc4ecff } },
  torneo:  { n: 'Torneo Mundial', sub: 'Gran final', tag: 'Sobre el cuadrilátero, con el templo detrás', T: { ...DAY, map: ['world_tournament_stage', .12, 0, 12, 0, Math.PI], sky: [0x2f86ec, 0x9ad6ff, 0xeef8ff], hemi: [0xfffaf2, 0xd8ccb0, 1.35], fog: 0xe0f0fa } },
  otro:    { n: 'Torneo del Otro Mundo', sub: 'Entre las nubes', tag: 'Donde compiten los muertos, con la aureola puesta', T: { ...DAY, map: ['otherworld_arena', .19, 0, 1, 0], sky: [0x1f6ce0, 0x86c4ff, 0xf2faff], hemi: [0xfafcff, 0xd0ccc4, 1.35], fog: 0xdcefff } },
  palacio: { n: 'Palacio de Kami', sub: 'Sobre las nubes', tag: 'En las baldosas blancas, a un paso del vacío', T: { ...DAY, map: ['kami_s_lookout', .12, 0, 0, 180], sky: [0x1f70e0, 0x86c8ff, 0xf2faff], hemi: [0xfafcff, 0xd8dce4, 1.4], fog: 0xdcefff } },
  tiempo:  { n: 'Habitación del Tiempo', sub: 'Un año en un día', tag: 'Dos relojes de arena y un horizonte vacío', T: { ...DAY, map: ['hyperbolic_time_chamber', .12, 0, 0, -360, Math.PI, 2], sky: [0x3aa0e8, 0xb0f0ec, 0xe8fff8], hemi: [0xffffff, 0xd4ece8, 1.45], fog: 0xe4fbf6 } },
  kaioshin: { n: 'Mundo de los Kaio Shin', sub: 'El planeta sagrado', tag: 'Hierba suave y lunas enormes en el cielo', T: { ...DAY, map: ['sacred_world_of_the_kai', .12, -80, 9, 360], sky: [0x7a5ad0, 0xd8b0f0, 0xfff0f4], hemi: [0xfdf4ff, 0xb8d0a0, 1.35], fog: 0xecd8f4 } },
  infierno: { n: 'Infierno', sub: 'El mundo de Janemba', tag: 'Entre espinas y bolas de colores', T: { ...DAY, map: ['hell_janemba_', .12, -20, 4, -50, -Math.PI * .75], sky: [0x5a1420, 0xd8503c, 0xffd09a], hemi: [0xffeee0, 0xb07868, 1.35], fog: 0xd87858 } },
  namek:   { n: 'Planeta Namek', sub: 'Cielo verde y tres soles', tag: 'Hierba azul y nunca se hace de noche', T: { ...DAY, map: ['planet_namek', .12, 0, 6, 0], sky: [0x2f9a6a, 0x96e0a0, 0xe8ffd8], hemi: [0xf6ffee, 0x90c0b8, 1.35], fog: 0xccf0cc } },
  satan:   { n: 'Ciudad Satán', sub: 'Centro urbano', tag: 'En el parque, entre torres y jardines', T: { ...DAY, map: ['satan_city', .12, 0, 0, 0, Math.PI / 2], sky: [0x2f86ec, 0x9ad6ff, 0xf0f8ff], hemi: [0xfffaf2, 0xc4c8d0, 1.35], fog: 0xdcecf8 } },
  ruinas:  { n: 'Ciudad en ruinas', sub: 'El futuro de Trunks', tag: 'Lo que dejaron en pie los androides', T: { ...DAY, map: ['city_ruins', .12, -40, 0, -600, Math.PI / 2], sky: [0x6a7a94, 0xb8bcc4, 0xe6dccc], hemi: [0xf4f0ea, 0xa8a098, 1.3], fog: 0xd0ccc4 } },
  muscle:  { n: 'Torre Muscle', sub: 'La Cinta Roja', tag: 'En la nieve, al pie de la torre', T: { ...DAY, map: ['muscle_tower', .12, 0, 3, 0], sky: [0x5a86b8, 0xb8d0e4, 0xf4f8fc], hemi: [0xf4faff, 0xc8d4e0, 1.4], fog: 0xe4eef6 } },
  pinguino: { n: 'Villa Pingüino', sub: 'El pueblo de Arale', tag: '¡Ñcha! Entre casas de dibujos animados', T: { ...DAY, map: ['penguin_village', .12, -120, 4, 10, -Math.PI / 2], sky: [0x1f86f0, 0x86d2ff, 0xf0fbff], hemi: [0xfffaf2, 0xc8d8a0, 1.35], fog: 0xd4effc } },
  paozu:   { n: 'Monte Paozu', sub: 'El bosque de Goku', tag: 'En un claro, entre peñascos y abetos', T: { ...DAY, map: ['mount_paozu', .12, 20, 0, -10, Math.PI / 2], sky: [0x2f86ec, 0x9ad6ff, 0xf2faf0], hemi: [0xfffaf2, 0xb8cc98, 1.35], fog: 0xdcf0ec } },
  llanura: { n: 'Llanura', sub: 'Campo abierto', tag: 'Hierba hasta el horizonte', T: { ...DAY, map: ['plains', .12, 80, 4, -80, Math.PI / 4], sky: [0x2f86ec, 0x9ad6ff, 0xf4faec], hemi: [0xfffaf2, 0xb8cc90, 1.35], fog: 0xe0f0e4 } },
  islas:   { n: 'Islas', sub: 'Mar abierto', tag: 'En la costa, al atardecer', T: { ...DAY, map: ['islands', .12, -60, 4, 40, -Math.PI / 2], sky: [0x5a74b0, 0xd8b0c8, 0xffe2c4], hemi: [0xfff4ec, 0xb8c0a0, 1.35], fog: 0xe8d4d4 } },
  carretera: { n: 'Carretera de montaña', sub: 'Asfalto y barrancos', tag: 'Donde aparecieron los androides', T: { ...DAY, map: ['mountain_road', .12, 0, 0, 0, Math.PI / 2], sky: [0x2f80e4, 0x9ad0fa, 0xf4f4e8], hemi: [0xfffaf2, 0xc8bc98, 1.35], fog: 0xe4ece4 } },
  rocas:   { n: 'Páramo rocoso', sub: 'Tierra de combate', tag: 'Donde cayeron los primeros Saiyans', T: { ...DAY, map: ['rocky_area', .12, 0, 4, -60, -Math.PI / 4], sky: [0x2f80e4, 0xa4d4f8, 0xf8efdc], hemi: [0xfff6ea, 0xccac84, 1.35], fog: 0xeee2d0 } },
  desierto: { n: 'Desierto', sub: 'Arena y sol', tag: 'Dunas, roca y ni una sombra', T: { ...DAY, map: ['desert', .12, 0, 3, 0], sky: [0x2f86ec, 0xb0dcf8, 0xfff0d0], hemi: [0xfff8ea, 0xdcc08c, 1.4], fog: 0xf6e6c4 } },
};
const ADS = ['SUPER SLOP', 'BOLA-COLA', 'RAQUETÓN', 'TURBO ZUMO', 'PLÁTANO+', 'ZAPAS NUBE', 'CHURROMANÍA', 'ÑAM!'];
const Rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
// caja redondeada
const rbox = (w, h, d, r = .08, s = 2) => new THREE.RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

class Court {
  constructor(id, renderer, env = 'estadio') {
    const C = this.C = COURTS[id], T = this.T = { ...THEME[id], ...ENV[env].T }, G = this.group = new THREE.Group(), R = this.R = Rng(77 + id.length * 13); this.id = id; this.env = env; this.t = 0; this.excite = .15; this.anim = [];
    this.scene = new THREE.Scene(); this.scene.add(G); this.scene.fog = new THREE.Fog(T.fog, 60, 190);
    // luz
    const h = new THREE.HemisphereLight(...T.hemi); G.add(h); const s = this.sun = new THREE.DirectionalLight(T.sun[0], T.sun[1]); s.position.set(...T.sun[2]).multiplyScalar(1.6); s.castShadow = true;
    const k = C.padel ? 13 : 19; Object.assign(s.shadow.camera, { left: -15, right: 15, top: k, bottom: -k, near: 5, far: 70 }); s.shadow.mapSize.set(1024, 2048); s.shadow.normalBias = .03; s.shadow.bias = -.0004; s.shadow.radius = 3; s.shadow.intensity = .72; G.add(s, s.target);
    this.sky(renderer); this.floor(); this.net(); C.padel ? this.cage() : this.walls(); if (T.map) { this.crowd = []; this.crowdU = { t: {}, e: {} }; } else { this.stands(); this[id](); }
    if (!C.padel) this.umpire();
    // solo proyecta sombra lo que está junto a la pista
    G.updateMatrixWorld(true); const v = V3(); G.traverse(o => { if (!o.isMesh) return; v.setFromMatrixPosition(o.matrixWorld); if (Math.abs(v.x) > 9 || Math.abs(v.z) > 13 || v.y > 5) o.castShadow = false; if (Math.abs(v.x) > 11 || Math.abs(v.z) > 20) o.receiveShadow = false; });
    this.compact(); if (T.map) { renderer.localClippingEnabled = true; this.map(...T.map); }
  }
  // Funde en una sola malla todo lo que está quieto y comparte aspecto: de ~200 llamadas de dibujo a unas decenas
  compact() {
    const G = this.group, skip = new Set([this.netM]), nearOf = new Map(), list = [], by = new Map(); this.ump?.root.traverse(o => skip.add(o)); for (const s in this.near || {}) for (const o of this.near[s]) nearOf.set(o, s);
    const look = m => [m.type, m.color?.getHex(), m.roughness, m.metalness, m.emissive?.getHex(), m.emissiveIntensity, m.map?.uuid, m.emissiveMap?.uuid, m.side, m.transparent, m.opacity, m.depthWrite, m.alphaTest, m.toneMapped, m.vertexColors, m.flatShading, m.blending, m.envMapIntensity, m.userData.rim, JSON.stringify(m.defines)].join();
    const M0 = new Map(), rel = new Map(); G.traverse(o => M0.set(o, o.matrixWorld.clone()));
    G.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !skip.has(o) && o.visible && !o.renderOrder && !Array.isArray(o.material) && !o.material.isShaderMaterial) list.push([o, o.matrixWorld.clone(), o.geometry.attributes.position.version, look(o.material), o.matrixWorld.clone()]); });
    for (const t of [2.3, 7.9]) { for (const f of this.anim) f(t, 1); G.updateMatrixWorld(true); for (const e of list) { const o = e[0]; if (o && !o.matrixWorld.equals(e[1]) && o.parent !== G) { let a = o; while (a.parent !== G && !a.parent.matrixWorld.equals(M0.get(a.parent))) a = a.parent; const r = a.matrixWorld.clone().invert().multiply(o.matrixWorld), r0 = M0.get(a).clone().invert().multiply(e[4]); if (a !== o && r.elements.every((v, i) => Math.abs(v - r0.elements[i]) < 1e-3)) { rel.set(o, [a, r0]); e[1] = o.matrixWorld.clone(); } } } // se mueve en bloque con su grupo (copas de palmera, globo): se funde dentro de él
      for (const e of list) if (e[0] && (!e[0].matrixWorld.equals(e[1]) || e[0].geometry.attributes.position.version !== e[2] || look(e[0].material) !== e[3])) e[0] = null; } // lo que se anima no se toca
    for (const f of this.anim) f(0, .15); G.updateMatrixWorld(true);
    for (const [o, M1, , k] of list) { if (!o) continue; const R = rel.get(o), M = R ? R[1] : M1; if (M.determinant() < 0) continue; const n = nearOf.get(o) || '', key = [R ? R[0].uuid : '', k, o.castShadow, o.receiveShadow, n, o.material.transparent ? Math.sign(Math.round(M.elements[12])) + '/' + Math.sign(Math.round(M.elements[14])) : ''].join('|'); if (!by.has(key)) by.set(key, []); by.get(key).push([o, M, n, R ? R[0] : G]); }
    for (const L of by.values()) {
      if (L.length < 2) continue; const m = L[0][0].material, keep = new Set(['position', 'normal', ...(m.map || m.emissiveMap ? ['uv'] : []), ...(m.vertexColors ? ['color'] : [])]);
      const gs = L.map(([o, M]) => { const g = o.geometry.clone(); for (const a in g.attributes) if (!keep.has(a)) g.deleteAttribute(a); g.morphAttributes = {}; if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g.applyMatrix4(M); }), r = new THREE.Mesh(THREE.mergeGeometries(gs), m);
      r.castShadow = L[0][0].castShadow; r.receiveShadow = L[0][0].receiveShadow; for (const [o] of L) { o.geometry.dispose(); o.removeFromParent(); for (const c of [...o.children]) L[0][3].attach(c); } gs.forEach(g => g.dispose()); L[0][3].add(r);
      const n = L[0][2]; if (n) { const S = new Set(L.map(e => e[0])); this.near[n] = this.near[n].filter(o => !S.has(o)); this.near[n].push(r); }
    }
  }
  // Mapa importado: trae la luz pintada en los vértices, así que ni la recibe ni da sombra
  map(id, s, cx, cy, cz, ry = 0, lum = 1) {
    const M = MAPS[id], G = new THREE.Group(), lin = new THREE.Color(), un = (b, T) => new T(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer); G.scale.setScalar(s); G.rotation.y = ry; G.position.set(-cx * s, -cy * s - .06, -cz * s).applyAxisAngle(V3(0, 1, 0), ry); this.group.add(G); G.updateMatrixWorld(true); const { bx, bz } = this.C, v = V3();
    const tx = M.tex.map(([ws, wt, u]) => { const i = new Image(), t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = ws; t.wrapT = wt; t.anisotropy = 8; i.onload = () => { t.needsUpdate = true; }; i.src = u; return t; });
    const cut = [V3(1), V3(-1), V3(0, 0, 1), V3(0, 0, -1)].map(n => new THREE.Plane(n, -(n.x ? bx + .7 : bz + .7))); // las capas del suelo van después de la pista: dentro de la tarima no se pintan
    for (const p of M.prims) {
      const g = new THREE.BufferGeometry(), c8 = un(p.col, Uint8Array), c = new Float32Array(c8.length); for (let i = 0; i < c.length; i += 4) { lin.setRGB(...[0, 1, 2].map(k => Math.min(1, c8[i + k] / 255 * lum)), THREE.SRGBColorSpace); c[i] = lin.r; c[i + 1] = lin.g; c[i + 2] = lin.b; c[i + 3] = c8[i + 3] / 255; }
      g.setAttribute('position', new THREE.BufferAttribute(un(p.pos, Float32Array), 3)); g.setAttribute('uv', new THREE.BufferAttribute(un(p.uv, Float32Array), 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const P = un(p.pos, Float32Array), at = i => v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(G.matrixWorld), I = un(p.idx, p.big ? Uint32Array : Uint16Array);
      g.setIndex(new THREE.BufferAttribute(I.filter((_, i) => { const t = i - i % 3, c = [0, 1, 2].map(k => at(I[t + k]).toArray()), m = k => (c[0][k] + c[1][k] + c[2][k]) / 3, y = Math.max(c[0][1], c[1][1], c[2][1]); return y > 14 || !(c.every(q => Math.abs(q[0]) < bx + .7 && Math.abs(q[2]) < bz + .7) || (Math.abs(m(0)) < bx + 1.6 && Math.abs(m(2)) < bz + 1.6 && y > .1)); }), 1)); // fuera lo que tapa la tarima y los arbustos y piedras que atraviesan la pista
      const over = p.l === 'overlays', fade = c8.some((a, i) => i % 4 === 3 && a < 250), mask = p.a === 'MASK', soft = p.a === 'BLEND' || fade && (over || mask), m = new THREE.MeshBasicMaterial({ map: tx[p.t] || null, vertexColors: true, side: 2, fog: false, transparent: soft, alphaTest: mask ? fade ? .05 : .5 : 0, depthWrite: p.dw && (mask || !soft), clippingPlanes: over ? cut : null, clipIntersection: true, polygonOffset: over, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      const o = new THREE.Mesh(g, m); o.renderOrder = -9 + p.o / 1e4; G.add(o);
    }
    this.add(new THREE.BoxGeometry(bx * 2 + 1.4, 14, bz * 2 + 1.4), mat(this.T.out, { roughness: .9, rim: 0 }), 0, -7.03, 0, false); // tarima: tapa los desniveles del terreno bajo la pista
  }
  add(g, m, x, y, z, cast = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; this.group.add(o); return o; }
  sky(renderer) {
    const [a, b, c] = this.T.sky, tex = canvasTex(8, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, hex(a)); q.addColorStop(.36, hex(b)); q.addColorStop(.5, hex(c)); q.addColorStop(1, hex(c)); g.fillStyle = q; g.fillRect(0, 0, w, h); });
    const o = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 24), new THREE.MeshBasicMaterial({ map: tex, side: 1, depthWrite: false })); o.material.defines = { NOFOG: 1 }; o.renderOrder = -10; this.group.add(o);
    // entorno para reflejos y ambiente suave
    const es = new THREE.Scene(); es.add(new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ map: tex, side: 1 }))); const fl = new THREE.Mesh(new THREE.CircleGeometry(170, 24), new THREE.MeshBasicMaterial({ color: this.T.court })); fl.rotation.x = -Math.PI / 2; fl.position.y = -20; es.add(fl);
    const l = new THREE.Mesh(new THREE.SphereGeometry(22, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(this.T.sun[0]).multiplyScalar(5) })); l.position.set(...this.T.sun[2]).normalize().multiplyScalar(130); es.add(l);
    const pm = new THREE.PMREMGenerator(renderer); this.scene.environment = pm.fromScene(es, .03).texture; this.scene.environmentIntensity = this.T.dark ? .6 : .32; pm.dispose();
  }
  floor() {
    const { C, T, R } = this, w = C.bx * 2 + .8, d = C.bz * 2 + .8, px = C.padel ? 48 : 34, id = this.id, W = C.wD;
    const tex = canvasTex(w * px | 0, d * px | 0, (g, cw, chh) => {
      const X = x => (x + w / 2) * px, Z = z => (z + d / 2) * px, rect = (x0, z0, x1, z1) => g.fillRect(X(x0), Z(z0), (x1 - x0) * px, (z1 - z0) * px);
      g.fillStyle = T.out; g.fillRect(0, 0, cw, chh); g.fillStyle = T.court;
      if (id === 'cesped') { for (let i = 0; i * 1.32 < d; i++) { g.fillStyle = i % 2 ? '#57b947' : '#6bcb55'; g.fillRect(0, i * 1.32 * px, cw, 1.33 * px); } g.globalAlpha = .16; for (let i = 0; i < 26000; i++) { g.fillStyle = R() < .5 ? '#2f8a30' : '#c4f08a'; g.fillRect(R() * cw, R() * chh, 1.5, 4 + R() * 4); } g.globalAlpha = 1; for (const s of [-1, 1]) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(196,178,96,${R() * .05})`; g.beginPath(); g.ellipse(X((R() + R() - 1) * 3), Z(s * (C.L + .4 + (R() - .5) * 1.6)), 30 + R() * 34, 14 + R() * 12, 0, 0, 7); g.fill(); } }
      else {
        rect(-W, -C.L, W, C.L);
        if (id === 'arcilla') { g.fillStyle = '#db7340'; g.fillRect(0, 0, cw, chh); for (let i = 0; i < 1100; i++) { g.fillStyle = R() < .5 ? 'rgba(255,190,130,.05)' : 'rgba(150,60,25,.05)'; g.beginPath(); g.ellipse(R() * cw, R() * chh, 20 + R() * 90, 8 + R() * 26, R() * 3, 0, 7); g.fill(); } g.lineWidth = 1; for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(255,215,170,.10)'; const x = R() * cw, y = R() * chh; g.beginPath(); g.arc(x, y + 200, 200 + R() * 60, 4.3, 5.1); g.stroke(); } }
        if (id === 'interior') { g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 3; for (let i = -40; i < 60; i++) { g.beginPath(); g.moveTo(i * 60, 0); g.lineTo(i * 60 + 700, chh); g.stroke(); } g.clearRect(0, 0, 0, 0); g.fillStyle = T.court; rect(-W, -C.L, W, C.L); }
        if (id === 'padel') { g.fillStyle = T.court; g.fillRect(0, 0, cw, chh); }
        g.globalAlpha = .045; for (let i = 0; i < 40000; i++) { g.fillStyle = R() < .5 ? '#fff' : '#000'; g.fillRect(R() * cw, R() * chh, 1.3, 1.3); } g.globalAlpha = 1;
        if (id === 'padel') for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,232,190,${R() * .05})`; g.beginPath(); g.ellipse(R() * cw, R() * chh, 14 + R() * 50, 10 + R() * 24, R() * 3, 0, 7); g.fill(); }
      }
      if (id === 'interior' || id === 'exterior') { g.save(); g.fillStyle = 'rgba(255,255,255,.22)'; g.font = `800 ${1.5 * px}px Fredoka, sans-serif`; g.textAlign = 'center'; g.fillText('SUPER SLOP', cw / 2, Z(C.L + 3.6)); g.translate(cw / 2, Z(-C.L - 3.6)); g.rotate(Math.PI); g.fillText('SUPER SLOP', 0, 0); g.restore(); }
    });
    const m = id === 'interior' ? new THREE.MeshStandardMaterial({ map: tex, roughness: .32 }) : new THREE.MeshLambertMaterial({ map: tex }), f = this.add(new THREE.PlaneGeometry(w, d), m, 0, 0, 0, false); f.rotation.x = -Math.PI / 2;
    // líneas como geometría: nítidas a cualquier distancia
    const L = [], ln = (x, z, sx, sz) => { const g = new THREE.PlaneGeometry(sx, sz); g.rotateX(-Math.PI / 2); g.translate(x, .006, z); L.push(g); }, t = .07;
    if (C.padel) for (const s of [-1, 1]) { ln(0, s * C.svc, 10, t); ln(0, s * (C.svc + .2) / 2, t, C.svc + .2); }
    else for (const s of [-1, 1]) { ln(0, s * C.L, C.wD * 2 + t, t * 1.4); ln(0, s * C.svc, C.wS * 2, t); ln(s * C.wD, 0, t, C.L * 2); ln(s * C.wS, 0, t, C.L * 2); ln(0, s * (C.L - .12), t, .24); if (s > 0) ln(0, 0, t, C.svc * 2); }
    this.add(THREE.mergeGeometries(L), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, 0, false);
    if (T.map) return; const ground = this.add(new THREE.CircleGeometry(175, 40), new THREE.MeshStandardMaterial({ color: { cesped: 0x69b84e, arcilla: 0xd9a868, interior: 0x14153a, exterior: 0xe8d9ae, padel: 0xc9a58e }[id], roughness: 1 }), 0, -.06, 0, false); ground.rotation.x = -Math.PI / 2; this.ground = ground;
  }
  net() {
    const C = this.C, w = C.padel ? 5 : 6.1, tex = canvasTex(64, 64, (g) => { g.strokeStyle = 'rgba(25,28,40,.95)'; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64); }); tex.wrapS = tex.wrapT = 1000; tex.repeat.set(w * 2 / .11, 8);
    const g = new THREE.PlaneGeometry(w * 2, 1, 60, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, (p.getY(i) + .5) * netH(x)); } this.netBase = p.array.slice();
    this.netM = this.add(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: 2, roughness: .9, alphaTest: .25 }), 0, 0, 0); this.netHit = { a: 0, x: 0, t: 0 };
    const pts = []; for (let i = 0; i <= 24; i++) { const x = lerp(-w, w, i / 24); pts.push(V3(x, netH(x), 0)); }
    const tape = this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .04, 8), mat(0xffffff), 0, 0, 0); tape.scale.z = .8; this.tape = tape; this.add(rbox(.06, .9, .025, .01), mat(0xffffff), 0, .45, 0);
    if (!C.padel) for (const s of [-1, 1]) { this.add(new THREE.CylinderGeometry(.06, .06, 1.14, 16), mat(0x2f4f43, { metalness: .3, roughness: .4 }), s * w, .57, 0); this.add(new THREE.SphereGeometry(.085, 16, 12), mat(0xffd23f), s * w, 1.16, 0); }
  }
  adTex(w) { const [a, b] = this.T.ad, R = this.R, n = Math.max(1, Math.round(w / 5)); return canvasTex(n * 320, 72, (g, W) => { g.fillStyle = a; g.fillRect(0, 0, W, 72); g.fillStyle = b; g.font = '700 44px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < n; i++) g.fillText(ADS[R() * ADS.length | 0], i * 320 + 160, 40, 290); }); }
  walls() {
    const { C, T } = this, m = mat(T.wall, { roughness: .8 }), H = 1.05;
    for (const [w, x, z, r] of [[C.bx * 2 + 1.2, 0, -C.bz - .35, 0], [C.bx * 2 + 1.2, 0, C.bz + .35, Math.PI], [C.bz * 2 + 1.2, -C.bx - .35, 0, Math.PI / 2], [C.bz * 2 + 1.2, C.bx + .35, 0, -Math.PI / 2]]) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; this.group.add(g); const b = mesh(rbox(w, H, .3, .1), m, 0, H / 2, 0, g); b.castShadow = false;
      const ad = mesh(new THREE.PlaneGeometry(w - .6, .72), (tx => new THREE.MeshStandardMaterial({ map: tx, roughness: .6, ...(T.dark ? { emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .9 } : {}) }))(this.adTex(w)), 0, .52, .158, g); ad.castShadow = false;
      mesh(rbox(w, .09, .4, .04), mat(0xffffff), 0, H, 0, g).castShadow = false;
    }
  }
  cage() { // jaula de pádel
    const st = mat(0x2a3050, { metalness: .4, roughness: .4 }), post = (x, z, h) => this.add(rbox(.09, h, .09, .02), st, x, h / 2, z), bar = (x, y, z, w, d) => this.add(rbox(w, .06, d, .02), st, x, y, z);
    const glass = (w, h, x, y, z, ry) => { const o = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: .13, roughness: .03, metalness: 0, side: 2, depthWrite: false, envMapIntensity: 1.6 }), x, y, z, false); o.rotation.y = ry; o.receiveShadow = false; return o; };
    const mt = canvasTex(64, 64, g => { g.strokeStyle = 'rgba(40,48,80,.9)'; g.lineWidth = 4; g.strokeRect(0, 0, 64, 64); }); mt.wrapS = mt.wrapT = 1000;
    const wire = (w, h, x, y, z, ry) => { const t = mt.clone(); t.repeat.set(w / .16, h / .16); const o = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, side: 2, depthWrite: false, opacity: .75 }), x, y, z, false); o.rotation.y = ry; return o; };
    this.near = { '-1': [], 1: [] };
    for (const s of [-1, 1]) {
      const n0 = this.group.children.length, z = s * 10.03; for (let i = 0; i <= 5; i++) post(-5 + i * 2, z, 4); bar(0, 3, z, 10.1, .06); bar(0, 4, z, 10.1, .06); for (let i = 0; i < 5; i++) glass(1.94, 3, -4 + i * 2, 1.5, z, 0); wire(10, 1, 0, 3.5, z, 0); this.near[s] = this.group.children.slice(n0);
      for (const q of [-1, 1]) { const x = q * 5.03; for (const [zz, h] of [[8, 4], [6, 3], [4, 3], [2, 3]]) post(x, s * zz, h); post(x, s * .9, 2.2);
        glass(1.94, 3, x, 1.5, s * 9, Math.PI / 2); glass(1.94, 2, x, 1, s * 7, Math.PI / 2); wire(2, 1, x, 3.5, s * 9, Math.PI / 2); wire(2, 1, x, 2.5, s * 7, Math.PI / 2); wire(5.1, 3, x, 1.5, s * 3.45, Math.PI / 2);
        bar(x, 4, s * 9, .06, 2); bar(x, 3, s * 4.5, .06, 7.1); bar(x, 2, s * 7, .06, 2); this.add(new THREE.CylinderGeometry(.07, .09, 7, 12), st, q * 5.6, 3.5, s * 6); const l = this.add(rbox(.9, .18, .5, .06), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0cf, emissiveIntensity: 1.7 }), q * 5.35, 7, s * 6); l.rotation.z = q * .3; }
    }
  }
  // Gradas con público instanciado; saltan más cuanto mayor es la emoción
  stands() {
    const { C, T, R } = this, big = !C.padel, rows = big ? 9 : 4, seats = [], geo = [[], [], []];
    const side = (w, dist, ry, n = rows) => { const m4 = new THREE.Matrix4().makeRotationY(ry); for (let i = 0; i < n; i++) { const h = .75 + i * .52, z = -dist - i * .95, ww = w + i * (big ? 1.7 : 0), g = rbox(ww, h, 1, .06, 1); g.translate(0, h / 2, z); g.applyMatrix4(m4); geo[0].push(g); const b = rbox(ww - .2, .16, .5, .06, 1); b.translate(0, h + .08, z - .1); b.applyMatrix4(m4); geo[1 + i % 2].push(b); const k = Math.floor((ww - .6) / .78); for (let j = 0; j < k; j++) if (R() < .86) seats.push(V3(-ww / 2 + .6 + j * .78 + (R() - .5) * .14, h + .12, z - .08).applyMatrix4(m4)); } };
    if (big) { side(C.bx * 2 + 1.5, C.bz + 1.3, 0); side(C.bx * 2 + 1.5, C.bz + 1.3, Math.PI, 5); side(C.bz * 2 + 1.5, C.bx + 1.3, Math.PI / 2); side(C.bz * 2 + 1.5, C.bx + 1.3, -Math.PI / 2); } else { side(16, 7.6, Math.PI / 2); side(16, 7.6, -Math.PI / 2); side(9, 12.6, 0); }
    [T.stand, ...T.seat].forEach((c, i) => { this.add(THREE.mergeGeometries(geo[i]), new THREE.MeshLambertMaterial({ color: c }), 0, 0, 0, false).receiveShadow = false; });
    for (let i = seats.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [seats[i], seats[j]] = [seats[j], seats[i]]; } // barajado: con calidad baja se dibuja solo una parte y no quedan huecos en bloque
    const n = seats.length, body = new THREE.CapsuleGeometry(.2, .26, 2, 8), hd = new THREE.SphereGeometry(.2, 7, 5), hr = new THREE.SphereGeometry(.215, 7, 3, 0, 6.3, 0, 1.75), u = this.crowdU = { t: { value: 0 }, e: { value: 0 } };
    const cm = () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = s => { s.uniforms.uT = u.t; s.uniforms.uE = u.e; s.vertexShader = 'uniform float uT, uE;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float cp = instanceMatrix[3].x * 7.3 + instanceMatrix[3].z * 5.1; transformed.y += abs(sin(uT * (5. + fract(cp) * 2.) + cp)) * uE * .42 + sin(uT * 1.7 + cp) * .015; transformed.x += sin(uT * 2.3 + cp * 1.7) * .03;`); }; return m; };
    const I = [new THREE.InstancedMesh(body, cm(), n), new THREE.InstancedMesh(hd, cm(), n), new THREE.InstancedMesh(hr, cm(), n)], m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), pal = PAL.cloth;
    seats.forEach((p, i) => { q.setFromAxisAngle(V3(0, 1, 0), Math.atan2(-p.x, -p.z)); const s = .9 + R() * .22, sc = V3(s, s, s); m.compose(p.clone().add(V3(0, .3, 0)), q, sc); I[0].setMatrixAt(i, m); I[0].setColorAt(i, c.set(pal[R() * pal.length | 0]).lerp(new THREE.Color(0xffffff), .12)); m.compose(p.clone().add(V3(0, .82, 0)), q, sc); I[1].setMatrixAt(i, m); I[1].setColorAt(i, c.set(PAL.skin[R() * 6 | 0])); m.compose(p.clone().add(V3(0, .845, -.0)), q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), -.35)), sc); I[2].setMatrixAt(i, m); I[2].setColorAt(i, c.set(R() < .2 ? pal[R() * pal.length | 0] : PAL.hair[R() * 7 | 0])); });
    this.crowd = I; this.crowdN = n; for (const o of I) { o.frustumCulled = false; this.group.add(o); }
  }
  umpire() {
    const w = mat(0xffffff), x = -7.1, g = new THREE.Group(); g.position.set(x, 0, 0); g.rotation.y = Math.PI / 2; this.group.add(g);
    for (const [a, b] of [[-.4, -.35], [.4, -.35], [-.4, .35], [.4, .35]]) mesh(new THREE.CylinderGeometry(.04, .05, 1.9, 10), w, a, .95, b, g); for (let i = 0; i < 4; i++) mesh(rbox(.8, .05, .09, .02), w, 0, .35 + i * .42, .36, g); mesh(rbox(.95, .1, .85, .04), mat(this.T.wall), 0, 1.92, 0, g); mesh(rbox(.95, .8, .1, .05), mat(this.T.wall), 0, 2.3, -.4, g);
    const u = this.ump = new Character({ ...LOOK0, hair: 2, hairC: 7, shirt: 10, shirt2: 12, pat: 4, short: 12, bottom: 2, shoe: 12, hat: 2, hatC: 12, glass: 3, beard: 1, h: .3 }); u.racket.visible = false; u.root.position.set(0, 1.28, .12); g.add(u.root); u.root.traverse(o => { o.castShadow = false; if (o.isMesh) for (const m of [].concat(o.material)) m.fog = true; });
  }
  tree(x, z, s = 1, c = 0x3fa045, kind = 0) {
    const tr = mat(0x8a5a34, { roughness: .9 }), lf = mat(c, { roughness: .85, rim: .35 }), g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); this.group.add(g); const R = this.R;
    if (kind === 0) { mesh(new THREE.CylinderGeometry(.22, .34, 2.4, 10), tr, 0, 1.2, 0, g); for (const [a, b, d, r] of [[0, 3.6, 0, 1.6], [1, 3, .3, 1.1], [-1, 3.1, -.2, 1.15], [.2, 3, 1, 1.05], [-.2, 4.7, .1, 1.05]]) mesh(new THREE.SphereGeometry(r, 12, 9), lf, a, b, d, g); }
    if (kind === 1) { mesh(new THREE.CylinderGeometry(.15, .2, 1, 8), tr, 0, .5, 0, g); const o = mesh(new THREE.SphereGeometry(1, 18, 18), lf, 0, 4, 0, g); o.scale.set(.85, 3.6, .85); }
    if (kind === 2) { const cu = new THREE.CatmullRomCurve3([V3(), V3(.15, 2, 0), V3(.5, 4, 0), V3(1.1, 5.8, 0)]); mesh(new THREE.TubeGeometry(cu, 14, .16, 8), tr, 0, 0, 0, g); const top = new THREE.Group(); top.position.set(1.1, 5.8, 0); g.add(top); for (let i = 0; i < 9; i++) { const l = new THREE.Group(); l.rotation.y = i / 9 * 6.283 + R() * .2; top.add(l); const f = mesh(deform(new THREE.SphereGeometry(1, 14, 8), v => { const k = (v.x + 1) / 2; v.x = k * 2.6; v.z *= .36 * Math.sin(Math.min(1, k * 1.05) * 3.0 + .1); v.y = v.y * .05 + Math.sin(k * 2.2) * .55 - k * k * 1.15; }), lf, 0, 0, 0, l); void f; } for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(.17, 10, 8), tr, Math.sin(i * 2.1) * .22, -.12, Math.cos(i * 2.1) * .22, top); this.anim.push(t => { top.rotation.z = Math.sin(t * 1.1 + x) * .05; }); }
  }
  clouds(n, y = 42, c = 0xffffff) { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 1, emissive: c, emissiveIntensity: .25 }), R = this.R; m.defines.NOFOG = 1; for (let i = 0; i < n; i++) { const g = new THREE.Group(), a = -Math.PI + i / n * 6.283 + R() * .4; g.position.set(Math.sin(a) * (110 + R() * 30), y + R() * 26, Math.cos(a) * (110 + R() * 30)); g.lookAt(0, y, 0); for (let j = 0; j < 6; j++) { const o = mesh(new THREE.SphereGeometry(5 + R() * 4.5, 16, 12), m, (j - 2.5) * 5.2, R() * 3 - Math.abs(j - 2.5) * 1.2, R() * 3, g); o.scale.y = .62; o.castShadow = o.receiveShadow = false; } this.group.add(g); this.anim.push(t => { g.position.x += .003; void t; }); } }
  flags(cols, z = -29, y = 7.4) { for (let i = 0; i < 7; i++) { const x = (i - 3) * 5, p = this.add(new THREE.CylinderGeometry(.06, .06, 5, 8), mat(0xffffff), x, y, z, false); void p; const g = new THREE.PlaneGeometry(1.9, 1.15, 12, 1), f = this.add(g, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], side: 2, roughness: .8 }), x + .98, y + 1.85, z, false), b = g.attributes.position.array.slice(); this.anim.push(t => { const q = g.attributes.position; for (let k = 0; k < q.count; k++) q.setZ(k, Math.sin(b[k * 3] * 3.2 - t * 5 + i) * .16 * (b[k * 3] + .95)); q.needsUpdate = true; }); } }

  cesped() {
    this.flags([0x6b3fb5, 0x2f8f5b, 0xffffff]); this.clouds(9);
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = 44 + (i % 3) * 5; this.tree(Math.sin(a) * r * .95, Math.cos(a) * r - 4, 1.5 + this.R() * .7, [0x3f9d44, 0x57b04c, 0x2f8a45][i % 3]); }
    const w = mat(0xf7f1e2), rf = mat(0x2f6e58), z = -36; this.add(rbox(17, 7, 5, .3), w, 0, 5.5, z); const roof = this.add(new THREE.CylinderGeometry(.6, 4.4, 3, 4), rf, 0, 10.4, z); roof.rotation.y = Math.PI / 4; roof.scale.set(2.8, 1, 1); this.add(rbox(3.4, 7, 3.4, .2), w, 0, 12, z); const r2 = this.add(new THREE.ConeGeometry(2.8, 3.2, 4), rf, 0, 17, z); r2.rotation.y = Math.PI / 4;
    const c = this.add(new THREE.CylinderGeometry(1.2, 1.2, .2, 32), mat(0xffffff), 0, 13.4, z + 1.75); c.rotation.x = Math.PI / 2; for (const [l, sp] of [[.9, .5], [.62, .06]]) { const h = new THREE.Group(); h.position.set(0, 13.4, z + 1.9); mesh(rbox(.12, l, .05, .02), mat(0x22252f), 0, l / 2, 0, h); this.group.add(h); this.anim.push(t => { h.rotation.z = -t * sp; }); }
    for (let i = 0; i < 6; i++) this.add(rbox(1.3, 2, .2, .1), mat(0x7fb5d8, { roughness: .2 }), -7 + i * 2.8, 6.4, z + 2.55); const hg = mat(0x2f8a3f, { roughness: .95, rim: .3 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) this.add(new THREE.SphereGeometry(.48, 14, 10), hg, s * 9.5, .3, -16 + i * 4, true);
  }
  arcilla() {
    this.flags([0xffd23f, 0xd9693b, 0xffffff]); this.clouds(6, 46, 0xffe6cf);
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; this.tree(Math.sin(a) * 42, Math.cos(a) * 46 - 3, 1.2 + this.R() * .6, [0x4f7a3a, 0x7d9a4c][i % 2], i % 3 ? 1 : 0); }
    const w = mat(0xf8e6c8), dk = mat(0xb0653c), rf = mat(0xc9562e); for (let i = -5; i <= 5; i++) { const g = new THREE.Group(); g.position.set(i * 4.6, 0, -33); this.group.add(g); for (const s of [-1, 1]) mesh(rbox(1.1, 9, 1.6, .12), w, s * 2.05, 4.5, 0, g); mesh(rbox(5, 2, 1.6, .12), w, 0, 9.6, 0, g); const a = mesh(new THREE.TorusGeometry(1.55, .32, 10, 24, Math.PI), dk, 0, 7, .4, g); void a; mesh(rbox(5, .4, 2.2, .1), rf, 0, 10.8, 0, g); }
    for (let i = 0; i < 9; i++) { const a = -1.3 + i * .33, o = this.add(new THREE.SphereGeometry(1, 24, 16), mat([0xb9a45e, 0x9aa05a, 0xc99a5e][i % 3], { roughness: 1 }), Math.sin(a) * 120, -4, -Math.cos(a) * 120, false); o.scale.set(34, 16 + this.R() * 14, 22); }
  }
  interior() {
    const st = mat(0x3a3d80, { metalness: .5, roughness: .4 }), S = this.group; this.ground.position.y = -.1;
    for (let i = -3; i <= 3; i++) { const z = i * 9 - 4, c = new THREE.CatmullRomCurve3([V3(-30, 8, z), V3(-18, 17, z), V3(0, 20, z), V3(18, 17, z), V3(30, 8, z)]); this.add(new THREE.TubeGeometry(c, 40, .28, 8), st, 0, 0, 0, false); const c2 = new THREE.CatmullRomCurve3([V3(-30, 9.6, z), V3(-18, 18.6, z), V3(0, 21.6, z), V3(18, 18.6, z), V3(30, 9.6, z)]); this.add(new THREE.TubeGeometry(c2, 40, .16, 6), st, 0, 0, 0, false); }
    const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: 2, uniforms: { c: { value: new THREE.Color(0x8fb4ff) } }, vertexShader: 'varying float h; varying vec3 n, v; void main(){ h = uv.y; n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; varying float h; varying vec3 n, v; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 2.); gl_FragColor = vec4(c, h * h * .17 * e); }' });
    for (const x of [-9, 9]) for (const z of [-17, -6, 6]) { const o = this.add(rbox(1.6, .35, 1.1, .1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdfeaff, emissiveIntensity: 3 }), x, 16.4, z, false); o.lookAt(x * .3, 0, z * .6); const g = new THREE.CylinderGeometry(.5, 3.4, 16, 28, 1, true); g.translate(0, -8, 0); const b = new THREE.Mesh(g, beam); b.position.set(x, 16.2, z); b.rotation.z = -x * .032; S.add(b); this.anim.push(t => { b.rotation.x = Math.sin(t * .5 + z) * .06; }); }
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; this.screen = { g, tx }; const sm = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); // videomarcador
    this.add(rbox(11.6, 6.1, .6, .25), mat(0x0d0e26), 0, 13.2, -29.3, false); this.add(new THREE.PlaneGeometry(11, 5.5), sm, 0, 13.2, -28.95, false);
    const neon = [0xff4fd8, 0x4ff2ff, 0xffe14f]; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const o = this.add(rbox(.16, .16, 50, .06), new THREE.MeshStandardMaterial({ color: neon[i], emissive: neon[i], emissiveIntensity: 2.2 }), s * (20.5 + i * .5), 7 + i * 1.1, -2, false); this.anim.push((t, e) => { o.material.emissiveIntensity = 1.6 + Math.sin(t * 3 + i * 2) * .5 + e * 2; }); }
  }
  exterior() {
    this.flags([0x2b6cff, 0xff9a1f, 0xffffff]); this.clouds(10, 36);
    const sea = this.add(new THREE.PlaneGeometry(400, 130, 1, 1), new THREE.MeshStandardMaterial({ color: 0x1fa0e6, roughness: .18, metalness: .1 }), 0, -.02, -110, false); sea.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, x = s * (25 + this.R() * 8 + (i >> 1) * 1.4), z = -34 + this.R() * 6 + (i % 5) * 5; this.tree(x, z, 1.7 + this.R() * .7, [0x35a65a, 0x4dbb5c][i % 2], 2); }
    const cols = [0xffffff, 0xffd9c2, 0xbfe3ff, 0xfff0b8, 0xd8f5e0]; for (let i = 0; i < 17; i++) { const x = -88 + i * 11, h = 12 + this.R() * 28, w = 7 + this.R() * 3, z = -84 - this.R() * 14; if (Math.abs(x) < 12) continue; this.add(rbox(w, h, 7, .6), mat(cols[i % 5], { roughness: .5 }), x, h / 2, z, false); const wm = mat(0x79b8e6, { roughness: .15 }), gs = []; for (let y = 2.5; y < h - 1.5; y += 2.6) { const b = new THREE.BoxGeometry(w - 1.6, 1.1, .2); b.translate(x, y, z + 3.5); gs.push(b); } this.add(THREE.mergeGeometries(gs), wm, 0, 0, 0, false); }
    const wm = mat(0xffffff), bal = mat(0xff5a4a, { roughness: .5 }); for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(-34 + i * 21, 0, -66 - i * 4); this.group.add(g); mesh(deform(new THREE.SphereGeometry(1, 16, 12), v => { v.y = Math.min(v.y, .1); v.multiply(V3(2.8, 1.1, .9)); }), wm, 0, .7, 0, g); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 5.4); s.quadraticCurveTo(2.7, 2, 2.5, 0); const o = mesh(new THREE.ShapeGeometry(s, 12), new THREE.MeshStandardMaterial({ color: cols[i], side: 2 }), -.2, 1.3, 0, g); void o; this.anim.push(t => { g.position.x += .0035; g.rotation.z = Math.sin(t + i) * .05; }); }
    const b = new THREE.Group(); b.position.set(25, 27, -70); this.group.add(b); mesh(new THREE.SphereGeometry(5, 28, 22), bal, 0, 0, 0, b).scale.y = 1.12; for (let i = 0; i < 6; i++) { const o = mesh(new THREE.TorusGeometry(5.03, .22, 8, 40), wm, 0, 0, 0, b); o.rotation.y = i * Math.PI / 6; o.scale.y = 1.12; } mesh(rbox(1.8, 1.5, 1.8, .2), mat(0xa5703c), 0, -8.4, 0, b); this.anim.push(t => { b.position.y = 27 + Math.sin(t * .4) * 1.5; b.rotation.y = t * .1; });
  }
  padel() {
    this.clouds(7, 34, 0xffd9cf); const deck = this.add(new THREE.PlaneGeometry(46, 46), mat(0xe0bfa0, { roughness: .9, rim: 0 }), 0, -.03, 0, false); deck.rotation.x = -Math.PI / 2;
    for (const [x, z] of [[-13, -15], [13, -16], [-16, -7], [16.5, -6], [-9, -20], [9, -21], [-15, 6], [15.5, 7]]) { this.tree(x, z, 1.15 + this.R() * .4, 0x3fa85c, 2); this.add(new THREE.CylinderGeometry(.85, .7, .8, 20), mat(0xffffff), x, .4, z); }
    const cols = [0x5a4f9c, 0x7a5fa8, 0x9b6fae]; for (let i = 0; i < 26; i++) { const x = -110 + i * 9, h = 10 + this.R() * 30, o = this.add(rbox(7, h, 6, .4), mat(cols[i % 3], { roughness: .8 }), x, h / 2 - 8, -78 - this.R() * 20, false); void o; const gs = []; for (let y = 3; y < h - 2; y += 2.4) for (let k = -1; k <= 1; k++) if (this.R() < .6) { const w = new THREE.PlaneGeometry(1, 1); w.translate(x + k * 2, y - 8, o.position.z + 3.05); gs.push(w); } if (gs.length) this.add(THREE.mergeGeometries(gs), new THREE.MeshBasicMaterial({ color: 0xffdf9a }), 0, 0, 0, false); }
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc870, emissiveIntensity: 2.6 }), 120), m = new THREE.Matrix4(); let k = 0; for (const [a, b] of [[V3(-13, 6.4, -14), V3(13, 6.4, -15)], [V3(-14, 6.6, -14), V3(-14, 6, 8)], [V3(14, 6.6, -15), V3(14, 6, 8)], [V3(-14, 7, -19), V3(14, 7, -19)]]) for (let i = 0; i < 30; i++) { const t = i / 29, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI * 3) ** 2 * 1.1; bulbs.setMatrixAt(k++, m.setPosition(p)); } this.group.add(bulbs);
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 8, 0, -15); this.group.add(g); mesh(new THREE.CylinderGeometry(.05, .05, 3, 8), mat(0xffffff), 0, 1.5, 0, g); mesh(new THREE.ConeGeometry(2, .8, 10), mat(s > 0 ? 0xff6f7d : 0xffd23f), 0, 3, 0, g); mesh(new THREE.CylinderGeometry(.7, .7, .08, 24), mat(0xffffff), 0, .95, 0, g); }
    const p = this.add(new THREE.PlaneGeometry(26, 6), new THREE.MeshStandardMaterial({ color: 0x35c8ec, roughness: .08, metalness: .1 }), 0, .02, -23.5, false); p.rotation.x = -Math.PI / 2; this.add(rbox(27, .25, .6, .1), mat(0xffffff), 0, .1, -20.3, false);
  }
  // oculta el fondo de la jaula que quedaría entre la cámara y el jugador
  view(cam) { if (this.near) for (const s of [-1, 1]) for (const o of this.near[s]) o.visible = cam.position.z * s < 10; }
  quality(lv) { for (const o of this.crowd) o.count = Math.round(this.crowdN * [1, .8, .6, .45, .35][lv]); }
  hitNet(x, y) { this.netHit = { a: .35, x, t: 0, y }; }
  score(rows) { // videomarcador del pabellón
    if (!this.screen) return; const { g, tx } = this.screen; g.fillStyle = '#11133a'; g.fillRect(0, 0, 512, 256); const q = g.createLinearGradient(0, 0, 512, 0); q.addColorStop(0, '#ff4fd8'); q.addColorStop(1, '#4ff2ff'); g.fillStyle = q; g.fillRect(0, 0, 512, 10); g.fillRect(0, 246, 512, 10); g.textBaseline = 'middle';
    rows.forEach((r, i) => { const y = 84 + i * 90; g.font = '700 46px Fredoka, sans-serif'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(r[0], 24, y, 260); g.textAlign = 'center'; g.fillStyle = '#5ff2ff'; g.fillText(r[1], 350, y); g.fillStyle = '#ffe14f'; g.font = '700 60px Fredoka, sans-serif'; g.fillText(r[2], 450, y); }); tx.needsUpdate = true;
  }
  update(dt, ballX) {
    this.t += dt; this.excite += (.05 - this.excite) * Math.min(1, dt * .55); this.crowdU.t.value = this.t; this.crowdU.e.value = this.excite; for (const f of this.anim) f(this.t, this.excite);
    if (this.ump && (this.uk = !this.uk)) { const u = this.ump; u.update(dt * 2, { mode: 'menu' }); const c = { ...u.c, hy: -.02, fls: -.1, frs: .1, flz: .3, frz: .3, fly: .25, fry: .25, rs: .2, ls: -.2, ry: -.3, ly: -.3, rz: .2, lz: .2, ny: clamp(-(ballX || 0) * .04, -.8, .8), np: .15 }; u.pose(c); }
    const n = this.netHit; if (n.a > .002) { n.t += dt; n.a *= Math.exp(-dt * 4); const p = this.netM.geometry.attributes.position, b = this.netBase; for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; p.setZ(i, Math.exp(-((x - n.x) ** 2) * .9) * Math.sin(Math.min(1, y) * 3.1) * n.a * Math.cos(n.t * 16)); } p.needsUpdate = true; }
  }
  dispose() { this.scene.traverse(o => { if (o.isMesh || o.isInstancedMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); } o.dispose?.(); } }); this.scene.environment?.dispose(); this.sun.shadow.map?.dispose(); }
}
