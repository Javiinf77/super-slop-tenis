/* Super Slop Tenis Spin — cómo se iluminan los jugadores.
   ORIGINAL (datos/luz.js, sacado del disco por ts4-original/herramientas/sst_luz.js): la fórmula de sus programas de la gráfica (difusa de Oren-Nayar, brillo de Blinn o, en el pelo, de Ward, cubo de ambiente, contraluz y reflejo de otro cubo según lo de canto que se mire), los valores de cada pieza de cada jugador, los cubos de cada estadio y cuánto oscurece la sombra y la que el propio estadio echa sobre los jugadores.
   APROXIMADO: la sombra de unas partes del cuerpo sobre otras (la da el mapa de sombras), el tamaño en la pista de la sombra del estadio (50 × 46 m, medido contra el suelo), hacia dónde miran los cubos (girados para que el lado claro dé al sol), el brillo húmedo del ojo (allí es otra malla) y los personajes de otros juegos, que no traen relieve ni brillo: llevan uno suave y mate.
   Las cuentas van con los colores tal cual, sin pasar a lineal, como allí; al final, el ajuste de imagen del estadio. */
(function (G) {
'use strict';
const T = G.THREE, IDENT = { value: [1, 0, 1, 0, 0, 0] };
const U = { lSol: { value: new T.Vector3(.5, .7, .5).normalize() }, lCol: { value: new T.Vector3(.8, .8, .8) }, lAmb: { value: new T.Vector3(1, 1, 1) }, lK: { value: new T.Vector2(.3, .6) }, lSom: { value: null } }, C = [0, 1, 2, 3, 4].map(() => ({ value: null })); // cubos: ambiente, reflejo, piel, ojos, dientes
const hechos = new Map(), cubo = i => {
  let t = hechos.get(i); if (t) return t; const s = atob(G.LUZ.cubos[i]), N = s.length / 18, n = Math.round(Math.sqrt(N)), ca = []; for (let c = 0, o = 0; c < 6; c++) { const b = new Uint8Array(N * 4); for (let k = 0; k < N; k++) { for (let j = 0; j < 3; j++) b[k * 4 + j] = s.charCodeAt(o++); b[k * 4 + 3] = 255; } const d = new T.DataTexture(b, n, n); d.needsUpdate = true; ca.push(d); }
  t = new T.CubeTexture(ca); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.magFilter = t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; hechos.set(i, t); return t;
};
const blanca = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blanca.needsUpdate = true; U.lSom.value = blanca;
const sombra = i => { if (!(i >= 0)) return blanca; const s = atob(G.LUZ.sombras[i]), b = new Uint8Array(65536); for (let k = 0; k < 16384; k++) { const v = (s.charCodeAt(k >> 1) >> (k & 1 ? 4 : 0) & 15) * 17; b[k * 4] = b[k * 4 + 1] = b[k * 4 + 2] = v; b[k * 4 + 3] = 255; } const t = new T.DataTexture(b, 128, 128); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; };
const VAR = `uniform sampler2D lSom; uniform vec3 lSol, lCol, lAmb, kS, kD, kA, kW; uniform vec2 lK; uniform vec4 k1, k2; uniform float kG[16]; uniform samplerCube cAmb, cRef; varying vec3 vMundo;
vec3 eje(vec3 v) { return vec3(-v.z, v.y, -v.x); }
float canto(float x) { x = clamp(x * 16. - .5, 0., 15.); int i = int(x); return mix(kG[i], kG[min(i + 1, 15)], x - float(i)); }
`;
const FIN = `{
  vec3 N = inverseTransformDirection(normal, viewMatrix), E = normalize(cameraPosition - vMundo), L = lSol, H = normalize(L + E), tex = pow(max(diffuseColor.rgb, 0.), vec3(1. / 2.2)), fil = vec3(1.);
  #ifdef USE_SPECULARMAP
    fil = texture2D(specularMap, vSpecularMapUv).rgb;
  #endif
  float NL = dot(N, L), NE = dot(N, E), NH = dot(N, H), som = 1. + NL * .5; vec2 pr = vMundo.zx - L.zx * (vMundo.y / max(L.y, .1)); float est = texture2D(lSom, .5 + vec2(pr.x / 50., -pr.y / 46.)).r, ref = som * est * est, sh = min(est, mix(1., getShadowMask(), smoothstep(0., .3, NL)));
  float tr = acos(min(abs(NE), 1.)), ti = acos(clamp(NL, -1., 1.)), a = max(tr, ti), b = min(tr, ti); vec3 pe = E - N * NE, pl = L - N * NL; float cp = saturate(dot(pe, pl) * inversesqrt(max(dot(pe, pe) * dot(pl, pl), 1e-8)));
  float dif = saturate(NL * (k2.z + k2.w * cp * min(sin(a) * tan(min(b, 1.5)), 4.))) * som * sh, esp;
  #ifdef WARD
    vec3 p = dFdx(vMundo), q = dFdy(vMundo), ca = cross(q, N), cb = cross(N, p); vec2 x = dFdx(vMapUv), y = dFdy(vMapUv); vec3 t = ca * x.x + cb * y.x, u = ca * x.y + cb * y.y; float m = inversesqrt(max(max(dot(t, t), dot(u, u)), 1e-20)); t *= m; u *= m;
    float g = kW.z * .0174533, cg = cos(g), sg = sin(g), aa = kW.y / max(kW.x, 1e-3), bb = 1. / max(kW.x * kW.y, 1e-3), h1 = dot(H, cg * t + sg * u) / aa, h2 = dot(H, cg * u - sg * t) / bb;
    esp = NL > 0. && NE > 0. ? min(NL / (sqrt(NL * max(NE, .02)) * 4. * aa * bb) * exp(-2. * (h1 * h1 + h2 * h2) / (1. + NH)), 4.) : 0.;
  #else
    float F = 1. - saturate(dot(E, H)); esp = pow(max(NH, 1e-4), k1.w) * saturate(mix(F * F, 1., k2.x)) * saturate(NL * 8.);
  #endif
  vec3 c = kA * k1.z * textureCube(cAmb, eje(N)).rgb * lAmb + lK.x * lCol * saturate(-dot(N.xz, L.xz)); c *= mix(lK.y, 1., est);
  c = (c + (k1.x + saturate(-dot(E, L))) * dif * kD * lCol) * tex + k1.y * esp * som * sh * ref * fil * kS * lCol;
  if (k2.y > 0.) c += textureCube(cRef, eje(reflect(-E, N))).rgb * fil * (k2.y * saturate(saturate(NL) + .2) * canto(abs(NE)) * ref);
  outgoingLight = pow(tsPost(max(c, 0.)), vec3(2.2));
}
#include <opaque_fragment>`;
// una fila de LUZ.mat: [Kd, Ks, Ka, brillo, Fresnel, reflejo, relieve, A, B de Oren-Nayar, brillo rgb, difuso rgb, ambiente rgb, Ward xyz, degradado, cubo, ¿dientes?]
const OTRO = [.95, .16, 1, 9, .3, .4, 1, .685, .388, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0];
const fila = (J, i, tipo) => { const L = G.LUZ; if (tipo === 'otro' || !L) return OTRO; const r = J.id && L.jug[J.id]; if (r) return L.mat[r[i]]; const k = { raqueta: 0, cuerdas: 1 }[tipo]; return k === undefined ? OTRO : L.mat[L.jug.Federer0[k]]; }; // las raquetas de los de fuera son originales
const Luz = {
  U,
  // dir: hacia el sol · luz: color · I: fuerza · contra · amb · id del estadio («menu»: la luz de la sala de los jugadores)
  pon({ dir, luz = [1, 1, 1], I = .8, contra = .3, amb = [1, 1, 1], id = 'menu' }) {
    const e = G.LUZ.e[id] || G.LUZ.e.menu, n = [...e.slice(0, 4), G.LUZ.dientes]; if (dir) U.lSol.value.copy(dir).normalize(); U.lCol.value.set(...luz).multiplyScalar(I); U.lAmb.value.set(...amb); U.lK.value.set(contra, e[4]); if (U.lSom.value !== blanca) U.lSom.value.dispose(); U.lSom.value = sombra(e[5]);
    for (const [i, t] of hechos) if (!n.includes(i)) { t.dispose(); hechos.delete(i); } n.forEach((i, k) => { C[k].value = cubo(i); });
  },
  // material de la pieza i del jugador J; o: lo demás (texturas, caras, transparencia)
  mat(J, i, tipo, o, uP, zurdo) {
    let v = fila(J, i, tipo); if (tipo === 'ojo') { v = v.slice(); v[1] = 1.5; v[3] = 450; v[4] = 1; v[5] = .5; v[21] = 7; v[22] = 3; } const W = v[18] > 0 && v[19] > 0, m = new T.MeshLambertMaterial({ ...o, toneMapped: false }); if (m.normalMap) m.normalScale.set(v[6] || 1, (zurdo ? -1 : 1) * (v[6] || 1));
    if (W) m.defines = { WARD: 1 }; const V = k => ({ value: new T.Vector3(v[k], v[k + 1], v[k + 2]) }), mios = { k1: { value: new T.Vector4(v[0], v[1], v[2], v[3]) }, k2: { value: new T.Vector4(v[4], v[5], v[7], v[8]) }, kS: V(9), kD: V(12), kA: V(15), kW: V(18), kG: { value: (G.LUZ?.gr[v[21]] || Array(16).fill(0)).map(x => x / 255) }, cAmb: C[v[23] ? 4 : 0], cRef: C[v[22]], uP: uP || IDENT };
    m.onBeforeCompile = s => {
      if (!C[0].value) Luz.pon({}); Object.assign(s.uniforms, U, mios); s.vertexShader = 'varying vec3 vMundo;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', '#include <shadowmask_pars_fragment>\n' + G.Estadio.POST + VAR + 'void main() {').replace('#include <opaque_fragment>', FIN);
    }; m.customProgramCacheKey = () => 'sst' + (W ? 'w' : ''); return m;
  },
};
G.Luz = Luz;
})(typeof window !== 'undefined' ? window : globalThis);
