/* Página Acceso (assets/js/features/acceso.js), tercera parte: lo que no debe quedarse colgado.
 * Las otras dos partes (acceso-cielo y acceso-carga) prueban lo que se ve; estas, lo que se recoge:
 * sin WebGL no se queda midiendo nada, la espera del idioma se suelta una sola vez, el fotograma
 * que vuelve inerte la página se cancela al cerrar, el cielo se descarga aunque haya salido de la
 * vista, los segundos no salen negativos si el reloj del equipo retrocede, el foco no desplaza la
 * página y un fotograma que llega después de cerrar no vuelve inerte la página (aunque el navegador
 * no lo haya cancelado). Cada prueba nació de una mutación que el resto de la suite dejaba pasar.
 * Con el HTML real de pages/acceso/index.html; el motor WebGL y observeVisible simulados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarModulo } from '../apoyo/cargar.js';
import {
  $,
  ACCESO,
  apuntarEscuchas,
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

/** Un fotograma de requestAnimationFrame con los relojes falsos. */
const FOTOGRAMA_MS = 16;
/** Como mucho se espera esto al idioma antes de que nazca el cielo (LANG_WAIT_MS). */
const ESPERA_IDIOMA_MS = 800;
/** El remedido de las zonas al terminar las entradas animadas. */
const REMEDIDO_MS = 1000;
/** Desde aquí se avisa de que el servidor tarda y se cuentan los segundos (LAUNCH_SLOW_MS). */
const SERVIDOR_LENTO_MS = 4000;

const preferencia = { matches: false };

const raiz = () => document.documentElement;
const capa = () => $('.acc-launch');
const boton = () => $('.acc-btn-aurora');
const dialogo = () => $('.acc-launch-card');
const segundos = () => $('.acc-launch-secs');
const abierta = () => capa().classList.contains('is-open') && !capa().hidden;
/** Lo que hay en el <body> fuera de la pantalla de carga (enlace de salto, cabecera, main y pie). */
const restoDeLaPagina = () => Array.from(document.body.children).filter((elemento) => elemento !== capa());
const inertes = () => Array.from(document.body.children).filter((elemento) => elemento.inert === true);

async function cargarAcceso() {
  await cargarModulo(ACCESO);
  await microtareas();
  return motor.cielos.at(-1) ?? null;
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
  delete document.fonts;
  volverAlInicio();
});

describe('acceso.js — sin WebGL no queda nada midiendo', () => {
  it('ni ResizeObserver, ni resize, ni cambio de idioma, ni fuentes, ni el remedido al segundo piden medir', async () => {
    const observadores = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor() {
        observadores.push(this);
      }

      observe() {}
    });
    document.fonts = { ready: Promise.resolve() };
    motor.webgl = false;
    montarPagina();
    const fotogramas = vi.spyOn(window, 'requestAnimationFrame');

    const sky = await cargarAcceso();
    document.dispatchEvent(new Event('vc:langchange'));
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(REMEDIDO_MS + FOTOGRAMA_MS);

    expect(raiz().getAttribute('data-acc-sky')).toBe('off');
    expect(observadores).toEqual([]);
    expect(fotogramas).not.toHaveBeenCalled();
    expect(sky.setZones).not.toHaveBeenCalled();
    expect(motor.vigilancia).toBeNull();
  });
});

describe('acceso.js — la espera del idioma se suelta una sola vez', () => {
  it('si el idioma llega a tiempo, deja de observar <html> y el respaldo de 800 ms ya no vuelve a soltarla', async () => {
    const desconectar = vi.spyOn(MutationObserver.prototype, 'disconnect');
    montarPagina();
    raiz().classList.add('i18n-pending');
    await cargarAcceso();
    expect(motor.cielos).toHaveLength(0);

    raiz().classList.remove('i18n-pending');
    await microtareas();
    expect(motor.cielos).toHaveLength(1);
    expect(desconectar).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(ESPERA_IDIOMA_MS);
    expect(desconectar).toHaveBeenCalledTimes(1);
    expect(motor.cielos).toHaveLength(1);
  });

  it('si la suelta el respaldo de 800 ms, ya no observa <html>: el idioma que llega tarde no hace nada', async () => {
    const desconectar = vi.spyOn(MutationObserver.prototype, 'disconnect');
    montarPagina();
    raiz().classList.add('i18n-pending');
    await cargarAcceso();

    await vi.advanceTimersByTimeAsync(ESPERA_IDIOMA_MS);
    await microtareas();
    expect(motor.cielos).toHaveLength(1);
    expect(desconectar).toHaveBeenCalledTimes(1);

    raiz().classList.remove('i18n-pending');
    await microtareas();
    expect(desconectar).toHaveBeenCalledTimes(1);
    expect(motor.cielos).toHaveLength(1);
  });
});

describe('acceso.js — la pantalla de carga no deja restos', () => {
  it('cerrar y volver a abrir antes del fotograma siguiente: la página queda inerte una vez y, al cerrar, vuelve entera', async () => {
    montarPagina();
    await cargarAcceso();

    pulsarBoton();
    pulsarTecla('Escape');
    pulsarBoton();
    expect(abierta()).toBe(true);

    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(restoDeLaPagina().length).toBeGreaterThan(0);
    expect(restoDeLaPagina().every((elemento) => elemento.inert === true)).toBe(true);
    expect(capa().inert).not.toBe(true);

    pulsarTecla('Escape');
    expect(inertes()).toEqual([]);
  });

  it('si el cielo salió de la vista con la capa abierta, al cerrar se descarga igual (no vuelve cargado)', async () => {
    montarPagina();
    const sky = await cargarAcceso();
    pulsarBoton();
    expect(sky.charge).toHaveBeenLastCalledWith(true);

    motor.vigilancia.alCambiar(false);
    pulsarTecla('Escape');
    expect(sky.charge).toHaveBeenLastCalledWith(false);

    motor.vigilancia.alCambiar(true);
    expect(sky.start).toHaveBeenCalledTimes(2);
    expect(sky.charge).toHaveBeenLastCalledWith(false);
  });

  it('si el reloj del equipo retrocede mientras espera, los segundos no salen negativos', async () => {
    montarPagina();
    await cargarAcceso();
    pulsarBoton();
    vi.advanceTimersByTime(SERVIDOR_LENTO_MS);
    expect(segundos().textContent).toBe('4 s');

    // El reloj del sistema se corrige 10 s hacia atrás (p. ej. al sincronizar la hora).
    vi.setSystemTime(Date.now() - 10_000);
    vi.advanceTimersByTime(1000);
    expect(segundos().textContent).toBe('0 s');

    vi.advanceTimersByTime(1000);
    expect(segundos().textContent).toBe('0 s');
  });

  it('el foco entra en el diálogo y vuelve al botón sin desplazar la página (preventScroll)', async () => {
    montarPagina();
    await cargarAcceso();
    const enfocar = vi.spyOn(HTMLElement.prototype, 'focus');

    pulsarBoton();
    expect(document.activeElement).toBe(dialogo());
    expect(enfocar.mock.contexts.at(-1)).toBe(dialogo());
    expect(enfocar).toHaveBeenLastCalledWith({ preventScroll: true });

    pulsarTecla('Escape');
    expect(document.activeElement).toBe(boton());
    expect(enfocar.mock.contexts.at(-1)).toBe(boton());
    expect(enfocar).toHaveBeenLastCalledWith({ preventScroll: true });
  });
});

/*
 * Al cerrar, el fotograma que volvería inerte la página se cancela. Si aun así llega (un navegador o
 * un polyfill de requestAnimationFrame que no cancela), la capa ya cerrada no debe tocar la página:
 * de eso se encarga la comprobación de `active` dentro del fotograma. Aquí cancelAnimationFrame se
 * vuelve un no-op para que ese fotograma llegue de verdad con los relojes falsos.
 */
describe('acceso.js — un fotograma que llega después de cerrar no vuelve inerte la página', () => {
  /** Lo que pide open() y lo que close() pide cancelar (sin efecto): para ver que el pendiente es ese. */
  function fotogramasSinCancelar() {
    const pedir = vi.spyOn(window, 'requestAnimationFrame');
    const cancelar = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    return { pedir, cancelar };
  }

  it('Esc antes del fotograma: aunque el fotograma llegue igual, nada queda inerte; al reabrir, sí', async () => {
    montarPagina();
    await cargarAcceso();
    const { pedir, cancelar } = fotogramasSinCancelar();

    pulsarBoton();
    const fotogramaDeLaCapa = pedir.mock.results.at(-1).value;
    pulsarTecla('Escape');
    expect(abierta()).toBe(false);
    // close() pidió cancelar justo ese fotograma, pero el navegador no lo hizo.
    expect(cancelar).toHaveBeenCalledWith(fotogramaDeLaCapa);

    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(inertes()).toEqual([]);
    expect(document.activeElement).toBe(boton());

    // Los fotogramas sí llegan con este navegador: abierta de nuevo, la página queda inerte detrás.
    pulsarBoton();
    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(restoDeLaPagina().length).toBeGreaterThan(0);
    expect(inertes()).toEqual(restoDeLaPagina());

    pulsarTecla('Escape');
    expect(inertes()).toEqual([]);
  });

  it('Atrás antes del fotograma (caché de ida y vuelta): la página se guarda y vuelve sin nada inerte', async () => {
    montarPagina();
    await cargarAcceso();
    const { pedir, cancelar } = fotogramasSinCancelar();

    pulsarBoton();
    const fotogramaDeLaCapa = pedir.mock.results.at(-1).value;
    transicionDePagina('pagehide', true);
    expect(cancelar).toHaveBeenCalledWith(fotogramaDeLaCapa);

    // El fotograma llega con la página ya guardada en la caché: debe quedar tal como se cerró.
    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(capa().hidden).toBe(true);
    expect(inertes()).toEqual([]);

    transicionDePagina('pageshow', true);
    expect(abierta()).toBe(false);
    expect(inertes()).toEqual([]);
    expect(document.activeElement).toBe(boton());
  });
});

// Con menos movimiento el login se pide en el acto (navegada antes del fotograma): la capa sigue
// siendo modal hasta que llegue el login o se cierre con Esc.
describe('acceso.js — con menos movimiento la capa también es modal', () => {
  it('con menos movimiento ya se pidió el login en el acto, y aun así la página de detrás queda inerte', async () => {
    preferencia.matches = true;
    montarPagina();
    await cargarAcceso();

    pulsarBoton();
    expect(navegoAlLogin()).toBe(true);
    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(restoDeLaPagina().length).toBeGreaterThan(0);
    expect(inertes()).toEqual(restoDeLaPagina());
    expect(capa().inert).not.toBe(true);

    pulsarTecla('Escape');
    expect(inertes()).toEqual([]);
  });
});
