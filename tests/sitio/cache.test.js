/* Caché del navegador (render.yaml): JS, CSS, diccionarios y fuentes se guardan un año («immutable»).
   Eso solo es seguro si cada referencia a ellos lleva ?v=NN (al cambiar el archivo se sube y
   cambia la URL) y si cada archivo se pide siempre con la MISMA versión (si no, se descarga dos
   veces y dos módulos con distinta URL son dos copias distintas). Y, sobre todo, si al cambiar
   un archivo se sube su versión: si no, quien ya lo tenía sigue con el viejo hasta un año. */
import { afterAll, describe, expect, it } from 'vitest';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ, arbolDeMain, archivos, existe, importsCss, importsJs, leer, referenciasHtml, urlsCss } from './apoyo-sitio.js';

const VERSIONADOS = /^assets\/(?:js|css|i18n|fonts)\//;

/** Todas las referencias del sitio a JS, CSS, diccionarios y fuentes propios, con quién las hace. */
function referenciasVersionadas(raiz = RAIZ) {
  const todas = [
    ...archivos('.html', '', raiz).flatMap((html) => referenciasHtml(html, raiz).map((r) => ({ ...r, desde: html }))),
    ...archivos('.css', 'assets/css', raiz).flatMap((css) => importsCss(css, raiz).map((r) => ({ ...r, desde: css }))),
    ...archivos('.css', 'assets/css', raiz).flatMap((css) => urlsCss(css, raiz).map((r) => ({ ...r, desde: css }))),
    ...archivos('.js', 'assets/js', raiz).flatMap((js) => importsJs(js, raiz).map((r) => ({ ...r, desde: js }))),
  ];
  return todas.filter((r) => VERSIONADOS.test(r.ruta));
}

/** La versión con la que se pide cada archivo: Map ruta → versión. */
function versiones(raiz = RAIZ) {
  return new Map(referenciasVersionadas(raiz).map((r) => [r.ruta, r.version]));
}

/**
 * Los archivos que cambiaron respecto de main pero se siguen pidiendo con la misma versión que
 * allí: «ruta (v=NN)». Un archivo nuevo o que ya no se pide no cuenta.
 */
function cambiadosSinSubirVersion(raiz, main) {
  const antes = versiones(main);
  return [...versiones(raiz)]
    .filter(([ruta, version]) => antes.get(ruta) === version && existe(ruta, main) && leer(ruta, raiz) !== leer(ruta, main))
    .map(([ruta, version]) => `${ruta} (v=${version})`);
}

const MAIN = arbolDeMain();
afterAll(() => {
  if (MAIN) rmSync(MAIN, { recursive: true, force: true });
});

/** Las reglas Cache-Control de render.yaml: { ruta: valor }. */
function reglasDeCache() {
  const reglas = {};
  for (const m of leer('render.yaml').matchAll(/- path: (\S+)\n\s+name: Cache-Control\n\s+value: (.+)/g)) {
    reglas[m[1]] = m[2].trim();
  }
  return reglas;
}

describe('caché del navegador', () => {
  it('render.yaml guarda un año los JS, CSS, diccionarios y fuentes, y poco tiempo las imágenes', () => {
    const reglas = reglasDeCache();
    for (const ruta of ['/assets/js/*', '/assets/css/*', '/assets/i18n/*', '/assets/fonts/*']) {
      expect(reglas[ruta]).toBe('public, max-age=31536000, immutable');
    }
    expect(reglas['/assets/images/*']).toMatch(/^public, max-age=\d+/);
    expect(reglas['/assets/images/*']).not.toContain('immutable');
    // Las páginas se revalidan siempre: ninguna regla de caché para todo el sitio.
    expect(reglas['/*']).toBeUndefined();
  });

  it('cada JS, CSS, diccionario y fuente se pide con ?v=NN', () => {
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

  it.skipIf(!MAIN)('un archivo que cambió respecto de main se pide con otra versión', () => {
    // Si falla: sube el ?v= del archivo en todas sus referencias (y, si es una hoja de main.css,
    // vuelve a generar sitio.css con node tools/generar-css.mjs y sube su ?v= en las páginas).
    expect(cambiadosSinSubirVersion(RAIZ, MAIN)).toEqual([]);
  });

  it.skipIf(!MAIN)('esa comprobación detecta un archivo cambiado sin subir la versión', () => {
    // Contra sí mismo no hay cambios; contra main con un archivo cambiado, sí.
    expect(cambiadosSinSubirVersion(MAIN, MAIN)).toEqual([]);
    const otra = arbolDeMain();
    try {
      const hoja = 'assets/css/core/tokens.css';
      writeFileSync(join(otra, hoja), `${leer(hoja, otra)}\n/* cambio */\n`);
      expect(cambiadosSinSubirVersion(otra, MAIN)).toEqual([`${hoja} (v=${versiones(MAIN).get(hoja)})`]);
    } finally {
      rmSync(otra, { recursive: true, force: true });
    }
  });

  it('la prueba ve lo que tiene que ver (páginas, @import, url() del CSS y módulos)', () => {
    const refs = referenciasVersionadas();
    expect(refs.some((r) => r.desde.endsWith('.html') && r.ruta === 'assets/css/sitio.css')).toBe(true);
    expect(refs.some((r) => r.desde.endsWith('.html') && r.ruta === 'assets/fonts/inter-variable.woff2')).toBe(true);
    expect(refs.some((r) => r.desde === 'assets/css/sitio.css' && r.ruta === 'assets/fonts/inter-variable.woff2')).toBe(true);
    expect(refs.some((r) => r.desde === 'assets/css/main.css' && r.ruta.startsWith('assets/css/core/'))).toBe(true);
    expect(refs.some((r) => r.desde === 'assets/js/features/acceso.js' && r.ruta === 'assets/js/features/aurora-sky.js')).toBe(true);
  });
});
