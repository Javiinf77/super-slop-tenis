'use strict';
// ===== SLOP: lo común en código. El Spin lo enlaza con ../comun/slop.js; los juegos publicados, con su copia lib/slop.js (herramientas/estilo.js) =====
const Slop = {
  ruta: (document.currentScript?.src || '').replace(/[^/]*$/, ''), SIL: 8, // carpeta de este archivo; siluetas que hay de cada juego (siluetas/, herramientas/siluetas.js)
  index: location.protocol === 'file:' ? '../index.html' : '/super-slop-games/', // la portada con todos los juegos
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
  cuentas(f) { const s = document.createElement('script'); s.src = location.protocol === 'file:' ? '../comun/cuenta.js' : '/super-slop-games/comun/cuenta.js'; s.onload = f; document.head.append(s); },
  // ---------- pantalla de carga: color liso y la silueta de alguien jugando. carga() va lo primero del <body>; listo(), cuando el fondo del menú ya se ve ----------
  // al empezar un partido, la misma: carga(juego, salir, texto), con una flecha que la quita y llama a salir. Mientras tapa, Slop.partido es cierto y el juego no avanza (en línea, sí)
  tapa: null, get partido() { return !!this.tapa?.salir; },
  carga(juego, salir, t = 'Cancelar') {
    if (this.tapa) return;
    const e = document.createElement('div'), K = 's_carga_' + juego + (salir ? '_partido' : ''), t0 = salir ? performance.now() : 0, otra = () => Math.floor(Math.random() * this.SIL), n = this.sig ?? otra(); let van = 0, total = 40; try { total = +localStorage.getItem(K) || total; } catch { }
    e.className = 's-carga s-' + juego; e.setAttribute('role', 'status'); e.innerHTML = `<div class="s-sil"><div><i style="background-image:url('${this.ruta}siluetas/${juego}_${n}.webp')"></i></div></div><p>Cargando<b>.</b><b>.</b><b>.</b></p><div class="s-barra"><i></i></div>`; if (salir) { e.insertAdjacentHTML('beforeend', this.flecha('', t)); e.lastElementChild.onclick = v => { v.stopPropagation(); if (this.tapa === e) { this.fin?.(true); abre(); salir(); } }; } document.body.append(e); this.tapa = e; e.salir = salir; this.mudo = true;
    const mando = () => { if (this.tapa !== e) return; if (salir && this.pads?.().some(g => g?.buttons[1]?.pressed)) e.lastElementChild.click(); else requestAnimationFrame(mando); }; mando(); // B o círculo, como Escape
    let va = 0; const barra = e.querySelector('.s-barra i'), pon = f => { if (f > va) barra.style.transform = `scaleX(${va = f})`; }, suma = v => { if (/^(SCRIPT|IMG)$/.test(v.target.tagName)) pon(Math.min(.94, .04 + .9 * ++van / total)); }; // la barra cuenta archivos: los que hicieron falta la última vez
    const calla = v => { if (!v.ctrlKey && !v.altKey && !/^F\d/.test(v.key)) { v.preventDefault(); v.stopImmediatePropagation(); if (salir && v.key === 'Escape') e.lastElementChild.click(); } };
    document.addEventListener('load', suma, true); addEventListener('keydown', calla, true); pon(.04); this.avanza = f => pon(Math.min(.94, f));
    const abre = () => { if (this.tapa === e) this.tapa = null; removeEventListener('keydown', calla, true); e.classList.add('s-fuera'); this.sig = otra(); this.img = new Image(); this.img.src = `${this.ruta}siluetas/${juego}_${this.sig}.webp`; /* la siguiente, ya descargada */ setTimeout(() => e.remove(), 600); };
    this.fin = ya => { this.fin = null; clearTimeout(tope); document.removeEventListener('load', suma, true); try { if (van) localStorage.setItem(K, van); } catch { } 
      const acaba = () => setTimeout(() => { pon(1); setTimeout(abre, 260); }, Math.max(0, 1100 - performance.now() + t0));
      if (ya) return; if (salir) requestAnimationFrame(() => requestAnimationFrame(acaba)); else acaba(); }; // en el partido, con el primer fotograma ya dibujado
    const tope = salir ? 0 : setTimeout(() => this.fin?.(), 45000); // al abrir el juego, pase lo que pase, se quita
  },
  listo() { this.fin?.(); }, avanza() { },
  dice(t) { const p = this.tapa?.querySelector('p'); if (p) p.textContent = t; }, // un error, en vez de «Cargando»
};

// Con la pantalla de carga puesta, el mando no mueve el menú de debajo; vuelve al quitarse y soltar A y B
{ const g = globalThis.navigator?.getGamepads?.bind(navigator); if (g) { Slop.pads = () => [...g()]; navigator.getGamepads = () => { const L = Slop.pads(); if (Slop.mudo && !Slop.tapa && !L.some(m => m?.buttons[0]?.pressed || m?.buttons[1]?.pressed)) Slop.mudo = false; return Slop.mudo ? [] : L; }; } }
