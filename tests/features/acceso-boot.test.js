/* Arranque síncrono de la página Acceso (assets/js/features/acceso-boot.js): un script clásico del
   <head> que deja el marco de las tarjetas abierto y el fondo CSS en espera hasta que el cielo
   (acceso.js) tome el control, con un respaldo de 3.2 s por si el módulo no llega a correr.
   (Cómo se combina con acceso.js está en acceso-cielo.test.js.) */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';
import { ACCESO_BOOT, CONSULTA_MENOS_MOVIMIENTO } from './apoyo-acceso.js';

/** Si acceso.js no marcó data-acc-sky en este tiempo, todo vuelve a su estado normal. */
const RESPALDO_MS = 3200;

const clases = () => document.documentElement.classList;

/** matchMedia con la preferencia de menos movimiento que se diga. */
function preferirMenosMovimiento(reduce) {
  const matchMedia = vi.fn(() => ({ matches: reduce }));
  vi.stubGlobal('matchMedia', matchMedia);
  return matchMedia;
}

describe('acceso-boot.js', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('sin preferencia de menos movimiento deja el marco abierto y el fondo CSS en espera', async () => {
    const matchMedia = preferirMenosMovimiento(false);

    await cargarScript(ACCESO_BOOT);

    expect(matchMedia).toHaveBeenCalledWith(CONSULTA_MENOS_MOVIMIENTO);
    expect(clases().contains('acc-sea-wait')).toBe(true);
    expect(clases().contains('acc-frames-open')).toBe(true);
  });

  it('con menos movimiento el marco ya sale cerrado: solo el fondo queda en espera', async () => {
    preferirMenosMovimiento(true);

    await cargarScript(ACCESO_BOOT);

    expect(clases().contains('acc-sea-wait')).toBe(true);
    expect(clases().contains('acc-frames-open')).toBe(false);
  });

  it('sin matchMedia en el navegador (la llamada lanza) se comporta como sin preferencia y no falla', async () => {
    // jsdom no trae matchMedia: window.matchMedia(...) lanza TypeError dentro del try.
    expect(window.matchMedia).toBeUndefined();

    await cargarScript(ACCESO_BOOT);

    expect(clases().contains('acc-sea-wait')).toBe(true);
    expect(clases().contains('acc-frames-open')).toBe(true);
  });

  it('si acceso.js no toma el control, a los 3.2 s quita la espera y el marco (y nada más)', async () => {
    preferirMenosMovimiento(false);
    clases().add('i18n');

    await cargarScript(ACCESO_BOOT);

    vi.advanceTimersByTime(RESPALDO_MS - 1);
    expect(clases().contains('acc-sea-wait')).toBe(true);
    expect(clases().contains('acc-frames-open')).toBe(true);

    vi.advanceTimersByTime(1);
    expect(clases().contains('acc-sea-wait')).toBe(false);
    expect(clases().contains('acc-frames-open')).toBe(false);
    expect(clases().contains('i18n')).toBe(true);
  });

  it('si acceso.js marcó data-acc-sky antes de los 3.2 s, el respaldo no toca nada (el marco lo cierra él)', async () => {
    preferirMenosMovimiento(false);

    await cargarScript(ACCESO_BOOT);
    document.documentElement.setAttribute('data-acc-sky', 'boot');
    vi.advanceTimersByTime(RESPALDO_MS);

    expect(clases().contains('acc-sea-wait')).toBe(true);
    expect(clases().contains('acc-frames-open')).toBe(true);
  });
});
