// @ts-check
// 2.5.2 · El tema de PAM en Mi PJ, sin tener que pulsar «Enviar a PAM».
// Hasta la 2.5.1 el panel de Mi PJ solo recibía el tema de PAM como respuesta a «Enviar a PAM»
// (js/paginas/inicio/foroAntiguo.js contesta `pamForoOk` con el tema): si se cambiaba el tema en PAM, el foro seguía
// con el de antes hasta el próximo «Enviar a PAM». Ahora, como el Coloreador (ColoreadorAlForo.js), PAM deja una
// copia en el almacén del agente, `pam.tema`, al abrir PAM y cada vez que cambia el tema; el panel la mira al cargar
// cada página del foro y al volver a su pestaña (js/paginas/panel/main.js).

export const CLAVE_TEMA = 'pam.tema';

/** Los colores y las letras del tema de ahora, los mismos que manda `temaPAM()` de foroAntiguo.js. @param {Window} w */
export function temaDePam(w) {
  const doc = w.document;
  const pr = doc.createElement('div'); pr.style.cssText = 'position:absolute;visibility:hidden'; doc.body.appendChild(pr);
  const cs = () => w.getComputedStyle(pr);
  /** @type {Record<string, string>} */
  const out = { skin: doc.documentElement.dataset.skin || 'avadense' };
  ['ink', 'panel', 'panel-2', 'parchment', 'parchment-dim', 'gold', 'gold-bright', 'arcane-bright', 'good', 'bad', 'line-strong', 'accent-ink']
    .forEach(k => { pr.style.color = `var(--${k})`; out[k] = cs().color; });
  pr.style.fontFamily = 'var(--serif)'; out.serif = cs().fontFamily; pr.style.fontFamily = 'var(--sans)'; out.sans = cs().fontFamily;
  pr.remove();
  return out;
}

/**
 * Copia el tema al almacén del agente ahora y cada vez que cambia (el selector de temas cambia `data-skin` de <html>).
 * @param {{ guardarDato: (k: string, v: any) => Promise<any> }} agente @param {Window} w
 */
export function publicarTema(agente, w) {
  let ultima = '', espera = null;
  const copiar = () => {
    espera = null;
    const tema = temaDePam(w), txt = JSON.stringify(tema);
    if (txt === ultima) return;
    ultima = txt;
    agente.guardarDato(CLAVE_TEMA, { v: 1, tema }).catch(e => { ultima = ''; console.warn('[PAM] tema para Mi PJ:', e); });
  };
  // un poco después del cambio: los colores del tema nuevo ya están puestos
  const luego = () => { if (espera) clearTimeout(espera); espera = setTimeout(copiar, 150); };
  new w.MutationObserver(luego).observe(w.document.documentElement, { attributes: true, attributeFilter: ['data-skin'] });
  copiar();
  return { copiar };
}

/**
 * En el panel de Mi PJ (foro): lee la copia de PAM y, si es otro tema que el que tiene el panel, lo pone.
 * @param {{ leerDato: (k: string) => Promise<any> }} agente
 * @param {{ actual: () => any, poner: (tema: Record<string, string>) => void }} op `actual`: el tema guardado del panel
 * @returns {() => Promise<boolean>} releer: si puso un tema nuevo
 */
export function crearLectorTema(agente, { actual, poner }) {
  return async () => {
    let v = null;
    try { v = await agente.leerDato(CLAVE_TEMA); } catch { return false; /* sin almacén: se queda el que había */ }
    if (!v || v.v !== 1 || !v.tema || typeof v.tema !== 'object') return false; // PAM todavía no lo dejó
    if (JSON.stringify(v.tema) === JSON.stringify(actual() || {})) return false;
    poner(v.tema);
    return true;
  };
}
