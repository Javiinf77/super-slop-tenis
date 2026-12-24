'use strict';
// ===== CARGA: cada modelo y cada mapa está en su propio archivo y se trae la primera vez que hace falta =====
// assets/modelos/<id>.js hace MODELS['<id>'] = {…} y assets/mapas/<id>.js hace MAPS['<id>'] = {…}. Son .js porque, con doble clic, el navegador no deja leer otros archivos.
const MODELS = {}, MAPS = {};
const Carga = {
  p: {}, // promesas en curso o ya cumplidas
  js(dir, id, T) { return new Promise((ok, no) => { if (T[id]) return ok(T[id]); const s = document.createElement('script'); s.src = `assets/${dir}/${id}.js`; s.onload = () => { s.remove(); T[id] ? ok(T[id]) : no(new Error('vacío: ' + s.src)); }; s.onerror = () => { s.remove(); no(new Error('falta ' + s.src)); }; document.head.append(s); }); },
  once(k, f) { return this.p[k] ??= f().catch(e => { delete this.p[k]; throw e; }); },
  // las imágenes se decodifican aquí: después, crear el personaje es inmediato
  model(id) { return this.once('m/' + id, () => this.js('modelos', id, MODELS).then(async M => { M.img = await Promise.all(M.tex.map(u => { const i = new Image(); i.src = u; return i.decode().then(() => i); })); M.tex = null; return M; })); },
  map(id) { return this.once('p/' + id, () => this.js('mapas', id, MAPS)); },
  has(look, env) { const m = ENV[env]?.T?.map; return (!look?.model || !!MODELS[look.model]?.img) && (!m || !!MAPS[m[0]]); },
  looks(L) { return Promise.all(L.filter(l => l.model).map(l => this.model(l.model))); },
  env(k) { const m = ENV[k]?.T?.map; return m ? this.map(m[0]) : Promise.resolve(); },
};
