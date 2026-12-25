'use strict';
// ===== MARCADORES: cada estilo se ve en pantalla (HTML, .k-<clave> en style.css) y en el panel de la pista (lienzo) =====
// p = colores del panel: fondo, texto, cifras y detalles; f = tipo de cifra
const BOARDS = {
  central: { n: 'Pista central', d: 'Verde con luces, como en las grandes pistas de hierba', p: ['#0b563e', '#ffffff', '#f7e8ab', '#7d63c8'], font: "'Gill Sans MT', 'Gill Sans', Candara, Fredoka, sans-serif" },
  tele:    { n: 'Televisión', d: 'El rótulo de las retransmisiones', p: ['#141a3c', '#ffffff', '#dcf02e', '#2b7bff'] },
  digital: { n: 'Pabellón', d: 'Cifras de siete segmentos', p: ['#0c0d10', '#e9edf5', '#ff3b2e', '#ffb400'], f: 'seg' },
  paletas: { n: 'De paletas', d: 'Las hojas pasan a mano', p: ['#6b3a1f', '#fff3dc', '#23150c', '#f2d9a8'], f: 'card' },
  tiza:    { n: 'Pizarra', d: 'Apuntado con tiza en el club', p: ['#27443a', '#f3f1e4', '#ffe9a3', '#9fc7b4'], font: "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive" },
  neon:    { n: 'Neón', d: 'Tubos de luz para jugar de noche', p: ['#120a2e', '#ffffff', '#4ff2ff', '#ff4fd8'] },
  mini:    { n: 'Mínimo', d: 'Solo el tanteo, sin estorbar', p: ['#1c2350', '#ffffff', '#ffffff', '#dcf02e'] },
};
const BOARD_OF = { cesped: 'central', arcilla: 'paletas', interior: 'neon', exterior: 'tele', padel: 'tiza', badminton: 'digital' }; // el que toca a cada pista en automático
// segmentos encendidos: a arriba, b y c derecha, d abajo, e y f izquierda, g centro
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', V: 'abcefg' }, SEG_P = { a: [2, .2, 6, 1.7], b: [7.9, 1.2, 1.7, 6.2], c: [7.9, 8.6, 1.7, 6.2], d: [2, 14.1, 6, 1.7], e: [.4, 8.6, 1.7, 6.2], f: [.4, 1.2, 1.7, 6.2], g: [2, 7.15, 6, 1.7] };

const Board = {
  key(court) { const k = Save.d.opt.board; return BOARDS[k] ? k : BOARD_OF[court] || 'central'; },
  // lo que hay que enseñar, igual para la pantalla y para el panel
  data(m, name) {
    const T = s => m.P.filter(p => p.side === s), bad = !!m.C.drag;
    return { names: [0, 1].map(s => T(s).map(name).join(' / ')), cols: [0, 1].map(s => hex(PAL.cloth[T(s)[0].char.look.shirt])), sets: m.F.sets > 1 ? m.sets : null, log: [0, 1].map(s => m.log.map(g => g[s])), games: bad ? null : m.games, pts: [0, 1].map(s => m.label(s)), srv: m.P[m.server].side };
  },
  digits(k, v) { // la cifra, como la pinta cada estilo
    v = String(v); const f = BOARDS[k].f; if (f === 'card') return [...v].map(c => `<i class="flap">${c}</i>`).join(''); if (f !== 'seg') return esc(v);
    return [...v].map(c => `<svg viewBox="0 0 10 16" role="img" aria-label="${c === 'V' ? 'ventaja' : c}">${Object.entries(SEG_P).map(([s, [x, y, w, h]]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".5" class="${SEG[c]?.includes(s) ? 'on' : ''}"/>`).join('')}</svg>`).join('');
  },
  // names llega ya escapado
  html(k, D, title = '') {
    const h = [[D.sets, 'q', ''], [D.sets, 's', D.games ? 'SETS' : 'JUEGOS'], [D.games, 'g', 'JUEGOS'], [true, 'p', 'PUNTOS']].filter(c => c[0]), val = (c, s) => c === 'q' ? D.log[s].join(' ') : this.digits(k, { s: D.sets, g: D.games, p: D.pts }[c][s]);
    return `<section class="sb k-${k}"><div class="led" style="--n:${h.length}"><header><small>${title}</small><small></small>${h.map(c => `<small class="h${c[1]}">${c[2]}</small>`).join('')}</header>${[0, 1].map(s => `<div class="t${s}" style="--c:${D.cols[s]}"><b>${D.names[s]}</b><i class="srv ${D.srv === s ? 'on' : ''}"></i>${h.map(c => `<span class="${c[1]}">${val(c[1], s)}</span>`).join('')}</div>`).join('')}</div><p class="tag"></p></section>`;
  },

  // --- panel de la pista: el mismo tanteo en un lienzo de 1024 × 360 ---
  paint(g, k, D, note = '') {
    const { p: [bg, tx, dg, ac], f, font = 'Fredoka, sans-serif' } = BOARDS[k], W = 1024, H = 360; g.save(); g.shadowBlur = 0; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
    if (k === 'tiza') { g.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 26; i++) { g.save(); g.translate(i * 173 % W, i * 97 % H); g.rotate(i); g.fillRect(-90, -9, 180, 18); g.restore(); } }
    if (k === 'digital' || k === 'central') { g.fillStyle = 'rgba(255,255,255,.04)'; for (let y = 4; y < H; y += 9) for (let x = 4; x < W; x += 9) g.fillRect(x, y, 4, 4); }
    g.fillStyle = ac; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8);
    const cols = [[D.sets, D.games ? 'SETS' : 'JUEGOS'], [D.games, 'JUEGOS'], [D.pts, 'PUNTOS']].filter(c => c[0]), x0 = W - 24 - cols.length * 168, glow = (c, n) => { if (k === 'neon' || k === 'digital' || k === 'central') { g.shadowColor = c; g.shadowBlur = n; } };
    g.font = `600 30px ${font}`; g.fillStyle = tx; g.textAlign = 'left'; g.fillText(note, 34, 42, x0 - 60); g.textAlign = 'center'; cols.forEach(([, n], i) => g.fillText(n, x0 + i * 168 + 84, 42, 156));
    for (const s of [0, 1]) {
      const y = 128 + s * 134; g.textAlign = 'left'; g.font = `700 62px ${font}`; g.fillStyle = k === 'neon' && s ? ac : tx; if (k === 'neon') glow(g.fillStyle, 14); g.fillText(D.plain[s], 74, y, x0 - 96); g.shadowBlur = 0;
      if (D.srv === s) { g.fillStyle = k === 'central' ? dg : ac; g.beginPath(); g.arc(44, y, 13, 0, 7); g.fill(); }
      cols.forEach(([v], i) => {
        const x = x0 + i * 168 + 84, t = String(v[s]), col = k === 'neon' ? (i === cols.length - 1 ? '#ffe14f' : dg) : dg;
        if (f === 'seg') { [...t].forEach((c, j) => { const sx = x + (j - t.length / 2) * 66, u = 6; for (const q in SEG_P) { const [a, b, w, h] = SEG_P[q], on = SEG[c]?.includes(q); g.shadowBlur = 0; g.fillStyle = on ? col : 'rgba(255,255,255,.055)'; if (on) glow(col, 16); g.fillRect(sx + a * u, y - 50 + b * u, w * u, h * u); } }); g.shadowBlur = 0; return; }
        if (f === 'card') { [...t].forEach((c, j) => { const sx = x + (j - t.length / 2) * 72; g.fillStyle = '#fff8e6'; g.fillRect(sx + 3, y - 54, 66, 106); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(sx + 3, y - 2, 66, 3); g.fillStyle = dg; g.textAlign = 'center'; g.font = `700 88px ${font}`; g.fillText(c, sx + 36, y + 4); }); return; }
        g.textAlign = 'center'; g.font = `700 104px ${font}`; g.fillStyle = col; glow(col, 20); g.fillText(t, x, y + 6, 156); g.shadowBlur = 0;
      });
    }
    g.restore();
  },
};
