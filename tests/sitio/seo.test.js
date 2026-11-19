/* Vista previa al compartir y SEO básico: cada página pública tiene su URL canónica, sus
   etiquetas Open Graph (WhatsApp, LinkedIn…) con la imagen de 1200 × 630 y la tarjeta grande de
   X; el sitemap lista exactamente esas URL y robots.txt apunta a él. */
import { describe, expect, it } from 'vitest';
import { BASE, archivos, clavesDe, diccionarioDe, documento, existe, fechaDelUltimoCambio, leer, medidas, peso, resolver } from './apoyo-sitio.js';

/** Las páginas públicas y su URL canónica (la misma que en sitemap.xml). */
const PAGINAS = {
  'index.html': '/',
  'pages/soluciones/index.html': '/pages/soluciones/',
  'pages/demo/index.html': '/pages/demo/',
  'pages/demo/maquinas.html': '/pages/demo/maquinas.html',
  'pages/demo/nueva-maquina.html': '/pages/demo/nueva-maquina.html',
  'pages/demo/rutas.html': '/pages/demo/rutas.html',
  'pages/clientes/index.html': '/pages/clientes/',
  'pages/clientes/cliente.html': '/pages/clientes/cliente.html',
  'pages/apartadoRoles/roles.html': '/pages/apartadoRoles/roles.html',
  'pages/contacto/index.html': '/pages/contacto/',
  'pages/acceso/index.html': '/pages/acceso/',
  'pages/privacidad/index.html': '/pages/privacidad/',
};

const IMAGEN = `${BASE}/assets/images/og/vendingcom-og.jpg`;
const meta = (doc, nombre) =>
  doc.querySelector(`meta[property="${nombre}"], meta[name="${nombre}"]`)?.getAttribute('content') ?? null;

describe('vista previa al compartir y SEO', () => {
  it('toda página del sitio está en la lista (una nueva también va al sitemap y lleva canonical)', () => {
    const paginas = archivos('.html').filter((r) => r !== '404.html' && !r.startsWith('docs/'));
    expect(paginas).toEqual(Object.keys(PAGINAS).sort());
  });

  it.each(Object.entries(PAGINAS))('%s: canonical, Open Graph y tarjeta grande', (ruta, camino) => {
    const doc = documento(ruta);
    const url = BASE + camino;
    expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(doc.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(url);
    // La URL canónica lleva a este mismo archivo.
    expect(resolver('', camino).ruta).toBe(ruta);
    expect(meta(doc, 'og:url')).toBe(url);
    expect(meta(doc, 'og:type')).toBe('website');
    expect(meta(doc, 'og:site_name')).toBe('VENDINGCOM');
    expect(meta(doc, 'og:locale')).toBe('es_PE');
    expect(meta(doc, 'og:title')).toMatch(/VENDINGCOM/);
    expect(meta(doc, 'og:description')?.length).toBeGreaterThan(30);
    if (ruta !== 'index.html') {
      // Fuera de la portada (que tiene textos propios), los de la pestaña y la descripción.
      expect(meta(doc, 'og:title')).toBe(doc.title);
      expect(meta(doc, 'og:description')).toBe(meta(doc, 'description'));
    }
    expect(meta(doc, 'og:image')).toBe(IMAGEN);
    expect(meta(doc, 'og:image:width')).toBe('1200');
    expect(meta(doc, 'og:image:height')).toBe('630');
    expect(meta(doc, 'og:image:alt')?.length).toBeGreaterThan(20);
    expect(meta(doc, 'twitter:card')).toBe('summary_large_image');
    expect(doc.querySelectorAll('meta[property="og:title"], meta[property="og:description"]')).toHaveLength(2);
  });

  it.each(Object.keys(PAGINAS))('%s: las claves de idioma de sus etiquetas existen en inglés', (ruta) => {
    const diccionario = diccionarioDe(ruta);
    const faltan = clavesDe(ruta).filter((clave) => /\.meta\./.test(clave) && !(clave in diccionario));
    expect(faltan).toEqual([]);
  });

  it('la imagen al compartir existe, mide 1200 × 630 y pesa menos de 300 KB', () => {
    const ruta = resolver('', new URL(IMAGEN).pathname).ruta;
    expect(existe(ruta)).toBe(true);
    expect(medidas(ruta)).toEqual({ ancho: 1200, alto: 630 });
    expect(peso(ruta)).toBeLessThan(300 * 1024);
  });

  it.each(Object.keys(PAGINAS))('%s: su descripción para Google mide 110–160 caracteres, también en inglés', (ruta) => {
    // Más corta, Google rellena el resultado con trozos de la página; más larga, la corta.
    const etiqueta = documento(ruta).querySelector('meta[name="description"]');
    const clave = etiqueta.getAttribute('data-i18n-attr').replace(/^content:/, '');
    for (const texto of [etiqueta.getAttribute('content'), diccionarioDe(ruta)[clave]]) {
      expect(texto.length, texto).toBeGreaterThanOrEqual(110);
      expect(texto.length, texto).toBeLessThanOrEqual(160);
    }
  });

  const entradas = [...leer('sitemap.xml').matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod><\/url>/g)].map((m) => ({
    url: m[1],
    lastmod: m[2],
  }));

  it('sitemap.xml lista exactamente las URL canónicas, cada una con su <lastmod>', () => {
    expect(entradas.map((e) => e.url)).toEqual(Object.values(PAGINAS).map((camino) => BASE + camino));
    expect([...leer('sitemap.xml').matchAll(/<loc>/g)]).toHaveLength(entradas.length);
  });

  it.each(Object.entries(PAGINAS))('%s: su <lastmod> no es anterior a su último cambio ni del futuro', (ruta, camino) => {
    const { lastmod } = entradas.find((e) => e.url === BASE + camino);
    expect(lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // Un día de margen: la fecha se escribe en hora de Lima y el CI corre en UTC.
    expect(new Date(lastmod).getTime()).toBeLessThanOrEqual(Date.now() + 24 * 3600 * 1000);
    const cambio = fechaDelUltimoCambio(ruta);
    if (cambio) {
      expect(lastmod >= cambio, `${ruta} cambió el ${cambio}: pon <lastmod>${cambio}</lastmod> (o la fecha de hoy) en sitemap.xml`).toBe(true);
    }
  });

  it('robots.txt deja indexar todo lo publicado y apunta al sitemap', () => {
    const robots = leer('robots.txt');
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Allow: \/$/m);
    // Las carpetas de desarrollo ya no se publican (tools/publicar.mjs): nombrarlas solo las anuncia.
    expect(robots).not.toMatch(/^Disallow:/m);
    expect(robots).toMatch(new RegExp(`^Sitemap: ${BASE}/sitemap\\.xml$`, 'm'));
  });
});
