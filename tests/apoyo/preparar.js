/* Se ejecuta antes de cada archivo de pruebas (setupFiles en vitest.config.js). */
import { afterEach, vi } from 'vitest';
import { limpiarEntorno } from './cargar.js';

afterEach(() => {
  vi.useRealTimers();
  limpiarEntorno();
});
