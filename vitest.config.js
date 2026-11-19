/* Pruebas de la landing (Vitest + jsdom) y su cobertura para SonarQube Cloud.
   Solo para desarrollo y CI: el sitio no se compila; Render solo copia la web con tools/publicar.mjs. */
import { defineConfig } from 'vitest/config';

/** La marca de caché que el sitio pone a sus módulos: './aurora-sky.js?v=14'. */
const VERSION_DE_CACHE = /\?v=\d+$/;

/**
 * En el navegador, ?v=NN obliga a descargar de nuevo un módulo al publicar una versión nueva.
 * En las pruebas no significa nada y estorba: './aurora-sky.js?v=14' sería un módulo distinto de
 * './aurora-sky.js' y vi.mock no lo alcanzaría. Se quita antes de resolver el import.
 */
function sinVersionDeCache() {
  return {
    name: 'vendingcom:sin-version-de-cache',
    enforce: 'pre',
    resolveId(origen, importador, opciones) {
      if (!VERSION_DE_CACHE.test(origen)) {
        return null;
      }
      return this.resolve(origen.replace(VERSION_DE_CACHE, ''), importador, { ...opciones, skipSelf: true });
    },
  };
}

export default defineConfig({
  plugins: [sinVersionDeCache()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/apoyo/preparar.js'],
    restoreMocks: true,
    unstubGlobals: true,
    coverage: {
      provider: 'v8',
      // Todo el JavaScript propio, se pruebe o no (lo que no se carga cuenta como 0 %).
      include: ['assets/js/**/*.js', 'docs/tema.js'],
      // aurora-sky.js es un bundle generado (WebGL) desde vendingcom-app y assets/i18n son datos.
      exclude: ['assets/js/features/aurora-sky.js', 'assets/i18n/**'],
      reporter: ['text', 'json-summary', 'lcov'],
      reportsDirectory: 'coverage',
    },
  },
});
