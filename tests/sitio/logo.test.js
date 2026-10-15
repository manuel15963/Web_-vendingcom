/* Logo y favicon livianos. El logo (577 × 162) se ve a 174 px en la cabecera y a 155 px en el
   pie de todas las páginas: va en <picture> con la versión WebP (~24 KB) y el PNG de respaldo, y
   con width/height para que la página no salte al cargarlo. El favicon es el círculo del logo a
   32 px (antes era el logo entero de 128 KB) y el icono de iPhone, el mismo a 180 px. */
import { describe, expect, it } from 'vitest';
import { archivos, documento, existe, medidas, peso, resolver } from './apoyo-sitio.js';

const MARCA = 'assets/images/brand';
// docs/legacy guarda el HTML inicial del proyecto tal cual, por trazabilidad: no se toca.
const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/'));

describe('logo y favicon livianos', () => {
  it('el WebP del logo pesa menos de un tercio que el PNG', () => {
    expect(peso(`${MARCA}/vendingcom-logo.webp`)).toBeLessThan(peso(`${MARCA}/vendingcom-logo.png`) / 3);
    expect(peso(`${MARCA}/vendingcom-logo.webp`)).toBeLessThan(40 * 1024);
  });

  it.each(PAGINAS)('%s: cada logo va en <picture> con WebP, PNG de respaldo y sus medidas', (ruta) => {
    const logos = [...documento(ruta).querySelectorAll('img')].filter((img) =>
      img.getAttribute('src').endsWith('vendingcom-logo.png'),
    );
    expect(logos.length).toBeGreaterThanOrEqual(2);
    for (const img of logos) {
      const picture = img.parentElement;
      expect(picture.tagName).toBe('PICTURE');
      const fuente = picture.querySelector('source[type="image/webp"]');
      const webp = resolver(ruta, fuente.getAttribute('srcset'));
      expect(webp.ruta).toBe(`${MARCA}/vendingcom-logo.webp`);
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
});
