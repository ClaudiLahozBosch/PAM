// Fase 8e: la portada, los temas y «Datos del foro → PAM» como módulos (js/paginas/inicio/).
// Se abre PAM con los nuevos («archivos») y con los antiguos («junto», copias congeladas en tests/legado/paginas/) y se
// compara lo que se ve y lo que se guarda al usarlos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { abrir, pagina, igual, comoOficial, RAIZ } from '../legado/abrirPam.mjs';

const MORTIMER = readFileSync(path.join(RAIZ, 'tests/fixtures/fichas/mortimer-compacta.bbcode'), 'utf8');
const MEDIODIA = Date.UTC(2026, 0, 15, 12);
const antes = w => {
  const D = w.Date;
  w.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(MEDIODIA); } static now() { return MEDIODIA; } };
  w.alert = () => {};
};
async function par() {
  const a = await abrir('archivos', { antes }), b = await abrir('junto', { antes });
  for (const w of [a.w, b.w]) { w.showSection('compendio'); w.showSection('home'); } // el Compendio se arma al abrirlo (F16)
  return [a, b];
}
const cerrar = (...xs) => xs.forEach(x => x.w.close());
const d = w => w.document;
// las pestañas de la Tabla de Canjes se pintan al abrirlas (F16): se abren todas para comparar la página entera
const todo = w => { d(w).querySelectorAll('.tab-btn').forEach(x => x.click()); d(w).querySelector('.tab-btn').click(); w.pamTabla.renderAll(); d(w).querySelectorAll('.tab-btn').forEach(x => x.click()); d(w).querySelector('.tab-btn').click(); };
const ver = (a, b, que) => { todo(a.w); todo(b.w); igual(pagina(a.w), comoOficial(pagina(b.w)), que); };

test('8e: los temas: elegir uno, las calabazas y lo guardado, igual que antes', async () => {
  const [a, b] = await par();
  try {
    for (const w of [a.w, b.w]) { d(w).querySelector('[data-tt]').click(); d(w).querySelector('.theme-opt[data-skin-id="terror"]').click(); }
    ver(a, b, 'tema Gothic Horror');
    for (const w of [a.w, b.w]) { d(w).querySelector('[data-tt]').click(); d(w).querySelector('[data-pk="add"]')?.click(); }
    ver(a, b, 'con calabazas');
    for (const k of ['grimorio.tema', 'grimorio.calabazas']) assert.equal(a.w.localStorage.getItem(k), b.w.localStorage.getItem(k), k);
    assert.equal(a.w.localStorage.getItem('grimorio.tema'), 'terror', 'el tema, como texto suelto (lo lee tema-inicial.js)');
  } finally { cerrar(a, b); }
});

test('8e: la portada: el nombre, el saludo y la navegación, igual que antes', async () => {
  const [a, b] = await par();
  try {
    for (const w of [a.w, b.w]) {
      const g = d(w).getElementById('inpGenero'), n = d(w).getElementById('inpUsuario');
      g.value = 'a'; g.dispatchEvent(new w.Event('input')); n.value = 'Claudi'; n.dispatchEvent(new w.Event('input'));
    }
    ver(a, b, 'saludo');
    assert.equal(a.w.localStorage.getItem('grimorioAvadense.usuario'), b.w.localStorage.getItem('grimorioAvadense.usuario'));
    for (const s of ['canjes', 'ficha', 'empleos', 'roles', 'boveda', 'home']) { a.w.showSection(s); b.w.showSection(s); ver(a, b, 'sección ' + s); assert.equal(a.w.location.hash, b.w.location.hash, 'dirección ' + s); }
  } finally { cerrar(a, b); }
});

test('8e: «Datos del foro → PAM» abre la misma ventana con lo que manda el foro', async () => {
  const [a, b] = await par();
  try {
    const datos = { cuenta: 'Mortimer Gaunt', leido: '2026-01-15T11:50:00.000Z', ficha: { codigo: MORTIMER, url: 'https://test-forito.foroactivo.com/t5-mortimer' }, boveda: { url: 'https://test-forito.foroactivo.com/t8-boveda', act: 1200, tot: 5000, pla: 2 } };
    const respuestas = [];
    for (const w of [a.w, b.w]) {
      const fuente = { postMessage: (m, o) => respuestas.push([JSON.stringify(m), o]) };
      w.dispatchEvent(new w.MessageEvent('message', { data: { pamForo: 1, data: datos }, origin: 'https://hp-avada-kedavra.foroactivo.com', source: fuente }));
    }
    assert.equal(respuestas.length, 2);
    assert.equal(respuestas[0][0], respuestas[1][0], 'contesta lo mismo (pamForoOk y el tema)');
    const dlg = w => d(w).getElementById('foroDlg');
    assert.ok(dlg(a.w), 'abre la ventana');
    // 2.5.3: lo mismo que antes y, además, la nota de la sección 1 sobre la calculadora (con el carrito vacío, sin aviso)
    assert.equal(d(a.w).getElementById('fdC'), null, 'ya no hay casilla 4');
    const nota = d(a.w).querySelector('#foroDlg .fd-calc');
    assert.ok(nota && !nota.classList.contains('warn'));
    assert.match(nota.textContent, /Los niveles de la ficha pasan a la calculadora de «Mortimer Gaunt» como «nivel actual»/);
    const sinNota = dlg(a.w).cloneNode(true); sinNota.querySelector('.fd-calc').remove();
    igual(sinNota.outerHTML.replace(/\n\s*\n/g, '\n'), dlg(b.w).outerHTML.replace(/\n\s*\n/g, '\n'), 'la ventana (sin la nota de la calculadora)');
    // de otro sitio no acepta nada, y el PAM de verdad (2.0.0) tampoco del foro de pruebas
    const ignorado = [];
    a.w.dispatchEvent(new a.w.MessageEvent('message', { data: { pamForo: 1, data: { ...datos, leido: 'prueba' } }, origin: 'https://test-forito.foroactivo.com', source: { postMessage: m => ignorado.push(m) } }));
    assert.deepEqual(ignorado, [], 'el PAM de verdad no contesta al foro de pruebas');
    a.w.dispatchEvent(new a.w.MessageEvent('message', { data: { pamForo: 1, data: { ...datos, leido: 'otro' } }, origin: 'https://otro.ejemplo', source: null }));
    assert.equal(d(a.w).querySelectorAll('#foroDlg').length, 1);
  } finally { cerrar(a, b); }
});

test('2.5.2 (N13) y 2.5.3: la ficha va a la calculadora sin confirm(); con canjes en el carrito no se toca y se avisa', async () => {
  const a = await abrir('archivos', { antes });
  try {
    const w = a.w;
    const datos = { cuenta: 'Mortimer Gaunt', leido: '2026-01-15T11:50:00.000Z', ficha: { codigo: MORTIMER, url: 'https://test-forito.foroactivo.com/t5-mortimer' }, boveda: {} };
    const mandar = leido => w.dispatchEvent(new w.MessageEvent('message', { data: { pamForo: 1, data: { ...datos, leido } }, origin: 'https://hp-avada-kedavra.foroactivo.com', source: { postMessage() {} } }));
    let confirmados = 0; w.confirm = () => { confirmados++; return true; };
    // Mortimer ya está en PAM (la primera vez se crea con la ficha del foro)
    mandar('cero'); d(w).getElementById('fdOk').click(); await new Promise(r => w.setTimeout(r, 400));
    assert.equal(w.pamFicha.activo().nombre, 'Mortimer Gaunt');
    const llamadas = []; const original = w.pamFicha.llevarCalculadora; w.pamFicha.llevarCalculadora = op => { llamadas.push(op); return original(op); };
    // carrito vacío: se lleva sola, sin preguntar ni avisar
    mandar('uno');
    assert.equal(d(w).getElementById('fdC'), null, 'sin casilla 4');
    assert.doesNotMatch(d(w).querySelector('#foroDlg .fd-calc').textContent, /carrito/);
    d(w).getElementById('fdOk').click(); await new Promise(r => w.setTimeout(r, 400));
    assert.deepEqual(llamadas, [{ sinPreguntar: true }], 'se lleva a la calculadora sin preguntar');
    // con algo en su carrito: aviso visible y la calculadora no se toca
    w.pamTabla.state.cart.push({ cat: 'ESTADÍSTICAS', line: 'Vigor: 1 → 2', cost: 100, meta: { kind: 'stat', name: 'Vigor', from: 1, to: 2 } });
    mandar('dos');
    const nota = d(w).querySelector('#foroDlg .fd-calc');
    assert.ok(nota.classList.contains('warn'));
    assert.match(nota.textContent, /El carrito de «Mortimer Gaunt» tiene 1 canje preparado sobre los niveles de antes: la calculadora no se toca\./);
    d(w).getElementById('fdOk').click(); await new Promise(r => w.setTimeout(r, 400));
    assert.equal(llamadas.length, 1, 'no se lleva');
    assert.equal(w.pamTabla.state.cart.length, 1, 'el carrito no se toca');
    // sin importar la ficha tampoco se lleva nada
    w.pamTabla.state.cart.length = 0;
    mandar('tres'); d(w).getElementById('fdF').checked = false; d(w).getElementById('fdOk').click();
    await new Promise(r => w.setTimeout(r, 400));
    assert.equal(llamadas.length, 1);
    assert.equal(confirmados, 0, 'sin confirm()');
    // el botón de Mi Ficha sigue preguntando, como siempre
    w.pamTabla.state.cart.push({ cat: 'ESTADÍSTICAS', line: 'Vigor: 1 → 2', cost: 100, meta: { kind: 'stat', name: 'Vigor', from: 1, to: 2 } });
    w.pamFicha.llevarCalculadora(); assert.equal(confirmados, 1);
  } finally { cerrar(a); }
});

test('2.5.3: cada personaje tiene su calculadora; importar a otro no toca la del que estaba', async () => {
  const a = await abrir('archivos', { antes });
  try {
    const w = a.w, T = () => w.pamTabla.state;
    const espera = ms => new Promise(r => w.setTimeout(r, ms));
    const disp = v => { const i = d(w).getElementById('inpDisponibles'); i.value = v; i.dispatchEvent(new w.Event('input', { bubbles: true })); };
    // Mark, el personaje activo, con algo en el carrito y 500 grageas
    const mark = w.pamPjs.activa(); w.pamPjs.renombrar(mark, 'Mark Jordan');
    T().cart.push({ id: 1, cat: 'ESTADÍSTICAS', line: 'Vigor: 1 → 2', cost: 100, meta: { kind: 'stat', name: 'Vigor', from: 1, to: 2 } });
    disp(500);
    // llega Mortimer del foro (no está en PAM): en la ventana, lo suyo (nada), no lo de Mark
    const datos = { cuenta: 'Mortimer Gaunt', leido: 'x', ficha: { codigo: MORTIMER, url: 'https://test-forito.foroactivo.com/t5-mortimer' }, boveda: { url: 'https://test-forito.foroactivo.com/t8-boveda', act: 1200, tot: 5000 } };
    w.dispatchEvent(new w.MessageEvent('message', { data: { pamForo: 1, data: datos }, origin: 'https://hp-avada-kedavra.foroactivo.com', source: { postMessage() {} } }));
    assert.doesNotMatch(d(w).getElementById('fdF').closest('.fd-sec').textContent, /carrito/, 'el carrito de Mark no es el de Mortimer');
    assert.match(d(w).getElementById('fdG').closest('.fd-sec').querySelector('tbody').textContent, /Grageas disponibles\s*0\s*1\.?200/, 'en PAM ahora: lo de Mortimer');
    d(w).getElementById('fdOk').click(); await espera(400);
    const mort = w.pamPjs.activa();
    assert.notEqual(mort, mark);
    assert.equal(T().cart.length, 0, 'Mortimer empieza con el carrito vacío');
    assert.equal(T().disponibles, 1200, 'y con sus grageas');
    assert.ok(T().statsBase.Vigor > 0, 'y con los niveles de su ficha');
    // de vuelta a Mark: todo como estaba
    w.pamPjs.cambiar(mark); await espera(50);
    assert.equal(T().cart.length, 1); assert.equal(T().cart[0].line, 'Vigor: 1 → 2'); assert.equal(T().disponibles, 500);
    // y otra vez a Mortimer
    w.pamPjs.cambiar(mort); await espera(50);
    assert.equal(T().cart.length, 0); assert.equal(T().disponibles, 1200);
    // la de cada uno queda guardada (y viaja con la sesión: empieza por «grimorio.»)
    assert.ok(w.localStorage.getItem('grimorio.canjes.pj.' + mark));
    assert.equal(JSON.parse(w.localStorage.getItem('grimorio.canjes')).disponibles, 1200, '«grimorio.canjes» es la del activo');
    assert.equal(w.pamCanjes.enCarrito(mark), 1); assert.equal(w.pamCanjes.disponibles(mark), 500);
  } finally { cerrar(a); }
});

test('2.5.3: un PJ nuevo con la ficha sin rellenar llega con los Atributos a 0, no a 1', async () => {
  const a = await abrir('archivos', { antes });
  try {
    const w = a.w, T = () => w.pamTabla.state;
    // la plantilla del foro tal cual: las etiquetas, sin números
    const plantilla = ['[b]DATOS[/b]', '▋ Nombre y Apellido: Nadie Todavía', '[b]CARACT.[/b]', '▋ Atributos: (Límites: Cuatro al 4)',
      '→ Vigor: ', '→ Destreza: ', '→ Carisma: ', '→ Voluntad: ', '→ Percepción: ', '→ Inteligencia: ', '→ Poder: ', '▋ Habilidades:'].join('\n');
    const datos = { cuenta: 'Nadie Todavía', leido: 'x', ficha: { codigo: plantilla, url: 'https://test-forito.foroactivo.com/t9-nadie' }, boveda: {} };
    w.dispatchEvent(new w.MessageEvent('message', { data: { pamForo: 1, data: datos }, origin: 'https://hp-avada-kedavra.foroactivo.com', source: { postMessage() {} } }));
    d(w).getElementById('fdOk').click(); await new Promise(r => w.setTimeout(r, 400));
    assert.equal(w.pamFicha.activo().nombre, 'Nadie Todavía');
    assert.ok(Object.values(T().statsBase).every(v => v === 0), 'la calculadora: ' + JSON.stringify(T().statsBase));
    // y un PJ nuevo de Mi Ficha, sin importar nada, también
    d(w).querySelectorAll('[data-at]').forEach(i => assert.equal(i.value, '0', i.dataset.at));
  } finally { cerrar(a); }
});

test('8e: ya no queda ninguna página antigua: todas son módulos y guardan con el almacén', () => {
  for (const f of ['portada.js', 'temas.js', 'foroAntiguo.js']) assert.doesNotMatch(readFileSync(path.join(RAIZ, 'js/paginas/inicio', f), 'utf8'), /localStorage/, f);
});
