'use strict';
// ===== RAQUETAS: el diseño de cada personaje y su construcción en 3D. Solo cambian el aspecto =====
// w, h = medio ancho y medio alto de la cabeza; e = cuadratura (1 elipse, menos = más cuadrada); t = más ancha arriba. pn = nombre en pádel
const RK_SHAPE = [
  { n: 'Ovalada', w: .142, h: .182, e: 1, t: 0 }, { n: 'Extragrande', w: .163, h: .197, e: .88, t: .04 }, { n: 'Lágrima', w: .15, h: .19, e: 1, t: .24 },
  { n: 'Cuadrada', w: .146, h: .178, e: .7, t: .06 }, { n: 'De madera', w: .124, h: .16, e: 1, t: -.05 },
];
const RK_PAT = ['Liso', 'Degradado', 'Franjas', 'Mitades', 'Punta', 'Espiral'];
const RK_FIN = [{ n: 'Mate', roughness: .75, metalness: 0, rim: .4 }, { n: 'Brillante', roughness: .22, metalness: 0, rim: .8 }, { n: 'Metálico', roughness: .2, metalness: .75, rim: .9 }];
const RK_LOGO = [['Sin dibujo'], ['Bola de dragón'], ['Kame', '亀'], ['Goku', '悟'], ['Kaio', '界'], ['Majin', 'M'], ['Rayo'], ['Estrella']];
const RK_DAMP = ['Ninguno', 'Botón', 'Bola de dragón'];
const COL_N = ['Rojo', 'Naranja', 'Amarillo', 'Lima', 'Verde', 'Turquesa', 'Azul', 'Añil', 'Morado', 'Rosa', 'Blanco', 'Gris', 'Negro', 'Marrón'];
// piezas del taller: clave, nombre y opciones. En los datos solo viaja el número de cada opción
const RK = [['sh', 'Forma', RK_SHAPE.map(s => s.n)], ['c1', 'Marco', COL_N], ['c2', 'Detalles', COL_N], ['pt', 'Pintura', RK_PAT], ['fi', 'Acabado', RK_FIN.map(f => f.n)], ['st', 'Cordaje', COL_N], ['lg', 'Logotipo', RK_LOGO.map(l => l[0])], ['gr', 'Puño', COL_N], ['dm', 'Antivibrador', RK_DAMP]];

const rkFix = o => Object.fromEntries(RK.map(([k, , L]) => { const v = o?.[k]; return [k, Number.isInteger(v) && v >= 0 && v < L.length ? v : 0]; })); // lo que llega de fuera, dentro de rango
const rkRnd = () => { const r = Object.fromEntries(RK.map(([k, , L]) => [k, Math.random() * L.length | 0])); if (r.c2 === r.c1) r.c2 = (r.c1 + 5) % COL_N.length; if (Math.random() < .5) r.st = 10; return r; };
// la de serie sale de los colores del personaje y de su estilo de juego, siempre la misma
const rkDef = c => { let h = 7; for (const l of c.id) h = h * 31 + l.charCodeAt() >>> 0; const { racket: c1, shirt } = c.look; return { sh: { Potencia: 1, Defensa: 1, Efecto: 2, Técnica: 3 }[c.type] || 0, c1, c2: shirt === c1 ? (c1 === 10 ? 12 : 10) : shirt, pt: h % 6, fi: 1, st: 10, lg: 0, gr: 12, dm: 0 }; };
const rkOf = c => rkFix({ ...rkDef(c), ...Save.d.rk?.[c.g] }); // la comparten todas las formas del personaje

// contorno de la cabeza, empezando por arriba
function rkHead(S, k = 1, n = 56) { const pw = v => Math.sign(v) * Math.abs(v) ** S.e; return Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318, s = Math.sin(a), c = Math.cos(a); return [S.w * k * pw(s) * (1 + S.t * c), S.h * k * pw(c)]; }); }
// cuánto manda el color de los detalles: v altura (0 abajo, 1 arriba), s lado, d diagonal, q alrededor del tubo
const rkMix = [() => 0, v => smooth(.9, .2, v), v => (v * 4.5 + .2) % 1 < .42 ? 1 : 0, (v, s) => s > 0 ? 1 : 0, (v, s, d, q) => v > .76 + Math.abs(q - .5) * .1 ? 1 : 0, (v, s, d, q) => (d + q) % 1 < .42 ? 1 : 0];
function rkPaint(c, w, h, rk, at) { // pinta un lienzo punto a punto con la pintura elegida
  const im = c.createImageData(w, h), A = new THREE.Color(PAL.cloth[rk.c1]), B = new THREE.Color(PAL.cloth[rk.c2]), a = A.getHex(), b = B.getHex(), ch = (n, i) => n >> (16 - i * 8) & 255, f = rkMix[rk.pt]; let k = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = f(...at(x / w, y / h)); for (let i = 0; i < 3; i++) im.data[k++] = lerp(ch(a, i), ch(b, i), m); im.data[k++] = 255; } c.putImageData(im, 0, 0);
}
function rkLogo(c, x, y, r, i, col) { // logotipo de radio r
  c.save(); c.translate(x, y); c.fillStyle = col; const star = (sx, sy, a) => { c.beginPath(); for (let k = 0; k < 10; k++) { const t = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? a * .42 : a; c.lineTo(sx + Math.cos(t) * q, sy + Math.sin(t) * q); } c.fill(); };
  if (i === 1) { const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, '#ffe9a0'); g.addColorStop(.35, '#ffb02e'); g.addColorStop(1, '#f07a00'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#d8231c'; for (const [a, b] of [[-.32, -.3], [.32, -.3], [-.32, .34], [.32, .34]]) star(a * r, b * r, r * .27); }
  else if (RK_LOGO[i][1]) { c.font = `${i === 5 ? 900 : 600} ${r * (i === 5 ? 2.2 : 1.85)}px ${i === 5 ? 'Georgia, serif' : '"Yu Mincho", "MS Mincho", "Yu Gothic", "MS Gothic", serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(RK_LOGO[i][1], 0, r * .08); }
  else if (i === 6) { c.beginPath(); for (const [a, b] of [[.25, -1], [-.62, .15], [-.08, .15], [-.3, 1], [.62, -.28], [.08, -.28]]) c.lineTo(a * r, b * r); c.fill(); } else if (i === 7) star(0, 0, r);
  c.restore();
}
const rkInk = rk => hex(PAL.cloth[rk.c1 !== rk.st ? rk.c1 : rk.c2 !== rk.st ? rk.c2 : 12]); // que el logotipo se distinga de las cuerdas

const rkKind = C => C.padel || (C.drag ? 'bad' : false); // tipo de raqueta de cada deporte
function buildRacket(rk, kind) {
  const bad = kind === 'bad', padel = kind && !bad, G = new THREE.Group(), S0 = RK_SHAPE[rk.sh], S = bad ? { ...S0, w: S0.w * .74, h: S0.h * .72 } : S0, { n, ...F } = RK_FIN[rk.fi], c2 = PAL.cloth[rk.pt ? rk.c2 : rk.c1], fr2 = mat(c2, F), W = .36, H = .44;
  const tape = canvasTex(32, 32, (c, w) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); c.strokeStyle = '#9a9a9a'; c.lineWidth = 4; for (const d of [-32, 0, 32]) { c.beginPath(); c.moveTo(d, 32); c.lineTo(d + 32, 0); c.stroke(); } }); tape.wrapS = tape.wrapT = THREE.RepeatWrapping; tape.repeat.set(1, 4);
  mesh(new THREE.CapsuleGeometry(.021, .19, 6, 14), mat(PAL.cloth[rk.gr], { roughness: .85, map: tape }), 0, .02, 0, G); mesh(new THREE.CylinderGeometry(.0245, .0245, .016, 16), fr2, 0, -.088, 0, G); mesh(new THREE.CylinderGeometry(.0225, .0235, .014, 16), fr2, 0, .112, 0, G);
  if (padel) {
    const cy = .33, P = rkHead(S, .97), s = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x * 1.06, y))), wAt = y => { let m = 0; for (const [a, b] of P) if (Math.abs(b - y) < .014) m = Math.max(m, Math.abs(a) * 1.06); return m; };
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i * .04 + (j % 2 ? .02 : 0), y = j * .04; if (Math.abs(x) > wAt(y) - .034 || Math.abs(y) > S.h * .97 - .045 || rk.lg && Math.hypot(x, y) < .068) continue; const o = new THREE.Path(); o.absellipse(x, y, .0095, .0095, 0, Math.PI * 2); s.holes.push(o); }
    const g = new THREE.ExtrudeGeometry(s, { depth: .026, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 8 }), uv = g.attributes.uv, ps = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / W + .5, ps.getY(i) / H + .5); g.translate(0, cy, -.013);
    const face = canvasTex(180, 220, (c, w, h) => { rkPaint(c, w, h, rk, (x, y) => [clamp(1 - (y - .07) / .86, 0, 1), x - .5, (x + 1 - y) * 2.6, .5]); if (rk.lg) rkLogo(c, w / 2, h / 2, 30, rk.lg, hex(PAL.cloth[rk.pt === 0 ? rk.c2 === rk.c1 ? 10 : rk.c2 : rk.st])); });
    mesh(g, [mat(0xffffff, { map: face, ...F }), fr2], 0, 0, 0, G); mesh(new THREE.CylinderGeometry(.034, .024, .06, 14), fr2, 0, .145, 0, G); G.userData.mid = cy; return bake(G);
  }
  const cy = (bad ? .36 : .238) + S.h, P = rkHead(S), top = cy - S.h, V = P.map(([x, y]) => V3(x, y + cy, 0)), ring = new THREE.CatmullRomCurve3(V, true), tube = bad ? .0085 : rk.sh === 4 ? .0165 : .0142;
  const paint = canvasTex(512, 16, (c, w, h) => rkPaint(c, w, h, rk, (x, y) => [(1 + Math.cos(x * 6.28318)) / 2, Math.sin(x * 6.28318), x * 16, y]));
  mesh(new THREE.TubeGeometry(ring, 72, tube, 9, true), mat(0xffffff, { map: paint, ...F }), 0, 0, 0, G);
  if (bad) mesh(new THREE.CylinderGeometry(.0062, .0075, top - .105, 10), fr2, 0, (top + .11) / 2, 0, G); // varilla fina
  else for (const s of [-1, 1]) { const [x, y] = P[Math.round(P.length * (s > 0 ? .4 : .6))]; mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(s * .011, .105, 0), V3(s * .02, top - .045, 0), V3(x, y + cy, 0)), 12, .0118, 8), fr2, 0, 0, 0, G); } // horquilla
  const cords = canvasTex(288, 352, (c, w, h) => { c.strokeStyle = hex(PAL.cloth[rk.st]); c.lineWidth = 3; c.beginPath(); for (let i = 7; i < w; i += 15) { c.moveTo(i, 0); c.lineTo(i, h); } for (let i = 7; i < h; i += 15) { c.moveTo(0, i); c.lineTo(w, i); } c.stroke(); if (rk.lg) { c.globalAlpha = .5; rkLogo(c, w / 2, h / 2, 74, rk.lg, rkInk(rk)); c.globalAlpha = 1; c.globalCompositeOperation = 'source-atop'; rkLogo(c, w / 2, h / 2, 74, rk.lg, rkInk(rk)); } });
  const sg = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)))), uv = sg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + .5, uv.getY(i) / H + .5);
  const st = mesh(sg, new THREE.MeshStandardMaterial({ map: cords, transparent: true, side: 2, roughness: .6, depthWrite: false }), 0, cy, 0, G); st.castShadow = false;
  if (rk.dm) { const b = rk.dm === 2; mesh(b ? new THREE.SphereGeometry(.013, 14, 10) : new THREE.CylinderGeometry(.011, .011, .02, 14).rotateX(Math.PI / 2), mat(b ? 0xff9a1f : PAL.cloth[rk.c2], { roughness: .3 }), 0, top + .03, 0, G); }
  G.userData.mid = cy; return bake(G);
}
const dropTree = o => { o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); for (const q of [].concat(m.material)) { q.map?.dispose(); q.dispose(); } } }); o.removeFromParent(); };

// muestra en pequeño de una opción, para los botones del taller
function rkIcon(k, i, rk) {
  const c = document.createElement('canvas'), n = c.width = c.height = 72, g = c.getContext('2d');
  if (k === 'pt') { rkPaint(g, n, n, { ...rk, pt: i }, (x, y) => [1 - y, x - .5, (x + 1 - y) * 1.6, .5]); return c.toDataURL(); }
  g.strokeStyle = g.fillStyle = '#fff'; g.lineJoin = 'round';
  if (k === 'sh') { const P = rkHead(RK_SHAPE[i], 132); g.lineWidth = 6; g.beginPath(); for (const [x, y] of P) g.lineTo(n / 2 + x, 32 - y); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(n / 2, 32 + RK_SHAPE[i].h * 132); g.lineTo(n / 2, 71); g.lineWidth = 9; g.stroke(); }
  if (k === 'lg' && i) rkLogo(g, n / 2, n / 2, 28, i, '#fff'); if (k === 'dm' && i) i === 2 ? rkLogo(g, n / 2, n / 2, 20, 1) : (g.beginPath(), g.arc(n / 2, n / 2, 18, 0, 7), g.fill());
  if ((k === 'lg' || k === 'dm') && !i) { g.lineWidth = 6; g.globalAlpha = .6; g.beginPath(); g.arc(n / 2, n / 2, 22, 0, 7); g.moveTo(21, 51); g.lineTo(51, 21); g.stroke(); }
  return c.toDataURL();
}
