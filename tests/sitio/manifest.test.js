/* Instalable en el celular: site.webmanifest («Añadir a pantalla de inicio»). Con él, Chrome y
   Android instalan el sitio con su nombre, el color de la noche y el icono del aplicativo (192 y
   512 px; el de 512 también recortable en círculo o gota, «maskable», porque el degradado llega
   al borde). Cada página lo enlaza, y su color es el mismo del <meta name="theme-color">. */
import { describe, expect, it } from 'vitest';
import { archivos, documento, existe, leer, medidas, peso, resolver } from './apoyo-sitio.js';

const MANIFIESTO = 'site.webmanifest';
const manifiesto = JSON.parse(leer(MANIFIESTO));
const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/'));

describe('instalable en el celular', () => {
  it('el manifiesto tiene lo que pide un navegador para instalar', () => {
    expect(manifiesto).toMatchObject({
      id: '/',
      short_name: 'VENDINGCOM',
      lang: 'es-PE',
      start_url: '/',
      scope: '/',
      display: 'standalone',
    });
    expect(manifiesto.name).toMatch(/^VENDINGCOM/);
    expect(manifiesto.short_name.length).toBeLessThanOrEqual(12);
    expect(manifiesto.description.length).toBeGreaterThan(20);
  });

  it('los colores son los de la noche del sitio', () => {
    expect(manifiesto.theme_color).toBe('#030914');
    expect(manifiesto.background_color).toBe('#030914');
  });

  it('cada icono existe, mide lo que declara y pesa poco', () => {
    for (const icono of manifiesto.icons) {
      const ruta = resolver(MANIFIESTO, icono.src).ruta;
      expect(existe(ruta), ruta).toBe(true);
      const [ancho, alto] = icono.sizes.split('x').map(Number);
      expect(medidas(ruta)).toEqual({ ancho, alto });
      expect(icono.type).toBe('image/png');
      expect(peso(ruta)).toBeLessThan(40 * 1024);
    }
  });

  it('trae 192 y 512 px para instalar, y uno recortable (maskable)', () => {
    const de = (proposito) => manifiesto.icons.filter((i) => i.purpose === proposito).map((i) => i.sizes);
    expect(de('any')).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(de('maskable')).toContain('512x512');
  });

  it.each(PAGINAS)('%s: enlaza el manifiesto y su theme-color es el mismo', (ruta) => {
    const doc = documento(ruta);
    const enlace = doc.querySelector('link[rel="manifest"]');
    expect(resolver(ruta, enlace.getAttribute('href')).ruta).toBe(MANIFIESTO);
    expect(doc.querySelector('meta[name="theme-color"]').getAttribute('content')).toBe(manifiesto.theme_color);
  });
});
