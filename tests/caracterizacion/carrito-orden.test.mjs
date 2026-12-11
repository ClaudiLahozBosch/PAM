// 2.5.5: el orden del carrito de la Tabla de Canjes (js/paginas/canjes/Tabla.js), con el PAM de ahora en jsdom.
// (carrito-n04.test.mjs prueba la copia congelada del PAM antiguo.) Dos subidas de lo mismo salen de menor a mayor
// nivel: por el texto, «Arte (Canto): Novato → Competente» iba antes que «Arte (Canto): Sin nivel → Novato» (visto en el
// canje de Julia Jordan, 11/12/2026). Lo demás, como en N04: por categoría y, dentro, alfabético.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abrir } from '../legado/abrirPam.mjs';

const linea = (cat, line, cost, meta) => ({ id: Math.random(), cat, line, cost, pl: 0, key: null, meta });

test('2.5.5: dos subidas de lo mismo salen de menor a mayor nivel, en el carrito y en el texto de la petición', async () => {
  const a = await abrir('archivos', { antes: w => { w.alert = () => {}; } });
  const w = a.w, d = w.document;
  try {
    const T = w.pamTabla;
    T.state.cart.push(
      linea('HABILIDADES', 'Arte (Canto): Sin nivel → Novato — 38 grageas', 38, { kind: 'arte', name: 'Arte (Canto)', from: 0, to: 1 }),
      linea('HABILIDADES', 'Arte (Canto): Novato → Competente — 75 grageas', 75, { kind: 'arte', name: 'Arte (Canto)', from: 1, to: 2 }),
      linea('HABILIDADES', 'Arte (Baile): Sin nivel → Novato — 38 grageas', 38, { kind: 'arte', name: 'Arte (Baile)', from: 0, to: 1 }),
      linea('HABILIDADES', 'Alerta: Sin nivel → Novato — 75 grageas', 75, { kind: 'skill', name: 'Alerta', from: 0, to: 1 }),
      linea('ESTADÍSTICAS', 'Vigor: 2 → 3 — 400 grageas', 400, { kind: 'stat', name: 'Vigor', from: 2, to: 3 }),
      linea('ESTADÍSTICAS', 'Carisma: 0 → 1 — 250 grageas', 250, { kind: 'stat', name: 'Carisma', from: 0, to: 1 }));
    w.showSection('canjes');
    const pestaña = id => d.querySelector(`.tab-btn[data-tab="${id}"]`)?.click();
    pestaña('carrito'); T.renderAll();
    const lineas = [...d.querySelectorAll('#panel-carrito .chip span')].map(s => s.textContent).filter(t => / — /.test(t));
    assert.deepEqual(lineas, ['Carisma: 0 → 1 — 250 grageas', 'Vigor: 2 → 3 — 400 grageas',
      'Alerta: Sin nivel → Novato — 75 grageas', 'Arte (Baile): Sin nivel → Novato — 38 grageas',
      'Arte (Canto): Sin nivel → Novato — 38 grageas', 'Arte (Canto): Novato → Competente — 75 grageas']);
    pestaña('resumen'); T.renderAll();
    const texto = d.querySelector('#panel-resumen .summary-box').textContent;
    assert.ok(texto.indexOf('Canto): Sin nivel') >= 0 && texto.indexOf('Canto): Sin nivel') < texto.indexOf('Canto): Novato'), 'y en el texto de la petición: ' + texto);
  } finally { w.close(); }
});
