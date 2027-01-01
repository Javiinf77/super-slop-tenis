/* Super Slop Tenis Spin — estadio original: malla, texturas, luz horneada, ajuste de imagen y público de Top Spin 4.
   ORIGINAL: geometría, atlas de sombra y oclusión, colores de luz, fórmula de sombreado, sitios, modelos y animaciones del público.
   APROXIMADO: qué gesto hace cada espectador, la sacudida de la red y lo que sale en los marcadores. */
(function (G) {
'use strict';
const T = G.THREE, POST = 'uniform float uP[6]; vec3 tsPost(vec3 c) { c = min(c, vec3(1.)); c = mix(vec3(dot(c, vec3(.3086, .6094, .082))), c, uP[2]); return clamp((c - .5) * uP[0] + .5 + uP[1] + vec3(uP[3], uP[4], uP[5]), 0., 1.); }\n';
const foto = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }), medio = b => Float32Array.from(crudo(b, Uint16Array), T.DataUtils.fromHalfFloat);
/* ---------- sombreado de las superficies ---------- */
const VS = `attribute vec2 lu; attribute vec3 cd, ca; attribute vec4 vc; varying vec2 vUv, vLu; varying vec3 vCd, vCa, vNo; varying vec4 vVc;
#ifdef RED
uniform vec4 uRed;
#endif
#include <common>
#include <shadowmap_pars_vertex>
void main() { vUv = uv; vLu = lu; vCd = cd * 8.; vCa = ca * 8.; vVc = vec4(pow(vc.rgb, vec3(2.2)), vc.a); vNo = normal; vec3 q = position;
#ifdef RED
  float d = q.x - uRed.x; q.z += uRed.y * exp(-d * d * 1.6) * sin(clamp(q.y, 0., 1.) * 3.1416 * .75) * cos(uRed.z * 17.) * exp(-uRed.z * 3.2);
#endif
  vec4 worldPosition = modelMatrix * vec4(q, 1.), mvPosition = viewMatrix * worldPosition; vec3 transformedNormal = normalMatrix * normal; gl_Position = projectionMatrix * mvPosition;
  #include <shadowmap_vertex>
}`;
const FS = POST + `uniform sampler2D map, uL; uniform vec3 uSol, uC; varying vec2 vUv, vLu; varying vec3 vCd, vCa, vNo; varying vec4 vVc;
#include <common>
#include <packing>
#ifndef PLANO
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
#endif
void main() { vec4 t = texture2D(map, vUv) * vVc;
#ifdef CORTE
  if (t.a < CORTE) discard;
#endif
#ifdef PLANO
  gl_FragColor = vec4(t.rgb * uC, t.a);
#else
  vec3 sh = vec3(1.), oc = vec3(1.); if (vLu.x < .9999) { vec2 q = vLu * vec2(1., .5); sh = texture2D(uL, q).rgb; oc = texture2D(uL, q + vec2(0., .5)).rgb; }
  vec3 n = normalize(vNo); if (!gl_FrontFacing) n = -n; float nl = max(dot(n, uSol), 0.); vec3 l = vCd * nl * min(sh, vec3(getShadowMask())) + vCa * oc * (.8 + .2 * nl);
  gl_FragColor = vec4(pow(tsPost(pow(max(t.rgb, vec3(0.)), vec3(1. / 2.2)) * l), vec3(2.2)), t.a);
#endif
  #include <colorspace_fragment>
}`;
class Estadio {
  static async crea(e) { const o = new Estadio(); await o.monta(e); return o; }
  async monta(e) {
    const M = MAPS['ts_' + e.id], g = this.grupo = new T.Group(); this.e = e; this.tira = []; this.uP = { value: M.post || [1, 0, 1, 0, 0, 0] }; this.sol = new T.Vector3(...M.sol).normalize(); this.uRed = { value: new T.Vector4(0, 0, 9, 0) }; this.publico = [];
    const textura = (i, srgb) => { const t = new T.Texture(i || document.createElement('canvas')); t.flipY = false; if (srgb) { t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; } else { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } t.needsUpdate = true; this.tira.push(t); return t; };
    const im = await Promise.all([M.lm, ...M.tex].map(foto)), uL = { value: textura(im[0]) }, tx = im.slice(1).map(i => textura(i, true)), uSol = { value: this.sol }, L = M.luz || [1, 1, 1];
    M.prims.forEach((p, i) => {
      const ge = new T.BufferGeometry(), q = crudo(p.pos, Uint16Array), P = new Float32Array(q.length), mt = crudo(p.mt, Uint16Array), n = mt.length, cd = new Uint16Array(n * 3), ca = new Uint16Array(n * 3); for (let j = 0; j < q.length; j++) P[j] = p.m[j % 3] + q[j] * p.e[j % 3];
      for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++) { const k = M.pal[mt[j]]; cd[j * 3 + c] = Math.min(65535, k[c] * L[c] * 8191); ca[j * 3 + c] = Math.min(65535, k[c + 3] * 8191); }
      const at = (nm, a, s, no) => ge.setAttribute(nm, new T.BufferAttribute(a, s, no)); at('position', P, 3); at('normal', crudo(p.nor, Int8Array), 4, true); at('uv', medio(p.uv), 2); at('lu', crudo(p.lu, Uint16Array), 2, true); at('cd', cd, 3, true); at('ca', ca, 3, true); at('vc', p.vc ? crudo(p.vc, Uint8Array) : new Uint8Array(n * 4).fill(255), 4, true); ge.setIndex(new T.BufferAttribute(crudo(p.idx, p.big ? Uint32Array : Uint16Array), 1)); this.tira.push(ge);
      if (p.t < 0) return this.marcador(ge);
      const tras = p.b === 2 || p.b === 4 || p.b === 5, sol = /^(Back_)?Sun(_?Flare)?$/.test(p.n), plano = !!p.f || p.b === 4 || sol, def = {}; if (plano) def.PLANO = 1; if (p.b === 6) def.CORTE = '.5'; if (p.b === 7) def.CORTE = '.35'; if (/^Net$/.test(p.n)) def.RED = 1;
      const uC = new T.Color(1, 1, 1); if (sol && p.b === 2) uC.setRGB(...M.pal[mt[0]].slice(3), T.SRGBColorSpace); const u = Object.assign(plano ? {} : T.UniformsUtils.clone(T.UniformsLib.lights), { map: { value: tx[p.t] }, uL, uSol, uC: { value: uC }, uP: this.uP, uRed: this.uRed });
      const m = new T.ShaderMaterial({ vertexShader: plano ? VS.replace('#include <shadowmap_pars_vertex>', '').replace('#include <shadowmap_vertex>', '') : VS, fragmentShader: FS, defines: def, uniforms: u, lights: !plano, side: p.d ? T.DoubleSide : T.FrontSide, transparent: tras, depthWrite: !tras, blending: p.b === 2 ? T.AdditiveBlending : T.NormalBlending, polygonOffset: tras, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
      if (p.b === 4) Object.assign(m, { blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor }); this.tira.push(m);
      const x = new T.Mesh(ge, m); x.name = p.n; x.receiveShadow = !plano; x.renderOrder = p.f ? -9 + i / 1e3 : tras ? -5 + p.o / 100 + i / 1e5 : -7; x.matrixAutoUpdate = false; g.add(x);
    });
    if (M.pub && MAPS.ts_publico) await this.gente(M.pub);
  }
  /* ---------- marcador del estadio ---------- */
  marcador(ge) { if (!this.pan) { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; this.pan = { c, t, m: new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }) }; this.tira.push(t, this.pan.m); this.rotula(null); } this.grupo.add(new T.Mesh(ge, this.pan.m)); }
  rotula(m) { // m: [[nombre, sets…, puntos], [..]]
    const p = this.pan; if (!p) return; const k = JSON.stringify(m); if (p.k === k) return; p.k = k; const g = p.c.getContext('2d'), W = 1024; g.fillStyle = '#08090c'; g.fillRect(0, 0, W, 256); g.fillStyle = '#f3f1ea'; g.textBaseline = 'middle'; if (!m) { g.font = 'italic 900 110px Archivo, Arial'; g.textAlign = 'center'; g.fillText('TOP SPIN 4', W / 2, 134); }
    else m.forEach((f, i) => { const y = 68 + i * 122; g.font = 'italic 800 88px Archivo, Arial'; g.textAlign = 'left'; g.fillText(f[0], 24, y, 560); g.textAlign = 'right'; f.slice(1).reverse().forEach((v, j) => g.fillText(v, W - 24 - (j ? 90 + j * 86 : 0), y)); }); p.t.needsUpdate = true;
  }
  /* ---------- público ---------- */
  static prepara() { // huesos de todos los fotogramas en una textura: 24 fotogramas por fila, 3 téxeles por hueso
    if (Estadio.pu) return Estadio.pu; return Estadio.pu = (async () => {
      const M = MAPS.ts_publico, q = crudo(M.q, Int16Array), p = crudo(M.p, Int16Array), S = M.sk, nb = S.length, m4 = () => new T.Matrix4(), U = new T.Vector3(1, 1, 1), v = new T.Vector3(), r = new T.Quaternion(), ref = [], inv = []; S.forEach((s, i) => { const m = m4().compose(v.set(s[1], s[2], s[3]), r.set(s[4], s[5], s[6], s[7]), U); if (s[0] >= 0) m.premultiply(ref[s[0]]); ref.push(m); inv.push(m.clone().invert()); });
      const W = nb * 72, H = Math.ceil(M.nf / 24), D = new Uint16Array(W * H * 4), h = T.DataUtils.toHalfFloat, W4 = S.map(m4), R = m4(); let t0 = performance.now();
      for (let f = 0; f < M.nf; f++) { for (let i = 0; i < nb; i++) { const s = S[i], k = (f * nb + i) * 3, a = q[k] / 32767, b = q[k + 1] / 32767, c = q[k + 2] / 32767; r.set(a, b, c, Math.sqrt(Math.max(0, 1 - a * a - b * b - c * c))); if (i) v.set(s[1], s[2], s[3]); else v.set(p[f * 3] / 100, p[f * 3 + 1] / 100, p[f * 3 + 2] / 100); W4[i].compose(v, r, U); if (i) W4[i].premultiply(W4[s[0]]); const e = R.multiplyMatrices(W4[i], inv[i]).elements, o = ((f / 24 | 0) * W + (f % 24) * nb * 3 + i * 3) * 4; for (let y = 0; y < 3; y++) { const Y = 2 - y; D[o + y * 4] = h(e[8 + Y]); D[o + y * 4 + 1] = h(e[4 + Y]); D[o + y * 4 + 2] = h(e[Y]); D[o + y * 4 + 3] = h(e[12 + Y] / 100); } } if (performance.now() - t0 > 24) { await new Promise(z => setTimeout(z)); t0 = performance.now(); } }
      const dt = (d, w, hh, f, t) => { const x = new T.DataTexture(d, w, hh, f, t); x.needsUpdate = true; return x; }, img = await Promise.all([M.lm, ...M.tex].map(foto));
      return { hu: dt(D, W, H, T.RGBAFormat, T.HalfFloatType), cl: dt(Float32Array.from(M.clips), 18, 12, T.RGFormat, T.FloatType), nb, tx: img.map(i => { const t = new T.Texture(i); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; }),
        mods: M.mods.map(m => m.l.map(l => ({ position: new T.BufferAttribute(Float32Array.from(crudo(l.pos, Int16Array), x => x / 1e4), 3), normal: new T.BufferAttribute(crudo(l.nor, Int8Array), 4, true), uv: new T.BufferAttribute(medio(l.uv), 2), hu: new T.BufferAttribute(crudo(l.hue, Uint8Array), 2), pe: new T.BufferAttribute(crudo(l.pes, Uint8Array), 1, true), idx: new T.BufferAttribute(crudo(l.idx, Uint16Array), 1) }))) };
    })();
  }
  async gente(B) {
    const K = await Estadio.prepara(), d = crudo(B.d, Uint8Array), v = new DataView(d.buffer), U = this.uG = { uT: { value: 0 }, uA: { value: -99 }, uK: { value: 0 }, uN: { value: 0 } }, gr = {}, az = i => { const s = Math.sin(i * 78.233) * 43758.5453; return s - Math.floor(s); }, sitios = Array.from({ length: B.n }, (_, i) => i).sort((a, b) => az(a) - az(b));
    for (const i of sitios) { const o = i * 28, x = v.getFloat32(o, 1), y = v.getFloat32(o + 4, 1), z = v.getFloat32(o + 8, 1), m = d[o + 26]; if (m > 14) continue; const D = Math.hypot(Math.max(0, Math.abs(x) - 5), y, Math.max(0, Math.abs(z) - 16)), l = D < 13 ? 0 : D < 32 ? 1 : 2; (gr[m + '|' + l + '|' + (x < 0 ? 0 : 1) + (z < 0 ? 0 : 1)] ??= []).push(o); }
    const mats = {}; for (const k in gr) {
      const [m, l] = k.split('|'), L = gr[k], n = L.length, a = K.mods[m][l] || K.mods[m].at(-1), ge = new T.InstancedBufferGeometry(); for (const q in a) if (q !== 'idx') ge.setAttribute(q, a[q]); ge.setIndex(a.idx);
      const iP = new Float32Array(n * 4), iR = new Float32Array(n * 4), iS = new Uint8Array(n * 3), iH = new Uint8Array(n * 3), iO = new Uint8Array(n * 3), caja = new T.Box3(), t = new T.Vector3(); L.forEach((o, i) => { for (let j = 0; j < 4; j++) iP[i * 4 + j] = v.getFloat32(o + j * 4, 1); caja.expandByPoint(t.fromArray(iP, i * 4)); iR.set([az(o + 7), d[o + 27], (d[o + 25] & 1) / 2, (d[o + 25] >> 1) / 2], i * 4); for (let j = 0; j < 3; j++) { iS[i * 3 + j] = d[o + 16 + j]; iH[i * 3 + j] = d[o + 19 + j]; iO[i * 3 + j] = d[o + 22 + j]; } });
      const at = (nm, x, s, no) => ge.setAttribute(nm, new T.InstancedBufferAttribute(x, s, no)); at('iP', iP, 4); at('iR', iR, 4); at('iS', iS, 3, true); at('iH', iH, 3, true); at('iO', iO, 3, true); ge.instanceCount = n; ge.boundingSphere = caja.getBoundingSphere(new T.Sphere()); ge.boundingSphere.radius += 2.2;
      mats[m] ??= new T.ShaderMaterial({ vertexShader: GENTE, fragmentShader: POST + 'uniform sampler2D map; varying vec2 vUv; varying vec3 vL; void main() { gl_FragColor = vec4(pow(tsPost(pow(texture2D(map, vUv).rgb, vec3(1. / 2.2)) * vL), vec3(2.2)), 1.);\n#include <colorspace_fragment>\n}', uniforms: { ...U, uH: { value: K.hu }, uC: { value: K.cl }, map: { value: K.tx[m] }, uSol: { value: this.sol }, uL: { value: B.luz }, uP: this.uP } }); K.tx[m].colorSpace = T.SRGBColorSpace;
      const x = new T.Mesh(ge, mats[m]); x.renderOrder = -8; x.userData.n = n; x.matrixAutoUpdate = false; this.grupo.add(x); this.publico.push(x);
    } this.tira.push(...Object.values(mats));
  }
  calidad(k) { for (const o of this.publico) o.geometry.instanceCount = Math.ceil(o.userData.n * k); }
  aplaude(k) { if (this.uG) { this.uG.uA.value = this.uG.uT.value; this.uG.uK.value = k; } }
  golpeRed(x, f) { this.uRed.value.set(x, f, 0, 0); }
  paso(dt) { if (this.uG) this.uG.uT.value += dt; this.uRed.value.z += dt; }
  fuera() { this.grupo.removeFromParent(); for (const x of this.tira) x.dispose(); for (const x of this.publico) x.geometry.dispose(); }
}
// cada espectador: clip de reposo con algún gesto; en un aplauso, entrada + vueltas del bucle + salida, o un festejo
const GENTE = `attribute vec2 hu; attribute float pe; attribute vec4 iP, iR; attribute vec3 iS, iH, iO; uniform sampler2D uH, uC; uniform float uT, uA, uK, uN, uL; uniform vec3 uSol; varying vec2 vUv; varying vec3 vL;
float az(float n) { return fract(sin(iR.x * 211.3 + n * 61.7) * 43758.5453); }
vec2 clip(float c) { return texelFetch(uC, ivec2(int(c), int(iR.y)), 0).rg; }
float cuadro() {
  float res = 0., a = (uT - uA - az(1.) * .8) * 20.;
  if (a > 0. && az(2. + uA) < uK) {
    if (uK > 1.2 && az(3. + uA) < .35) { vec2 c = clip(16. + floor(az(4. + uA) * 2.)); if (a < c.y) return c.x + a; }
    else { float i = 4. + 3. * floor(az(5. + uA) * 4.); vec2 e = clip(i), b = clip(i + 1.), s = clip(i + 2.); float n = b.y * ceil((40. + 70. * az(6. + uA)) * uK / b.y); if (a < e.y) return e.x + a; a -= e.y; if (a < n) return b.x + mod(a, b.y); a -= n; if (a < s.y) return s.x + a; }
  }
  float P = 9. + 15. * az(7.), t = uT + az(8.) * 50., n = floor(t / P), q = (t - n * P) * 20.; vec2 g = clip(1. + floor(az(9. + n) * 3.)); if (q < g.y) return g.x + q; vec2 r = clip(0.); return r.x + mod(q, r.y);
}
void main() {
  int f = int(cuadro()), y = f / 24, x0 = (f - y * 24) * 57; ivec2 b = ivec2(hu + .5) * 3 + x0; vec4 p = vec4(position, 1.), m[3];
  for (int i = 0; i < 3; i++) { m[i] = texelFetch(uH, ivec2(b.x + i, y), 0) * pe; if (pe < .999) m[i] += texelFetch(uH, ivec2(b.y + i, y), 0) * (1. - pe); }
  vec3 q = vec3(dot(m[0], p), dot(m[1], p), dot(m[2], p)) * iS * 1.275, n = vec3(dot(m[0].xyz, normal), dot(m[1].xyz, normal), dot(m[2].xyz, normal)); float c = cos(iP.w), s = sin(iP.w); mat3 R = mat3(c, 0., -s, 0., 1., 0., s, 0., c); n = normalize(R * n);
  vL = uL * (.7 * max(dot(n, uSol), 0.) * iH + .6 * iO); vUv = uv + iR.zw; gl_Position = projectionMatrix * viewMatrix * vec4(R * q + iP.xyz, 1.); if (distance(cameraPosition, iP.xyz + vec3(0., 1., 0.)) < uN) gl_Position = vec4(2., 2., 2., 1.);
}`;
Estadio.POST = POST; G.Estadio = Estadio;
})(window);
