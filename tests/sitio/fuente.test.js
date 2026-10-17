/* La fuente recortada (assets/fonts/inter-variable.woff2, la genera tools/recortar-fuente.py).
   Solo trae los caracteres que el sitio escribe, el español completo, la puntuación habitual y
   los símbolos del sitio que Inter tiene (flechas, ✓ ✗, ⌘…): 34 KB en lugar de 48. Esta prueba lee la fuente de verdad (sin dependencias, apoyo-fuente.js) y
   falla si el sitio empieza a escribir un carácter que no está: se vería con otra fuente. */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { caracteres, ejes, features, nombres, tablasWoff2 } from './apoyo-fuente.js';
import { RAIZ, archivos, existe, leer, peso } from './apoyo-sitio.js';

const FUENTE = 'assets/fonts/inter-variable.woff2';
const ORIGEN = 'tools/fuentes/inter-opsz14.woff2';
const fuente = tablasWoff2(join(RAIZ, FUENTE));
const origen = tablasWoff2(join(RAIZ, ORIGEN));
const enLaFuente = caracteres(fuente);

/**
 * Símbolos que el sitio usa y que Inter no tiene (ni la Inter completa de origen): el navegador
 * los dibuja con una fuente del sistema. Son iconos de texto y emojis (☎ ✉ ✨ 👍…).
 */
const SIN_GLIFO = [...'≡⌁⌖▥◷☎✉✎✕✨👍'];

/** Todo lo que el sitio puede escribir en pantalla: páginas, diccionarios, JavaScript y CSS. */
function textoDelSitio() {
  const fuentes = [
    ...archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/')),
    ...archivos('.js', 'assets/i18n'),
    ...archivos('.js', 'assets/js'),
    ...archivos('.css', 'assets/css').filter((ruta) => ruta !== 'assets/css/sitio.css'),
    'docs/tema.js',
  ];
  return fuentes.map((ruta) => leer(ruta)).join('\n');
}

const usados = new Set([...textoDelSitio()].map((c) => c.codePointAt(0)).filter((c) => c >= 0x20 && c !== 0x7f));
const ver = (puntos) => [...puntos].map((c) => `${String.fromCodePoint(c)} (U+${c.toString(16).toUpperCase().padStart(4, '0')})`);

describe('fuente recortada', () => {
  it('dibuja todo lo que escribe el sitio (salvo los símbolos que Inter no tiene)', () => {
    // Si falla: añade el carácter a CARACTERES en tools/recortar-fuente.py y ejecútalo.
    const sinGlifo = new Set(SIN_GLIFO.map((c) => c.codePointAt(0)));
    const faltan = [...usados].filter((c) => !enLaFuente.has(c) && !sinGlifo.has(c)).sort((a, b) => a - b);
    expect(ver(faltan)).toEqual([]);
  });

  it('los símbolos sin glifo de verdad no están en Inter, y el sitio los sigue usando', () => {
    const enOrigen = caracteres(origen);
    for (const simbolo of SIN_GLIFO) {
      const c = simbolo.codePointAt(0);
      expect(enOrigen.has(c), `${simbolo} está en la fuente de origen: quítalo de SIN_GLIFO y recorta`).toBe(false);
      expect(usados.has(c), `${simbolo} ya no se usa: quítalo de SIN_GLIFO`).toBe(true);
    }
  });

  it('dibuja con Inter las flechas, ✓ ✗ y ⌘ del sitio, no con la fuente del sistema', () => {
    const simbolos = [...'←→↗✓✗⌘≤≥'].map((c) => c.codePointAt(0));
    expect(ver(simbolos.filter((c) => !enLaFuente.has(c)))).toEqual([]);
  });

  it('trae todo el ASCII y el español completo, aunque hoy no se use', () => {
    const espanol = [...'áéíóúüñÁÉÍÓÚÜÑ¿¡«»'].map((c) => c.codePointAt(0));
    const ascii = Array.from({ length: 0x7f - 0x20 }, (_, i) => 0x20 + i);
    expect(ver([...ascii, ...espanol].filter((c) => !enLaFuente.has(c)))).toEqual([]);
  });

  it('es la de origen recortada: nada que no estuviera, y bastante más liviana', () => {
    const enOrigen = caracteres(origen);
    expect(ver([...enLaFuente].filter((c) => !enOrigen.has(c)))).toEqual([]);
    expect(enLaFuente.size).toBeLessThan(enOrigen.size);
    expect(peso(FUENTE)).toBeLessThan(peso(ORIGEN) * 0.7);
    expect(peso(FUENTE)).toBeLessThan(36 * 1024);
  });

  it('sigue siendo variable: un solo archivo con todos los pesos (100–900)', () => {
    expect(ejes(fuente)).toEqual([{ etiqueta: 'wght', min: 100, max: 900 }]);
  });

  it('conserva las features que aplica el navegador y la que pide el CSS (tnum), y nada más', () => {
    expect([...features(fuente, 'GSUB')].sort()).toEqual(['calt', 'ccmp', 'locl', 'tnum']);
    expect([...features(fuente, 'GPOS')].sort()).toEqual(['kern', 'mark', 'mkmk']);
    // Si el CSS pide otra (fracciones, números proporcionales…), hay que añadirla en el recorte.
    const pedidas = new Set();
    for (const ruta of archivos('.css', 'assets/css').filter((r) => r !== 'assets/css/sitio.css')) {
      for (const m of leer(ruta).matchAll(/font-(?:variant-[a-z-]+|feature-settings)\s*:\s*([^;}]+)/g)) {
        pedidas.add(m[1].trim());
      }
    }
    expect([...pedidas]).toEqual(['tabular-nums']);
  });

  it('conserva el aviso de copyright y la licencia OFL, que viaja junto a la fuente', () => {
    const nombre = nombres(fuente);
    expect(nombre.get(0)).toContain('The Inter Project Authors');
    expect(nombre.get(14)).toContain('openfontlicense.org');
    expect(existe('assets/fonts/OFL.txt')).toBe(true);
  });
});
