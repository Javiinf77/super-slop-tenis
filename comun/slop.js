'use strict';
// ===== SLOP: lo común en código. El Spin lo enlaza con ../comun/slop.js; los juegos publicados, con su copia lib/slop.js (herramientas/estilo.js) =====
const Slop = {
  index: location.protocol === 'file:' ? '../index.html' : '/super-slop/', // la portada con todos los juegos
  volver() { if (this.index) location.href = this.index; },
  cuenta() { location.href = this.index + '#cuenta'; },
  // ---------- el menú principal, idéntico en todos los juegos: cada uno solo pone su nombre y atiende las acciones (data-a) ----------
  flecha: (a = 'atras', t = 'Volver') => `<button class="s-b s-flecha" data-a="${a}" aria-label="${t}" title="${t}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H5M12 4l-8 8 8 8"/></svg></button>`,
  // panel lateral. L: [[acción, texto, atributos]]; foco: la acción en la que se empieza (si no, la primera). Cada juego busca el foco a su manera: .si, data-f o autofocus
  lado(arriba, L, foco, flecha = this.flecha()) { const k = Math.max(0, L.findIndex(x => x[0] === foco)); return `<div class="s-lado">${flecha}${arriba}<div class="s-lista">${L.map(([a, t, x = ''], i) => `<button class="s-b${i === k ? ' si" data-f autofocus' : '"'} data-a="${a}" ${x}>${t}</button>`).join('')}</div></div>`; },
  // acciones: juegos, jugar, online, opciones. aviso: un error, encima de las opciones; partido: false si aquí solo se puede entrar en salas
  inicio(nombre, foco, { aviso = '', partido = true } = {}) { return this.lado(`<h1 class="s-t s-logo"><small>Super Slop</small>${nombre}</h1>${aviso}`, [...(partido ? [['jugar', 'Jugar']] : []), ['online', 'Jugar online'], ['opciones', 'Opciones']], foco, this.flecha('juegos', 'Todos los juegos')); },
  // acciones: solo, dos y las de los modos propios del juego
  jugar(propios = [], foco, dos = true) { return this.lado('<h1 class="s-t">Jugar</h1>', [['solo', 'Solo'], ...(dos ? [['dos', 'Dos jugadores en local']] : []), ...propios], foco); },
  // lo que va en la cabecera de «Opciones» cuando se llega desde el inicio. Acciones: controles, las propias y cuenta
  ajustes(propios = []) { const C = globalThis.Cuenta; return [['controles', 'Controles'], ...propios, ...(C?.lista ? [['cuenta', 'Tu cuenta']] : [])].map(([a, t], i) => `<button class="s-b${i ? '' : ' si'}" data-a="${a}"${i ? '' : ' data-f autofocus'}>${t}</button>`).join(''); },
  // trae comun/cuenta.js y avisa; si no está, el juego va igual
  cuentas(f) { const s = document.createElement('script'); s.src = location.protocol === 'file:' ? '../comun/cuenta.js' : '/super-slop/comun/cuenta.js'; s.onload = f; document.head.append(s); },
};
