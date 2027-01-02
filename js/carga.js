/* Super Slop Tenis Spin — carga con etiquetas <script> (funciona con doble clic, sin servidor). Los datos grandes solo se piden cuando hacen falta. */
window.JUG = {}; window.MODELS = {}; window.MAPS = {}; window.TSON = {};
const Carga = {
  h: {}, s(u) { return this.h[u] ??= new Promise((ok, no) => { const e = document.createElement('script'); e.src = u; e.onload = () => { e.remove(); ok(); }; e.onerror = () => { delete this.h[u]; e.remove(); no(new Error('No se pudo cargar ' + u)); }; document.head.append(e); }); },
  anim(sx) { return this.s('datos/anim_' + sx + '.js'); },
  // malla de un vestuario; tras usarla se suelta la memoria
  async jugador(id) { const mo = Otros.modelo(id); if (mo) return this.otro(id, mo); const u = 'datos/jugadores/' + id + '.js'; await this.s(u); JUG[id].id = id; return JUG[id]; },
  // en la web cada juego tiene su sitio, todos en el mismo dominio; en el ordenador, su carpeta
  web: location.protocol !== 'file:', fuera(r) { return '../' + (this.web ? r.replace(/^SuperSlop(Street|Tenis)(?=\/)/, (_, j) => 'super-slop-' + (j === 'Street' ? 'street' : 'padel')) : r); },
  de: sg => Carga.fuera(AJ.rutas[sg]) + '/', // carpeta de una saga en los otros juegos: sus modelos y caras no se repiten aquí
  mallas: sg => (Carga.web && sg === 'futbol' ? 'datos/futbol/' : Carga.de(sg)) + 'modelos/', // los futbolistas no están en la web del Street: los lleva la nuestra (herramientas/publica.js)
  // personaje de otro juego: su modelo, pasado al esqueleto de Top Spin 4, con una raqueta original
  async otro(id, mo) { if (JUG[id]) return JUG[id]; const u = this.mallas(AJ.jugadores.find(d => d.mo?.includes(mo)).sg) + mo + '.js'; await Promise.all([this.s(u), this.s('datos/raquetas.js'), this.s('datos/anim_h.js'), this.s(this.fuera('SuperSlopStreet/assets/capas.js'))]); const M = MODELS[mo]; if (!M) { delete this.h[u]; return this.otro(id, mo); } delete MODELS[mo]; delete this.h[u]; return JUG[id] = Otros.convierte(M, Otros.raqueta(id), mo); },
  async mapa(id) { const u = 'datos/mapas/ts_' + id + '.js'; await Promise.all([this.s(u), this.s('datos/mapas/ts_publico.js')]); return MAPS['ts_' + id]; },
  suelta(t, id) { if (t === 'j') { delete JUG[id]; delete this.h['datos/jugadores/' + id + '.js']; } else { delete MAPS['ts_' + id]; delete this.h['datos/mapas/ts_' + id + '.js']; } },
};
window.Carga = Carga;
