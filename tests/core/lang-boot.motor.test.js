/* Arranque del idioma (assets/js/core/lang-boot.js) junto al motor (assets/js/core/i18n.js):
   el orden real de la página es lang-boot en el <head> y, con defer, los diccionarios y el motor.
   Las pruebas de humo (sin motor) están en lang-boot.test.js. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cargarScript, terminarCarga } from '../apoyo/cargar.js';
import { ARRANQUE, CLAVE_IDIOMA, cargarMotor, limpiarIdioma } from '../apoyo/idioma.js';

const DICCIONARIO = { 'pruebas.inicio': 'Home' };
const MARCADO = '<a data-i18n="pruebas.inicio">Inicio</a>';
const html = document.documentElement;

afterEach(() => {
  limpiarIdioma();
});

describe('lang-boot.js', () => {
  it('con el almacenamiento bloqueado arranca en español, sin esconder nada ni programar el tope', async () => {
    vi.useFakeTimers();
    const leer = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Acceso denegado', 'SecurityError');
    });

    await cargarScript(ARRANQUE);

    expect(leer).toHaveBeenCalledWith(CLAVE_IDIOMA);
    expect(html.lang).toBe('es');
    expect(html.classList.contains('i18n')).toBe(true);
    expect(html.classList.contains('i18n-pending')).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('solo "en" exacto cuenta como inglés', async () => {
    localStorage.setItem(CLAVE_IDIOMA, 'EN');

    await cargarScript(ARRANQUE);

    expect(html.lang).toBe('es');
    expect(html.classList.contains('i18n-pending')).toBe(false);
  });

  it('con el motor a tiempo, el tope de 700 ms no devuelve la página al español', async () => {
    vi.useFakeTimers();
    localStorage.setItem(CLAVE_IDIOMA, 'en');

    await cargarScript(ARRANQUE);
    expect(html.classList.contains('i18n-pending')).toBe(true);
    await cargarMotor({ diccionario: DICCIONARIO, marcado: MARCADO });
    expect(html.classList.contains('i18n-pending')).toBe(false);

    vi.advanceTimersByTime(700);

    expect(html.lang).toBe('en');
    expect(document.querySelector('a').textContent).toBe('Home');
  });

  it('con el motor cargado, al terminar la carga el selector se queda y el idioma no cambia', async () => {
    localStorage.setItem(CLAVE_IDIOMA, 'en');

    await cargarScript(ARRANQUE);
    await cargarMotor({ diccionario: DICCIONARIO, marcado: MARCADO });
    terminarCarga();

    expect(html.classList.contains('i18n')).toBe(true);
    expect(html.lang).toBe('en');
  });

  it('si el motor llega después del tope, vuelve a poner el inglés', async () => {
    vi.useFakeTimers();
    localStorage.setItem(CLAVE_IDIOMA, 'en');

    await cargarScript(ARRANQUE);
    vi.advanceTimersByTime(700);
    expect(html.lang).toBe('es');
    expect(html.classList.contains('i18n-pending')).toBe(false);

    await cargarMotor({ diccionario: DICCIONARIO, marcado: MARCADO });

    expect(html.lang).toBe('en');
    expect(document.querySelector('a').textContent).toBe('Home');
  });
});
