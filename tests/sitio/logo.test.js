/* Logo y favicon livianos. El logo (577 × 162) se ve a 174 px en la cabecera y a 155 px en el
   pie de todas las páginas: va en <picture> con el WebP en tres densidades (180 px para pantallas
   1x, 360 px para 2x y el de 577 px para 3x: cada pantalla baja el que necesita) y el PNG de
   respaldo, y con width/height para que la página no salte al cargarlo. El favicon es el círculo
   del logo a 32 px (antes era el logo entero de 128 KB), el icono de iPhone, el mismo a 180 px, y
   /favicon.ico (16, 32 y 48 px) para quien lo pide en la raíz sin mirar el <link>. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RAIZ, archivos, documento, existe, medidas, peso, resolver } from './apoyo-sitio.js';

const MARCA = 'assets/images/brand';
// docs/legacy guarda el HTML inicial del proyecto tal cual, por trazabilidad: no se toca.
const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/'));

/** Las densidades del logo WebP: densidad → archivo, ancho y peso máximo. */
const DENSIDADES = [
  ['1x', `${MARCA}/vendingcom-logo-180.webp`, 180, 10 * 1024],
  ['2x', `${MARCA}/vendingcom-logo-360.webp`, 360, 20 * 1024],
  ['3x', `${MARCA}/vendingcom-logo.webp`, 577, 40 * 1024],
];

/** Los candidatos de un srcset: [{ ruta, descriptor }]. */
function candidatos(desde, srcset) {
  return srcset.split(',').map((candidato) => {
    const [url, descriptor] = candidato.trim().split(/\s+/);
    return { ruta: resolver(desde, url).ruta, descriptor };
  });
}

describe('logo y favicon livianos', () => {
  it('el WebP del logo pesa menos de un tercio que el PNG', () => {
    expect(peso(`${MARCA}/vendingcom-logo.webp`)).toBeLessThan(peso(`${MARCA}/vendingcom-logo.png`) / 3);
  });

  it.each(DENSIDADES)('el logo %s (%s) mide %i px de ancho, con la proporción del original, y pesa poco', (_, archivo, ancho, maximo) => {
    const { ancho: real, alto } = medidas(archivo);
    expect(real).toBe(ancho);
    expect(Math.abs(alto - (ancho * 162) / 577)).toBeLessThanOrEqual(1);
    expect(peso(archivo)).toBeLessThan(maximo);
  });

  it('cada densidad pesa menos que la siguiente', () => {
    const pesos = DENSIDADES.map(([, archivo]) => peso(archivo));
    expect(pesos).toEqual([...pesos].sort((a, b) => a - b));
  });

  it.each(PAGINAS)('%s: cada logo va en <picture> con WebP 1x/2x/3x, PNG de respaldo y sus medidas', (ruta) => {
    const logos = [...documento(ruta).querySelectorAll('img')].filter((img) =>
      img.getAttribute('src').endsWith('vendingcom-logo.png'),
    );
    expect(logos.length).toBeGreaterThanOrEqual(2);
    for (const img of logos) {
      const picture = img.parentElement;
      expect(picture.tagName).toBe('PICTURE');
      const fuente = picture.querySelector('source[type="image/webp"]');
      expect(candidatos(ruta, fuente.getAttribute('srcset'))).toEqual(
        DENSIDADES.map(([descriptor, archivo]) => ({ ruta: archivo, descriptor })),
      );
      expect(resolver(ruta, img.getAttribute('src')).ruta).toBe(`${MARCA}/vendingcom-logo.png`);
      expect([img.getAttribute('width'), img.getAttribute('height')]).toEqual(['577', '162']);
      expect(img.getAttribute('alt')).toBe('VENDINGCOM');
    }
  });

  it.each(PAGINAS)('%s: favicon de 32 px e icono de iPhone, no el logo entero', (ruta) => {
    const doc = documento(ruta);
    const icono = doc.querySelector('link[rel="icon"]');
    expect(resolver(ruta, icono.getAttribute('href')).ruta).toBe(`${MARCA}/favicon-32.png`);
    expect(icono.getAttribute('sizes')).toBe('32x32');
    const iphone = doc.querySelector('link[rel="apple-touch-icon"]');
    expect(resolver(ruta, iphone.getAttribute('href')).ruta).toBe(`${MARCA}/apple-touch-icon.png`);
  });

  it('los iconos tienen el tamaño que declaran y pesan poco', () => {
    expect(existe(`${MARCA}/favicon-32.png`)).toBe(true);
    expect(medidas(`${MARCA}/favicon-32.png`)).toEqual({ ancho: 32, alto: 32 });
    expect(peso(`${MARCA}/favicon-32.png`)).toBeLessThan(8 * 1024);
    expect(medidas(`${MARCA}/apple-touch-icon.png`)).toEqual({ ancho: 180, alto: 180 });
    expect(peso(`${MARCA}/apple-touch-icon.png`)).toBeLessThan(40 * 1024);
  });

  it('/favicon.ico existe en la raíz, es un ICO de verdad con 16, 32 y 48 px y pesa poco', () => {
    const ico = readFileSync(join(RAIZ, 'favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const imagenes = ico.readUInt16LE(4);
    const lados = Array.from({ length: imagenes }, (_, i) => ico[6 + 16 * i] || 256).sort((a, b) => a - b);
    expect(lados).toEqual([16, 32, 48]);
    expect(peso('favicon.ico')).toBeLessThan(16 * 1024);
  });
});
