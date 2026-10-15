/* Datos estructurados (schema.org en JSON-LD) para buscadores. La portada describe la
   organización, el sitio y sus preguntas frecuentes (las mismas, letra por letra, que se ven);
   cada página interior, su ruta de navegación (Inicio › … › la página), con las mismas URL que
   su canonical y el sitemap. No son JavaScript: la CSP no los bloquea, y no hay otros scripts en
   línea. */
import { describe, expect, it } from 'vitest';
import { BASE, archivos, documento, existe, leer, resolver } from './apoyo-sitio.js';

const datosDe = (ruta) =>
  [...documento(ruta).querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent));
const limpio = (el) => el.textContent.replace('+', '').replace(/\s+/g, ' ').trim();
const SITEMAP = [...leer('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const INTERIORES = SITEMAP.filter((url) => url !== `${BASE}/`).map((url) => resolver('', new URL(url).pathname).ruta);

describe('datos estructurados', () => {
  it('ninguna página tiene scripts en línea que la CSP bloquearía: solo JSON-LD', () => {
    const enLinea = archivos('.html')
      .filter((ruta) => !ruta.startsWith('docs/legacy/'))
      .flatMap((ruta) =>
        [...documento(ruta).querySelectorAll('script:not([src])')]
          .filter((s) => s.getAttribute('type') !== 'application/ld+json')
          .map(() => ruta),
      );
    expect(enLinea).toEqual([]);
  });

  it('la portada describe la organización y el sitio', () => {
    const [datos] = datosDe('index.html');
    expect(datos['@context']).toBe('https://schema.org');
    const tipo = (t) => datos['@graph'].find((n) => n['@type'] === t);
    const organizacion = tipo('Organization');
    expect(organizacion).toMatchObject({ name: 'VENDINGCOM', url: `${BASE}/` });
    expect(existe(resolver('', new URL(organizacion.logo.url).pathname).ruta)).toBe(true);
    expect(tipo('WebSite')).toMatchObject({ name: 'VENDINGCOM', url: `${BASE}/`, publisher: { '@id': organizacion['@id'] } });
  });

  it('las preguntas frecuentes de los datos son las que se ven en la portada', () => {
    const doc = documento('index.html');
    const visibles = [...doc.querySelectorAll('.faq-list details')].map((d) => ({
      pregunta: limpio(d.querySelector('summary')),
      respuesta: limpio(d.querySelector('p')),
    }));
    const faq = datosDe('index.html')[0]['@graph'].find((n) => n['@type'] === 'FAQPage');
    const marcadas = faq.mainEntity.map((q) => ({ pregunta: q.name, respuesta: q.acceptedAnswer.text }));
    expect(visibles).toHaveLength(4);
    expect(marcadas).toEqual(visibles);
  });

  it.each(INTERIORES)('%s: su ruta de navegación empieza en Inicio y acaba en su URL canónica', (ruta) => {
    const datos = datosDe(ruta);
    expect(datos).toHaveLength(1);
    const migas = datos[0];
    expect(migas['@type']).toBe('BreadcrumbList');
    const items = migas.itemListElement;
    expect(items.map((i) => i.position)).toEqual(items.map((_, n) => n + 1));
    expect(items[0]).toMatchObject({ name: 'Inicio', item: `${BASE}/` });
    const canonical = documento(ruta).querySelector('link[rel="canonical"]').getAttribute('href');
    expect(items.at(-1).item).toBe(canonical);
    for (const item of items) {
      expect(item.name.length).toBeGreaterThan(2);
      expect(SITEMAP).toContain(item.item);
    }
  });

  it('la 404 no tiene datos estructurados (no se indexa)', () => {
    expect(datosDe('404.html')).toEqual([]);
  });
});
