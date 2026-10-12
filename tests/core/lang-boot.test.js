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
});
