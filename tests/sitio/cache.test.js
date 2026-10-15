/* Caché del navegador (render.yaml): JS, CSS y diccionarios se guardan un año («immutable»).
   Eso solo es seguro si cada referencia a ellos lleva ?v=NN (al cambiar el archivo se sube y
   cambia la URL) y si cada archivo se pide siempre con la MISMA versión (si no, se descarga dos
   veces y dos módulos con distinta URL son dos copias distintas). */
import { describe, expect, it } from 'vitest';
import { archivos, existe, importsCss, importsJs, leer, referenciasHtml } from './apoyo-sitio.js';

const VERSIONADOS = /^assets\/(?:js|css|i18n)\//;

/** Todas las referencias del sitio a JS, CSS y diccionarios propios, con quién las hace. */
function referenciasVersionadas() {
  const todas = [
    ...archivos('.html').flatMap((html) => referenciasHtml(html).map((r) => ({ ...r, desde: html }))),
    ...archivos('.css', 'assets/css').flatMap((css) => importsCss(css).map((r) => ({ ...r, desde: css }))),
    ...archivos('.js', 'assets/js').flatMap((js) => importsJs(js).map((r) => ({ ...r, desde: js }))),
  ];
  return todas.filter((r) => VERSIONADOS.test(r.ruta));
}

/** Las reglas Cache-Control de render.yaml: { ruta: valor }. */
function reglasDeCache() {
  const reglas = {};
  for (const m of leer('render.yaml').matchAll(/- path: (\S+)\n\s+name: Cache-Control\n\s+value: (.+)/g)) {
    reglas[m[1]] = m[2].trim();
  }
  return reglas;
}

describe('caché del navegador', () => {
  it('render.yaml guarda un año los JS, CSS y diccionarios, y poco tiempo fuentes e imágenes', () => {
    const reglas = reglasDeCache();
    for (const ruta of ['/assets/js/*', '/assets/css/*', '/assets/i18n/*']) {
      expect(reglas[ruta]).toBe('public, max-age=31536000, immutable');
    }
    expect(reglas['/assets/fonts/*']).toMatch(/^public, max-age=\d+$/);
    expect(reglas['/assets/images/*']).toMatch(/^public, max-age=\d+/);
    expect(reglas['/assets/fonts/*']).not.toContain('immutable');
    expect(reglas['/assets/images/*']).not.toContain('immutable');
    // Las páginas se revalidan siempre: ninguna regla de caché para todo el sitio.
    expect(reglas['/*']).toBeUndefined();
  });

  it('cada JS, CSS y diccionario se pide con ?v=NN', () => {
    const sinVersion = referenciasVersionadas()
      .filter((r) => r.version === null)
      .map((r) => `${r.desde} → ${r.valor}`);
    expect(sinVersion).toEqual([]);
  });

  it('cada archivo se pide siempre con la misma versión', () => {
    const versiones = new Map();
    for (const r of referenciasVersionadas()) {
      if (!versiones.has(r.ruta)) versiones.set(r.ruta, new Map());
      versiones.get(r.ruta).set(r.version, r.desde);
    }
    const mezcladas = [...versiones]
      .filter(([, porVersion]) => porVersion.size > 1)
      .map(([ruta, porVersion]) => `${ruta}: ${[...porVersion].map(([v, desde]) => `v=${v} (${desde})`).join(', ')}`);
    expect(mezcladas).toEqual([]);
  });

  it('todo lo que se pide existe', () => {
    const faltan = referenciasVersionadas()
      .filter((r) => !existe(r.ruta))
      .map((r) => `${r.desde} → ${r.valor}`);
    expect(faltan).toEqual([]);
  });

  it('la prueba ve lo que tiene que ver (páginas, @import y módulos)', () => {
    const refs = referenciasVersionadas();
    expect(refs.some((r) => r.desde.endsWith('.html') && r.ruta === 'assets/css/main.css')).toBe(true);
    expect(refs.some((r) => r.desde === 'assets/css/main.css' && r.ruta.startsWith('assets/css/core/'))).toBe(true);
    expect(refs.some((r) => r.desde === 'assets/js/features/acceso.js' && r.ruta === 'assets/js/features/aurora-sky.js')).toBe(true);
  });
});
