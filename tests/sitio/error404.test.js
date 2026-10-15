/* Página 404 (404.html, en la raíz). Render la sirve en cualquier ruta que no exista y a
   cualquier profundidad (/pages/no/existe), así que todas sus rutas deben ser absolutas: una
   relativa (../assets/…) se rompería según dónde caiga. No se indexa ni va al sitemap. */
import { describe, expect, it } from 'vitest';
import { clavesDe, diccionarioDe, documento, existe, importsCss, leer, referenciasHtml } from './apoyo-sitio.js';

describe('página 404', () => {
  it('existe en la raíz, no se indexa y no tiene canonical', () => {
    expect(existe('404.html')).toBe(true);
    const doc = documento('404.html');
    expect(doc.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex');
    expect(doc.querySelector('link[rel="canonical"]')).toBeNull();
    expect(leer('sitemap.xml')).not.toContain('404');
  });

  it('todas sus rutas a archivos del sitio son absolutas y existen', () => {
    const referencias = referenciasHtml('404.html');
    expect(referencias.length).toBeGreaterThan(20);
    const relativas = referencias.filter((r) => !r.valor.startsWith('/')).map((r) => r.valor);
    expect(relativas).toEqual([]);
    const faltan = referencias.filter((r) => !existe(r.ruta)).map((r) => r.valor);
    expect(faltan).toEqual([]);
  });

  it('tiene la cabecera, el cielo del hero, los atajos y el pie del sitio', () => {
    const doc = documento('404.html');
    expect(doc.body.classList.contains('error-page')).toBe(true);
    expect(doc.querySelector('h1').textContent).toBe('Esta ruta no está en el mapa.');
    expect(doc.querySelector('[data-sky] [data-sky-text]')).not.toBeNull();
    expect(doc.querySelector('[data-sky] [data-sky-card] .vc-corners')).not.toBeNull();
    expect(doc.querySelector('script[type="module"][src^="/assets/js/shared/site-sky.js"]')).not.toBeNull();
    const atajos = [...doc.querySelectorAll('.error-links a')].map((a) => a.getAttribute('href'));
    expect(atajos).toEqual([
      '/pages/soluciones/index.html',
      '/pages/demo/index.html',
      '/pages/contacto/index.html',
      '/pages/acceso/index.html',
    ]);
    expect(doc.querySelector('.site-header .brand').getAttribute('href')).toBe('/');
    expect(doc.querySelector('.site-footer')).not.toBeNull();
  });

  it('cada texto tiene su traducción al inglés', () => {
    const diccionario = diccionarioDe('404.html');
    const faltan = clavesDe('404.html').filter((clave) => !(clave in diccionario));
    expect(faltan).toEqual([]);
  });

  it('su hoja está en main.css y todo va bajo body.error-page', () => {
    expect(importsCss('assets/css/main.css').map((r) => r.ruta)).toContain('assets/css/pages/error404.css');
    const reglas = leer('assets/css/pages/error404.css')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .match(/[^{}]+(?=\{)/g)
      .map((s) => s.trim())
      .filter((s) => !s.startsWith('@'));
    const sueltas = reglas.flatMap((s) => s.split(',')).map((s) => s.trim()).filter((s) => !s.startsWith('.error-page '));
    expect(sueltas).toEqual([]);
  });
});
