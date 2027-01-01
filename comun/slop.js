'use strict';
// ===== SLOP: lo común en código. El Spin lo enlaza con ../comun/slop.js; los juegos publicados, con su copia lib/slop.js (herramientas/estilo.js) =====
const Slop = {
  index: location.protocol === 'file:' ? '../index.html' : '/super-slop/', // la portada con todos los juegos
  volver() { if (this.index) location.href = this.index; },
};
