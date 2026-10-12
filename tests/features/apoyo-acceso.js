/* Apoyo de las pruebas de la página Acceso (assets/js/features/acceso.js).
 *
 * - montarPagina(): el <body> real de pages/acceso/index.html, para que las pruebas usen las
 *   mismas clases que el sitio (si el HTML y el JS se separan, las pruebas lo notan).
 * - auroraSkyFalso(motor): el doble del motor WebGL (aurora-sky.js es un bundle generado y queda
 *   fuera de las pruebas). Cada archivo de pruebas guarda su estado en un vi.hoisted y lo pasa aquí
 *   desde su vi.mock: así el estado no se pierde cuando cargar.js vacía el registro de módulos.
 * - apuntarEscuchas()/retirarEscuchas(): acceso.js pone escuchas en document y window también
 *   después de cargarse (el keydown de la pantalla de carga abierta; resize y vc:langchange cuando
 *   el cielo nace tarde). cargar.js solo apunta las del momento del import: estas se retiran aquí
 *   para que ninguna prueba herede las de otra.
 *
 * La navegación: jsdom solo implementa la que no cambia de documento (un #fragmento) y
 * location.assign no se puede espiar (no es configurable). Por eso en las pruebas el botón del
 * login apunta a DESTINO y la navegación se comprueba en location.hash.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { vi } from 'vitest';

export const ACCESO = 'assets/js/features/acceso.js';
export const ACCESO_BOOT = 'assets/js/features/acceso-boot.js';
/** Lo que dura el nacimiento del cielo en el doble (el mismo valor que el motor real). */
export const SKY_INTRO_MS = 2200;
/** A dónde apunta el botón del login en las pruebas (ver arriba). */
export const DESTINO = '#login-oficial';
export const CONSULTA_MENOS_MOVIMIENTO = '(prefers-reduced-motion: reduce)';

// Con ruta de disco: en jsdom, URL es la del navegador y readFileSync no la acepta.
const HTML_ACCESO = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../pages/acceso/index.html'), 'utf8');

/** document.querySelector, corto. */
export const $ = (selector) => document.querySelector(selector);

/**
 * Pone en el documento el <body> de la página Acceso.
 * @param {object} [opciones]
 * @param {string[]} [opciones.quitar]  selectores de lo que se quita antes de cargar el módulo
 */
export function montarPagina({ quitar = [] } = {}) {
  const pagina = new DOMParser().parseFromString(HTML_ACCESO, 'text/html');
  document.body.className = pagina.body.className;
  document.body.replaceChildren(...Array.from(pagina.body.childNodes, (nodo) => document.importNode(nodo, true)));
  for (const selector of quitar) {
    for (const elemento of document.querySelectorAll(selector)) {
      elemento.remove();
    }
  }
  const boton = $('.acc-btn-aurora');
  if (boton) {
    boton.setAttribute('href', DESTINO);
  }
}

/** Deja correr las promesas pendientes (el cielo nace en un .then). */
export async function microtareas() {
  for (let i = 0; i < 5; i++) {
    await Promise.resolve();
  }
}

/** El módulo LoginSky falso: guarda cada cielo en motor.cielos con sus opciones y espías. */
export function auroraSkyFalso(motor) {
  class LoginSkyFalso {
    constructor(canvas, opciones) {
      this.canvas = canvas;
      this.opciones = opciones;
      // Como el motor real: sin WebGL avisa al instante de que la luz «llegó» y devuelve false.
      this.start = vi.fn(() => {
        if (!motor.webgl && motor.avisaSinWebgl) {
          opciones.onIntroReachCard();
        }
        return motor.webgl;
      });
      this.stop = vi.fn();
      this.boost = vi.fn();
      this.charge = vi.fn();
      this.setZones = vi.fn();
      motor.cielos.push(this);
    }
  }
  return { LoginSky: LoginSkyFalso, SKY_INTRO_MS };
}

/** observeVisible falso: guarda a quién vigila y a quién avisar, para decidirlo en la prueba. */
export function siteSkyFalso(motor) {
  return {
    observeVisible: vi.fn((objetivo, alCambiar) => {
      motor.vigilancia = { objetivo, alCambiar };
      return () => {};
    }),
  };
}

/** Estado inicial del doble del motor (cada archivo lo crea con vi.hoisted). */
export function reiniciarMotor(motor) {
  motor.webgl = true;
  motor.avisaSinWebgl = true;
  motor.cielos.length = 0;
  motor.vigilancia = null;
}

const escuchasSueltas = [];
let anadirEnVentana = null;

/** Desde aquí, toda escucha que se ponga en document o window queda apuntada. */
export function apuntarEscuchas() {
  anadirEnVentana = window.addEventListener;
  const apuntarEn = (objetivo, anadir) => function (tipo, fn, opciones) {
    escuchasSueltas.push([objetivo, tipo, fn, opciones]);
    return anadir.call(objetivo, tipo, fn, opciones);
  };
  window.addEventListener = apuntarEn(window, anadirEnVentana);
  document.addEventListener = apuntarEn(document, EventTarget.prototype.addEventListener);
}

/** Retira las escuchas apuntadas y deja addEventListener como estaba. */
export function retirarEscuchas() {
  window.addEventListener = anadirEnVentana;
  delete document.addEventListener;
  for (const [objetivo, tipo, fn, opciones] of escuchasSueltas.splice(0)) {
    objetivo.removeEventListener(tipo, fn, opciones);
  }
}

/**
 * Pulsa el botón del login con un clic (botón principal y sin teclas, salvo que se diga otra cosa).
 * Devuelve si la página canceló la navegación del navegador. Después se cancela siempre, para que
 * jsdom no intente ir a otro documento.
 */
export function pulsarBoton(opciones = {}) {
  let cancelado = null;
  const alSubir = (evento) => {
    cancelado = evento.defaultPrevented;
    evento.preventDefault();
  };
  document.addEventListener('click', alSubir);
  try {
    $('.acc-btn-aurora').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...opciones }));
  } finally {
    document.removeEventListener('click', alSubir);
  }
  return cancelado;
}

/** Una tecla pulsada donde está el foco. Devuelve el evento (para ver si se canceló). */
export function pulsarTecla(key) {
  const evento = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  (document.activeElement || document.body).dispatchEvent(evento);
  return evento;
}

/** Un animationend (jsdom no tiene AnimationEvent): sale de `objetivo` y sube. */
export function finDeAnimacion(objetivo, animationName) {
  const evento = new Event('animationend', { bubbles: true });
  Object.defineProperty(evento, 'animationName', { value: animationName });
  objetivo.dispatchEvent(evento);
}

/** pagehide / pageshow, con o sin la caché de ida y vuelta (persisted). */
export function transicionDePagina(tipo, persisted) {
  window.dispatchEvent(new PageTransitionEvent(tipo, { persisted }));
}

/** Navegación pedida por la página (ver DESTINO). */
export function navegoAlLogin() {
  return window.location.hash === DESTINO;
}

/** Vuelve la URL a la de partida (para la prueba siguiente o para ver si se navega otra vez). */
export function volverAlInicio() {
  window.history.replaceState(null, '', '/');
}
