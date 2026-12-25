'use strict';
// ===== PERSONAJES: modelo procedural, cara dibujada en canvas, ropa, raqueta y animación por IK =====
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hex = n => '#' + n.toString(16).padStart(6, '0');

// ---------- Opciones del editor ----------
const PAL = {
  skin: [0xffe3cf, 0xffd0a8, 0xf2b98a, 0xd99762, 0xb0713f, 0x7d4a28, 0x54301b],
  hair: [0x1d1a1f, 0x4a2c1a, 0x7d4a22, 0xb9722c, 0xe9b54a, 0xf5e3a6, 0xc8402a, 0xd8dbe2, 0xff7eb6, 0x4a7dff, 0x35c48d, 0x8a5bff],
  eye: [0x2b2024, 0x6b3f1d, 0x3f7a3a, 0x2f6fd0, 0x7c8796, 0x8a4fd0],
  cloth: [0xe8322e, 0xff8a1f, 0xffd23f, 0x53c22b, 0x19a974, 0x20bfd6, 0x2b6cff, 0x4431b8, 0x9b3fe0, 0xff5fa8, 0xffffff, 0x9aa5b8, 0x2a2f3d, 0x7a4a2b],
};
// editor: [clave, etiqueta, tipo, opciones]
const LOOK0 = { skin: 1, face: 0, blush: 0, nose: 0, hair: 2, hairC: 1, beard: 0, eye: 0, eyeC: 0, eyeS: .5, eyeGap: .5, eyeY: .5, brow: 0, mouth: 0, mouthY: .5, glass: 0, h: .5, w: .4, lefty: 0, shirt: 0, shirt2: 10, pat: 1, bottom: 0, short: 6, shoe: 10, hat: 0, hatC: 0, racket: 0, win: 0 };
const ch = (id, g, type, st, look, form = '') => ({ id, g, form, name: !form ? g : form.includes(g) ? form : `${g} ${form}`, type, stats: { vel: st[0], gol: st[1], efe: st[2], con: st[3], alc: st[4] }, look: { ...LOOK0, ...look } });
// modelos importados: ver js/rig.js y models/convertir.js. Los del mismo nombre comparten casilla; el último dato es la forma
const CAST = [
  ch('goku', 'Goku', 'Todoterreno', [6, 6, 5, 6, 5], { model: 'goku_end_', shirt: 1, racket: 6, win: 1 }),
  ch('gokusaiyan', 'Goku', 'Todoterreno', [6, 5, 5, 6, 6], { model: 'goku_early_', shirt: 1, racket: 0, win: 0 }, 'saga Saiyan'),
  ch('gokuss', 'Goku', 'Velocista', [8, 7, 4, 5, 4], { model: 'goku_end_super_saiyan', shirt: 1, racket: 2, win: 0 }, 'Supersaiyano'),
  ch('gokuss2', 'Goku', 'Potencia', [8, 8, 3, 5, 4], { model: 'goku_end_super_saiyan_2', shirt: 1, racket: 5, win: 2 }, 'Supersaiyano 2'),
  ch('goku3', 'Goku', 'Velocista', [9, 8, 3, 4, 4], { model: 'goku_end_super_saiyan_3', shirt: 1, racket: 6, win: 0 }, 'Supersaiyano 3'),
  ch('goku4', 'Goku', 'Todoterreno', [7, 7, 4, 5, 5], { model: 'goku_gt_super_saiyan_4', shirt: 0, racket: 2, win: 2 }, 'Supersaiyano 4'),
  ch('gokugt', 'Goku GT', 'Efecto', [8, 4, 7, 6, 3], { model: 'goku_gt_', shirt: 6, racket: 2, win: 1 }),
  ch('gokugtss', 'Goku GT', 'Velocista', [9, 6, 5, 5, 3], { model: 'goku_gt_super_saiyan', shirt: 6, racket: 1, win: 0 }, 'Supersaiyano'),
  ch('gokugt3', 'Goku GT', 'Potencia', [8, 8, 5, 4, 3], { model: 'goku_gt_super_saiyan_3', shirt: 6, racket: 0, win: 2 }, 'Supersaiyano 3'),
  ch('gokunino', 'Goku niño', 'Velocista', [10, 3, 7, 5, 3], { model: 'kid_goku', shirt: 7, racket: 0, win: 1 }),
  ch('gohan', 'Gohan', 'Técnica', [6, 5, 5, 8, 4], { model: 'gohan', shirt: 8, racket: 0, win: 3 }),
  ch('gohanss', 'Gohan', 'Todoterreno', [7, 6, 5, 6, 4], { model: 'gohan_super_saiyan', shirt: 8, racket: 2, win: 0 }, 'Supersaiyano'),
  ch('gohanss2', 'Gohan', 'Potencia', [7, 8, 4, 5, 4], { model: 'gohan_super_saiyan_2', shirt: 8, racket: 5, win: 2 }, 'Supersaiyano 2'),
  ch('gohandef', 'Gohan', 'Todoterreno', [7, 7, 4, 6, 4], { model: 'ultimate_gohan', shirt: 1, racket: 6, win: 3 }, 'definitivo'),
  ch('saiyaman', 'Gohan', 'Efecto', [6, 4, 8, 6, 4], { model: 'great_saiyaman', shirt: 3, racket: 0, win: 2 }, 'Gran Saiyaman'),
  ch('gohanjoven', 'Gohan joven', 'Técnica', [7, 4, 5, 8, 4], { model: 'teen_gohan', shirt: 8, racket: 0, win: 3 }),
  ch('gohanjovenss', 'Gohan joven', 'Velocista', [8, 6, 4, 6, 4], { model: 'teen_gohan_super_saiyan', shirt: 8, racket: 2, win: 0 }, 'Supersaiyano'),
  ch('gohanjovenss2', 'Gohan joven', 'Potencia', [8, 9, 3, 4, 4], { model: 'teen_gohan_super_saiyan_2', shirt: 8, racket: 5, win: 0 }, 'Supersaiyano 2'),
  ch('gohannino', 'Gohan niño', 'Defensa', [7, 3, 5, 6, 7], { model: 'kid_gohan', shirt: 2, racket: 0, win: 1 }),
  ch('gohanfut', 'Gohan del futuro', 'Defensa', [5, 5, 5, 6, 7], { model: 'future_gohan', shirt: 1, racket: 6, win: 3 }),
  ch('gohanfutss', 'Gohan del futuro', 'Todoterreno', [6, 7, 4, 5, 6], { model: 'future_gohan_super_saiyan', shirt: 1, racket: 2, win: 0 }, 'Supersaiyano'),
  ch('goten', 'Goten', 'Velocista', [9, 4, 6, 5, 4], { model: 'goten', shirt: 1, racket: 6, win: 1 }),
  ch('gotenss', 'Goten', 'Velocista', [10, 5, 5, 4, 4], { model: 'goten_super_saiyan', shirt: 1, racket: 2, win: 1 }, 'Supersaiyano'),
  ch('vegetanormal', 'Vegeta', 'Técnica', [7, 6, 4, 8, 3], { model: 'vegeta', shirt: 6, racket: 10, win: 3 }),
  ch('vegetarastreador', 'Vegeta', 'Potencia', [6, 8, 4, 6, 4], { model: 'vegeta_scouter_', shirt: 6, racket: 0, win: 0 }, 'con rastreador'),
  ch('vegetass', 'Vegeta', 'Velocista', [8, 7, 4, 6, 3], { model: 'vegeta_super_saiyan', shirt: 6, racket: 2, win: 0 }, 'Supersaiyano'),
  ch('vegeta', 'Vegeta', 'Potencia', [6, 9, 4, 6, 3], { model: 'super_vegeta', shirt: 6, racket: 10, win: 0 }, 'Super Vegeta'),
  ch('vegetabuu', 'Vegeta', 'Todoterreno', [6, 6, 5, 7, 4], { model: 'vegeta_second_form_', shirt: 6, racket: 11, win: 3 }, 'saga de Buu'),
  ch('vegetabuuss', 'Vegeta', 'Velocista', [8, 7, 4, 5, 4], { model: 'vegeta_second_form_super_saiyan', shirt: 6, racket: 1, win: 0 }, 'saga de Buu, Supersaiyano'),
  ch('vegetass2', 'Vegeta', 'Potencia', [8, 8, 3, 5, 4], { model: 'vegeta_second_form_super_saiyan_2', shirt: 6, racket: 5, win: 0 }, 'Supersaiyano 2'),
  ch('vegetamajin', 'Vegeta', 'Potencia', [7, 10, 3, 4, 4], { model: 'vegeta_end_majin_', shirt: 12, racket: 0, win: 0 }, 'Majin Vegeta'),
  ch('vegeta4', 'Vegeta', 'Todoterreno', [7, 8, 4, 5, 4], { model: 'vegeta_second_form_super_saiyan_4', shirt: 0, racket: 12, win: 2 }, 'Supersaiyano 4'),
  ch('vegetaozaru', 'Vegeta', 'Potencia', [2, 10, 2, 5, 9], { model: 'great_ape_vegeta', shirt: 13, racket: 6, win: 0 }, 'Ozaru'),
  ch('trunks', 'Trunks', 'Técnica', [6, 5, 6, 7, 4], { model: 'trunks', shirt: 7, racket: 6, win: 3 }),
  ch('trunksesp', 'Trunks', 'Efecto', [6, 5, 7, 5, 5], { model: 'trunks_sword_', shirt: 7, racket: 11, win: 2 }, 'con espada'),
  ch('trunksss', 'Trunks', 'Velocista', [8, 6, 5, 5, 4], { model: 'trunks_super_saiyan', shirt: 2, racket: 2, win: 0 }, 'Supersaiyano'),
  ch('trunksssesp', 'Trunks', 'Todoterreno', [7, 7, 5, 4, 5], { model: 'trunks_sword_super_saiyan', shirt: 2, racket: 6, win: 2 }, 'Supersaiyano con espada'),
  ch('trunkssuper', 'Trunks', 'Potencia', [3, 10, 3, 4, 8], { model: 'super_trunks', shirt: 2, racket: 7, win: 0 }, 'Super Trunks'),
  ch('trunksnino', 'Trunks niño', 'Velocista', [9, 5, 5, 6, 3], { model: 'kid_trunks', shirt: 3, racket: 8, win: 1 }),
  ch('trunksninoss', 'Trunks niño', 'Velocista', [10, 6, 4, 5, 3], { model: 'kid_trunks_super_saiyan', shirt: 3, racket: 2, win: 1 }, 'Supersaiyano'),
  ch('gotenksnormal', 'Gotenks', 'Efecto', [8, 5, 7, 4, 4], { model: 'gotenks', shirt: 2, racket: 6, win: 1 }),
  ch('gotenksss', 'Gotenks', 'Velocista', [9, 6, 6, 3, 4], { model: 'gotenks_super_saiyan', shirt: 2, racket: 1, win: 1 }, 'Supersaiyano'),
  ch('gotenks', 'Gotenks', 'Potencia', [8, 8, 4, 3, 5], { model: 'gotenks_super_saiyan_3', shirt: 2, racket: 2, win: 2 }, 'Supersaiyano 3'),
  ch('gogeta', 'Gogeta', 'Velocista', [9, 7, 5, 4, 3], { model: 'super_gogeta', shirt: 5, racket: 2, win: 2 }, 'Super Gogeta'),
  ch('gogeta4', 'Gogeta', 'Efecto', [8, 7, 7, 2, 4], { model: 'gogeta_super_saiyan_4', shirt: 0, racket: 5, win: 1 }, 'Supersaiyano 4'),
  ch('vegettonormal', 'Vegetto', 'Todoterreno', [7, 6, 6, 6, 3], { model: 'vegito', shirt: 6, racket: 10, win: 3 }),
  ch('vegetto', 'Vegetto', 'Campeón', [8, 7, 6, 5, 2], { model: 'super_vegito', shirt: 6, racket: 1, win: 1 }, 'Super Vegetto'),
  ch('piccolo', 'Piccolo', 'Defensa', [5, 5, 5, 5, 8], { model: 'piccolo_early_', shirt: 8, racket: 3, win: 3 }),
  ch('krilin', 'Krilin', 'Técnica', [7, 3, 7, 8, 3], { model: 'krillin', shirt: 1, racket: 6, win: 1 }),
  ch('ten', 'Ten Shin Han', 'Técnica', [5, 5, 5, 8, 5], { model: 'tien', shirt: 3, racket: 1, win: 3 }),
  ch('chaoz', 'Chaoz', 'Efecto', [5, 2, 10, 8, 3], { model: 'chiaotzu', shirt: 4, racket: 0, win: 1 }),
  ch('yamcha', 'Yamcha', 'Velocista', [8, 5, 6, 5, 4], { model: 'yamcha', shirt: 1, racket: 13, win: 2 }),
  ch('yajirobe', 'Yajirobe', 'Defensa', [3, 7, 4, 5, 9], { model: 'yajirobe', shirt: 0, racket: 13, win: 1 }),
  ch('roshi', 'Mutenroshi', 'Efecto', [3, 3, 10, 8, 4], { model: 'master_roshi', shirt: 1, racket: 13, win: 1 }),
  ch('roshimax', 'Mutenroshi', 'Potencia', [3, 10, 4, 5, 6], { model: 'master_roshi_max_power', shirt: 4, racket: 2, win: 0 }, 'máxima potencia'),
  ch('videl', 'Videl', 'Técnica', [8, 4, 5, 8, 3], { model: 'videl', shirt: 9, racket: 10, win: 3 }),
  ch('saiyaman2', 'Videl', 'Efecto', [7, 4, 8, 6, 3], { model: 'great_saiyaman_2', shirt: 9, racket: 2, win: 2 }, 'Gran Saiyaman 2'),
  ch('satan', 'Mr. Satán', 'Defensa', [4, 4, 6, 5, 9], { model: 'hercule', shirt: 13, racket: 2, win: 2 }),
  ch('pan', 'Pan', 'Velocista', [10, 3, 5, 6, 4], { model: 'pan', shirt: 0, racket: 1, win: 1 }),
  ch('uub', 'Uub', 'Velocista', [9, 5, 5, 6, 3], { model: 'uub', shirt: 10, racket: 1, win: 3 }),
  ch('majuub', 'Majuub', 'Todoterreno', [7, 7, 5, 5, 4], { model: 'majuub', shirt: 0, racket: 9, win: 3 }),
  ch('arale', 'Arale', 'Velocista', [10, 8, 5, 2, 3], { model: 'arale', shirt: 6, racket: 9, win: 1 }),
  ch('gohanabuelo', 'Abuelo Gohan', 'Técnica', [4, 4, 8, 9, 3], { model: 'grandpa_gohan', shirt: 1, racket: 13, win: 3 }),
  ch('nam', 'Nam', 'Técnica', [6, 3, 6, 9, 4], { model: 'nam', shirt: 13, racket: 10, win: 3 }),
  ch('devilman', 'Devilman', 'Efecto', [6, 5, 9, 4, 4], { model: 'devilman', shirt: 8, racket: 0, win: 1 }),
  ch('blue', 'General Blue', 'Técnica', [6, 5, 6, 8, 3], { model: 'general_blue', shirt: 6, racket: 2, win: 3 }),
  ch('tao', 'Tao Pai Pai', 'Técnica', [7, 5, 6, 8, 2], { model: 'general_tao', shirt: 9, racket: 0, win: 3 }),
  ch('taociborg', 'Tao Pai Pai', 'Potencia', [6, 8, 5, 6, 3], { model: 'cyborg_tao', shirt: 9, racket: 11, win: 0 }, 'cíborg'),
  ch('c8', 'C-8', 'Defensa', [2, 7, 3, 7, 9], { model: 'android_8', shirt: 3, racket: 13, win: 1 }),
  ch('pilaf', 'Máquina de Pilaf', 'Defensa', [4, 6, 4, 6, 8], { model: 'pilaf_machine', shirt: 6, racket: 2, win: 1 }),
  ch('pilaffusion', 'Máquina de Pilaf', 'Potencia', [2, 9, 4, 4, 9], { model: 'pilaf_machine_fusion', shirt: 6, racket: 0, win: 0 }, 'fusionada'),
  ch('tambourine', 'Tambourine', 'Velocista', [9, 5, 5, 4, 5], { model: 'tambourine', shirt: 4, racket: 8, win: 2 }),
  ch('reypiccolo', 'Rey Piccolo', 'Potencia', [4, 8, 6, 5, 5], { model: 'demon_king_piccolo', shirt: 4, racket: 12, win: 0 }),
  ch('raditz', 'Raditz', 'Potencia', [6, 8, 3, 4, 7], { model: 'raditz', shirt: 12, racket: 13, win: 2 }),
  ch('raditzozaru', 'Raditz', 'Potencia', [3, 10, 2, 3, 10], { model: 'great_ape_raditz', shirt: 13, racket: 12, win: 0 }, 'Ozaru'),
  ch('nappa', 'Nappa', 'Potencia', [2, 10, 3, 4, 9], { model: 'nappa', shirt: 2, racket: 12, win: 0 }),
  ch('nappaozaru', 'Nappa', 'Potencia', [2, 10, 2, 4, 10], { model: 'great_ape_nappa', shirt: 13, racket: 2, win: 0 }, 'Ozaru'),
  ch('saibaman', 'Saibaman', 'Velocista', [9, 3, 8, 5, 3], { model: 'saibamen', shirt: 3, racket: 4, win: 1 }),
  ch('bardock', 'Bardock', 'Todoterreno', [6, 8, 4, 5, 5], { model: 'bardock', shirt: 4, racket: 0, win: 0 }),
  ch('bardockozaru', 'Bardock', 'Potencia', [3, 10, 2, 4, 9], { model: 'great_ape_bardock', shirt: 13, racket: 0, win: 0 }, 'Ozaru'),
  ch('seripa', 'Seripa', 'Velocista', [9, 5, 5, 6, 3], { model: 'fasha', shirt: 9, racket: 9, win: 3 }),
  ch('reyvegeta', 'Rey Vegeta', 'Potencia', [5, 8, 4, 7, 4], { model: 'king_vegeta', shirt: 6, racket: 0, win: 3 }),
  ch('reyvegetaozaru', 'Rey Vegeta', 'Potencia', [2, 10, 3, 4, 9], { model: 'great_ape_king_vegeta', shirt: 13, racket: 6, win: 0 }, 'Ozaru'),
  ch('turles', 'Turles', 'Efecto', [6, 7, 7, 4, 4], { model: 'turles', shirt: 12, racket: 8, win: 2 }),
  ch('turlesozaru', 'Turles', 'Potencia', [3, 9, 4, 3, 9], { model: 'great_ape_turles', shirt: 13, racket: 8, win: 0 }, 'Ozaru'),
  ch('ozaru', 'Ozaru', 'Potencia', [3, 10, 3, 2, 10], { model: 'great_ape', shirt: 13, racket: 13, win: 0 }),
  ch('freezer', 'Freezer', 'Técnica', [8, 5, 6, 6, 3], { model: 'frieza_1st_form', shirt: 8, racket: 8, win: 3 }, '1ª forma'),
  ch('freezer2', 'Freezer', 'Potencia', [5, 9, 3, 5, 6], { model: 'frieza_2nd_form', shirt: 9, racket: 8, win: 0 }, '2ª forma'),
  ch('freezer3', 'Freezer', 'Defensa', [5, 7, 4, 4, 8], { model: 'frieza_3rd_form', shirt: 10, racket: 8, win: 0 }, '3ª forma'),
  ch('freezerfinal', 'Freezer', 'Velocista', [9, 5, 5, 6, 3], { model: 'frieza_final_form', shirt: 10, racket: 9, win: 3 }, 'forma final'),
  ch('freezermax', 'Freezer', 'Potencia', [6, 9, 4, 4, 5], { model: 'frieza_full_power', shirt: 8, racket: 10, win: 2 }, '100 %'),
  ch('freezermecha', 'Freezer', 'Efecto', [6, 6, 7, 5, 4], { model: 'mecha_frieza', shirt: 11, racket: 8, win: 2 }, 'Mecha Freezer'),
  ch('reycold', 'Rey Cold', 'Defensa', [3, 8, 4, 5, 8], { model: 'king_cold', shirt: 8, racket: 13, win: 3 }),
  ch('cooler', 'Cooler', 'Técnica', [7, 6, 5, 7, 3], { model: 'cooler', shirt: 7, racket: 8, win: 3 }),
  ch('coolerfinal', 'Cooler', 'Potencia', [6, 9, 3, 4, 6], { model: 'cooler_final_form', shirt: 7, racket: 7, win: 0 }, 'forma final'),
  ch('coolermetal', 'Cooler', 'Defensa', [5, 7, 3, 5, 8], { model: 'meta_cooler', shirt: 11, racket: 11, win: 0 }, 'Metal Cooler'),
  ch('salza', 'Salza', 'Técnica', [7, 5, 6, 7, 3], { model: 'salza', shirt: 5, racket: 5, win: 3 }),
  ch('soldado', 'Soldado de Freezer', 'Todoterreno', [5, 5, 6, 6, 6], { model: 'frieza_soldier', shirt: 11, racket: 2, win: 0 }),
  ch('appule', 'Appule', 'Todoterreno', [6, 5, 6, 5, 6], { model: 'appule', shirt: 8, racket: 3, win: 1 }),
  ch('cui', 'Cui', 'Efecto', [6, 5, 8, 4, 5], { model: 'cui', shirt: 8, racket: 7, win: 1 }),
  ch('dodoria', 'Dodoria', 'Potencia', [3, 9, 4, 4, 8], { model: 'dodoria', shirt: 9, racket: 8, win: 0 }),
  ch('zarbon', 'Zarbon', 'Técnica', [6, 5, 6, 8, 3], { model: 'zarbon', shirt: 5, racket: 3, win: 3 }),
  ch('zarbonbestia', 'Zarbon', 'Potencia', [4, 9, 3, 3, 9], { model: 'zarbon_post_transformation', shirt: 4, racket: 3, win: 0 }, 'transformado'),
  ch('ginyu', 'Capitán Ginyu', 'Todoterreno', [6, 7, 6, 5, 4], { model: 'captain_ginyu', shirt: 8, racket: 2, win: 2 }),
  ch('recoome', 'Recoome', 'Potencia', [4, 9, 3, 3, 9], { model: 'recoome', shirt: 1, racket: 0, win: 2 }),
  ch('burter', 'Burter', 'Velocista', [10, 4, 4, 4, 6], { model: 'burter', shirt: 6, racket: 10, win: 2 }),
  ch('jeice', 'Jeice', 'Velocista', [9, 5, 6, 5, 3], { model: 'jeice', shirt: 0, racket: 10, win: 2 }),
  ch('guldo', 'Guldo', 'Efecto', [2, 3, 10, 8, 5], { model: 'guldo', shirt: 3, racket: 4, win: 2 }),
  ch('nail', 'Nail', 'Defensa', [6, 5, 4, 6, 7], { model: 'nail', shirt: 4, racket: 10, win: 3 }),
  ch('gero', 'Dr. Gero', 'Técnica', [3, 3, 9, 9, 4], { model: 'dr_gero', shirt: 11, racket: 0, win: 3 }),
  ch('c19', 'C-19', 'Defensa', [4, 6, 5, 5, 8], { model: 'android_19', shirt: 10, racket: 0, win: 1 }),
  ch('c16', 'C-16', 'Defensa', [3, 9, 2, 5, 9], { model: 'android_16', shirt: 3, racket: 3, win: 3 }),
  ch('c17', 'C-17', 'Todoterreno', [7, 6, 5, 6, 4], { model: 'android_17', shirt: 12, racket: 1, win: 3 }),
  ch('superc17', 'C-17', 'Potencia', [6, 9, 4, 4, 5], { model: 'super_17', shirt: 11, racket: 12, win: 0 }, 'Super C-17'),
  ch('c18', 'C-18', 'Técnica', [7, 5, 5, 8, 3], { model: 'android_18', shirt: 6, racket: 9, win: 3 }),
  ch('c13', 'C-13', 'Todoterreno', [5, 7, 5, 5, 6], { model: 'android_13', shirt: 1, racket: 6, win: 0 }),
  ch('superc13', 'C-13', 'Potencia', [3, 10, 3, 3, 9], { model: 'android_13_fusion', shirt: 6, racket: 1, win: 0 }, 'Super C-13'),
  ch('cell1', 'Célula', 'Efecto', [6, 4, 8, 5, 5], { model: 'cell_1st_form', shirt: 3, racket: 13, win: 1 }, '1ª forma'),
  ch('cell2', 'Célula', 'Potencia', [4, 9, 5, 3, 7], { model: 'cell_2nd_form', shirt: 4, racket: 1, win: 0 }, '2ª forma'),
  ch('cellperf', 'Célula', 'Técnica', [6, 6, 5, 7, 4], { model: 'cell_perfect_form', shirt: 3, racket: 8, win: 3 }, 'perfecto'),
  ch('cell', 'Célula', 'Todoterreno', [6, 6, 5, 6, 5], { model: 'cell_perfect', shirt: 3, racket: 12, win: 3 }, 'superperfecto'),
  ch('cellju', 'Célula Jr.', 'Velocista', [10, 5, 6, 4, 3], { model: 'cell_jr', shirt: 5, racket: 5, win: 1 }),
  ch('garlic', 'Garlic Jr.', 'Efecto', [6, 3, 9, 6, 4], { model: 'garlic_jr', shirt: 4, racket: 8, win: 1 }),
  ch('supergarlic', 'Garlic Jr.', 'Potencia', [3, 9, 4, 3, 9], { model: 'super_garlic_jr', shirt: 4, racket: 12, win: 0 }, 'Super Garlic Jr.'),
  ch('wheelo', 'Dr. Wheelo', 'Defensa', [2, 8, 4, 4, 10], { model: 'dr_wheelo', shirt: 11, racket: 5, win: 0 }),
  ch('slug', 'Slug', 'Todoterreno', [5, 7, 5, 5, 6], { model: 'slug', shirt: 8, racket: 4, win: 0 }),
  ch('sluggigante', 'Slug', 'Potencia', [2, 10, 3, 3, 10], { model: 'slug_giant', shirt: 8, racket: 4, win: 0 }, 'gigante'),
  ch('brolynormal', 'Broly', 'Defensa', [6, 6, 4, 4, 8], { model: 'broly', shirt: 2, racket: 10, win: 3 }),
  ch('brolyss', 'Broly', 'Potencia', [6, 8, 3, 4, 7], { model: 'broly_super_saiyan', shirt: 2, racket: 6, win: 0 }, 'Supersaiyano'),
  ch('broly', 'Broly', 'Potencia', [4, 10, 2, 3, 9], { model: 'broly_legendary_super_saiyan', shirt: 2, racket: 3, win: 0 }, 'Supersaiyano legendario'),
  ch('bojack', 'Bojack', 'Potencia', [5, 8, 4, 5, 6], { model: 'bojack', shirt: 5, racket: 1, win: 0 }),
  ch('bojackmax', 'Bojack', 'Potencia', [4, 10, 3, 4, 7], { model: 'bojack_full_power', shirt: 3, racket: 1, win: 0 }, 'máxima potencia'),
  ch('zangya', 'Zangya', 'Velocista', [9, 4, 6, 6, 3], { model: 'zangya', shirt: 1, racket: 5, win: 3 }),
  ch('paikuhan', 'Paikuhan', 'Técnica', [7, 6, 6, 6, 3], { model: 'pikkon', shirt: 3, racket: 10, win: 3 }),
  ch('tapion', 'Tapion', 'Técnica', [6, 6, 5, 7, 4], { model: 'tapion', shirt: 13, racket: 4, win: 3 }),
  ch('hirudegarn', 'Hirudegarn', 'Potencia', [2, 10, 4, 2, 10], { model: 'hirudegarn', shirt: 13, racket: 4, win: 0 }),
  ch('janemba', 'Janemba', 'Efecto', [2, 7, 9, 1, 9], { model: 'janemba', shirt: 2, racket: 9, win: 1 }),
  ch('superjanemba', 'Janemba', 'Velocista', [8, 7, 7, 2, 4], { model: 'super_janemba', shirt: 0, racket: 8, win: 2 }, 'Super Janemba'),
  ch('spopovich', 'Spopovich', 'Defensa', [2, 8, 3, 6, 9], { model: 'spopovich', shirt: 13, racket: 12, win: 0 }),
  ch('babidi', 'Babidi', 'Efecto', [3, 2, 10, 9, 4], { model: 'babidi', shirt: 2, racket: 8, win: 1 }),
  ch('dabra', 'Dabra', 'Todoterreno', [6, 7, 6, 5, 4], { model: 'demon_king_dabura', shirt: 0, racket: 12, win: 0 }),
  ch('kaioshin', 'Kaio Shin', 'Técnica', [6, 3, 7, 9, 3], { model: 'supreme_kai', shirt: 8, racket: 5, win: 3 }),
  ch('kibitoshin', 'Kibito Shin', 'Defensa', [6, 4, 5, 6, 7], { model: 'kibitokai', shirt: 0, racket: 2, win: 3 }),
  ch('buu', 'Buu', 'Defensa', [3, 8, 4, 4, 9], { model: 'majin_buu', shirt: 9, racket: 9, win: 1 }, 'Majin Buu'),
  ch('buumaligno', 'Buu', 'Efecto', [7, 6, 8, 3, 4], { model: 'majin_buu_pure_evil_', shirt: 11, racket: 9, win: 1 }, 'Buu maligno'),
  ch('superbuu', 'Buu', 'Potencia', [6, 8, 6, 2, 6], { model: 'super_buu', shirt: 9, racket: 8, win: 2 }, 'Super Buu'),
  ch('superbuugotenks', 'Buu', 'Velocista', [8, 7, 6, 3, 4], { model: 'super_buu_gotenks_absorbed', shirt: 9, racket: 2, win: 1 }, 'Super Buu con Gotenks'),
  ch('superbuugohan', 'Buu', 'Todoterreno', [6, 8, 4, 5, 5], { model: 'super_buu_gohan_absorbed_', shirt: 9, racket: 1, win: 3 }, 'Super Buu con Gohan'),
  ch('kidbuu', 'Buu', 'Velocista', [10, 7, 7, 1, 3], { model: 'kid_buu', shirt: 9, racket: 2, win: 1 }, 'Buu original'),
  ch('baby', 'Baby', 'Todoterreno', [7, 6, 6, 5, 4], { model: 'baby_vegeta', shirt: 11, racket: 6, win: 2 }, 'Baby Vegeta'),
  ch('superbaby1', 'Baby', 'Velocista', [8, 7, 5, 5, 3], { model: 'super_baby_1', shirt: 11, racket: 0, win: 2 }, 'Super Baby 1'),
  ch('superbaby2', 'Baby', 'Potencia', [6, 9, 5, 4, 4], { model: 'super_baby_2', shirt: 11, racket: 1, win: 0 }, 'Super Baby 2'),
  ch('babyozaru', 'Baby', 'Potencia', [3, 10, 4, 2, 9], { model: 'great_ape_baby', shirt: 2, racket: 2, win: 0 }, 'Ozaru dorado'),
  ch('nuova', 'Nuova Shenron', 'Velocista', [9, 6, 5, 5, 3], { model: 'nuova_shenron', shirt: 0, racket: 1, win: 3 }),
  ch('omega', 'Omega Shenron', 'Campeón', [6, 8, 6, 4, 4], { model: 'omega_shenron', shirt: 11, racket: 5, win: 2 }),
  // Naruto to Boruto: Shinobi Striker (models/convertir_dae.js)
  ch('naruto', 'Naruto', 'Todoterreno', [7, 7, 5, 5, 4], { model: 'naruto_uzumaki', shirt: 1, racket: 6, win: 1 }),
  ch('narutohokage', 'Naruto', 'Todoterreno', [6, 7, 5, 6, 4], { model: 'naruto_uzumaki_next_generations_', shirt: 10, racket: 1, win: 1 }, 'Hokage'),
  ch('narutobaryon', 'Naruto', 'Velocista', [10, 8, 4, 3, 3], { model: 'naruto_uzumaki_baryon_mode_', shirt: 0, racket: 2, win: 0 }, 'modo Baryon'),
  ch('sasuke', 'Sasuke', 'Técnica', [8, 6, 5, 7, 2], { model: 'sasuke_uchiha', shirt: 10, racket: 8, win: 3 }),
  ch('sasukeadulto', 'Sasuke', 'Técnica', [7, 7, 5, 6, 3], { model: 'sasuke_uchiha_next_generations_', shirt: 12, racket: 8, win: 3 }, 'adulto'),
  ch('sakura', 'Sakura', 'Potencia', [5, 8, 3, 7, 5], { model: 'sakura_haruno', shirt: 0, racket: 9, win: 1 }),
  ch('sakuraadulta', 'Sakura', 'Potencia', [5, 9, 3, 7, 4], { model: 'sakura_uchiha_next_generations_', shirt: 0, racket: 3, win: 1 }, 'adulta'),
  ch('kakashi', 'Kakashi', 'Técnica', [7, 5, 7, 7, 2], { model: 'kakashi_hatake', shirt: 3, racket: 6, win: 3 }),
  ch('kakashiadulto', 'Kakashi', 'Técnica', [6, 5, 7, 8, 2], { model: 'kakashi_hatake_next_generations_', shirt: 3, racket: 11, win: 3 }, 'adulto'),
  ch('sai', 'Sai', 'Efecto', [6, 4, 8, 7, 3], { model: 'sai_yamanaka', shirt: 12, racket: 0, win: 3 }),
  ch('saiadulto', 'Sai', 'Efecto', [5, 5, 8, 7, 3], { model: 'sai_yamanaka_next_generations_', shirt: 12, racket: 13, win: 3 }, 'adulto'),
  ch('yamato', 'Yamato', 'Defensa', [4, 6, 5, 6, 7], { model: 'yamato', shirt: 3, racket: 13, win: 3 }),
  ch('shikamaru', 'Shikamaru', 'Técnica', [4, 4, 8, 9, 3], { model: 'shikamaru_nara', shirt: 3, racket: 12, win: 3 }),
  ch('shikamaruadulto', 'Shikamaru', 'Técnica', [4, 5, 8, 9, 2], { model: 'shikamaru_nara_next_generations_', shirt: 2, racket: 12, win: 3 }, 'adulto'),
  ch('ino', 'Ino', 'Efecto', [6, 4, 8, 7, 3], { model: 'ino_yamanaka', shirt: 8, racket: 2, win: 1 }),
  ch('inoadulta', 'Ino', 'Efecto', [6, 5, 7, 7, 3], { model: 'ino_yamanaka_next_generations_', shirt: 8, racket: 9, win: 1 }, 'adulta'),
  ch('choji', 'Choji', 'Potencia', [2, 10, 3, 5, 8], { model: 'choji_akimichi', shirt: 0, racket: 11, win: 0 }),
  ch('chojiadulto', 'Choji', 'Defensa', [2, 9, 3, 5, 9], { model: 'choji_akimichi_next_generations_', shirt: 3, racket: 0, win: 0 }, 'adulto'),
  ch('hinata', 'Hinata', 'Técnica', [6, 5, 5, 8, 4], { model: 'hinata_hyuga', shirt: 8, racket: 10, win: 1 }),
  ch('hinataadulta', 'Hinata', 'Técnica', [5, 5, 6, 8, 4], { model: 'hinata_uzumaki_next_generations_', shirt: 9, racket: 8, win: 1 }, 'adulta'),
  ch('shino', 'Shino', 'Efecto', [4, 4, 9, 7, 4], { model: 'shino_aburame_next_generations_', shirt: 3, racket: 12, win: 3 }),
  ch('rocklee', 'Rock Lee', 'Velocista', [10, 7, 2, 5, 4], { model: 'rock_lee', shirt: 4, racket: 1, win: 2 }),
  ch('rockleeadulto', 'Rock Lee', 'Velocista', [9, 8, 2, 6, 3], { model: 'rock_lee_next_generations_', shirt: 4, racket: 10, win: 2 }, 'adulto'),
  ch('tenten', 'Tenten', 'Técnica', [6, 5, 6, 8, 3], { model: 'tenten_next_generations_', shirt: 10, racket: 9, win: 1 }),
  ch('gaara', 'Gaara', 'Defensa', [3, 6, 7, 5, 7], { model: 'gaara', shirt: 0, racket: 13, win: 3 }),
  ch('gaaraadulto', 'Gaara', 'Defensa', [3, 6, 7, 6, 6], { model: 'gaara_next_generations_', shirt: 0, racket: 2, win: 3 }, 'Kazekage'),
  ch('jiraiya', 'Jiraiya', 'Todoterreno', [5, 7, 6, 5, 5], { model: 'jiraiya', shirt: 0, racket: 3, win: 2 }),
  ch('tsunade', 'Tsunade', 'Potencia', [4, 10, 3, 6, 5], { model: 'tsunade', shirt: 3, racket: 2, win: 3 }),
  ch('orochimaru', 'Orochimaru', 'Efecto', [6, 4, 9, 5, 4], { model: 'orochimaru', shirt: 10, racket: 8, win: 1 }),
  ch('kabuto', 'Kabuto', 'Efecto', [5, 4, 9, 6, 4], { model: 'kabuto_yakushi', shirt: 13, racket: 10, win: 3 }),
  ch('hashirama', 'Hashirama', 'Todoterreno', [5, 8, 5, 5, 5], { model: 'hashirama_senju', shirt: 0, racket: 13, win: 0 }),
  ch('tobirama', 'Tobirama', 'Velocista', [9, 5, 5, 6, 3], { model: 'tobirama_senju', shirt: 6, racket: 10, win: 3 }),
  ch('hiruzen', 'Hiruzen', 'Técnica', [4, 5, 8, 8, 3], { model: 'hiruzen_sarutobi', shirt: 12, racket: 0, win: 3 }),
  ch('minato', 'Minato', 'Velocista', [10, 6, 4, 6, 2], { model: 'minato_namikaze', shirt: 10, racket: 2, win: 1 }),
  ch('onoki', 'Onoki', 'Efecto', [3, 7, 9, 6, 3], { model: 'onoki', shirt: 2, racket: 0, win: 0 }),
  ch('killerbee', 'Killer Bee', 'Potencia', [6, 8, 6, 3, 5], { model: 'killer_bee', shirt: 10, racket: 0, win: 2 }),
  ch('konohamaru', 'Konohamaru', 'Todoterreno', [7, 6, 5, 5, 5], { model: 'konohamaru_sarutobi_next_generations_', shirt: 3, racket: 6, win: 1 }),
  ch('zabuza', 'Zabuza', 'Potencia', [6, 8, 4, 4, 6], { model: 'zabuza_momochi', shirt: 11, racket: 12, win: 0 }),
  ch('haku', 'Haku', 'Velocista', [9, 3, 7, 6, 3], { model: 'haku', shirt: 4, racket: 5, win: 3 }),
  ch('itachi', 'Itachi', 'Técnica', [6, 5, 8, 8, 1], { model: 'itachi_uchiha', shirt: 12, racket: 0, win: 3 }),
  ch('kisame', 'Kisame', 'Defensa', [4, 8, 4, 3, 9], { model: 'kisame_hoshigaki', shirt: 12, racket: 6, win: 0 }),
  ch('deidara', 'Deidara', 'Efecto', [6, 6, 9, 4, 3], { model: 'deidara', shirt: 12, racket: 2, win: 2 }),
  ch('konan', 'Konan', 'Efecto', [6, 4, 8, 6, 4], { model: 'konan', shirt: 12, racket: 5, win: 3 }),
  ch('pain', 'Pain', 'Todoterreno', [5, 7, 7, 5, 4], { model: 'pain', shirt: 12, racket: 1, win: 3 }),
  ch('obito', 'Obito', 'Defensa', [5, 6, 6, 4, 7], { model: 'obito_uchiha', shirt: 8, racket: 1, win: 0 }),
  ch('madara', 'Madara', 'Potencia', [6, 9, 5, 4, 4], { model: 'madara_uchiha', shirt: 0, racket: 12, win: 0 }),
  ch('boruto', 'Boruto', 'Velocista', [9, 5, 6, 5, 3], { model: 'boruto_uzumaki', shirt: 9, racket: 2, win: 1 }),
  ch('sarada', 'Sarada', 'Técnica', [7, 7, 4, 7, 3], { model: 'sarada_uchiha', shirt: 0, racket: 12, win: 1 }),
  ch('mitsuki', 'Mitsuki', 'Defensa', [6, 4, 6, 5, 7], { model: 'mitsuki', shirt: 5, racket: 10, win: 3 }),
  ch('mitsukisabio', 'Mitsuki', 'Defensa', [7, 6, 6, 3, 6], { model: 'mitsuki_sagemode', shirt: 5, racket: 2, win: 0 }, 'modo sabio'),
  ch('mitsukisinbandana', 'Mitsuki', 'Defensa', [6, 5, 6, 4, 7], { model: 'mitsuki_postsage', shirt: 5, racket: 11, win: 3 }, 'sin bandana'),
  ch('kawaki', 'Kawaki', 'Potencia', [6, 8, 4, 3, 7], { model: 'kawaki', shirt: 6, racket: 3, win: 0 }),
  ch('isshiki', 'Isshiki', 'Todoterreno', [6, 9, 5, 5, 3], { model: 'isshiki_otsutsuki', shirt: 10, racket: 0, win: 0 }),
  // futbolistas sacados del disco de FIFA Street (modelos de EA)
  ch('messi', 'Messi', 'Técnica', [7, 5, 6, 8, 2], { model: 'messi', shirt: 7, racket: 0, win: 1 }),
  ch('cristiano', 'Cristiano Ronaldo', 'Potencia', [7, 9, 4, 4, 4], { model: 'cristiano', shirt: 10, racket: 1, win: 0 }),
  ch('ibrahimovic', 'Ibrahimović', 'Potencia', [4, 9, 5, 4, 6], { model: 'ibrahimovic', shirt: 6, racket: 2, win: 3 }),
  ch('rooney', 'Rooney', 'Potencia', [6, 9, 4, 5, 4], { model: 'rooney', shirt: 0, racket: 3, win: 0 }),
  ch('iniesta', 'Iniesta', 'Técnica', [6, 4, 7, 8, 3], { model: 'iniesta', shirt: 7, racket: 4, win: 3 }),
  ch('xavi', 'Xavi', 'Técnica', [5, 4, 7, 9, 3], { model: 'xavi', shirt: 7, racket: 5, win: 0 }),
  ch('kaka', 'Kaká', 'Todoterreno', [7, 6, 5, 6, 4], { model: 'kaka', shirt: 10, racket: 6, win: 3 }),
  ch('casillas', 'Casillas', 'Defensa', [6, 4, 3, 7, 8], { model: 'casillas', shirt: 3, racket: 0, win: 0 }),
  ch('puyol', 'Puyol', 'Defensa', [6, 6, 2, 6, 8], { model: 'puyol', shirt: 7, racket: 1, win: 0 }),
  ch('ramos', 'Sergio Ramos', 'Defensa', [6, 7, 3, 5, 7], { model: 'ramos', shirt: 10, racket: 2, win: 1 }),
  ch('torres', 'Fernando Torres', 'Velocista', [8, 7, 4, 5, 4], { model: 'torres', shirt: 6, racket: 3, win: 0 }),
  ch('villa', 'David Villa', 'Efecto', [7, 6, 8, 5, 2], { model: 'villa', shirt: 7, racket: 4, win: 3 }),
  ch('drogba', 'Drogba', 'Potencia', [5, 10, 3, 4, 6], { model: 'drogba', shirt: 6, racket: 5, win: 1 }),
  ch('robben', 'Robben', 'Velocista', [9, 6, 6, 4, 3], { model: 'robben', shirt: 0, racket: 6, win: 0 }),
  ch('ribery', 'Ribéry', 'Velocista', [9, 5, 6, 5, 3], { model: 'ribery', shirt: 0, racket: 0, win: 2 }),
  ch('aguero', 'Agüero', 'Velocista', [8, 7, 5, 5, 3], { model: 'aguero', shirt: 5, racket: 1, win: 2 }),
  ch('buffon', 'Buffon', 'Defensa', [4, 6, 3, 6, 9], { model: 'buffon', shirt: 2, racket: 2, win: 0 }),
  ch('pirlo', 'Pirlo', 'Efecto', [3, 5, 9, 8, 3], { model: 'pirlo', shirt: 12, racket: 3, win: 3 }),
  ch('totti', 'Totti', 'Efecto', [4, 7, 8, 6, 3], { model: 'totti', shirt: 0, racket: 4, win: 3 }),
  ch('delpiero', 'Del Piero', 'Efecto', [5, 6, 9, 6, 2], { model: 'delpiero', shirt: 12, racket: 5, win: 0 }),
  ch('beckham', 'Beckham', 'Efecto', [5, 6, 10, 5, 2], { model: 'beckham', shirt: 10, racket: 6, win: 3 }),
  ch('raul', 'Raúl', 'Todoterreno', [6, 6, 5, 7, 4], { model: 'raul', shirt: 6, racket: 0, win: 0 }),
  ch('zico', 'Zico', 'Técnica', [6, 6, 7, 7, 2], { model: 'zico', shirt: 10, racket: 1, win: 1 }),
  ch('butragueno', 'Butragueño', 'Velocista', [8, 6, 5, 6, 3], { model: 'butragueno', shirt: 10, racket: 2, win: 0 }),
  ch('matthaus', 'Matthäus', 'Todoterreno', [6, 7, 4, 6, 5], { model: 'matthaus', shirt: 10, racket: 3, win: 0 }),
  ch('gerrard', 'Gerrard', 'Potencia', [6, 8, 4, 5, 5], { model: 'gerrard', shirt: 0, racket: 4, win: 0 }),
  ch('lampard', 'Lampard', 'Todoterreno', [5, 7, 5, 6, 5], { model: 'lampard', shirt: 6, racket: 5, win: 0 }),
  ch('benzema', 'Benzema', 'Todoterreno', [6, 7, 5, 6, 4], { model: 'benzema', shirt: 10, racket: 6, win: 0 }),
  ch('modric', 'Modrić', 'Técnica', [7, 4, 6, 8, 3], { model: 'modric', shirt: 10, racket: 0, win: 0 }),
  ch('neuer', 'Neuer', 'Defensa', [6, 5, 2, 6, 9], { model: 'neuer', shirt: 4, racket: 1, win: 2 }),
];

// ---------- Materiales suaves con luz de contorno ----------
function mat(color, o = {}) {
  const { rim = .55, ...p } = o, m = new THREE.MeshStandardMaterial({ color, roughness: .6, metalness: 0, ...p }); m.userData.rim = rim;
  m.onBeforeCompile = s => {
    s.uniforms.uRim = { value: rim };
    s.fragmentShader = 'uniform float uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float rimV = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.);
      outgoingLight += rimV * uRim * (diffuseColor.rgb * .7 + .3) * (.35 + .65 * saturate(normal.y * .5 + .6));
      #include <opaque_fragment>`);
  };
  return m;
}
const mesh = (g, m, x = 0, y = 0, z = 0, par) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; par && par.add(o); return o; };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// Funde las mallas hijas que comparten material: muchas menos llamadas de dibujo
function bake(G) {
  const by = new Map(); for (const o of [...G.children]) if (o.isMesh && !o.material.map && !o.material.transparent && o.visible) { if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); }
  for (const [m, L] of by) { if (L.length < 2) continue; const gs = L.map(o => { o.updateMatrix(); let g = o.geometry.clone(); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.index) g = THREE.mergeVertices(g); g.applyMatrix4(o.matrix); o.geometry.dispose(); G.remove(o); return g; }); mesh(THREE.mergeGeometries(gs), m, 0, 0, 0, G); gs.forEach(g => g.dispose()); }
  return G;
}

// ---------- Cabeza ----------
const HEAD_R = .29;
// [ancho, alto, estrechez de mandíbula, punta de barbilla, moflete]
const FACES = [[1, 1.04, .2, .06, 0], [1.06, 1, .06, 0, .03], [1.04, 1.02, -.04, 0, 0], [1.05, 1.02, .36, .1, 0], [.94, 1.13, .16, .05, 0], [1.05, 1, -.02, 0, .12]];
function headShape(face) {
  const [w, h, jaw, chin, cheek] = FACES[face];
  return v => {
    const y = v.y, d = Math.max(0, -y), c = Math.exp(-((y + .35) ** 2) * 9) * cheek;
    v.x *= w * (1 - jaw * d * d) + c; v.z *= .96 * (1 - jaw * .4 * d * d) + c * .5; v.y = y * h - (d > .7 ? (d - .7) * chin * 2 : 0);
    return v.multiplyScalar(HEAD_R);
  };
}
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function deform(g, fn, keepUV) { if (!keepUV) { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = THREE.mergeVertices(g, 1e-5); } const p = g.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { fn(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
// Casquete de pelo: esfera que se hunde bajo la piel por debajo de la línea de pelo
function hairCap(shape, { r = 1.09, front = .42, side = -.12, back = -.5, part = 0, bump = 0, top = 1 }) {
  return deform(new THREE.SphereGeometry(1, 46, 34), v => {
    const a = Math.abs(Math.atan2(v.x, v.z)), f = front + part * v.x + Math.sin(v.x * 9) * .02;
    const line = a < 1 ? lerp(f, side, smooth(.62, 1, a)) : lerp(side, back, smooth(1.35, 2, a));
    const k = smooth(line - .07, line + .05, v.y), R = lerp(.9, r + bump * (Math.sin(v.x * 11) * Math.sin(v.y * 9 + 1) * Math.sin(v.z * 10)), k) * (v.y > .3 ? lerp(1, top, v.y) : 1);
    shape(v); v.multiplyScalar(R);
  });
}
function drawFace(g, L, ex) {
  g.clearRect(0, 0, 512, 512); g.lineCap = g.lineJoin = 'round';
  const skin = PAL.skin[L.skin], dark = '#2b2024', hairC = hex(PAL.hair[L.hairC]), S = .72 + L.eyeS * .6, ey = 262 - (L.eyeY - .5) * 70, gap = 62 + L.eyeGap * 50, my = 372 + (.5 - L.mouthY) * 50;
  const shade = '#' + new THREE.Color(skin).multiplyScalar(.72).getHexString();
  if (L.blush === 1) for (const s of [-1, 1]) { const q = g.createRadialGradient(256 + s * 122, 325, 4, 256 + s * 122, 325, 44); q.addColorStop(0, 'rgba(255,90,100,.5)'); q.addColorStop(1, 'rgba(255,90,100,0)'); g.fillStyle = q; g.fillRect(256 + s * 122 - 50, 270, 100, 110); }
  if (L.blush === 2) { g.fillStyle = shade; for (const s of [-1, 1]) for (const [x, y] of [[88, 318], [108, 330], [128, 316], [100, 345], [122, 342]]) { g.beginPath(); g.arc(256 + s * x, y, 4.5, 0, 7); g.fill(); } }
  if (L.blush === 3) { g.fillStyle = dark; g.beginPath(); g.arc(256 + 78, my - 18, 6, 0, 7); g.fill(); }
  if (L.beard === 3 || L.beard === 2) { g.fillStyle = hairC; g.globalAlpha = .28; g.beginPath(); g.ellipse(256, my + 45, L.beard === 3 ? 150 : 55, 70, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  const closed = ex === 'blink' || ex === 'happy' || (L.eye === 4 && ex !== 'effort' && ex !== 'sad');
  for (const s of [-1, 1]) {
    g.save(); g.translate(256 + s * gap, ey); g.scale(s * S, S); // simétrico: +x = hacia fuera
    g.fillStyle = g.strokeStyle = dark;
    if (ex === 'effort') { g.lineWidth = 11; g.beginPath(); g.moveTo(24, -18); g.lineTo(-18, 2); g.lineTo(24, 20); g.stroke(); }
    else if (closed) { g.lineWidth = 11; g.beginPath(); if (ex === 'blink') { g.moveTo(-26, 4); g.quadraticCurveTo(0, 16, 26, 4); } else { g.arc(0, 12, 27, Math.PI * 1.08, Math.PI * 1.92); } g.stroke(); if (L.eye === 2) { g.lineWidth = 7; g.beginPath(); g.moveTo(24, 2); g.lineTo(38, -8); g.stroke(); } }
    else {
      const T = L.eye, iris = hex(PAL.eye[L.eyeC]);
      if (T === 0) { g.fillStyle = L.eyeC ? iris : dark; g.beginPath(); g.ellipse(0, 0, 17, 32, 0, 0, 7); g.fill(); g.fillStyle = dark; g.beginPath(); g.ellipse(0, 2, 11, 22, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-s * 5, -14, 6, 9, 0, 0, 7); g.fill(); }
      else if (T === 3) { g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-s * 5, -5, 5, 0, 7); g.fill(); }
      else {
        const rx = [0, 30, 28, 0, 0, 30, 31, 32][T], ry = [0, 36, 32, 0, 0, 30, 27, 40][T];
        g.save(); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip(); g.fillStyle = '#fff'; g.fillRect(-60, -60, 120, 120);
        const px = -3, r = T === 7 ? 27 : 21; g.fillStyle = iris; g.beginPath(); g.ellipse(px, 3, r * .9, r * 1.15, 0, 0, 7); g.fill(); g.fillStyle = dark; g.beginPath(); g.ellipse(px, 4, r * .52, r * .7, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(px - s * 7, -8, 7.5, 0, 7); g.fill(); if (T === 7) { g.beginPath(); g.arc(px + s * 8, 14, 5, 0, 7); g.fill(); }
        if (T === 5) { g.fillStyle = hex(skin); g.fillRect(-60, -60, 120, 48); } if (T === 6) { g.fillStyle = hex(skin); g.beginPath(); g.moveTo(-60, -60); g.lineTo(60, -60); g.lineTo(60, -30); g.lineTo(-60, 2); g.fill(); }
        g.restore(); g.lineWidth = 8; g.beginPath();
        if (T === 5) { g.moveTo(-30, -12); g.lineTo(31, -12); } else if (T === 6) { g.moveTo(-32, -7); g.lineTo(33, -24); } else g.ellipse(0, 0, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.95); g.stroke();
        if (T === 2 || T === 7) { g.lineWidth = 7; for (const a of [-.5, -.15]) { g.beginPath(); g.moveTo(Math.cos(a) * rx, Math.sin(a) * ry); g.lineTo(Math.cos(a) * (rx + 15), Math.sin(a) * (ry + 15) - 4); g.stroke(); } }
      }
    }
    g.restore();
    if (L.brow !== 4) { // cejas
      const tilt = ex === 'effort' ? .35 : ex === 'sad' ? -.35 : ex === 'happy' ? -.05 : L.brow === 2 ? .3 : 0, up = ex === 'happy' ? 12 : ex === 'effort' ? -10 : 0;
      g.save(); g.translate(256 + s * gap, ey - 56 * S - up); g.scale(s, 1); g.rotate(-tilt); g.strokeStyle = L.hair === 0 && !L.beard ? dark : '#' + new THREE.Color(PAL.hair[L.hairC]).multiplyScalar(.75).getHexString(); g.lineWidth = [7, 15, 13, 10, 0, 21][L.brow]; g.beginPath();
      if (L.brow === 3 || L.brow === 2) { g.moveTo(-26, 0); g.lineTo(30, 0); } else { g.moveTo(-27, 5); g.quadraticCurveTo(4, -13, 31, 6); } g.stroke(); g.restore();
    }
  }
  // boca
  const M = ex === 'happy' ? 1 : ex === 'sad' ? 'sad' : ex === 'effort' ? 6 : L.mouth; g.save(); g.translate(256, my); g.strokeStyle = dark; g.lineWidth = 8; g.beginPath();
  if (M === 0) { g.moveTo(-42, -6); g.quadraticCurveTo(0, 32, 42, -6); g.stroke(); }
  else if (M === 1) { g.moveTo(-46, -12); g.quadraticCurveTo(0, -2, 46, -12); g.quadraticCurveTo(36, 48, 0, 48); g.quadraticCurveTo(-36, 48, -46, -12); g.closePath(); g.fillStyle = '#7c1f2c'; g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(-60, -20, 120, 22); g.fillStyle = '#ff7a86'; g.beginPath(); g.ellipse(0, 46, 28, 18, 0, 0, 7); g.fill(); g.restore(); g.lineWidth = 6; g.stroke(); }
  else if (M === 2) { g.moveTo(-36, -2); g.quadraticCurveTo(-18, 24, 0, 2); g.quadraticCurveTo(18, 24, 36, -2); g.stroke(); }
  else if (M === 3) { g.moveTo(-28, 4); g.lineTo(28, 4); g.stroke(); }
  else if (M === 4) { g.moveTo(-32, 8); g.quadraticCurveTo(14, 16, 42, -14); g.stroke(); }
  else if (M === 5) { g.fillStyle = '#e0485e'; g.moveTo(-34, 2); g.quadraticCurveTo(-14, -16, 0, -6); g.quadraticCurveTo(14, -16, 34, 2); g.quadraticCurveTo(0, 32, -34, 2); g.fill(); g.lineWidth = 4; g.strokeStyle = '#8f2436'; g.beginPath(); g.moveTo(-32, 2); g.quadraticCurveTo(0, 10, 32, 2); g.stroke(); }
  else if (M === 6) { g.roundRect(-44, -14, 88, 36, 17); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 7; g.stroke(); g.lineWidth = 3.5; g.beginPath(); g.moveTo(-42, 4); g.lineTo(42, 4); for (const x of [-21, 0, 21]) { g.moveTo(x, -12); g.lineTo(x, 20); } g.stroke(); }
  else if (M === 7) { g.ellipse(0, 8, 14, 19, 0, 0, 7); g.fillStyle = '#7c1f2c'; g.fill(); g.lineWidth = 6; g.stroke(); }
  else { g.moveTo(-36, 18); g.quadraticCurveTo(0, -18, 36, 18); g.stroke(); }
  g.restore();
}
function buildHead(L) {
  const G = new THREE.Group(), shape = headShape(L.face), skin = mat(PAL.skin[L.skin], { roughness: .55 }), hm = mat(PAL.hair[L.hairC], { roughness: .5, rim: .8 }), at = (x, y, z, k = 1) => shape(V3(x, y, z).normalize()).multiplyScalar(k), R = HEAD_R;
  mesh(deform(new THREE.SphereGeometry(1, 34, 26), shape), skin, 0, 0, 0, G);
  // cara: calca curvada sobre la misma forma
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const ctx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const fg = deform(new THREE.SphereGeometry(1, 26, 24, Math.PI / 2 - .95, 1.9, .72, 1.84), v => shape(v).multiplyScalar(1.006), true);
  const fm = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); fm.receiveShadow = true; G.add(fm);
  const imgs = {}; let cur = null;
  G.userData.face = ex => { if (ex === cur) return; cur = ex; if (!imgs[ex]) { drawFace(ctx, L, ex); const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(cv, 0, 0); imgs[ex] = c; } else { ctx.clearRect(0, 0, 512, 512); ctx.drawImage(imgs[ex], 0, 0); } tex.needsUpdate = true; };
  G.userData.face('normal');
  const n = at(0, -.12, 1), [nx, ny, nz] = [[.036, .03, .034], [.062, .058, .058], [.036, .066, .055], [.07, .042, .04], [.038, .036, .055]][L.nose];
  const nose = mesh(new THREE.SphereGeometry(1, 20, 16), mat(new THREE.Color(PAL.skin[L.skin]).lerp(new THREE.Color(0xff6a4a), .12), { roughness: .5 }), 0, n.y, n.z, G); nose.scale.set(nx, ny, nz); if (L.nose === 4) nose.rotation.x = -.6;
  for (const s of [-1, 1]) { const e = at(s, -.06, -.02); const o = mesh(new THREE.SphereGeometry(1, 16, 14), skin, e.x * .99, e.y, e.z, G); o.scale.set(.032, .062, .045); o.rotation.z = -s * .15; }
  // --- pelo ---
  const hat = L.hat, cover = hat === 1 || hat === 4, top = cover ? .94 : 1, H = L.hair, blob = (x, y, z, r, sx = 1, sy = 1, sz = 1, par = G) => { const o = mesh(new THREE.SphereGeometry(r, 13, 10), hm, x, y, z, par); o.scale.set(sx, sy, sz); return o; };
  const cap = o => mesh(hairCap(shape, { top, ...o, r: cover ? Math.min(o.r ?? 1.09, 1.07) : o.r ?? 1.09 }), hm, 0, 0, 0, G);
  const tails = G.userData.tails = [], strand = (x, y, z, n, r, dx, dy, dz) => { const g = new THREE.Group(); g.position.set(x, y, z); G.add(g); for (let i = 0; i < n; i++) { const k = i / (n - 1); blob(dx * i, dy * i - k * k * .03, dz * i, r * (1 - Math.abs(k - .35) * .75), 1, 1.25, 1, g); } tails.push(g); };
  if (H === 1) cap({ r: 1.03, back: -.42 });
  if (H === 2) { cap({ part: .25 }); if (!cover) for (const [x, y, z, r] of [[-.1, .24, .17, .075], [.01, .26, .185, .08], [.11, .235, .165, .07]]) blob(x, y, z, r, 1.3, .7, .9).rotation.z = -.4; }
  if (H === 3) { cap({ r: 1.07 }); if (!cover) for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - (i + .5) / 26 * .95, q = Math.sqrt(1 - y * y), d = V3(Math.sin(a) * q, y, Math.cos(a) * q); if (d.z > .55 && y < .5) continue; const c = mesh(new THREE.ConeGeometry(.066, .17, 10), hm, 0, 0, 0, G); c.position.copy(at(d.x, d.y, d.z, 1.17)); c.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().add(V3(0, .35, -.25)).normalize()); } }
  if (H === 4) { cap({ part: -.35, front: .5 }); if (!cover) for (let i = 0; i < 6; i++) { const k = i / 5; const p = at(lerp(.45, -.62, k), lerp(.78, .28, k * k), .8, 1.05); blob(p.x, p.y, p.z, .085 - k * .02, 1.35, .75, .7).rotation.z = lerp(.15, 1, k); } }
  if (H === 5) cap({ r: 1.15, side: -.72, back: -.86, front: .4 });
  if (H === 6) { cap({ r: 1.11, side: -.5, back: -.75, front: .45, part: .2 }); for (let i = -3; i <= 3; i++) { const a = i * .36, x = Math.sin(a) * .25, z = -Math.cos(a) * .22; const o = mesh(new THREE.CapsuleGeometry(.075, .3, 6, 14), hm, x, -.24, z, G); o.rotation.x = .06; } }
  if (H === 7) { cap({ r: 1.07, part: .3 }); const p = at(0, .55, -1, 1.12); mesh(new THREE.TorusGeometry(.045, .02, 10, 20), mat(PAL.cloth[L.shirt]), p.x, p.y, p.z, G).rotation.x = .5; strand(0, p.y - .01, p.z - .05, 7, .09, 0, -.055, -.018); }
  if (H === 8) { cap({ r: 1.07 }); if (!cover) blob(0, .33, -.08, .115); }
  if (H === 9) { if (cover) cap({ r: 1.1, side: -.3 }); const a = mesh(deform(new THREE.SphereGeometry(1, 44, 32), v => { const k = smooth(.35, .75, v.z) * smooth(.62, .3, v.y); const r = lerp(1.42, .85, k) + Math.sin(v.x * 15) * Math.sin(v.y * 14) * Math.sin(v.z * 15) * .035; v.multiplyScalar(R * r); if (cover && v.y > .1) v.y = .1; }), hm, 0, .035, -.03, G); void a; }
  if (H === 10) { cap({ r: 1.08, part: 0 }); for (const s of [-1, 1]) { const p = at(s, .35, -.25, 1.14); mesh(new THREE.TorusGeometry(.04, .018, 10, 18), mat(PAL.cloth[L.shirt2]), p.x, p.y, p.z, G).rotation.y = 1.2; strand(p.x + s * .04, p.y, p.z, 6, .078, s * .018, -.05, 0); } }
  if (H === 11) { cap({ r: 1.02 }); if (!cover) for (let i = 0; i < 9; i++) { const a = lerp(.75, -1.5, i / 8), p = at(0, Math.cos(a), Math.sin(a), 1.12); blob(p.x, p.y, p.z, .085, .5, 1.25, 1).rotation.x = a; } }
  if (H === 12) { cap({ r: 1.08 }); for (let i = 0; i < 60; i++) { const a = i * 2.4, y = 1 - (i + .5) / 60 * 1.35, q = Math.sqrt(1 - y * y), x = Math.sin(a) * q, z = Math.cos(a) * q; if ((z > .35 && y < .42) || (cover && y > .1) || (y < 0 && z > -.1)) continue; const p = at(x, y, z, 1.1); blob(p.x, p.y, p.z, .066); } }
  if (H === 13) { cap({ r: 1.06, front: .5 }); if (!cover) for (let i = 0; i < 5; i++) { const k = i / 4; blob(lerp(-.11, .11, k), .29 + Math.sin(k * 3.14) * .03, .13, .085, .9, 1, 1.35).rotation.x = -.5; } }
  // --- barba ---
  if (L.beard === 1 || L.beard === 4) { const b = L.beard === 4, y = -.075 + (b ? -.005 : 0), z = at(0, -.3, 1).z; for (const s of [-1, 1]) { const o = blob(s * (b ? .055 : .036), y - .012, z + .012, b ? .06 : .036, 1.45, .62, .62); o.rotation.z = -s * .3; if (b) blob(s * .125, y - .012, z - .018, .032, 1.3, .7, .7).rotation.z = s * .7; } }
  if (L.beard === 2) { const p = at(0, -.93, .75, 1.03); blob(0, p.y, p.z, .058, 1, 1.2, .8); }
  if (L.beard === 3) mesh(deform(new THREE.SphereGeometry(1, 44, 32), v => { const a = Math.abs(Math.atan2(v.x, v.z)), mouth = Math.exp(-(v.x * v.x * 9 + (v.y + .43) ** 2 * 60)) * (v.z > 0 ? 1 : 0), k = smooth(lerp(-.42, .1, smooth(.3, 1.15, a)) + .05, lerp(-.42, .1, smooth(.3, 1.15, a)) - .06, v.y) * smooth(1.75, 1.5, a) * (1 - mouth); shape(v).multiplyScalar(lerp(.92, 1.075, k)); }), hm, 0, 0, 0, G);
  // --- gafas ---
  if (L.glass) {
    const c = mat([0, 0x2a2f3d, 0xb23a2e, 0x15161c, PAL.cloth[L.shirt2]][L.glass], { roughness: .3 }), y = .012 + (L.eyeY - .5) * .07, z = at(0, 0, 1).z + .012, gx = .082 + L.eyeGap * .034;
    if (L.glass === 4) { const o = mesh(deform(new THREE.SphereGeometry(1, 40, 20, Math.PI / 2 - 1.15, 2.3, 1.3, .48), v => shape(v).multiplyScalar(1.1)), new THREE.MeshPhysicalMaterial({ color: PAL.cloth[L.shirt2], roughness: .12, metalness: .3, clearcoat: 1, side: 2 }), 0, .02, 0, G); void o; }
    else for (const s of [-1, 1]) {
      const g = new THREE.TorusGeometry(.066, .009, 10, L.glass === 2 ? 4 : 32), o = mesh(g, c, s * gx, y, z - .012, G); if (L.glass === 2) { o.rotation.z = Math.PI / 4; o.scale.set(1.05, 1.05, 1); } o.rotation.y = s * .2;
      const l = mesh(new THREE.CircleGeometry(.064, 28), L.glass === 3 ? new THREE.MeshPhysicalMaterial({ color: 0x14161f, roughness: .08, clearcoat: 1 }) : new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: .16, roughness: .05 }), s * gx, y, z - .008, G); l.rotation.y = s * .2; l.castShadow = false;
      const arm = mesh(new THREE.CylinderGeometry(.007, .007, .23, 8), c, s * (gx + .1), y, z - .13, G); arm.rotation.x = Math.PI / 2; arm.rotation.z = s * -.35;
    }
    if (L.glass < 4) mesh(new THREE.CylinderGeometry(.007, .007, .05, 8), c, 0, y, z + .002, G).rotation.z = Math.PI / 2;
  }
  // --- gorros ---
  if (hat) {
    const c = mat(PAL.cloth[L.hatC], { roughness: .7 }), w = mat(0xffffff, { roughness: .7 }), dome = (r, line) => mesh(deform(new THREE.SphereGeometry(1, 40, 28), v => { const k = smooth(line - .03, line + .02, v.y); shape(v).multiplyScalar(lerp(.88, r, k)); }), c, 0, 0, 0, G);
    const brim = y => { const o = mesh(deform(new THREE.CylinderGeometry(1, 1, .055, 48, 4), v => { const z = Math.max(0, v.z); v.x *= .235; v.z = v.z > 0 ? z * .27 : v.z * .05; v.y = v.y * .32 - (v.x / .235) ** 2 * .045 * z - z * z * .03; }), c, 0, y, .205, G); o.rotation.x = .06; };
    if (hat === 1) { dome(1.17, .3); brim(.095); mesh(new THREE.SphereGeometry(.022, 12, 10), c, 0, .345, 0, G); const b = mesh(new THREE.CircleGeometry(.052, 28), w, 0, .195, .307, G); b.rotation.x = -.42; }
    if (hat === 2) { mesh(deform(new THREE.CylinderGeometry(1, 1, .075, 56, 1, true), v => { v.x *= HEAD_R * 1.12; v.z *= HEAD_R * 1.1; }), mat(PAL.cloth[L.hatC], { side: 2 }), 0, .125, 0, G); brim(.1); }
    if (hat === 3) { mesh(deform(new THREE.TorusGeometry(1, .13, 14, 60), v => { const z = v.z; v.set(v.x * HEAD_R * 1.05, z * .3, v.y * HEAD_R * 1.03); }), c, 0, .125, 0, G).rotation.x = -.08; }
    if (hat === 4) { dome(1.18, .24); mesh(deform(new THREE.TorusGeometry(1, .16, 14, 60), v => { const z = v.z; v.set(v.x * HEAD_R * 1.08, z * .33, v.y * HEAD_R * 1.06); }), w, 0, .09, 0, G); mesh(new THREE.SphereGeometry(.07, 18, 14), w, 0, .37, 0, G); }
    if (hat === 5) { const gold = mat(0xffc928, { metalness: .75, roughness: .25 }); mesh(new THREE.CylinderGeometry(.17, .15, .09, 32, 1, true), Object.assign(gold, { side: 2 }), 0, .33, 0, G); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; mesh(new THREE.ConeGeometry(.04, .1, 10), gold, Math.sin(a) * .165, .42, Math.cos(a) * .165, G); mesh(new THREE.SphereGeometry(.018, 10, 8), mat(0xff3b5c, { roughness: .2 }), Math.sin(a) * .168, .335, Math.cos(a) * .168, G); } }
  }
  tails.forEach(bake); return bake(G);
}

// ---------- Extremidad blanda: tubo Bézier recalculado cada fotograma ----------
class Limb {
  constructor(par, m, radius, color) {
    this.N = 11; this.M = 12; const n = (this.N + 1) * (this.M + 1), idx = []; this.rad = radius; this.g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); const col = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i <= this.N; i++) for (let j = 0; j <= this.M; j++) { c.set(color(i / this.N)); c.toArray(col, (i * (this.M + 1) + j) * 3); if (i < this.N && j < this.M) { const a = i * (this.M + 1) + j, b = a + this.M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
    this.g.setIndex(idx); this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); this.g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.mesh = mesh(this.g, m, 0, 0, 0, par); this.mesh.frustumCulled = false;
  }
  set(A, E, B) {
    const cx = E.x + (E.x - (A.x + B.x) / 2) * .7, cy = E.y + (E.y - (A.y + B.y) / 2) * .7, cz = E.z + (E.z - (A.z + B.z) / 2) * .7, N = this.N, M = this.M, T = Limb.T, U = Limb.U, W = Limb.W; let k = 0;
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t, x = a * A.x + b * cx + c * B.x, y = a * A.y + b * cy + c * B.y, z = a * A.z + b * cz + c * B.z;
      T.set((1 - t) * (cx - A.x) + t * (B.x - cx), (1 - t) * (cy - A.y) + t * (B.y - cy), (1 - t) * (cz - A.z) + t * (B.z - cz)).normalize();
      if (!i) U.set(Math.abs(T.x) > .8 ? 0 : 1, 0, Math.abs(T.x) > .8 ? 1 : 0); U.addScaledVector(T, -U.dot(T)).normalize(); W.crossVectors(T, U);
      const r = this.rad(t);
      for (let j = 0; j <= M; j++) { const q = j / M * 6.28318, co = Math.cos(q), si = Math.sin(q), nx = U.x * co + W.x * si, ny = U.y * co + W.y * si, nz = U.z * co + W.z * si; this.nor[k] = nx; this.pos[k++] = x + nx * r; this.nor[k] = ny; this.pos[k++] = y + ny * r; this.nor[k] = nz; this.pos[k++] = z + nz * r; }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
Limb.T = V3(); Limb.U = V3(); Limb.W = V3();
function ik(A, B, l1, l2, pole, E) { // coloca el codo/rodilla en E y acerca B si no alcanza
  const d = B.clone().sub(A); let L = d.length(); const mx = (l1 + l2) * .998; d.divideScalar(L || 1); if (L > mx) { L = mx; B.copy(A).addScaledVector(d, L); }
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L || 1), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return E.copy(A).addScaledVector(d, a).addScaledVector(p, h);
}

// NOFOG quita la niebla a cielo y nubes
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifndef NOFOG
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
  #endif
#endif`;

// ---------- Poses de golpeo: claves (s = lado de la raqueta, y desde el pecho, z al frente) ----------
// [u, mano s,y,z, dirección raqueta s,y,z, giro de tronco, inclinación, mano libre s,y,z]
const SW = {
  topF:   [[-1, .42, .02, -.2, .35, .8, -.5, .95, .1, -.2, .08, .34], [-.4, .46, -.24, -.12, .5, -.35, -.8, .75, .16, -.25, .05, .3], [0, .36, -.02, .27, .85, .1, .5, -.1, .08, -.28, .02, .05], [.5, .02, .3, .36, .1, .85, .2, -.6, 0, -.3, -.05, -.05], [1, -.24, .3, .16, -.5, .45, -.7, -.85, 0, -.3, -.1, 0]],
  flatF:  [[-1, .42, .12, -.22, .4, .65, -.65, .95, .06, -.2, .1, .34], [-.4, .47, -.02, -.14, .75, .05, -.7, .75, .1, -.25, .05, .3], [0, .37, 0, .27, .9, .1, .4, -.1, .1, -.28, .02, .05], [.5, .02, .1, .4, .1, .25, .95, -.6, .05, -.3, -.05, -.05], [1, -.24, .14, .2, -.85, .3, -.3, -.85, .02, -.3, -.1, 0]],
  sliceF: [[-1, .34, .34, -.12, .3, .88, -.35, .8, 0, -.2, .1, .32], [-.4, .4, .26, -.05, .5, .8, -.3, .6, .05, -.25, .05, .28], [0, .36, 0, .27, .9, .3, .3, 0, .12, -.28, 0, .1], [.5, .18, -.18, .4, .7, 0, .7, -.3, .16, -.3, -.05, 0], [1, 0, -.22, .4, .4, -.1, .9, -.45, .14, -.3, -.1, 0]],
  lobF:   [[-1, .4, -.18, -.18, .5, -.5, -.6, .8, .12, -.2, .05, .32], [-.4, .42, -.3, -.05, .5, -.7, -.4, .6, .2, -.25, 0, .3], [0, .34, -.14, .3, .75, -.2, .6, 0, .14, -.28, 0, .1], [.5, .2, .3, .34, .3, .8, .5, -.3, -.05, -.3, 0, 0], [1, .08, .55, .16, 0, .95, -.2, -.4, -.14, -.3, 0, 0]],
  dropF:  [[-1, .32, .22, .04, .35, .88, -.2, .55, .04, -.2, .08, .32], [-.4, .36, .14, .12, .5, .8, .1, .4, .08, -.25, .05, .28], [0, .34, 0, .34, .75, .45, .45, 0, .12, -.28, 0, .12], [.5, .28, -.08, .42, .65, .5, .6, -.1, .14, -.28, 0, .1], [1, .24, -.08, .42, .6, .6, .5, -.15, .12, -.28, 0, .1]],
  topB:   [[-1, -.26, 0, -.04, -.6, .55, -.6, -1.15, .1, -.3, .02, -.08], [-.4, -.3, -.24, .02, -.55, -.4, -.7, -.9, .16, -.34, -.2, -.04], [0, -.2, -.02, .33, -.88, .1, .45, -.15, .1, -.28, 0, .28], [.5, .14, .28, .36, -.1, .85, .3, .45, 0, .02, .28, .32], [1, .32, .3, .14, .5, .5, -.65, .75, 0, .2, .3, .16]],
  flatB:  [[-1, -.26, .08, -.04, -.6, .5, -.65, -1.15, .08, -.3, .1, -.08], [-.4, -.32, -.02, .02, -.75, .05, -.65, -.9, .1, -.36, .02, -.04], [0, -.2, 0, .33, -.9, .1, .4, -.15, .1, -.28, .02, .28], [.5, .14, .1, .4, -.1, .2, .95, .45, .04, .02, .12, .36], [1, .34, .14, .2, .8, .3, -.4, .75, 0, .22, .16, .2]],
  sliceB: [[-1, -.2, .34, .02, -.4, .85, -.35, -1, 0, -.3, .3, -.06], [-.4, -.24, .25, .08, -.6, .75, -.25, -.8, .06, -.3, .2, -.05], [0, -.18, 0, .34, -.9, .3, .3, -.3, .12, -.32, -.05, -.1], [.5, .1, -.16, .44, -.4, 0, .9, 0, .16, -.34, -.05, -.25], [1, .34, -.12, .3, .5, .1, .8, .2, .14, -.36, 0, -.3]],
  lobB:   [[-1, -.28, -.18, 0, -.5, -.5, -.6, -.95, .12, -.32, -.14, -.05], [-.4, -.3, -.3, .08, -.5, -.7, -.35, -.75, .2, -.34, -.26, 0], [0, -.2, -.14, .34, -.8, -.2, .55, -.15, .14, -.28, -.1, .28], [.5, .05, .3, .36, -.25, .8, .5, .3, -.05, -.05, .28, .3], [1, .14, .52, .2, 0, .95, -.2, .4, -.12, .04, .5, .18]],
  dropB:  [[-1, -.2, .22, .12, -.4, .85, -.2, -.7, .04, -.3, .2, 0], [-.4, -.24, .14, .18, -.55, .8, .1, -.5, .08, -.3, .1, 0], [0, -.18, 0, .38, -.8, .42, .4, -.15, .12, -.32, 0, 0], [.5, -.1, -.08, .44, -.65, .5, .6, 0, .14, -.32, 0, -.05], [1, -.06, -.08, .44, -.6, .6, .5, .05, .12, -.32, 0, -.05]],
  smash:  [[-1, .32, .3, -.16, -.1, .75, -.6, .85, -.18, -.12, .6, .24], [-.4, .28, .42, -.18, .1, -.75, -.65, .55, -.16, -.16, .42, .24], [0, .15, .62, .18, .05, .98, .2, -.15, .16, -.22, .05, .14], [.45, -.02, .1, .44, -.2, -.3, .95, -.55, .42, -.2, -.05, .05], [1, -.24, -.22, .26, -.5, -.75, .1, -.7, .34, -.22, -.05, 0]],
};
SW.serve = SW.smash;
// saque de bádminton, de revés y por debajo de la cintura
SW.bserve = [[-1, .06, -.04, .3, -.5, -.75, .3, -.15, .12, -.04, .02, .42], [0, .06, -.02, .36, -.4, -.75, .45, -.1, .12, -.12, .04, .4], [1, .12, .1, .42, -.15, -.1, .95, 0, .1, -.16, .02, .34]];
// golpe capturado que corresponde a cada uno: el cortado y la dejada usan la volea, que es el mismo gesto corto de arriba abajo
// Donde hay varias capturas, cada personaje usa siempre la misma: es su técnica. clear, cut y kill son los tres golpes altos del bádminton
const CLIP = { topF: ['D', 'D2'], lobF: ['D', 'D2'], flatF: ['DF', 'D3'], sliceF: ['VD', 'VD2'], dropF: ['VD', 'VD2'], topB: ['R', 'R3'], lobB: ['R', 'R3'], flatB: ['RF', 'R2'], sliceB: ['VR', 'VR2'], dropB: ['VR', 'VR2'], smash: ['M', 'M3'], serve: ['S', 'S4'], clear: ['M5'], cut: ['M2'], kill: ['M3', 'M'] };
const sampleSW = (K, u) => { u = clamp(u, -1, 1); let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; let t = (u - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t) * .5 + t * .5; return a.map((v, j) => lerp(v, b[j], t)); };

const P0 = { hx: 0, hy: 0, hz: 0, ty: 0, tp: .06, tr: 0, ny: 0, np: 0, rs: .2, ry: -.14, rz: .3, ds: -.25, dy: .8, dz: .5, ls: -.06, ly: -.06, lz: .36, fls: -.13, fly: 0, flz: .02, frs: .13, fry: 0, frz: -.02, yaw: 0, up: 0, spin: 0, roll: 0, pit: 0, tw: 0, sq: 0 }; // roll y pit tumban el cuerpo de lado y hacia delante; tw lo hace rodar sobre sí mismo
const PK = Object.keys(P0);

class Character {
  constructor(look, o = {}) {
    const L = this.L = { ...LOOK0, ...look }, W = .84 + L.w * .42, S = this.S = 1.26 * (.9 + L.h * .2); this.hand = L.lefty ? -1 : 1;
    this.root = new THREE.Group(); const B = this.body = new THREE.Group(); B.scale.setScalar(S); this.root.add(B);
    const skin = PAL.skin[L.skin], sh = PAL.cloth[L.shirt], sh2 = PAL.cloth[L.shirt2], bt = PAL.cloth[L.short], lim = mat(0xffffff, { vertexColors: true, roughness: .6 }), sock = 0xffffff;
    // tronco
    const T = this.torso = new THREE.Group(); B.add(T); const prof = [[0, -.05], [.125, -.045], [.142, 0], [.138, .1], [.15, .22], [.163, .32], [.15, .395], [.1, .44], [.055, .465], [0, .47]].map(([r, y]) => new THREE.Vector2(r, y));
    const stex = canvasTex(256, 256, (c, w, h) => {
      const f = '#' + new THREE.Color(sh2).getHexString(); c.fillStyle = '#' + new THREE.Color(sh).getHexString(); c.fillRect(0, 0, w, h); c.fillStyle = f; // u=.25 es el frente
      if (L.pat === 1) c.fillRect(0, 92, w, 34); if (L.pat === 2) for (let y = 20; y < h; y += 44) c.fillRect(0, y, w, 20); if (L.pat === 3) c.fillRect(w * .25, 0, w * .5, h);
      if (L.pat === 4) for (const x of [64, 192]) { c.beginPath(); c.moveTo(x - 46, 30); c.lineTo(x, 118); c.lineTo(x + 46, 30); c.lineTo(x + 22, 30); c.lineTo(x, 78); c.lineTo(x - 22, 30); c.fill(); }
      if (L.pat === 5) for (const x of [64, 192]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 15 : 36; c.lineTo(x + Math.cos(a) * r * .75, 105 + Math.sin(a) * r); } c.fill(); }
    });
    const lg = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(16), 28, Math.PI / 2 * -1); mesh(lg, mat(0xffffff, { map: stex, roughness: .72 }), 0, 0, 0, T).scale.set(1.12 * W, 1, .88 * (W * .8 + .25));
    mesh(new THREE.TorusGeometry(.066, .018, 10, 26), mat(sh2), 0, .455, 0, T).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.055, .06, .1, 18), mat(skin), 0, .49, 0, T);
    // cadera
    const Hp = this.hips = new THREE.Group(); B.add(Hp); const hg = new THREE.SphereGeometry(1, 28, 20); mesh(hg, mat(bt, { roughness: .75 }), 0, -.02, 0, Hp).scale.set(.155 * W, .1, .13 * (W * .8 + .25));
    if (L.bottom === 1) this.skirt = mesh(new THREE.LatheGeometry([[.13, .05], [.15, 0], [.19, -.08], [.235, -.17], [.228, -.172]].map(([r, y]) => new THREE.Vector2(r, y)), 40), mat(bt, { side: 2, roughness: .75 }), 0, 0, 0, Hp), this.skirt.scale.set(W, 1, W * .85 + .05), deform(this.skirt.geometry, v => { const a = Math.atan2(v.x, v.z), k = smooth(0, -.17, v.y); const r = 1 + Math.sin(a * 12) * .045 * k; v.x *= r; v.z *= r; }, true);
    // extremidades
    const armR = .046 * (.8 + W * .25), legR = .062 * (.75 + W * .3);
    const mkArm = () => new Limb(B, lim, t => t < .38 ? lerp(armR * 1.55, armR * 1.42, t / .38) : t < .42 ? armR * 1.25 : lerp(armR * 1.05, armR * .82, (t - .4) / .6), t => t < .3 ? sh : t < .39 ? sh2 : skin);
    const mkLeg = () => new Limb(B, lim, L.bottom === 2 ? t => lerp(legR * 1.5, legR * 1.12, t) : L.bottom === 1 ? t => t > .72 ? legR * .98 : lerp(legR * 1.12, legR * .88, t) : t => t < .46 ? lerp(legR * 1.5, legR * 1.55, t) : t < .5 ? legR * 1.2 : t > .74 ? legR * .98 : lerp(legR * 1.02, legR * .85, t), L.bottom === 2 ? t => t > .95 ? sock : bt : t => t < .48 && !L.bottom ? bt : t > .74 ? sock : skin);
    this.arms = [mkArm(), mkArm()]; this.legs = [mkLeg(), mkLeg()];
    const hm = mat(skin); this.hands = [0, 1].map(() => { const g = new THREE.Group(); B.add(g); mesh(new THREE.SphereGeometry(.058, 18, 14), hm, 0, 0, 0, g); mesh(new THREE.SphereGeometry(.024, 12, 10), hm, .035, .02, .03, g); return g; });
    mesh(new THREE.TorusGeometry(.044, .016, 8, 20), mat(sh2), 0, 0, 0, this.hands[0]).visible = false;
    const sc = mat(PAL.cloth[L.shoe], { roughness: .5 }), so = mat(0xf4f4f4); this.feet = [0, 1].map(() => { const g = new THREE.Group(); B.add(g); const u = mesh(deform(new THREE.SphereGeometry(1, 24, 18), v => { v.y = Math.max(v.y, -.35); v.multiply(V3(.078, .082, .128)); if (v.z > .02) v.y *= 1 - (v.z - .02) * 3; }), sc, 0, .035, .035, g); void u; mesh(deform(new THREE.CylinderGeometry(1, 1, .03, 28), v => { v.x *= .08; v.z = v.z * .132 + .035; }), so, 0, .008, 0, g); return g; });
    this.head = buildHead(L); this.neck = new THREE.Group(); this.neck.add(this.head); B.add(this.neck); this.head.position.y = .27;
    this.c = { ...P0 }; this.ph = Math.random() * 6; this.t = Math.random() * 10; this.blink = 2; this.mood = null; this.moodT = 0; this.W = W; this.sty = [...(L.model || 'x')].reduce((a, l) => a * 31 + l.charCodeAt() >>> 0, 7) >>> 3; this.mt = 0; this.sway = 0; this.sk = this.sv = 0; // muelle de estirar y aplastar
    this.padel = o.padel;
    if (L.model) { for (const o of B.children) o.visible = false; this.rig = new Rig(L.model); B.add(this.rig.mesh); this.top = this.rig.top * S; } // el muñeco sigue calculando la pose, pero se ve el modelo
    this.setRacket(o.rk || rkFix({ c1: L.racket, st: 10, gr: 12 })); this.root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) m.fog = false; });
    this.pose(this.c);
  }
  dispose() { this.rig?.mesh.skeleton.dispose(); dropTree(this.root); }
  // la raqueta crece y encoge con el personaje, pero menos que él: ni la de Broly es una pala de remo ni la de Pan un matamoscas
  setRacket(rk) {
    const vis = this.racket?.visible ?? true; if (this.racket) dropTree(this.racket); const R = this.racket = buildRacket(rk, this.padel), k = this.rig ? 1 + (this.rig.r / 1.43 - 1) * .8 : 1; R.scale.setScalar(this.rk = k); R.visible = vis; this.body.add(R);
    R.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) m.fog = false; }); this.rMid = R.userData.mid; this.rLen = this.rMid * k; if (this.rig) { this.rig.rLen = this.rLen; this.rig.tips = null; }
  }

  // aplica los parámetros c al esqueleto
  pose(c) {
    const h = -this.hand, hip = V3(c.hx * h, .57 + c.hy, c.hz), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.tp, c.ty * h, c.tr * h, 'YXZ')), B = this.body, S = this.S;
    this.hips.position.copy(hip); this.hips.rotation.set(c.tp * .3, c.ty * h * .45, c.tr * h * .5); this.torso.position.copy(hip); this.torso.quaternion.copy(q); this.torso.scale.y = 1 + c.sq;
    const up = V3(0, 1, 0).applyQuaternion(q), chest = hip.clone().addScaledVector(up, .33), W = this.W;
    this.neck.position.copy(hip).addScaledVector(up, .47); this.neck.rotation.set(c.tp * .35 + c.np, c.ty * h * .3 + c.ny * h, c.tr * h * .3, 'YXZ');
    const sho = s => V3(s * h * .17 * W, .385, 0).applyQuaternion(q).add(hip), E = V3();
    // brazo de la raqueta
    const A = sho(1), R = V3(c.rs * h, c.ry, c.rz).add(chest); ik(A, R, .215, .215, V3(h * .55, -.8, -.45), E); this.arms[0].set(A, E, R); this.hands[0].position.copy(R);
    const dir = V3(c.ds * h, c.dy, c.dz).normalize(), n = V3(0, 0, 1); if (Math.abs(dir.z) > .92) n.set(h, 0, .3); n.addScaledVector(dir, -n.dot(dir)).normalize();
    this.racket.position.copy(R); this.racket.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3().crossVectors(dir, n), dir, n)); this.hands[0].quaternion.copy(this.racket.quaternion);
    // brazo libre
    const A2 = sho(-1), Lh = V3(c.ls * h, c.ly, c.lz).add(chest); ik(A2, Lh, .215, .215, V3(-h * .55, -.8, -.4), E); this.arms[1].set(A2, E, Lh); this.hands[1].position.copy(Lh);
    // piernas
    for (const [i, s, x, y, z] of [[0, -1, c.fls, c.fly, c.flz], [1, 1, c.frs, c.fry, c.frz]]) {
      const a = V3(s * h * .075 * W, -.02, 0).applyQuaternion(this.hips.quaternion).add(hip), f = V3(x * h, .075 + y, z); ik(a, f, .27, .27, V3(s * h * .18, 0, 1), E); this.legs[i].set(a, E, f);
      this.feet[i].position.set(f.x, f.y - .07, f.z); this.feet[i].rotation.set(clamp(y * 2.6, 0, 1.1), s * h * .22, 0);
    }
    const mo = this.mo; if (mo?.at) { const b = mo.at, sy = S * (1 + clamp(this.sk, -.2, .24)); mo.ball = V3((b.x - b.px) * b.dir / S, (b.y - c.up) / sy, (b.z - b.pz) * b.dir / S).applyAxisAngle(V3(0, 1, 0), -c.yaw * h); } // la bola vista desde el cuerpo
    if (this.rig) { const r = this.rig.pose({ c, hip, hq: this.hips.quaternion, tq: q, nq: this.neck.quaternion, A, R, A2, L: Lh, rq: this.racket.quaternion, rLen: this.rLen, mo, dt: this.dt, feet: this.feet.map(f => f.position), fq: this.feet.map(f => f.quaternion), arm: h, vs: this.vs || 0, vf: this.vf || 0, hw: this.hw || 0 }); this.racket.position.copy(r.grip); this.racket.quaternion.copy(r.rq); this.hands[1].position.copy(r.free); this.neck.position.copy(r.neck); this.racket.scale.setScalar(this.rk * Math.max(.001, 1 - this.rig.dn)); } // la raqueta se guarda mientras baila
    const sk = clamp(this.sk, -.2, .24); B.scale.set(S * (1 - sk * .55), S * (1 + sk), S * (1 - sk * .55));
    B.position.y = c.up; B.rotation.set(0, c.yaw * h + c.spin, 0, 'YXZ'); this.root.rotation.order = 'YXZ';
    const mid = .75 * S; // giros en el aire alrededor del centro del cuerpo
    B.rotation.z = c.roll * h; if (B.rotation.z) { B.position.y += mid * (1 - Math.cos(B.rotation.z)); const l = Math.sin(B.rotation.z) * mid, a = B.rotation.y; B.position.x = l * Math.cos(a); B.position.z = -l * Math.sin(a); } else B.position.x = B.position.z = 0;
    if (c.pit > .001) { const a = B.rotation.y, l = -Math.sin(c.pit) * mid; B.rotation.x = c.pit; B.position.y += mid * (1 - Math.cos(c.pit)); B.position.x += l * Math.sin(a); B.position.z += l * Math.cos(a); }
    if (c.tw) B.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), c.tw));
  }
  kick(v) { this.sv += v; }
  setMood(m, t = 1.5) { this.mood = m; this.moodT = t; }

  // elige el golpe capturado y en qué instante va: preparación desde que se pulsa, brazo hacia delante justo antes del impacto y terminación a velocidad real
  clip(shot) { const L = CLIP[shot]; return L[this.sty % L.length]; }
  capture(s, shot, since, A) {
    const k = this.clip(shot), G = GOLPES[k], serve = shot === 'serve', mo = this.mo = { k, fast: true }; let b = null;
    if (since !== null) { mo.t = serve ? (since < .05 ? lerp(-.1, 0, since / .05) : since - .05) : since; b = serve ? { x: s.x - s.dir * .25, y: 2.65, z: s.z + s.dir * .3 } : A.at; mo.cw = smooth(.24, .03, since) * (serve ? smooth(0, .05, since) : 1); }
    else { const c = s.ct, tt = c ? c.t - s.now : 9; if (tt < .26) { mo.t = G.apex * tt / .26; b = c; mo.cw = smooth(.24, 0, tt); } else { mo.t = lerp(Math.max(.02 - G.pre, G.apex - .45), G.apex, smooth(0, .34, s.now - (s.q.t0 ?? 0))); mo.fast = false; } }
    if (b && mo.cw) mo.at = { x: b.x, y: b.y, z: b.z, px: s.x, pz: s.z, dir: s.dir };
  }
  // s: { mode, vs, vf (velocidad local lado/frente), now, ct, q, anim, st, stT, ball (V3 mundo), scale }
  update(dt, s) {
    this.t += dt; this.dt = dt; this.mo = null; this.mt = s.mode === this.lm ? this.mt + dt : 0; this.lm = s.mode; const bad = s.sport === 'bad', t = this.t, h = -this.hand, T = { ...P0 }; let rate = 14, armRate = 14, look = null;
    const vs = (s.vs || 0) * this.hand, vf = s.vf || 0, spd = Math.hypot(vs, vf), run = clamp(spd / 5, 0, 1), spr = clamp((spd - 5.5) / 3, 0, 1); this.vs = vs * h; this.vf = vf;
    // --- base: posición de espera y carrera ---
    const br = Math.sin(t * 2.6); T.hy = -.055 + br * .008; T.ry += br * .008; T.ly += br * .008; T.np = -.05;
    if (spd > .35) {
      const p0 = Math.floor(this.ph / Math.PI); this.ph += dt * (4.5 + spd * 1.55); const a = this.ph; if (Math.floor(a / Math.PI) !== p0) this.step = true; const st = .1 + .24 * run, ds = vs / spd, df = vf / spd, L1 = Math.sin(a), L2 = -L1;
      T.fls = -.09 + ds * L1 * st; T.flz = df * L1 * st; T.fly = Math.max(0, Math.cos(a)) * .2 * (.4 + run); T.frs = .09 + ds * L2 * st; T.frz = df * L2 * st; T.fry = Math.max(0, -Math.cos(a)) * .2 * (.4 + run);
      T.hy = -.07 + Math.abs(Math.cos(a)) * .085 * run; T.tp = .08 + (.24 * run + .16 * spr) * Math.max(0, df) + .1 * spr - .08 * Math.max(0, -df); T.tr = -ds * (.2 * run + .14 * spr);
      if (!s.q && s.mode !== 'swing') { T.yaw = clamp(Math.atan2(ds, Math.max(.35, df + .35)), -1.05, 1.05) * run * (df < -.5 ? .4 : 1); T.ny = -T.yaw * .85; T.rs = .27; T.ry = -.1; T.rz = .12 + L2 * .2 * run; T.ds = .15; T.dy = .75; T.dz = .55; T.ls = -.27; T.ly = -.12; T.lz = .1 + L1 * .24 * run; }
    }
    if (s.hop < .3 && spd < 3 && !s.q) { const k = Math.sin(s.hop / .3 * Math.PI); T.up = k * .09; T.fls -= .07; T.frs += .07; T.hy -= .05 + (s.hop > .2 ? .06 : 0); T.rs = .16; T.rz = .36; } // caer con los pies abiertos justo cuando golpea el rival, listo para salir a cualquier lado
    // --- golpeo ---
    const A = s.anim, since = A && A.hitT !== undefined ? s.now - A.hitT : 9, swinging = since < .5;
    if (s.q || swinging) {
      let k, u, fh = true, cy = 1, bx = null;
      if (swinging) { k = A.k; fh = A.fh !== false; u = since / .26; cy = A.y || 1; } else {
        k = s.q.shot; const c = s.ct; if (bad && !c && s.ball?.y > 1.5) cy = 2.4; if (c) { fh = c.dx * -s.dir * this.hand >= -.12; cy = c.y; const tt = c.t - s.now; u = -clamp(tt / .2, 0, 1); if (cy > 1.9 && k !== 'lob' && k !== 'drop' && !bad) k = 'smash'; if (tt < .1) bx = c; } else { fh = this.lastFh ?? true; u = -1; }
      }
      let name = k + (k === 'smash' || k === 'serve' ? '' : fh ? 'F' : 'B'); const over = bad && k !== 'bserve' && cy > 1.55, under = bad && !over && k !== 'bserve' && cy < .95;
      if (over) { name = k === 'smash' || k === 'flat' ? 'kill' : k === 'slice' || k === 'drop' ? 'cut' : 'clear'; k = 'smash'; } else if (under) k = 'slice';
      this.lastFh = fh; if (this.rig && !under && k !== 'bserve') this.capture(s, name, swinging ? since : null, A);
      const K = SW[k] || SW[k + (fh ? 'F' : 'B')], v = sampleSW(K, u);
      [, T.rs, T.ry, T.rz, T.ds, T.dy, T.dz, T.ty, T.tp, T.ls, T.ly, T.lz] = v; T.ny = -T.ty * .75; armRate = u > -.98 ? 46 : 16; rate = 20;
      const low = clamp((1.15 - cy) * .16, 0, .17); T.hy -= .03 + low; if (k === 'smash') T.np = u < 0 ? -.5 : .1;
      if (spd < 1.5) { const w = fh ? 1 : -1; T.fls = -.18; T.frs = .18; T.flz = w > 0 ? .14 : -.1; T.frz = w > 0 ? -.12 : .16; T.hz = lerp(-.05, .07, clamp(u + 1, 0, 1)); if (!swinging) { T.hy += Math.sin(t * 9) * .006; } }
      if (under && (bx || swinging || s.ct && s.ct.t - s.now < .28)) { const w = swinging ? 1 - smooth(.18, .4, since) : 1, q = fh ? 1 : -1; T.hy -= .17 * w; T.tp += .26 * w; if (q > 0) { T.frs = .2; T.frz = .44 * w; T.fls = -.14; T.flz = -.34 * w; } else { T.fls = -.2; T.flz = .44 * w; T.frs = .14; T.frz = -.34 * w; } } // zancada de esgrima para el volante bajo
      this.hw = 0; if (bx || since < .07) { // lleva la raqueta a la bola en el instante del impacto
        const b = bx || A.at; if (b) { const w = this.hw = bx ? smooth(.1, 0, bx.t - s.now) : smooth(.07, .02, since), S = this.S, d = V3(T.ds, T.dy, T.dz).normalize(), px = (b.x - s.x) * -s.dir * this.hand / S, pz = (b.z - s.z) * s.dir / S, py = (b.y - (s.up || 0)) / S; const chestY = .57 + T.hy + .33; T.rs = lerp(T.rs, clamp(px - d.x * this.rLen, -.55, .6), w); T.ry = lerp(T.ry, clamp(py - d.y * this.rLen - chestY, -.45, .65), w); T.rz = lerp(T.rz, clamp(pz - d.z * this.rLen, -.2, .5), w); } }
      const top = cy - 2.15; if (k === 'smash' && A?.k !== 'serve' && top > (bad ? .2 : -.1)) { const q = swinging ? 1 - since / .32 : s.ct ? 1 - (s.ct.t - s.now) / .3 : 0; T.up = clamp(q, 0, 1) ** .6 * (bad ? top - .1 : .15 + Math.max(0, top)); T.fry = T.up > .1 ? .16 : 0; T.frz = -.18; }
    }
    if (s.q && s.q.c > .95 && !swinging) T.hx += Math.sin(t * 70) * .012; // tiembla de potencia
    // --- estados especiales ---
    if (s.mode === 'ready') { T.tp = .22; T.hy = -.1 + Math.abs(Math.sin(t * 5)) * .025; T.fls = -.19; T.frs = .19; T.tr = Math.sin(t * 2.5) * .06; T.hx = Math.sin(t * 2.5) * .035; const v = this.sty % 3;
      if (v === 1) { const a = Math.sin(t * 9); T.fly = Math.max(0, a) * .09; T.fry = Math.max(0, -a) * .09; T.hx = a * .03; T.tr = 0; } // baila sobre los pies
      if (v === 2) { const a = t * 5; T.rs = .1; T.ry = -.1; T.rz = .38; T.ds = Math.sin(a) * .35; T.dy = .85; T.dz = .4 + Math.cos(a) * .2; T.ls = -.02; T.ly = -.12; T.lz = .4; } } // hace girar la raqueta entre las manos
    if (s.mode === 'toss') { const u = clamp(s.stT / .5, 0, 1), v = sampleSW(SW.smash, -1); [, T.rs, T.ry, T.rz, T.ds, T.dy, T.dz, T.ty, T.tp] = v; T.ls = -.08; T.ly = lerp(-.2, .55, smooth(0, .5, u)); T.lz = .3; T.np = -.5 * u; T.hy = -.09; T.flz = .12; T.frz = -.14; armRate = 18; if (s.padel) { [, T.rs, T.ry, T.rz, T.ds, T.dy, T.dz, T.ty, T.tp] = sampleSW(SW.sliceF, -1); T.ly = lerp(.05, -.2, u); T.np = .15; } }
    if (s.mode === 'serveIdle') { const b = Math.cos((s.bt || 0) * Math.PI) ** 2; T.ls = -.2; T.ly = lerp(-.34, -.2, b); T.lz = .32; T.tp = .3; T.hy = -.09; T.ty = .2; T.rs = .3; T.ry = -.2; T.rz = .14; T.ds = .35; T.dy = .3; T.dz = .85; T.flz = .1; T.frz = -.1; rate = armRate = 18; } // bota la bola antes de sacar
    if (bad && (s.mode === 'serveIdle' || s.mode === 'toss')) { [, T.rs, T.ry, T.rz, T.ds, T.dy, T.dz, T.ty, T.tp, T.ls, T.ly, T.lz] = sampleSW(SW.bserve, s.mode === 'toss' ? lerp(-1, -.35, clamp(s.stT / .4, 0, 1)) : -1); T.hy = -.06; T.flz = -.1; T.frz = .14; T.np = .12; }
    if (this.rig && s.mode === 'toss' && !bad) this.mo = s.padel ? { k: 'VD', t: GOLPES.VD.apex } : { k: this.clip('serve'), t: lerp(-1.05, -.1, clamp(s.stT / .518, 0, 1)), fast: true }; // .518 s: lo que tarda la bola en llegar arriba
    this.c.spin = T.spin = this.c.tw = T.tw = 0;
    // --- esfuerzos: zancada, derrape, plancha y salto. sd = lado hacia el que se tira, u = avance, r = recomponerse ---
    const D = (s.mode === 'dash' || s.mode === 'lunge') && A?.dash, dive = D && D.kind === 'dive';
    if (D) {
      this.mo = null; const lat = D.vs * this.hand, sd = Math.sign(lat) || 1, go = s.mode === 'dash', u = go ? clamp(s.stT / Math.max(.05, s.T), 0, 1) : 1, r = go ? 0 : smooth(.4, 1, s.stT / Math.max(.05, s.T)), f = swinging ? clamp(since / .22, 0, 1) : 0, by = D.ct ? D.ct.y / this.S : .7;
      look = 'effort'; rate = 20; armRate = 34; T.up = 0; T.yaw = -sd * Math.asin(clamp(D.vf, -1, 1)) * (dive ? 1 : .65);
      if (D.kind === 'jump') { [, T.rs, T.ry, T.rz, T.ds, T.dy, T.dz, T.ty, T.tp, T.ls, T.ly, T.lz] = sampleSW(SW.smash, go ? smooth(.55, 1, s.stT / D.T) - 1 : f); T.up = go ? .55 * smooth(0, .8, s.stT / D.T) : .55 * (1 - smooth(0, .4, s.stT / s.T)); T.fly = .2 * (1 - r); T.fry = .08 * (1 - r); T.flz = -.16; T.frz = .1; T.np = -.35; T.yaw *= .3; }
      else if (dive && s.roll) { // se levanta rodando: una vuelta sobre sí mismo, encogido, y sale de pie
        const q = clamp((s.now - s.roll.t) / ROLL, 0, 1), e = smooth(.55, 1, q), w = Math.sign(s.roll.x * -s.dir * this.hand) || sd; this.c.tw = w * h * -6.2832 * smooth(0, .72, q); T.pit = D.vf > .72 ? 1.4 * (1 - e) : 0; T.roll = D.vf > .72 ? 0 : -sd * 1.42 * (1 - e); T.up = -.66 * (1 - e); T.hy = -.05 - .26 * Math.sin(e * Math.PI); T.tp = .2 + .4 * Math.sin(e * Math.PI);
        T.rs = .16; T.ry = .05; T.rz = .2; T.ds = -.2; T.dy = .9; T.dz = .3; T.ls = -.14; T.ly = .05; T.lz = .2; T.fly = T.fry = .16 * (1 - e); T.flz = T.frz = .1 * (1 - e); T.yaw *= 1 - e; T.ny = 0; rate = armRate = 26;
      }
      else if (dive && D.vf > .72) { // plancha de frente: brazos por delante, cae sobre el pecho y se levanta empujando con las manos
        const p = Math.sin(r * Math.PI); T.yaw = Math.atan2(lat, D.vf) * (1 - r); T.pit = 1.42 * smooth(0, .5, u) * (1 - smooth(.35, 1, r)); T.up = go ? Math.sin(u * Math.PI) * .16 + smooth(.35, 1, u) * clamp(D.ct ? D.ct.y - .95 : -.7, -.7, .12) : -.7 * (1 - smooth(.3, 1, r)); T.hy = -.05 - .28 * p; T.tp = -.12 * u * (1 - r) + .45 * p; T.ty = .12;
        T.rs = .14; T.ry = lerp(.44, -.1, r); T.rz = lerp(.14, .3, r) + f * .14 * (1 - r); T.ds = .1; T.dy = 1; T.dz = lerp(-.15, .75, f); T.ls = -.2; T.ly = lerp(.4, -.3, r); T.lz = lerp(.12, .34, r); T.flz = -.12; T.frz = .02; T.fly = .08 + .16 * u * (1 - r); T.fry = .16 * u * (1 - r) * (1 - f); T.np = -.7 * (1 - r); T.ny = 0;
      }
      else if (dive) { // el cuerpo vuela tumbado hacia la bola, se desliza y se levanta
        T.roll = -sd * 1.42 * smooth(0, .55, u) * (1 - r); T.up = go ? Math.sin(u * Math.PI) * .15 + smooth(.3, 1, u) * clamp(D.ct ? D.ct.y - .95 : -.72, -.72, .15) : -.72 * (1 - r); T.hy = -.3 * Math.sin(r * Math.PI) - .04; T.tp = .1 + .5 * Math.sin(r * Math.PI); T.tr = 0; T.ty = .15; T.yaw *= 1 - r;
        T.rs = .12; T.ry = lerp(.42, -.1, r); T.rz = lerp(.1, .3, r) + f * .12 * (1 - r); T.ds = .05; T.dy = 1; T.dz = lerp(-.1, .7, f); T.ls = -.16; T.ly = lerp(.28, -.2, r); T.lz = .2; T.fls = -.1; T.frs = .1; T.flz = -.1; T.frz = .06; T.fly = .1 * u * (1 - r); T.np = -.45; T.ny = 0;
      } else {
        const sl = D.kind === 'slide', w = 1 - r, a = sd * (sl ? .52 : .45) * w, b = -sd * (sl ? .2 : .34) * w; T.hy = (sl ? -.31 : -.2) * w - .05; T.tr = sd * (sl ? .2 : -.38) * w; T.tp = (sl ? .12 : .28) * w;
        if (sd > 0) { T.frs = a + .1 * r; T.fls = b - .1 * r; T.frz = .05; T.flz = sl ? -.2 : -.12; } else { T.fls = a - .1 * r; T.frs = b + .1 * r; T.flz = .05; T.frz = sl ? -.2 : -.12; }
        T.fly = T.fry = 0; T.ty = sd > 0 ? lerp(.45, -.25, f) : lerp(-.75, 0, f); const ry = clamp(by - (.9 + T.hy), -.45, .4);
        T.rs = sd > 0 ? lerp(.5, .3, f) : lerp(-.38, .05, f); T.ry = lerp(ry, ry + .22, f); T.rz = lerp(.12, .38, f); T.ds = sd; T.dy = lerp(-.1, .5, f); T.dz = lerp(.1, .9, f); T.ls = sd > 0 ? -.42 : -.3; T.ly = .2; T.lz = sd > 0 ? -.1 : -.25;
      }
    }
    if (s.mode === 'win' && s.dance && this.rig) { look = 'happy'; this.mo = { k: s.dance.k, t: s.dance.t % BAILES[s.dance.k].len, fast: true }; } // baile capturado (assets/bailes.js)
    else if (s.mode === 'win') { const w = s.vr ?? this.L.win, b = Math.abs(Math.sin(t * 5)); look = 'happy'; rate = armRate = 16;
      if (w === 0) { T.up = b * .38; T.rs = .3; T.ry = .5; T.rz = .1; T.ds = .2; T.dy = 1; T.dz = 0; T.ls = -.3; T.ly = .5; T.lz = .1; T.fly = T.fry = b * .12; T.hy = -.12 * (1 - b); T.np = -.2; }
      if (w === 1) { const a = Math.sin(t * 6.5); T.hx = a * .1; T.tr = -a * .2; T.rs = .32; T.ry = .15 + a * .28; T.ls = -.32; T.ly = .15 - a * .28; T.rz = T.lz = .18; T.dy = 1; T.dz = 0; T.fry = Math.max(0, a) * .1; T.fly = Math.max(0, -a) * .1; T.hy = -.1; T.ny = a * .2; }
      if (w === 2) { const c = t % 1.9 / .9; if (c < 1) { this.c.spin = smooth(0, 1, c) * 6.2832; T.up = Math.sin(c * 3.14) * .75; T.fly = T.fry = .2; } T.rs = .42; T.ry = .35; T.ls = -.42; T.ly = .35; T.rz = T.lz = 0; T.dy = 1; T.dz = 0; }
      if (w === 3) { const c = Math.sin(t * 2.2) * .5 + .5, k = smooth(.45, .75, c); T.tp = k * .85; T.np = k * .3; T.rs = .2; T.ry = -.05; T.rz = .2; T.ls = -.4; T.ly = lerp(.4, -.1, k); T.lz = 0; T.ds = .2; T.dy = lerp(.9, -.4, k); T.frz = -.12; }
      if (w === 4) { const a = Math.abs(Math.sin(t * 6)); T.tp = .26; T.hy = -.11 - .05 * a; T.ls = -.18; T.ly = lerp(.2, -.12, a); T.lz = .26; T.rs = .32; T.ry = -.14; T.rz = .1; T.fls = -.2; T.frs = .2; T.np = -.12; } // puño apretado
      if (w === 5) { const a = Math.sin(t * 2.6), L1 = Math.sin(t * 13); T.rs = .46; T.ls = -.46; T.ry = .1 - a * .16; T.ly = .1 + a * .16; T.rz = T.lz = -.03; T.ds = 1; T.dy = .1; T.dz = 0; T.tr = a * .3; T.tp = .24; T.yaw = a * .7; T.flz = L1 * .18; T.frz = -L1 * .18; T.fly = Math.max(0, Math.cos(t * 13)) * .16; T.fry = Math.max(0, -Math.cos(t * 13)) * .16; } // el avión
      if (w === 6) { const k = smooth(0, .35, this.mt), a = Math.sin(t * 8) * .03; T.hy = -.29 * k; T.flz = T.frz = -.27 * k; T.fls = -.13; T.frs = .13; T.tp = -.2 * k; T.rs = .34; T.ls = -.34; T.ry = T.ly = lerp(0, .42, k) + a; T.rz = T.lz = .08; T.ds = .15; T.dy = 1; T.dz = 0; T.np = -.4 * k; } } // de rodillas, brazos al cielo
    if (s.mode === 'lose') { look = 'sad'; T.tp = .38; T.np = .4 + Math.sin(t * 1.6) * .05; T.hy = -.07; T.rs = .2; T.ry = -.36; T.rz = .14; T.ds = .1; T.dy = -1; T.dz = .2; T.ls = -.2; T.ly = -.38; T.lz = .1; T.ny = Math.sin(t * 1.8) * .2; const v = (s.vr || 0) % 4, k = smooth(0, .4, this.mt);
      if (v === 1) { T.tp = .1; T.np = .22; T.rs = .17; T.ry = .25 * k; T.rz = .06; T.ds = -.1; T.dy = .7; T.dz = -.7; T.ls = -.17; T.ly = .25 * k; T.lz = .12; T.ny *= 1.4; } // manos a la cabeza
      if (v === 2) { T.hy = -.27 * k; T.flz = .14; T.frz = -.3 * k; T.fls = -.13; T.tp = .4 * k; T.rs = .22; T.ry = -.16; T.rz = .3; T.ds = .05; T.dy = -1; T.dz = .12; T.ls = -.1; T.ly = -.3; T.lz = .3; } // rodilla en tierra, apoyado en la raqueta
      if (v === 3) { T.tp = .04; T.np = .1; T.ls = -.24; T.ly = -.26; T.lz = .05; T.rs = .26; T.ry = -.26; T.rz = .06; T.ny = Math.sin(t * 4.5) * .34; } } // en jarras, diciendo que no
    if (s.mode === 'menu') { const b = Math.sin(t * 2.2); T.tp = 0; T.hy = -.01 + b * .008; T.hx = Math.sin(t * 1.1) * .025; T.tr = Math.sin(t * 1.1) * .035; T.ny = Math.sin(t * .8) * .14; T.np = 0; T.rs = .29; T.ry = -.04; T.rz = .22; T.ds = .22; T.dy = .95; T.dz = -.1; T.ls = -.22; T.ly = -.17; T.lz = .1; T.fls = -.1; T.frs = .11; if (s.wave) { T.ls = -.34 + Math.sin(t * 9) * .06; T.ly = .34; T.lz = .12; } }
    if (s.mode === 'vs') { T.tp = .1; T.ty = .35; T.rs = .1; T.ry = .02; T.rz = .36; T.ds = -.45; T.dy = .85; T.dz = .15; T.ls = -.24; T.ly = -.22; T.lz = -.02; T.hy = -.02 + Math.sin(t * 3) * .008; T.fls = -.17; T.frs = .17; T.ny = -.3; look = 'normal'; }
    if (!T.up && this.c.up < .02) T.up = 0;
    // --- mirar a la bola ---
    if (s.ball && !dive && !['win', 'lose', 'menu', 'vs'].includes(s.mode)) { const dx = (s.ball.x - s.x) * -s.dir * this.hand, dz = (s.ball.z - s.z) * s.dir; T.ny = clamp(Math.atan2(dx, Math.max(.3, dz)), -1.1, 1.1) - T.yaw - T.ty * .55; T.np = clamp(-Math.atan2(s.ball.y - 1.7, Math.hypot(dx, dz) + .3), -.6, .35) - T.tp * .3; }
    // --- suavizado: todas las transiciones salen de aquí ---
    const arm = 1 - Math.exp(-armRate * dt), oth = 1 - Math.exp(-rate * dt), feet = 1 - Math.exp(-26 * dt);
    for (const k of PK) { if (k === 'spin' || k === 'tw') continue; const r = k[0] === 'r' || k[0] === 'd' || k[0] === 'l' ? arm : k[0] === 'f' ? feet : k === 'ty' ? Math.max(arm, oth) : k === 'up' ? 1 - Math.exp(-30 * dt) : oth; this.c[k] += (T[k] - this.c[k]) * r; }
    const air = this.c.up > .08; if (this.air && !air) { this.kick(-2.4); this.land = true; } this.air = air;
    for (let n = 0; n < 2; n++) { const h2 = Math.min(dt, .033) / 2; this.sv += ((s.q && !swinging ? -.07 * s.q.c : air ? .05 : 0) - this.sk) * 330 * h2 - this.sv * 17 * h2; this.sk += this.sv * h2; }
    this.pose(this.c);
    // coletas con inercia
    this.sway += ((-vs * .09 - this.c.ny * .2) - this.sway) * Math.min(1, dt * 7); for (const g of this.head.userData.tails) { g.rotation.z = this.sway * h * -1 + Math.sin(t * 3) * .03; g.rotation.x = clamp(vf * .05, -.2, .5) + Math.abs(this.c.up) * .5; }
    // expresión y parpadeo
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3.5; if (this.moodT > 0) { this.moodT -= dt; look ??= this.mood; }
    this.head.userData.face(look || (this.blink < 0 ? 'blink' : 'normal'));
  }
}
