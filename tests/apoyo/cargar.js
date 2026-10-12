/* Carga del JavaScript del sitio en el window de jsdom, como lo haría el navegador.
 *
 * - Scripts clásicos (IIFE: lang-boot.js, i18n.js, rutas.js, docs/tema.js…): cargarScript().
 *   Se importan como módulo con efectos (la IIFE corre al importarse). Así pasan por Vite y v8
 *   los mide para la cobertura; con eval, new Function o un <script> inyectado no contarían.
 * - Módulos ES (acceso.js, shared/site-sky.js): cargarModulo(), que además devuelve lo que
 *   exportan. El motor WebGL (aurora-sky.js) se simula en cada prueba con vi.mock.
 *
 * Las dos vacían antes el registro de módulos (vi.resetModules): sin eso, el segundo import
 * saldría de la caché y el script no volvería a correr. Las rutas son desde la raíz del repo
 * ('assets/js/core/lang-boot.js'); la marca ?v=NN, si se pone, se ignora (vitest.config.js).
 *
 * Lo que el script deja en el entorno (escuchas en window/document y variables globales nuevas
 * en window) se apunta y limpiarEntorno() lo retira después de cada prueba (tests/apoyo/preparar.js).
 */
import { vi } from 'vitest';

/** Escuchas que los scripts cargados pusieron en window o document: { objetivo, tipo, fn, opciones }. */
const escuchas = [];
/** Propiedades que los scripts cargados añadieron a window (vcLang, vcT, VC_I18N_EN…). */
const globales = new Set();

function deRaiz(ruta) {
  return '/' + String(ruta).replace(/^\/+/, '');
}

async function importarApuntando(ruta) {
  vi.resetModules();
  const antes = new Set(Object.getOwnPropertyNames(window));
  const espias = [
    [window, vi.spyOn(window, 'addEventListener')],
    [document, vi.spyOn(document, 'addEventListener')],
  ];
  try {
    return await import(/* @vite-ignore */ deRaiz(ruta));
  } finally {
    for (const [objetivo, espia] of espias) {
      for (const [tipo, fn, opciones] of espia.mock.calls) {
        escuchas.push({ objetivo, tipo, fn, opciones });
      }
      espia.mockRestore();
    }
    for (const nombre of Object.getOwnPropertyNames(window)) {
      if (!antes.has(nombre)) {
        globales.add(nombre);
      }
    }
  }
}

/**
 * Corre un script clásico (IIFE) del sitio, desde cero, en el window de jsdom.
 * @param {string} ruta  desde la raíz del repo, p. ej. 'assets/js/core/lang-boot.js'
 */
export async function cargarScript(ruta) {
  await importarApuntando(ruta);
}

/**
 * Carga, desde cero, un módulo ES del sitio y devuelve sus exportaciones.
 * @param {string} ruta  desde la raíz del repo, p. ej. 'assets/js/shared/site-sky.js'
 */
export async function cargarModulo(ruta) {
  return importarApuntando(ruta);
}

/** Lanza en window el evento 'load', como al terminar de cargar la página. */
export function terminarCarga() {
  window.dispatchEvent(new Event('load'));
}

/** Deja jsdom como recién abierto para la prueba siguiente. */
export function limpiarEntorno() {
  for (const { objetivo, tipo, fn, opciones } of escuchas.splice(0)) {
    objetivo.removeEventListener(tipo, fn, opciones);
  }
  for (const nombre of globales) {
    delete window[nombre];
  }
  globales.clear();

  const html = document.documentElement;
  for (const atributo of Array.from(html.attributes)) {
    html.removeAttribute(atributo.name);
  }
  document.head.replaceChildren();
  document.body.replaceChildren();
  for (const atributo of Array.from(document.body.attributes)) {
    document.body.removeAttribute(atributo.name);
  }
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    /* almacenamiento sustituido por la prueba */
  }
}
