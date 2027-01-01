/* Super Slop Tenis Spin — mando y teclado. ORIGINAL: A plano, B liftado, X cortado, Y globo, LT/RT riesgo, RB subir a la red, LB volver al fondo, palanca izquierda mueve y apunta. */
(function (G) {
'use strict';
const T = {}, pulsa = new Set(), ZM = .2;
const TEC = [{ x: ['KeyA', 'KeyD'], y: ['KeyS', 'KeyW'], A: 'KeyK', B: 'KeyJ', X: 'KeyL', Y: 'KeyI', r: ['Space', 'ShiftLeft'], sube: 'KeyO', baja: 'KeyU' }, { x: ['ArrowLeft', 'ArrowRight'], y: ['ArrowDown', 'ArrowUp'], A: 'Numpad2', B: 'Numpad1', X: 'Numpad3', Y: 'Numpad5', r: ['Numpad0', 'ShiftRight'], sube: 'Numpad6', baja: 'Numpad4' }];
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return; if (!T[e.code]) pulsa.add(e.code); T[e.code] = true; if (/^(Arrow|Space|Enter|NumpadEnter)/.test(e.code)) e.preventDefault(); G.Mandos.ult = 'teclado'; });
addEventListener('gamepadconnected', () => { G.Mandos.ult = null; });
addEventListener('keyup', e => { T[e.code] = false; }); addEventListener('blur', () => { for (const k in T) T[k] = false; });
const pads = () => [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 9), b = (g, i) => !!g?.buttons[i]?.pressed, v = (g, i) => g?.buttons[i]?.value || 0;
const Mandos = G.Mandos = {
  ult: null, ant: [{}, {}, {}, {}],
  // qué lee cada persona: con una sola, todo vale para ella
  lee(i, solo) {
    const e = { x: 0, y: 0, r: 0 }, P = pads(), g = solo ? P.find(g => Math.hypot(g.axes[0], g.axes[1]) > ZM || g.buttons.some(q => q.pressed)) || P[0] : P.length > 1 ? P[i] : i === 0 ? P[0] : null;
    for (const t of solo ? [0, 1] : g && P.length > 1 ? [] : [i]) { const k = TEC[t]; e.x += (T[k.x[1]] ? 1 : 0) - (T[k.x[0]] ? 1 : 0); e.y += (T[k.y[1]] ? 1 : 0) - (T[k.y[0]] ? 1 : 0); for (const q of 'ABXY') if (T[k[q]]) e[q] = true; e.r += (T[k.r[0]] ? 1 : 0) + (T[k.r[1]] ? 1 : 0); if (T[k.sube]) e.sube = true; if (T[k.baja]) e.baja = true; }
    if (g) { let x = g.axes[0], y = -g.axes[1]; const l = Math.hypot(x, y); if (l > ZM) { const f = Math.min(1, (l - ZM) / (.95 - ZM)) / l; e.x += x * f; e.y += y * f; Mandos.ult = 'mando'; } e.x += (b(g, 15) ? 1 : 0) - (b(g, 14) ? 1 : 0); e.y += (b(g, 12) ? 1 : 0) - (b(g, 13) ? 1 : 0); if (b(g, 0)) e.A = true; if (b(g, 1)) e.B = true; if (b(g, 2)) e.X = true; if (b(g, 3)) e.Y = true; e.r += (v(g, 6) > .35 ? 1 : 0) + (v(g, 7) > .35 ? 1 : 0); if (b(g, 5)) e.sube = true; if (b(g, 4)) e.baja = true; e.g = g; if (g.buttons.some(q => q.pressed)) Mandos.ult = 'mando'; }
    const l = Math.hypot(e.x, e.y); if (l > 1) { e.x /= l; e.y /= l; } e.r = Math.min(2, e.r); e.salta = !!(e.A || e.B || e.X || e.Y); return e;
  },
  // órdenes de menú de este cuadro: teclado y cualquier mando
  menu() {
    const o = new Set(), K = { ArrowUp: 'arriba', KeyW: 'arriba', ArrowDown: 'abajo', KeyS: 'abajo', ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', Escape: 'atras', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', KeyP: 'pausa', KeyQ: 'ant', KeyE: 'sig' }; for (const k of pulsa) if (K[k]) o.add(K[k]); pulsa.clear();
    pads().forEach((g, i) => { let toca = false; const a = this.ant[i] ??= {}, n = { arriba: b(g, 12) || g.axes[1] < -.55, abajo: b(g, 13) || g.axes[1] > .55, izq: b(g, 14) || g.axes[0] < -.55, der: b(g, 15) || g.axes[0] > .55, ok: b(g, 0), atras: b(g, 1), start: b(g, 9), ant: b(g, 4), sig: b(g, 5) }, t = performance.now(); for (const k in n) { if (n[k] && (!a[k] || t > a[k] && /arriba|abajo|izq|der/.test(k))) { o.add(k); toca = true; a[k] = t + (a[k] ? 110 : 380); } else if (!n[k]) a[k] = 0; } if (toca || g.buttons.some(q => q.pressed)) Mandos.ult = 'mando'; }); return o;
  },
  /* ---------- qué se tiene en la mano y cómo se llaman sus botones ---------- */
  tipo: g => /xbox|xinput|045e/i.test(g.id) ? 'xbox' : /054c|dualshock|dualsense|playstation|^wireless controller/i.test(g.id) ? 'ps' : /057e|nintendo|pro controller|joy-?con/i.test(g.id) ? 'nin' : 'otro',
  // lo que usa la persona i (dos: jugando dos): 'teclado', 'ps', 'xbox', 'nin' u 'otro'. Con mando enchufado manda el mando hasta que se toque una tecla
  disp(i = 0, dos = false) { const P = pads(), g = dos ? P.length > 1 ? P[i] : i ? null : P[0] : this.ult === 'teclado' ? null : P.find(g => g.buttons.some(q => q.pressed)) || P[0]; return g ? this.tipo(g) : 'teclado'; },
  firma() { return [this.disp(0), this.disp(0, true), this.disp(1, true), pads().length].join(); },
  NOMBRE: { teclado: 'Teclado', ps: 'Mando de PlayStation', xbox: 'Mando de Xbox', nin: 'Mando de Nintendo', otro: 'Mando' },
  // dibujo del botón de una acción en ese dispositivo; j: segundo juego de teclas
  sim(a, d = 'teclado', j = 0) {
    const t = x => `<span class="s-tecla">${x}</span>`;
    if (d === 'teclado') { const K = j ? { mover: ['←', '↑', '↓', '→'], A: 'Num 2', B: 'Num 1', X: 'Num 3', Y: 'Num 5', riesgo: 'Num 0', sube: 'Num 6', baja: 'Num 4', pausa: 'Esc', ok: 'Intro', atras: 'Esc' } : { mover: ['W', 'A', 'S', 'D'], A: 'K', B: 'J', X: 'L', Y: 'I', riesgo: 'Espacio', sube: 'O', baja: 'U', pausa: 'Esc', ok: 'Intro', atras: 'Esc' }; return `<span class="junto">${[].concat(K[a]).map(t).join(' ')}</span>`; }
    const c = { ok: 'A', atras: 'B' }[a] || a, ps = d === 'ps', n = d === 'nin'; if (a === 'mover') return t('Palanca izquierda'); if ('ABXY'.includes(c)) return ps ? `<svg class="bt ps${c}" viewBox="0 0 24 24" role="img" aria-label="${{ A: 'Equis', B: 'Círculo', X: 'Cuadrado', Y: 'Triángulo' }[c]}"><circle cx="12" cy="12" r="12"/>${{ A: '<path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/>', B: '<circle class="r" cx="12" cy="12" r="5.4"/>', X: '<path d="M7.4 7.4h9.2v9.2H7.4z"/>', Y: '<path d="M12 5.9l5.8 10H6.2z"/>' }[c]}</svg>` : `<span class="bt ${d === 'xbox' ? 'xb' + c : ''}">${n ? { A: 'B', B: 'A', X: 'Y', Y: 'X' }[c] : c}</span>`;
    const N = { riesgo: ps ? ['L2', 'R2'] : n ? ['ZL', 'ZR'] : ['LT', 'RT'], sube: ps ? 'R1' : n ? 'R' : 'RB', baja: ps ? 'L1' : n ? 'L' : 'LB', pausa: ps ? 'Options' : n ? '+' : 'Menú' }[c]; return [].concat(N).map(t).join(' o ');
  },
  vibra(e, f, ms) { try { e?.g?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f }); } catch { /* sin vibración */ } },
};
})(window);
