/* Página Acceso (assets/js/features/acceso.js), segunda parte: «Abrir login oficial».
 * Despertar al auth-service al acercarse, el clic (qué se deja al navegador), la pantalla de carga
 * (vuelo de la luz, diálogo modal, página inerte, aviso de servidor lento con los segundos reales,
 * navegación) y cómo se cierra (Esc, Atrás con la caché de ida y vuelta). Con el HTML real de
 * pages/acceso/index.html; el motor WebGL y observeVisible simulados (ver apoyo-acceso.js).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarModulo } from '../apoyo/cargar.js';
import {
  $,
  ACCESO,
  apuntarEscuchas,
  finDeAnimacion,
  microtareas,
  montarPagina,
  navegoAlLogin,
  pulsarBoton,
  pulsarTecla,
  reiniciarMotor,
  retirarEscuchas,
  transicionDePagina,
  volverAlInicio,
} from './apoyo-acceso.js';

const motor = vi.hoisted(() => ({ webgl: true, avisaSinWebgl: true, cielos: [], vigilancia: null }));

vi.mock('../../assets/js/features/aurora-sky.js', async () => (await import('./apoyo-acceso.js')).auroraSkyFalso(motor));
vi.mock('../../assets/js/shared/site-sky.js', async () => (await import('./apoyo-acceso.js')).siteSkyFalso(motor));

/** El estado del auth-service: lo único que se pide al acercarse (sin datos ni credenciales). */
const URL_DESPERTAR = 'https://vendingcom-auth-service-529455822408.us-west1.run.app/actuator/health';
/** Si animationend no llega, se navega a los LAUNCH_ENTER_MS (700) + LAUNCH_ENTER_SLACK_MS (150). */
const NAVEGAR_SIN_AVISO_MS = 850;
/** Desde aquí se avisa de que el servidor tarda (LAUNCH_SLOW_MS). */
const SERVIDOR_LENTO_MS = 4000;
/** Lo que dura la celebración de la tarjeta (.is-cheer, CHEER_MS). */
const CELEBRACION_MS = 1600;
const FOTOGRAMA_MS = 16;
/** Teclas que desplazarían la página de detrás. */
const TECLAS_DE_DESPLAZAMIENTO = [' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

const preferencia = { matches: false };

const boton = () => $('.acc-btn-aurora');
const capa = () => $('.acc-launch');
const dialogo = () => $('.acc-launch-card');
const tarjetaLogin = () => $('.acc-card--login');
const lento = () => $('.acc-launch-slow');
const reloj = () => $('.acc-launch-clock');
const segundos = () => $('.acc-launch-secs');
const abierta = () => capa().classList.contains('is-open') && !capa().hidden;
/** Preparada: maquetada pero invisible (.is-primed:not(.is-open) es visibility: hidden en access.css). */
const preparada = () => !capa().hidden && capa().classList.contains('is-primed') && !capa().classList.contains('is-open');

async function cargarAcceso() {
  await cargarModulo(ACCESO);
  await microtareas();
  return motor.cielos.at(-1) ?? null;
}

/** Cada intención de abrir el login (puntero encima, foco, pulsación). */
function acercarse(tipo = 'pointerenter') {
  boton().dispatchEvent(new Event(tipo));
}

/** Errores que se escapan de las escuchas (jsdom los informa en window, no los lanza). */
function apuntarErrores() {
  const errores = [];
  window.addEventListener('error', (evento) => errores.push(evento.error));
  return errores;
}

/** La luz del botón con Element.animate simulado (jsdom no lo tiene): devuelve las animaciones. */
function simularVueloDeLaLuz() {
  const luz = $('.acc-launch-morph');
  const [rectangulo, disco] = Array.from(luz.children);
  const animaciones = [];
  for (const elemento of [luz, rectangulo, disco]) {
    elemento.animate = vi.fn(() => {
      const animacion = { cancel: vi.fn(), onfinish: null };
      animaciones.push(animacion);
      return animacion;
    });
  }
  return { luz, rectangulo, disco, animaciones };
}

beforeEach(() => {
  vi.useFakeTimers();
  reiniciarMotor(motor);
  preferencia.matches = false;
  vi.stubGlobal('matchMedia', vi.fn(() => preferencia));
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve()));
  // El cielo mide el texto al nacer y jsdom no tiene Range#getClientRects: sin cajas.
  Range.prototype.getClientRects = () => [];
  volverAlInicio();
  apuntarEscuchas();
});

afterEach(() => {
  retirarEscuchas();
  delete Range.prototype.getClientRects;
  volverAlInicio();
});

describe('acceso.js — despertar al servidor y preparar la pantalla de carga', () => {
  it('al acercarse al botón despierta al auth-service una sola vez, con un GET sin datos ni credenciales', async () => {
    montarPagina();
    await cargarAcceso();
    expect(fetch).not.toHaveBeenCalled();

    acercarse('pointerenter');
    acercarse('focus');
    acercarse('pointerdown');
    pulsarBoton();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(URL_DESPERTAR, {
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    });
  });

  it.each(['focus', 'pointerdown', 'click'])('también despierta al servidor con «%s» como primera intención', async (tipo) => {
    montarPagina();
    await cargarAcceso();

    acercarse(tipo);

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('si el pedido falla (sin red), el fallo se atrapa y no queda ningún rechazo suelto', async () => {
    const fallo = Promise.reject(new TypeError('Failed to fetch'));
    const atrapar = vi.spyOn(fallo, 'catch');
    vi.stubGlobal('fetch', vi.fn(() => fallo));
    montarPagina();
    await cargarAcceso();

    acercarse();
    await microtareas();

    expect(atrapar).toHaveBeenCalledWith(expect.any(Function));
  });

  it('si fetch lanza al llamarlo (opciones no soportadas), no se escapa ningún error y la capa se prepara igual', async () => {
    vi.stubGlobal('fetch', vi.fn(() => {
      throw new TypeError('keepalive no soportado');
    }));
    montarPagina();
    await cargarAcceso();
    const errores = apuntarErrores();

    acercarse();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(errores).toEqual([]);
    expect(capa().classList.contains('is-primed')).toBe(true);
  });

  it('sin fetch en el navegador no intenta despertar a nadie y no falla', async () => {
    vi.stubGlobal('fetch', undefined);
    montarPagina();
    await cargarAcceso();
    const errores = apuntarErrores();

    acercarse();

    expect(errores).toEqual([]);
    expect(capa().classList.contains('is-primed')).toBe(true);
  });

  it('al acercarse prepara la capa (maquetada sin pintar: is-primed y sin hidden), cada vez que vuelve a estar oculta', async () => {
    montarPagina();
    await cargarAcceso();
    expect(capa().hidden).toBe(true);

    acercarse();
    expect(capa().hidden).toBe(false);
    expect(capa().classList.contains('is-primed')).toBe(true);
    expect(capa().classList.contains('is-open')).toBe(false);

    // Se abre y se cierra al irse con Atrás (sin devolver el foco): queda oculta y sin preparar;
    // al acercarse otra vez, se prepara de nuevo.
    pulsarBoton();
    transicionDePagina('pagehide', true);
    expect(capa().hidden).toBe(true);
    expect(capa().classList.contains('is-primed')).toBe(false);

    acercarse('pointerenter');
    expect(preparada()).toBe(true);
  });

  it('Esc devuelve el foco al botón y, como el foco también es una intención, la capa queda preparada (invisible), no abierta', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();

    pulsarTecla('Escape');

    expect(document.activeElement).toBe(boton());
    expect(preparada()).toBe(true);
  });

  it('con la capa ya preparada o abierta, acercarse no la toca', async () => {
    montarPagina();
    await cargarAcceso();
    acercarse();
    capa().classList.remove('is-primed');

    // Ya visible (preparada): no vuelve a marcarla.
    acercarse();
    expect(capa().classList.contains('is-primed')).toBe(false);

    // Abierta y oculta a mano (caso límite): mientras está abierta, preparar no hace nada.
    pulsarBoton();
    capa().hidden = true;
    capa().classList.remove('is-primed');
    acercarse();
    expect(capa().hidden).toBe(true);
    expect(capa().classList.contains('is-primed')).toBe(false);
  });
});

describe('acceso.js — clic en «Abrir login oficial»', () => {
  it('clic normal: la página toma la navegación, la tarjeta celebra y sale la pantalla de carga con el foco dentro', async () => {
    montarPagina();
    const sky = await cargarAcceso();

    expect(pulsarBoton()).toBe(true);

    expect(abierta()).toBe(true);
    expect(document.activeElement).toBe(dialogo());
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(true);
    expect(sky.boost).toHaveBeenCalledTimes(1);
    expect(sky.charge).toHaveBeenCalledWith(true);
    // Todavía no navega: espera a que la tarjeta termine de entrar.
    expect(navegoAlLogin()).toBe(false);

    vi.advanceTimersByTime(CELEBRACION_MS - 1);
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(true);
    vi.advanceTimersByTime(1);
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(false);
  });

  it.each([
    ['Ctrl + clic', { ctrlKey: true }],
    ['Cmd + clic', { metaKey: true }],
    ['Mayús + clic', { shiftKey: true }],
    ['Alt + clic', { altKey: true }],
    ['el botón del medio', { button: 1 }],
  ])('%s lo maneja el navegador (otra pestaña o ventana): no se cancela ni se abre la capa', async (_caso, opciones) => {
    montarPagina();
    const sky = await cargarAcceso();

    expect(pulsarBoton(opciones)).toBe(false);

    expect(capa().classList.contains('is-open')).toBe(false);
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(false);
    expect(sky.boost).not.toHaveBeenCalled();
  });

  it('si otro manejador ya canceló el clic, no hace nada', async () => {
    montarPagina();
    await cargarAcceso();
    const cancelarAntes = (evento) => evento.preventDefault();
    document.addEventListener('click', cancelarAntes, true);

    pulsarBoton();

    expect(capa().classList.contains('is-open')).toBe(false);
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(false);
  });

  it('un segundo clic con la capa abierta no la reinicia (pero sigue sin dejar navegar al navegador)', async () => {
    montarPagina();
    const sky = await cargarAcceso();

    pulsarBoton();
    vi.advanceTimersByTime(300);
    expect(pulsarBoton()).toBe(true);

    expect(sky.boost).toHaveBeenCalledTimes(1);
    // La navegación sigue en su hora (850 ms desde el primer clic), no se reprograma.
    vi.advanceTimersByTime(NAVEGAR_SIN_AVISO_MS - 300);
    expect(navegoAlLogin()).toBe(true);
  });

  it('la primera celebración no fuerza la maquetación; si la anterior sigue puesta (volvió con Atrás), la reinicia', async () => {
    montarPagina();
    await cargarAcceso();
    const tarjeta = tarjetaLogin();
    const celebrandoAlMedir = [];
    Object.defineProperty(tarjeta, 'offsetWidth', {
      configurable: true,
      get: () => {
        celebrandoAlMedir.push(tarjeta.classList.contains('is-cheer'));
        return 0;
      },
    });

    pulsarBoton();
    expect(celebrandoAlMedir).toEqual([]);
    expect(tarjeta.classList.contains('is-cheer')).toBe(true);

    // Se cierra a media celebración y se vuelve a pulsar: se quita, se mide (reinicio) y se pone.
    pulsarTecla('Escape');
    pulsarBoton();
    expect(celebrandoAlMedir).toEqual([false]);
    expect(tarjeta.classList.contains('is-cheer')).toBe(true);
  });

  it('al volver a celebrar, la cuenta de la celebración empieza de nuevo', async () => {
    montarPagina();
    await cargarAcceso();

    pulsarBoton();
    vi.advanceTimersByTime(500);
    pulsarTecla('Escape');
    vi.advanceTimersByTime(500);
    pulsarBoton();

    // La primera habría terminado a los 1600 ms: sigue, porque la segunda empezó a los 1000.
    vi.advanceTimersByTime(CELEBRACION_MS - 1000);
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(true);
    vi.advanceTimersByTime(1000 - 1);
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(true);
    vi.advanceTimersByTime(1);
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(false);
  });

  it('con menos movimiento no hay celebración en la tarjeta', async () => {
    preferencia.matches = true;
    montarPagina();
    await cargarAcceso();

    expect(pulsarBoton()).toBe(true);

    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(false);
    expect(abierta()).toBe(true);
  });

  it('un botón fuera de una tarjeta abre la capa sin celebración (y sin fallar)', async () => {
    montarPagina();
    $('.acc-stage').append(boton());
    await cargarAcceso();
    const errores = apuntarErrores();

    expect(pulsarBoton()).toBe(true);

    expect(errores).toEqual([]);
    expect(abierta()).toBe(true);
    expect(document.querySelectorAll('.is-cheer')).toHaveLength(0);
  });

  it.each([
    ['la pantalla de carga', '.acc-launch'],
    ['su tarjeta', '.acc-launch-card'],
    ['el pulso', '.acc-pulse'],
  ])('sin %s en el HTML el enlace navega solo (el navegador), aunque sí despierta al servidor', async (_caso, selector) => {
    montarPagina({ quitar: [selector] });
    await cargarAcceso();

    expect(pulsarBoton()).toBe(false);

    expect(fetch).toHaveBeenCalledTimes(1);
    if (capa()) {
      expect(capa().hidden).toBe(true);
      expect(capa().classList.contains('is-primed')).toBe(false);
    }
    expect(tarjetaLogin().classList.contains('is-cheer')).toBe(false);
  });

  it('sin el botón del login no se conecta nada (ni siquiera la capa)', async () => {
    montarPagina({ quitar: ['.acc-btn-aurora'] });
    const errores = apuntarErrores();

    await cargarAcceso();

    expect(errores).toEqual([]);
    const rueda = new Event('wheel', { cancelable: true });
    capa().dispatchEvent(rueda);
    expect(rueda.defaultPrevented).toBe(false);
  });
});

describe('acceso.js — la pantalla de carga', () => {
  it('navega al login cuando la tarjeta termina de entrar (animationend «acc-launch-in» del diálogo), una sola vez', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();

    // Otras animaciones, o la de un hijo que sube hasta el diálogo, no cuentan.
    finDeAnimacion(dialogo(), 'acc-launch-fade');
    finDeAnimacion($('.acc-launch-title'), 'acc-launch-in');
    expect(navegoAlLogin()).toBe(false);

    finDeAnimacion(dialogo(), 'acc-launch-in');
    expect(navegoAlLogin()).toBe(true);

    // Ni otro animationend ni el respaldo de los 850 ms vuelven a navegar.
    volverAlInicio();
    finDeAnimacion(dialogo(), 'acc-launch-in');
    vi.advanceTimersByTime(NAVEGAR_SIN_AVISO_MS);
    expect(navegoAlLogin()).toBe(false);
  });

  it('si animationend no llega (pestaña sin fotogramas), navega igual a los 850 ms', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();

    vi.advanceTimersByTime(NAVEGAR_SIN_AVISO_MS - 1);
    expect(navegoAlLogin()).toBe(false);

    vi.advanceTimersByTime(1);
    expect(navegoAlLogin()).toBe(true);
  });

  it('con menos movimiento navega en el acto, sin vuelo de la luz y con la capa quieta', async () => {
    preferencia.matches = true;
    montarPagina();
    const { luz } = simularVueloDeLaLuz();
    vi.spyOn(boton(), 'getBoundingClientRect').mockReturnValue({ left: 100, top: 500, width: 200, height: 50 });
    vi.spyOn($('.acc-pulse'), 'getBoundingClientRect').mockReturnValue({ left: 300, top: 200, width: 100, height: 100 });
    await cargarAcceso();

    pulsarBoton();

    expect(navegoAlLogin()).toBe(true);
    expect(abierta()).toBe(true);
    expect(luz.animate).not.toHaveBeenCalled();
    // No hay espera de la entrada: animationend ya no navega otra vez.
    volverAlInicio();
    finDeAnimacion(dialogo(), 'acc-launch-in');
    expect(navegoAlLogin()).toBe(false);
  });

  it('la luz vuela desde la caja del botón hasta el arco exterior del pulso (rectángulo → disco)', async () => {
    montarPagina();
    const { luz, rectangulo, disco, animaciones } = simularVueloDeLaLuz();
    vi.spyOn(boton(), 'getBoundingClientRect').mockReturnValue({ left: 100, top: 500, width: 200, height: 50 });
    vi.spyOn($('.acc-pulse'), 'getBoundingClientRect').mockReturnValue({ left: 300, top: 200, width: 100, height: 100 });
    await cargarAcceso();

    pulsarBoton();

    expect(luz.style.left).toBe('100px');
    expect(luz.style.top).toBe('500px');
    expect(luz.style.width).toBe('200px');
    expect(luz.style.height).toBe('50px');
    const tiempo = { duration: 520, easing: 'cubic-bezier(0.55, 0, 0.2, 1)', fill: 'both' };
    // Disco de 80 px (el 80 % del pulso), centrado: x = 300 + 10 − 100; y = 200 + 10 − 500.
    expect(luz.animate).toHaveBeenCalledWith([
      { transform: 'none' },
      { transform: 'translate(210px, -290px) scale(0.4, 1.6)' },
    ], tiempo);
    expect(rectangulo.animate).toHaveBeenCalledWith(
      [{ opacity: 1 }, { opacity: 0.85, offset: 0.3 }, { opacity: 0, offset: 0.75 }, { opacity: 0 }],
      tiempo,
    );
    expect(disco.animate).toHaveBeenCalledWith(
      [{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0.9, offset: 0.8 }, { opacity: 0 }],
      tiempo,
    );

    // Al llegar se suelta: las tres animaciones se cancelan (la luz ya se fundió en el pulso).
    animaciones[0].onfinish();
    for (const animacion of animaciones) {
      expect(animacion.cancel).toHaveBeenCalledTimes(1);
    }
  });

  it.each([
    ['sin ancho', { left: 100, top: 500, width: 0, height: 50 }],
    ['sin alto', { left: 100, top: 500, width: 200, height: 0 }],
  ])('si el botón no tiene caja (%s) no hay vuelo, pero la capa se abre', async (_caso, caja) => {
    montarPagina();
    const { luz } = simularVueloDeLaLuz();
    vi.spyOn(boton(), 'getBoundingClientRect').mockReturnValue(caja);
    await cargarAcceso();

    pulsarBoton();

    expect(luz.animate).not.toHaveBeenCalled();
    expect(abierta()).toBe(true);
  });

  it('sin la luz en el HTML, o sin Element.animate, la capa se abre sin vuelo y sin errores', async () => {
    montarPagina({ quitar: ['.acc-launch-morph'] });
    vi.spyOn(boton(), 'getBoundingClientRect').mockReturnValue({ left: 100, top: 500, width: 200, height: 50 });
    await cargarAcceso();
    const errores = apuntarErrores();

    pulsarBoton();

    expect(errores).toEqual([]);
    expect(abierta()).toBe(true);
    expect(typeof Element.prototype.animate).toBe('undefined');
  });

  it('el resto de la página queda inerte en el fotograma siguiente (salvo la capa) y vuelve al cerrar; lo que ya era inerte, sigue', async () => {
    montarPagina();
    await cargarAcceso();
    const pie = $('.site-footer');
    pie.inert = true;
    const resto = [$('.skip-link'), $('.site-header'), $('main.acc-stage')];

    pulsarBoton();
    expect(resto.map((elemento) => elemento.inert === true)).toEqual([false, false, false]);

    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(resto.map((elemento) => elemento.inert)).toEqual([true, true, true]);
    expect(capa().inert).not.toBe(true);

    pulsarTecla('Escape');
    expect(resto.map((elemento) => elemento.inert)).toEqual([false, false, false]);
    expect(pie.inert).toBe(true);
  });

  it('si se cierra antes del fotograma siguiente, nada queda inerte', async () => {
    montarPagina();
    await cargarAcceso();

    pulsarBoton();
    pulsarTecla('Escape');
    vi.advanceTimersByTime(FOTOGRAMA_MS);

    expect(Array.from(document.body.children).filter((elemento) => elemento.inert === true)).toEqual([]);
  });

  it('a los 4 s sin respuesta avisa que conecta con el servidor y cuenta los segundos reales', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();

    vi.advanceTimersByTime(SERVIDOR_LENTO_MS - 1);
    expect(lento().hidden).toBe(true);
    expect(reloj().hidden).toBe(true);
    expect(capa().classList.contains('is-slow')).toBe(false);
    expect(segundos().textContent).toBe('');

    vi.advanceTimersByTime(1);
    expect(lento().hidden).toBe(false);
    expect(reloj().hidden).toBe(false);
    expect(capa().classList.contains('is-slow')).toBe(true);
    expect(segundos().textContent).toBe('4 s');

    vi.advanceTimersByTime(1000);
    expect(segundos().textContent).toBe('5 s');

    // La pestaña se congela 1.5 s (el reloj del sistema avanza sin que corran los temporizadores):
    // el siguiente aviso muestra los segundos de verdad y se vuelve a alinear con el segundo.
    vi.setSystemTime(Date.now() + 1500);
    vi.advanceTimersByTime(1000);
    expect(segundos().textContent).toBe('7 s');
    vi.advanceTimersByTime(499);
    expect(segundos().textContent).toBe('7 s');
    vi.advanceTimersByTime(1);
    expect(segundos().textContent).toBe('8 s');
  });

  it('los segundos usan la plantilla traducida de data-template (y «{s} s» si no hay)', async () => {
    montarPagina();
    segundos().setAttribute('data-template', '{s} sec');
    await cargarAcceso();
    pulsarBoton();

    vi.advanceTimersByTime(SERVIDOR_LENTO_MS);
    expect(segundos().textContent).toBe('4 sec');

    segundos().removeAttribute('data-template');
    vi.advanceTimersByTime(1000);
    expect(segundos().textContent).toBe('5 s');
  });

  it('sin el aviso ni el reloj en el HTML, a los 4 s solo marca la capa como lenta', async () => {
    montarPagina({ quitar: ['.acc-launch-slow', '.acc-launch-clock'] });
    await cargarAcceso();
    const errores = apuntarErrores();
    pulsarBoton();

    vi.advanceTimersByTime(SERVIDOR_LENTO_MS + 2000);

    expect(errores).toEqual([]);
    expect(capa().classList.contains('is-slow')).toBe(true);
    // Y al cerrar tampoco falla.
    pulsarTecla('Escape');
    expect(errores).toEqual([]);
    expect(capa().classList.contains('is-open')).toBe(false);
    expect(capa().classList.contains('is-slow')).toBe(false);
  });

  it('mientras está abierta, la rueda y el dedo no desplazan la página de detrás', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();

    for (const tipo of ['wheel', 'touchmove']) {
      const evento = new Event(tipo, { bubbles: true, cancelable: true });
      $('.acc-launch-title').dispatchEvent(evento);
      expect(evento.defaultPrevented).toBe(true);
    }
  });

  it.each(TECLAS_DE_DESPLAZAMIENTO)('mientras está abierta, la tecla «%s» no desplaza la página', async (tecla) => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();

    expect(pulsarTecla(tecla).defaultPrevented).toBe(true);
    expect(abierta()).toBe(true);
  });

  it('las demás teclas pasan, y cerrada no se bloquea ninguna', async () => {
    montarPagina();
    await cargarAcceso();
    expect(pulsarTecla(' ').defaultPrevented).toBe(false);

    pulsarBoton();
    expect(pulsarTecla('Tab').defaultPrevented).toBe(false);
    expect(pulsarTecla('a').defaultPrevented).toBe(false);

    pulsarTecla('Escape');
    expect(pulsarTecla(' ').defaultPrevented).toBe(false);
    expect(pulsarTecla('Escape').defaultPrevented).toBe(false);
  });
});

describe('acceso.js — cerrar la pantalla de carga', () => {
  it('si se pulsa antes de que nazca el cielo (idioma pendiente), abre y cierra la pantalla de carga sin tocar el cielo', async () => {
    montarPagina();
    document.documentElement.classList.add('i18n-pending');
    await cargarAcceso();
    expect(motor.cielos).toHaveLength(0);
    const errores = apuntarErrores();

    expect(pulsarBoton()).toBe(true);
    expect(abierta()).toBe(true);
    pulsarTecla('Escape');

    expect(errores).toEqual([]);
    expect(capa().classList.contains('is-open')).toBe(false);
    expect(document.activeElement).toBe(boton());

    // Cuando por fin nace, el cielo no hereda ninguna celebración ni carga.
    document.documentElement.classList.remove('i18n-pending');
    await microtareas();
    const sky = motor.cielos.at(-1);
    expect(sky.boost).not.toHaveBeenCalled();
    expect(sky.charge).not.toHaveBeenCalled();
  });

  it('Esc antes de navegar: cierra todo, devuelve el foco al botón, apaga la carga del cielo y ya no navega', async () => {
    montarPagina();
    const sky = await cargarAcceso();
    const { animaciones } = simularVueloDeLaLuz();
    vi.spyOn(boton(), 'getBoundingClientRect').mockReturnValue({ left: 100, top: 500, width: 200, height: 50 });
    const parar = vi.spyOn(window, 'stop').mockImplementation(() => {});
    pulsarBoton();
    vi.advanceTimersByTime(200);

    const esc = pulsarTecla('Escape');

    expect(esc.defaultPrevented).toBe(true);
    expect(capa().classList.contains('is-open')).toBe(false);
    expect(capa().classList.contains('is-slow')).toBe(false);
    expect(document.activeElement).toBe(boton());
    expect(preparada()).toBe(true);
    expect(sky.charge).toHaveBeenLastCalledWith(false);
    expect(parar).not.toHaveBeenCalled();
    for (const animacion of animaciones) {
      expect(animacion.cancel).toHaveBeenCalledTimes(1);
    }

    // Ni el respaldo de la entrada, ni el animationend, ni el aviso de lento llegan ya.
    finDeAnimacion(dialogo(), 'acc-launch-in');
    vi.advanceTimersByTime(SERVIDOR_LENTO_MS * 2);
    expect(navegoAlLogin()).toBe(false);
    expect(lento().hidden).toBe(true);
    expect(capa().classList.contains('is-slow')).toBe(false);
  });

  it('Esc con el login ya pedido detiene la navegación (window.stop) y limpia el aviso y los segundos', async () => {
    montarPagina();
    await cargarAcceso();
    const parar = vi.spyOn(window, 'stop').mockImplementation(() => {});
    pulsarBoton();
    vi.advanceTimersByTime(SERVIDOR_LENTO_MS + 1000);
    expect(navegoAlLogin()).toBe(true);
    expect(segundos().textContent).toBe('5 s');

    pulsarTecla('Escape');

    expect(parar).toHaveBeenCalledTimes(1);
    expect(lento().hidden).toBe(true);
    expect(reloj().hidden).toBe(true);
    expect(segundos().textContent).toBe('');
    expect(capa().classList.contains('is-open')).toBe(false);
    expect(capa().classList.contains('is-slow')).toBe(false);
    // El reloj se detuvo.
    vi.advanceTimersByTime(3000);
    expect(segundos().textContent).toBe('');
  });

  it('si window.stop no existe o lanza, Esc cierra igual', async () => {
    montarPagina();
    await cargarAcceso();
    vi.spyOn(window, 'stop').mockImplementation(() => {
      throw new TypeError('window.stop no soportado');
    });
    const errores = apuntarErrores();
    pulsarBoton();
    vi.advanceTimersByTime(NAVEGAR_SIN_AVISO_MS);

    pulsarTecla('Escape');

    expect(errores).toEqual([]);
    expect(capa().classList.contains('is-open')).toBe(false);
    expect(document.activeElement).toBe(boton());
  });

  it('cerrada, se puede volver a abrir y vuelve a navegar', async () => {
    montarPagina();
    const sky = await cargarAcceso();
    pulsarBoton();
    pulsarTecla('Escape');

    pulsarBoton();
    expect(abierta()).toBe(true);
    expect(sky.boost).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(NAVEGAR_SIN_AVISO_MS);
    expect(navegoAlLogin()).toBe(true);
  });

  it('Atrás con la caché de ida y vuelta: al salir se cierra sin mover el foco y, al volver, el foco va al botón', async () => {
    montarPagina();
    const sky = await cargarAcceso();
    pulsarBoton();
    vi.advanceTimersByTime(NAVEGAR_SIN_AVISO_MS + FOTOGRAMA_MS);

    transicionDePagina('pagehide', true);
    expect(capa().hidden).toBe(true);
    expect(capa().classList.contains('is-open')).toBe(false);
    expect(document.activeElement).not.toBe(boton());
    expect(sky.charge).toHaveBeenLastCalledWith(false);
    expect($('main.acc-stage').inert).toBe(false);

    transicionDePagina('pageshow', true);
    expect(document.activeElement).toBe(boton());

    // Ya devuelto: otra vuelta sin capa abierta no lo vuelve a enfocar.
    boton().blur();
    transicionDePagina('pageshow', true);
    expect(document.activeElement).not.toBe(boton());
  });

  it('una salida normal (pagehide sin caché) no cierra la capa: el login está llegando', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();

    transicionDePagina('pagehide', false);

    expect(abierta()).toBe(true);
  });

  it('un pageshow sin caché (carga normal) no toca nada; el foco se devuelve en el primero que viene de la caché', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();
    transicionDePagina('pagehide', true);

    transicionDePagina('pageshow', false);
    expect(document.activeElement).not.toBe(boton());

    transicionDePagina('pageshow', true);
    expect(document.activeElement).toBe(boton());
  });

  it('si vuelve de la caché con la capa aún abierta (sin pagehide antes), la cierra y enfoca el botón', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();

    transicionDePagina('pageshow', true);

    expect(capa().classList.contains('is-open')).toBe(false);
    expect(document.activeElement).toBe(boton());
  });

  it('pagehide y pageshow con la capa cerrada no hacen nada', async () => {
    montarPagina();
    await cargarAcceso();

    transicionDePagina('pagehide', true);
    transicionDePagina('pageshow', true);

    expect(capa().hidden).toBe(true);
    expect(document.activeElement).not.toBe(boton());
  });
});
