// 2.5.2: el tema de PAM llega a Mi PJ por el almacén del agente (`pam.tema`), como el Coloreador, sin «Enviar a PAM».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { publicarTema, crearLectorTema, temaDePam, CLAVE_TEMA } from '../../js/pam/TemaAlForo.js';

const espera = ms => new Promise(r => setTimeout(r, ms));
const pam = () => new JSDOM('<!doctype html><html data-skin="avadense"><head></head><body></body></html>', { pretendToBeVisual: true }).window;

test('PAM deja el tema al abrir y otra vez al cambiarlo (solo si cambió)', async () => {
  const w = pam();
  const guardados = [];
  const agente = { guardarDato: async (k, v) => { guardados.push([k, v]); } };
  publicarTema(agente, w);
  assert.equal(guardados.length, 1, 'al abrir PAM');
  assert.equal(guardados[0][0], CLAVE_TEMA);
  assert.equal(guardados[0][1].v, 1);
  assert.equal(guardados[0][1].tema.skin, 'avadense');
  assert.deepEqual(Object.keys(guardados[0][1].tema), Object.keys(temaDePam(w)), 'lo mismo que contesta «Enviar a PAM»');
  w.document.documentElement.dataset.skin = 'pixel';
  await espera(250);
  assert.equal(guardados.length, 2, 'al cambiar el tema');
  assert.equal(guardados[1][1].tema.skin, 'pixel');
  w.document.documentElement.dataset.skin = 'pixel'; // el mismo: no se vuelve a guardar
  await espera(250);
  assert.equal(guardados.length, 2);
  w.close();
});

test('si el agente falla, lo vuelve a intentar en el próximo cambio', async () => {
  const w = pam();
  let falla = true; const guardados = [];
  publicarTema({ guardarDato: async (k, v) => { if (falla) throw new Error('sin agente'); guardados.push(v); } }, w);
  await espera(10);
  falla = false;
  w.document.documentElement.dataset.skin = 'magic';
  await espera(250);
  assert.equal(guardados.length, 1);
  assert.equal(guardados[0].tema.skin, 'magic');
  w.close();
});

test('Mi PJ pone el tema de PAM solo si es otro que el que tiene', async () => {
  let almacen = null; let actual = { skin: 'avadense', gold: '#b49768' }; const puestos = [];
  const releer = crearLectorTema({ leerDato: async k => (k === CLAVE_TEMA ? almacen : null) }, { actual: () => actual, poner: t => { puestos.push(t); actual = t; } });
  assert.equal(await releer(), false, 'PAM todavía no lo dejó: se queda el de antes');
  almacen = { v: 1, tema: { skin: 'avadense', gold: '#b49768' } };
  assert.equal(await releer(), false, 'el mismo: no se repinta');
  almacen = { v: 1, tema: { skin: 'pixel', gold: '#f0cf88' } };
  assert.equal(await releer(), true);
  assert.deepEqual(puestos, [{ skin: 'pixel', gold: '#f0cf88' }]);
  assert.equal(await releer(), false, 'ya lo tiene');
  almacen = { v: 2, tema: { skin: 'otro' } };
  assert.equal(await releer(), false, 'otra versión del formato: no se toca');
  const sinAlmacen = crearLectorTema({ leerDato: async () => { throw new Error('x'); } }, { actual: () => ({}), poner: () => assert.fail('no') });
  assert.equal(await sinAlmacen(), false);
});
