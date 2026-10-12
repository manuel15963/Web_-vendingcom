/* Apoyo de las pruebas del motor de idioma (assets/js/core/i18n.js) y de su arranque
 * (assets/js/core/lang-boot.js). Lo que se pone aquí a mano en el entorno (el diccionario,
 * View Transitions, html.animate, document.readyState, escuchas de la prueba) no lo apunta
 * tests/apoyo/cargar.js, porque no lo crea el script cargado: lo retira limpiarIdioma(),
 * que cada archivo de pruebas llama en su afterEach. */
import { vi } from 'vitest';
import { cargarScript } from './cargar.js';

export const CLAVE_IDIOMA = 'vendingcom_landing_lang';
export const MOTOR = 'assets/js/core/i18n.js';
export const ARRANQUE = 'assets/js/core/lang-boot.js';
/** El diccionario inglés común de verdad (cabecera, pie y avisos de validación). */
export const DICCIONARIO_COMUN = 'assets/i18n/en/common.js';

const deshacer = [];

/** Deja el entorno como antes de la prueba (lo que cargar.js no sabe retirar). */
export function limpiarIdioma() {
  for (const accion of deshacer.splice(0).reverse()) {
    accion();
  }
  delete window.VC_I18N_EN;
  delete document.startViewTransition;
  delete document.documentElement.animate;
}

/** Pone el diccionario inglés como lo dejan los assets/i18n/en/*.js antes de que corra el motor. */
export function ponerDiccionario(entradas) {
  window.VC_I18N_EN = { ...entradas };
}

/** Escribe el marcado de la prueba en el <body>. */
export function pintar(marcado) {
  document.body.innerHTML = marcado;
}

/**
 * Carga el motor como en la página: (opcionalmente) idioma guardado, diccionario y marcado
 * primero, y el motor al final (script con defer, tras los diccionarios).
 */
export async function cargarMotor({ guardado, diccionario, marcado } = {}) {
  if (guardado !== undefined) {
    localStorage.setItem(CLAVE_IDIOMA, guardado);
  }
  if (diccionario) {
    ponerDiccionario(diccionario);
  }
  if (marcado !== undefined) {
    pintar(marcado);
  }
  await cargarScript(MOTOR);
}

/** Apunta cada aviso 'vc:langchange' (detail.lang) que lance el motor desde ahora. */
export function escucharCambios() {
  const idiomas = [];
  const escucha = (evento) => idiomas.push(evento.detail.lang);
  document.addEventListener('vc:langchange', escucha);
  deshacer.push(() => document.removeEventListener('vc:langchange', escucha));
  return idiomas;
}

/** Apunta los errores que lancen las escuchas del motor (jsdom los avisa con 'error' en window). */
export function escucharErrores() {
  const errores = [];
  const escucha = (evento) => errores.push(evento.error ?? evento.message);
  window.addEventListener('error', escucha);
  deshacer.push(() => window.removeEventListener('error', escucha));
  return errores;
}

/** Observa los cambios del DOM bajo `raiz` (para comprobar que el motor no reescribe de más). */
export function observarCambios(raiz = document.body) {
  const observador = new MutationObserver(() => {});
  observador.observe(raiz, { subtree: true, childList: true, characterData: true, attributes: true });
  deshacer.push(() => observador.disconnect());
  return observador;
}

/** Simula document.readyState (jsdom ya está en 'complete' cuando corren las pruebas). */
export function simularEstadoDeCarga(estado) {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => estado });
  deshacer.push(() => delete document.readyState);
}

/**
 * Simula la API de View Transitions (jsdom no la tiene). Cada llamada a
 * document.startViewTransition(actualizar) deja en la lista una transición que la prueba
 * controla como lo haría el navegador: llamar a `actualizar()`, resolver o rechazar
 * `ready` (listo / fallaListo) y `finished` (fin / fallaFin).
 */
export function simularTransiciones() {
  const transiciones = [];
  document.startViewTransition = vi.fn((actualizar) => {
    const transicion = { actualizar };
    transicion.ready = new Promise((ok, mal) => {
      transicion.listo = ok;
      transicion.fallaListo = mal;
    });
    transicion.finished = new Promise((ok, mal) => {
      transicion.fin = ok;
      transicion.fallaFin = mal;
    });
    transiciones.push(transicion);
    return transicion;
  });
  return transiciones;
}

/** Deja correr las promesas pendientes (los .then de ready y finished). */
export async function vaciarPromesas() {
  for (let vuelta = 0; vuelta < 5; vuelta += 1) {
    await Promise.resolve();
  }
}

const BANDERAS_DE_VALIDEZ = [
  'badInput', 'valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort',
  'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'customError',
];

/**
 * Hace que `campo.validity` diga lo que diría el navegador en casos que jsdom no calcula
 * (dato ilegible, longitud tras teclear, paso por defecto…). El resto del campo es real.
 */
export function simularValidez(campo, banderas) {
  const estado = Object.fromEntries(BANDERAS_DE_VALIDEZ.map((bandera) => [bandera, Boolean(banderas[bandera])]));
  estado.valid = banderas.valid ?? !BANDERAS_DE_VALIDEZ.some((bandera) => estado[bandera]);
  Object.defineProperty(campo, 'validity', { configurable: true, get: () => estado });
  return estado;
}
