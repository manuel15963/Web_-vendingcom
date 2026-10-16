/* Generador de la hoja única (tools/generar-css.mjs): sitio.css es main.css con sus 23 hojas
   pegadas en orden, con las url() corregidas y sin comentarios ni sangría. Las páginas cargan
   sitio.css (una petición) y no main.css (main.css + 23 @import encadenados). */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ENTRADA, SALIDA, compactar, generar, hojas, quitarComentarios, reubicarUrls } from '../../tools/generar-css.mjs';
import { RAIZ, archivos, documento, importsCss, leer, resolver } from '../sitio/apoyo-sitio.js';

/** Un sitio de juguete en una carpeta temporal: { ruta: contenido }. */
function sitioDePrueba(archivosDelSitio, prueba) {
  const raiz = mkdtempSync(join(tmpdir(), 'vc-css-'));
  try {
    for (const [ruta, contenido] of Object.entries(archivosDelSitio)) {
      mkdirSync(join(raiz, dirname(ruta)), { recursive: true });
      writeFileSync(join(raiz, ruta), contenido);
    }
    return prueba(raiz);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}

describe('quitarComentarios', () => {
  it('quita los comentarios de una línea y de varias', () => {
    expect(quitarComentarios('a { color: red; } /* uno */\n/* dos\n   líneas */\nb {}')).toBe('a { color: red; } \n\nb {}');
  });

  it('no toca lo que va entre comillas, aunque parezca un comentario', () => {
    const css = `a::before { content: "/* no es comentario */"; } b { background: url('x/*y*/.png'); }`;
    expect(quitarComentarios(css)).toBe(css);
  });

  it('respeta las comillas escapadas dentro de una cadena', () => {
    expect(quitarComentarios(`a { content: "dice \\"/*\\" y sigue"; } /* fuera */`)).toBe(`a { content: "dice \\"/*\\" y sigue"; } `);
  });

  it('avisa de un comentario o una cadena sin cerrar', () => {
    expect(() => quitarComentarios('a {} /* sin cerrar')).toThrow('Comentario sin cerrar');
    expect(() => quitarComentarios('a { content: "sin cerrar; }')).toThrow('Cadena sin cerrar');
  });
});

describe('compactar', () => {
  it('quita comentarios, sangría, espacios del final y líneas vacías', () => {
    expect(compactar('/* hoja */\n:root {\n  --a: 1;   \n\n  --b: 2;\n}\n\n')).toBe(':root {\n--a: 1;\n--b: 2;\n}');
  });
});

describe('reubicarUrls', () => {
  it('una url() relativa sigue apuntando al mismo archivo desde assets/css/', () => {
    expect(reubicarUrls('src: url("../../fonts/inter.woff2?v=2") format("woff2");', 'assets/css/core', 'assets/css')).toBe(
      'src: url("../fonts/inter.woff2?v=2") format("woff2");',
    );
    expect(reubicarUrls("background: url('../img/a.png')", 'assets/css/pages', 'assets/css')).toBe("background: url('img/a.png')");
    expect(reubicarUrls('background: url(fondo.png)', 'assets/css/pages', 'assets/css')).toBe('background: url(pages/fondo.png)');
  });

  it('data:, http(s):, rutas absolutas y anclas no cambian', () => {
    const css = `a { b: url("data:image/svg+xml,%3Csvg%3E"); c: url(https://x.y/z.png); d: url('/assets/a.png'); e: url(#f); }`;
    expect(reubicarUrls(css, 'assets/css/core', 'assets/css')).toBe(css);
  });
});

describe('hojas', () => {
  it('lee los @import de main.css en orden, sin ?v=', () => {
    expect(hojas('@import url("core/a.css?v=3");\n@import url(\'pages/b.css\');')).toEqual(['assets/css/core/a.css', 'assets/css/pages/b.css']);
  });

  it('en main.css están todas las hojas del sitio, cada una una vez', () => {
    const delSitio = archivos('.css', 'assets/css').filter((r) => ![ENTRADA, SALIDA, 'assets/css/rutas.css'].includes(r));
    const deMain = hojas(leer(ENTRADA));
    expect(new Set(deMain).size).toBe(deMain.length);
    expect([...deMain].sort()).toEqual(delSitio);
  });
});

describe('generar', () => {
  it('pega las hojas en el orden de main.css, compactadas y con sus url() corregidas', () => {
    sitioDePrueba(
      {
        [ENTRADA]: '/* manifiesto */\n@import url("core/a.css?v=1");\n@import url("pages/b.css?v=2");\n',
        'assets/css/core/a.css': '/* a */\n@font-face {\n  src: url("../../fonts/f.woff2");\n}\n',
        'assets/css/pages/b.css': '.b {\n  color: red; /* rojo */\n}\n',
      },
      (raiz) => {
        const css = generar(raiz);
        expect(css.split('\n').slice(2)).toEqual(['@font-face {', 'src: url("../fonts/f.woff2");', '}', '.b {', 'color: red;', '}', '']);
        expect(css).toMatch(/^\/\* VENDINGCOM · sitio\.css — GENERADO/);
      },
    );
  });

  it('rechaza una hoja con su propio @import (solo main.css importa)', () => {
    sitioDePrueba(
      { [ENTRADA]: '@import url("core/a.css?v=1");', 'assets/css/core/a.css': '@import url("otra.css");\n.a {}' },
      (raiz) => expect(() => generar(raiz)).toThrow('core/a.css tiene su propio @import'),
    );
  });

  it('sitio.css está al día con main.css y sus hojas (si falla: node tools/generar-css.mjs)', () => {
    expect(leer(SALIDA)).toBe(generar(RAIZ));
  });

  it('pesa bastante menos que las hojas por separado', () => {
    const porSeparado = hojas(leer(ENTRADA)).reduce((total, hoja) => total + leer(hoja).length, 0);
    expect(leer(SALIDA).length).toBeLessThan(porSeparado * 0.8);
  });
});

describe('las páginas cargan la hoja única', () => {
  const paginas = archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/'));

  it.each(paginas)('%s: enlaza sitio.css y no main.css', (ruta) => {
    const hojasDeLaPagina = [...documento(ruta).querySelectorAll('link[rel="stylesheet"]')].map(
      (link) => resolver(ruta, link.getAttribute('href')).ruta,
    );
    expect(hojasDeLaPagina).toContain(SALIDA);
    expect(hojasDeLaPagina).not.toContain(ENTRADA);
  });

  it('main.css es el manifiesto: solo @import, sin reglas propias', () => {
    const sinImports = compactar(leer(ENTRADA)).replace(/@import[^;]+;/g, '').trim();
    expect(sinImports).toBe('');
    expect(importsCss(ENTRADA).length).toBe(hojas(leer(ENTRADA)).length);
  });
});
