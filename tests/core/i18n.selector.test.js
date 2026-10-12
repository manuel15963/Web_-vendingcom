/* Motor de idioma (assets/js/core/i18n.js): el selector ES | EN de la cabecera y el cambio
   animado con View Transitions (que jsdom no tiene: se simula con tests/apoyo/idioma.js). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CLAVE_IDIOMA,
  cargarMotor,
  escucharCambios,
  escucharErrores,
  limpiarIdioma,
  simularTransiciones,
  vaciarPromesas,
} from '../apoyo/idioma.js';

const DICCIONARIO = { 'pruebas.inicio': 'Home' };

/** El selector tal cual está en index.html (role, aria y la pastilla). */
const SELECTOR = '<div class="lang-switch" role="group" aria-label="Idioma">'
  + '<button type="button" class="lang-option" data-lang="es" aria-pressed="true">ES</button>'
  + '<button type="button" class="lang-option" data-lang="en" aria-pressed="false">EN</button>'
  + '<span class="lang-thumb" aria-hidden="true"></span></div>';

const html = document.documentElement;
const $ = (selector) => document.querySelector(selector);
const botonDe = (lang, grupo = document) => grupo.querySelector(`.lang-option[data-lang="${lang}"]`);
const nombreDeTransicion = (grupo) => grupo.style.getPropertyValue('view-transition-name');

async function cargarConSelector({ guardado, extra = '' } = {}) {
  await cargarMotor({
    guardado,
    diccionario: DICCIONARIO,
    marcado: `<header>${SELECTOR}</header>${extra}<a id="inicio" data-i18n="pruebas.inicio">Inicio</a>`,
  });
  return $('.lang-switch');
}

afterEach(() => {
  limpiarIdioma();
});

describe('i18n.js · botones del selector', () => {
  it('cada botón lleva el idioma de su nombre y un título en ese idioma, sin pisar uno ya puesto', async () => {
    await cargarMotor({
      marcado: '<div class="lang-switch">'
        + '<button class="lang-option" data-lang="es">ES</button>'
        + '<button class="lang-option" data-lang="en" title="Inglés (título propio)">EN</button>'
        + '<button class="lang-option" data-lang="fr">FR</button>'
        + '<button class="lang-option">sin idioma</button></div>',
    });
    const [es, en, fr, sinIdioma] = document.querySelectorAll('.lang-option');

    expect(es.getAttribute('lang')).toBe('es');
    expect(es.getAttribute('title')).toBe('Español');
    expect(en.getAttribute('lang')).toBe('en');
    expect(en.getAttribute('title')).toBe('Inglés (título propio)');
    // Un idioma desconocido se trata como español.
    expect(fr.getAttribute('lang')).toBe('es');
    expect(fr.getAttribute('title')).toBe('Español');
    expect(sinIdioma.hasAttribute('lang')).toBe(false);
    expect(sinIdioma.hasAttribute('title')).toBe(false);
  });

  it('al arrancar marca aria-pressed según el idioma guardado en todos los selectores', async () => {
    await cargarConSelector({ guardado: 'en', extra: `<nav class="movil">${SELECTOR}</nav>` });

    for (const grupo of document.querySelectorAll('.lang-switch')) {
      expect(botonDe('en', grupo).getAttribute('aria-pressed')).toBe('true');
      expect(botonDe('es', grupo).getAttribute('aria-pressed')).toBe('false');
    }
  });

  it('sin View Transitions, el clic cambia el idioma al momento, lo guarda y sincroniza todos los selectores', async () => {
    const cambios = escucharCambios();
    await cargarConSelector({ extra: `<nav class="movil">${SELECTOR}</nav>` });
    const [cabecera, movil] = document.querySelectorAll('.lang-switch');

    botonDe('en', cabecera).click();

    expect(html.lang).toBe('en');
    expect($('#inicio').textContent).toBe('Home');
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBe('en');
    expect(cambios).toEqual(['en']);
    expect(botonDe('en', movil).getAttribute('aria-pressed')).toBe('true');
    expect(botonDe('es', movil).getAttribute('aria-pressed')).toBe('false');

    botonDe('es', movil).click();
    expect(html.lang).toBe('es');
    expect($('#inicio').textContent).toBe('Inicio');
    expect(botonDe('es', cabecera).getAttribute('aria-pressed')).toBe('true');
  });

  it('el clic en el idioma que ya está no hace nada (ni transición, ni aviso, ni guardado)', async () => {
    const cambios = escucharCambios();
    const transiciones = simularTransiciones();
    await cargarConSelector();

    botonDe('es').click();

    expect(transiciones).toHaveLength(0);
    expect(cambios).toEqual([]);
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBeNull();
  });

  it('un .lang-option fuera de un .lang-switch no es un selector', async () => {
    await cargarMotor({
      diccionario: DICCIONARIO,
      marcado: '<button class="lang-option" data-lang="en">EN suelto</button>',
    });

    $('button').click();

    expect(html.lang).toBe('es');
    expect($('button').hasAttribute('lang')).toBe(false);
  });

  it('con "reducir movimiento" el cambio es directo aunque haya View Transitions', async () => {
    const transiciones = simularTransiciones();
    const consulta = vi.fn(() => ({ matches: true }));
    vi.stubGlobal('matchMedia', consulta);
    await cargarConSelector();

    botonDe('en').click();

    expect(consulta).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(transiciones).toHaveLength(0);
    expect(html.lang).toBe('en');
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBe('en');
  });
});

describe('i18n.js · cambio animado (View Transitions)', () => {
  it('desliza la pastilla: nombra el grupo durante la transición, cambia dentro de ella y limpia al terminar', async () => {
    const transiciones = simularTransiciones();
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    const animar = vi.fn();
    html.animate = animar;
    const cambios = escucharCambios();
    const grupo = await cargarConSelector();

    botonDe('en').click();

    // Aún en español: el navegador hace la foto vieja antes de llamar a la actualización.
    expect(transiciones).toHaveLength(1);
    expect(nombreDeTransicion(grupo)).toBe('lang-switch');
    expect(html.lang).toBe('es');

    transiciones[0].actualizar();
    expect(html.lang).toBe('en');
    expect($('#inicio').textContent).toBe('Home');
    expect(cambios).toEqual(['en']);

    transiciones[0].listo();
    await vaciarPromesas();
    expect(animar).toHaveBeenCalledTimes(2);
    expect(animar).toHaveBeenNthCalledWith(1, { opacity: [0, 0] },
      { pseudoElement: '::view-transition-old(lang-switch)', duration: 320, fill: 'both' });
    expect(animar).toHaveBeenNthCalledWith(2, { opacity: [1, 1] },
      { pseudoElement: '::view-transition-new(lang-switch)', duration: 320, fill: 'both' });

    transiciones[0].fin();
    await vaciarPromesas();
    expect(nombreDeTransicion(grupo)).toBe('');
    expect(grupo.hasAttribute('style')).toBe(false);
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBe('en');
    expect(cambios).toEqual(['en']);

    // Terminada, el selector vuelve a responder con otra transición.
    botonDe('es').click();
    expect(transiciones).toHaveLength(2);
  });

  it('respeta el estilo propio del grupo: al terminar solo quita el nombre de la transición', async () => {
    const transiciones = simularTransiciones();
    const grupo = await cargarConSelector();
    grupo.setAttribute('style', 'color: red;');

    botonDe('en').click();
    expect(nombreDeTransicion(grupo)).toBe('lang-switch');
    transiciones[0].actualizar();
    transiciones[0].fin();
    await vaciarPromesas();

    expect(grupo.getAttribute('style')).toBe('color: red;');
  });

  it('sin animaciones de pseudoelementos (html.animate falla) el cambio termina igual', async () => {
    const transiciones = simularTransiciones();
    const errores = escucharErrores();
    const grupo = await cargarConSelector();
    expect(html.animate).toBeUndefined();

    botonDe('en').click();
    transiciones[0].actualizar();
    transiciones[0].listo();
    transiciones[0].fin();
    await vaciarPromesas();

    expect(html.lang).toBe('en');
    expect(grupo.hasAttribute('style')).toBe(false);
    expect(errores).toEqual([]);
  });

  it('si la transición se rechaza (ready y finished) el idioma cambia igual y el selector se libera', async () => {
    const transiciones = simularTransiciones();
    const cambios = escucharCambios();
    const grupo = await cargarConSelector();

    botonDe('en').click();
    transiciones[0].fallaListo(new DOMException('Saltada', 'AbortError'));
    transiciones[0].fallaFin(new DOMException('Saltada', 'AbortError'));
    await vaciarPromesas();

    expect(html.lang).toBe('en');
    expect(cambios).toEqual(['en']);
    expect(grupo.hasAttribute('style')).toBe(false);
    botonDe('es').click();
    expect(transiciones).toHaveLength(2);
  });

  it('si startViewTransition lanza (otra transición en curso) cambia al momento y no queda bloqueado', async () => {
    document.startViewTransition = vi.fn(() => {
      throw new DOMException('Transición en curso', 'InvalidStateError');
    });
    const grupo = await cargarConSelector();

    botonDe('en').click();

    expect(html.lang).toBe('en');
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBe('en');
    expect(grupo.hasAttribute('style')).toBe(false);

    botonDe('es').click();
    expect(document.startViewTransition).toHaveBeenCalledTimes(2);
    expect(html.lang).toBe('es');
  });

  it('red de seguridad: si el navegador no pinta, cambia a los 400 ms y libera el selector a los 1200 ms', async () => {
    vi.useFakeTimers();
    const transiciones = simularTransiciones();
    const grupo = await cargarConSelector();

    botonDe('en').click();
    vi.advanceTimersByTime(399);
    expect(html.lang).toBe('es');
    vi.advanceTimersByTime(1);
    expect(html.lang).toBe('en');
    expect(nombreDeTransicion(grupo)).toBe('lang-switch');

    vi.advanceTimersByTime(799);
    expect(nombreDeTransicion(grupo)).toBe('lang-switch');
    vi.advanceTimersByTime(1);
    expect(grupo.hasAttribute('style')).toBe(false);

    botonDe('es').click();
    expect(transiciones).toHaveLength(2);
  });

  it('si la transición termina bien, cancela sus reservas de tiempo', async () => {
    vi.useFakeTimers();
    const transiciones = simularTransiciones();
    const guardar = vi.spyOn(Storage.prototype, 'setItem');
    await cargarConSelector();

    botonDe('en').click();
    expect(vi.getTimerCount()).toBe(2);

    transiciones[0].actualizar();
    transiciones[0].fin();
    await vaciarPromesas();

    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(1200);
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(html.lang).toBe('en');
  });

  it('una actualización que llega tarde (ya aplicada por la reserva) no se aplica dos veces', async () => {
    vi.useFakeTimers();
    const transiciones = simularTransiciones();
    const guardar = vi.spyOn(Storage.prototype, 'setItem');
    await cargarConSelector();

    botonDe('en').click();
    vi.advanceTimersByTime(400);
    transiciones[0].actualizar();

    expect(guardar).toHaveBeenCalledTimes(1);
    expect(guardar).toHaveBeenCalledWith(CLAVE_IDIOMA, 'en');
  });

  it('un final que llega tarde (ya cerrado por la reserva) no desarma la transición siguiente', async () => {
    vi.useFakeTimers();
    const transiciones = simularTransiciones();
    const grupo = await cargarConSelector();

    botonDe('en').click();
    vi.advanceTimersByTime(1200);
    expect(html.lang).toBe('en');

    botonDe('es').click();
    expect(transiciones).toHaveLength(2);
    expect(nombreDeTransicion(grupo)).toBe('lang-switch');

    transiciones[0].fin();
    await vaciarPromesas();

    expect(nombreDeTransicion(grupo)).toBe('lang-switch');
    // La segunda sigue en curso: un clic ahora queda en espera, no abre otra transición.
    botonDe('en').click();
    expect(transiciones).toHaveLength(2);
  });

  it('lo pedido durante la transición se aplica al terminar (solo lo último)', async () => {
    const transiciones = simularTransiciones();
    const cambios = escucharCambios();
    await cargarConSelector();

    botonDe('en').click();
    botonDe('es').click();
    botonDe('en').click();
    botonDe('es').click();
    expect(transiciones).toHaveLength(1);

    transiciones[0].actualizar();
    transiciones[0].fin();
    await vaciarPromesas();

    expect(cambios).toEqual(['en', 'es']);
    expect(html.lang).toBe('es');
    expect($('#inicio').textContent).toBe('Inicio');
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBe('es');
    expect(botonDe('es').getAttribute('aria-pressed')).toBe('true');
  });

  it('si lo pedido durante la transición es el mismo idioma que queda, no se aplica de nuevo', async () => {
    const transiciones = simularTransiciones();
    const cambios = escucharCambios();
    const guardar = vi.spyOn(Storage.prototype, 'setItem');
    await cargarConSelector();

    botonDe('en').click();
    botonDe('es').click();
    botonDe('en').click();
    transiciones[0].actualizar();
    transiciones[0].fin();
    await vaciarPromesas();

    expect(cambios).toEqual(['en']);
    expect(guardar).toHaveBeenCalledTimes(1);
    expect(html.lang).toBe('en');
  });
});
