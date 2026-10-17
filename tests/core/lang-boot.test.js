/* Humo de la tubería de pruebas: el arranque del idioma (assets/js/core/lang-boot.js),
   un script clásico que corre en el <head> antes de pintar nada. */
import { describe, expect, it, vi } from 'vitest';
import { cargarScript, terminarCarga } from '../apoyo/cargar.js';

const LANG_BOOT = 'assets/js/core/lang-boot.js';
const CLAVE = 'vendingcom_landing_lang';

describe('lang-boot.js', () => {
  it('sin idioma guardado deja la página en español y, si el motor no llega, retira el selector', async () => {
    const html = document.documentElement;

    await cargarScript(LANG_BOOT);

    expect(html.lang).toBe('es');
    expect(html.classList.contains('i18n')).toBe(true);
    expect(html.classList.contains('i18n-pending')).toBe(false);

    // i18n.js no corrió (no hay window.vcLang): al terminar la carga el selector se oculta.
    terminarCarga();
    expect(html.classList.contains('i18n')).toBe(false);
    expect(html.lang).toBe('es');
  });

  it('con inglés guardado esconde el contenido y, a los 700 ms sin motor, vuelve a mostrar el español', async () => {
    vi.useFakeTimers();
    localStorage.setItem(CLAVE, 'en');
    const html = document.documentElement;

    await cargarScript(LANG_BOOT);

    expect(html.lang).toBe('en');
    expect(html.classList.contains('i18n')).toBe(true);
    expect(html.classList.contains('i18n-pending')).toBe(true);

    vi.advanceTimersByTime(699);
    expect(html.classList.contains('i18n-pending')).toBe(true);

    vi.advanceTimersByTime(1);
    expect(html.classList.contains('i18n-pending')).toBe(false);
    expect(html.lang).toBe('es');
  });

  /** Llegada desde otra página del sitio con fundido (pagereveal con su viewTransition). */
  function llegarConFundido() {
    const evento = new Event('pagereveal');
    evento.viewTransition = { skipTransition: vi.fn() };
    window.dispatchEvent(evento);
    return evento.viewTransition.skipTransition;
  }

  it('en inglés, mientras espera la traducción, se salta el fundido entre páginas', async () => {
    localStorage.setItem(CLAVE, 'en');
    await cargarScript(LANG_BOOT);
    expect(llegarConFundido()).toHaveBeenCalledTimes(1);
  });

  it('en español, o con la traducción ya puesta, el fundido sigue', async () => {
    await cargarScript(LANG_BOOT);
    expect(llegarConFundido()).not.toHaveBeenCalled();

    localStorage.setItem(CLAVE, 'en');
    await cargarScript(LANG_BOOT);
    document.documentElement.classList.remove('i18n-pending');
    expect(llegarConFundido()).not.toHaveBeenCalled();
  });

  it('una llegada sin fundido (navegador sin View Transitions entre páginas) no falla', async () => {
    localStorage.setItem(CLAVE, 'en');
    await cargarScript(LANG_BOOT);
    expect(() => window.dispatchEvent(new Event('pagereveal'))).not.toThrow();
  });
});
