/* Seguridad de lo publicado:
   · La CSP no permite nada «inline»: ni <script> ni on…="" (script-src 'self') ni estilos dentro
     del HTML (style-src 'self', sin 'unsafe-inline'). Así un texto inyectado no puede ejecutar
     código ni disfrazar la página. Los scripts cambian estilos con element.style, que la CSP
     permite; lo que no puede haber es style="…" ni <style> en las páginas, ni en el HTML que
     arman los módulos o los diccionarios.
   · El <meta> de cada página repite la CSP de render.yaml (sin frame-ancestors, que en un <meta>
     no vale), para cualquier host que no mande la cabecera.
   · security.txt (RFC 9116) dice a quién avisar de un fallo, y no está caducado. */
import { describe, expect, it } from 'vitest';
import { BASE, archivos, cabeceraPara, documento, leer } from './apoyo-sitio.js';

const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/'));
const MODULOS = [...archivos('.js', 'assets/js'), ...archivos('.js', 'assets/i18n')];
const CSP = cabeceraPara('/', 'Content-Security-Policy');

/** Las directivas de una CSP: { 'style-src': "'self'", … }. */
const directivas = (csp) =>
  Object.fromEntries(
    csp
      .split(';')
      .map((parte) => parte.trim())
      .filter(Boolean)
      .map((parte) => {
        const [nombre, ...valores] = parte.split(/\s+/);
        return [nombre, valores.join(' ')];
      }),
  );

describe('Content-Security-Policy', () => {
  it('es estricta: sin unsafe-inline ni unsafe-eval, y cierra frames, objetos y base', () => {
    const d = directivas(CSP);
    expect(CSP).not.toMatch(/unsafe-inline|unsafe-eval/);
    expect(d['script-src']).toBe("'self'");
    expect(d['style-src']).toBe("'self'");
    expect(d['frame-ancestors']).toBe("'none'");
    expect(d['object-src']).toBe("'none'");
    expect(d['base-uri']).toBe("'self'");
  });

  it.each(PAGINAS)('%s: su <meta> repite la CSP de render.yaml (sin frame-ancestors)', (ruta) => {
    const meta = documento(ruta).querySelector('meta[http-equiv="Content-Security-Policy"]');
    expect(meta).not.toBeNull();
    const { 'frame-ancestors': _frames, ...esperadas } = directivas(CSP);
    expect(directivas(meta.getAttribute('content'))).toEqual(esperadas);
  });

  it.each(PAGINAS)('%s: sin estilos ni scripts dentro del HTML', (ruta) => {
    const doc = documento(ruta);
    expect([...doc.querySelectorAll('[style]')].map((el) => el.outerHTML.slice(0, 80))).toEqual([]);
    expect(doc.querySelectorAll('style')).toHaveLength(0);
    const enLinea = [...doc.querySelectorAll('script:not([src])')].filter((s) => s.type !== 'application/ld+json');
    expect(enLinea.map((s) => s.outerHTML.slice(0, 80))).toEqual([]);
    const manejadores = [...doc.querySelectorAll('*')].flatMap((el) => [...el.attributes].filter((a) => /^on/i.test(a.name)).map((a) => `${el.tagName} ${a.name}`));
    expect(manejadores).toEqual([]);
  });

  it.each(MODULOS)('%s: no arma HTML con style="…" ni <style>, ni pone style con setAttribute', (ruta) => {
    const codigo = leer(ruta);
    expect(codigo).not.toMatch(/\sstyle\s*=\s*\\?["'`]/);
    expect(codigo).not.toMatch(/<style[\s>]/);
    expect(codigo).not.toMatch(/setAttribute\(\s*['"]style['"]/);
  });
});

describe('otras cabeceras', () => {
  it('apaga los permisos del navegador que el sitio no usa y aísla la ventana', () => {
    const permisos = cabeceraPara('/', 'Permissions-Policy');
    for (const permiso of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) {
      expect(permisos).toContain(`${permiso}=()`);
    }
    expect(cabeceraPara('/', 'Cross-Origin-Opener-Policy')).toBe('same-origin');
    expect(cabeceraPara('/', 'X-Frame-Options')).toBe('DENY');
    expect(cabeceraPara('/', 'X-Content-Type-Options')).toBe('nosniff');
  });
});

describe('security.txt', () => {
  const campos = Object.fromEntries(
    leer('.well-known/security.txt')
      .split('\n')
      .filter((linea) => linea && !linea.startsWith('#'))
      .map((linea) => [linea.slice(0, linea.indexOf(':')), linea.slice(linea.indexOf(':') + 1).trim()]),
  );

  it('dice a quién escribir, en qué idiomas y dónde vive', () => {
    expect(campos.Contact).toMatch(/^mailto:[^@\s]+@[^@\s]+$/);
    expect(campos['Preferred-Languages']).toBe('es, en');
    expect(campos.Canonical).toBe(`${BASE}/.well-known/security.txt`);
  });

  it('no está caducado y vence en menos de un año (si falla: renovar Expires)', () => {
    const vence = new Date(campos.Expires);
    expect(Number.isNaN(vence.getTime())).toBe(false);
    expect(vence.getTime()).toBeGreaterThan(Date.now());
    expect(vence.getTime() - Date.now()).toBeLessThanOrEqual(366 * 24 * 3600 * 1000);
  });
});
