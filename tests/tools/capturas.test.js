/* Comparación visual del CI (tools/capturas.mjs): qué páginas fotografía, cómo nombra las
   capturas, cómo compara dos imágenes y cómo lo cuenta en el resumen. Abrir Chrome y fotografiar
   se comprueba en el propio CI (.github/workflows/visual.yml), no aquí. */
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { ANCHOS, argumentos, celda, codigoDeSalida, comparar, nombreArchivo, paginasDelSitio, resumen, rutaDeChrome } from '../../tools/capturas.mjs';
import { RAIZ, archivos } from '../sitio/apoyo-sitio.js';

/** Una imagen de ancho × alto, toda de un color, con los píxeles de «manchas» en otro. */
function imagen(ancho, alto, manchas = []) {
  const png = new PNG({ width: ancho, height: alto });
  for (let i = 0; i < ancho * alto; i++) png.data.set([20, 30, 60, 255], i * 4);
  for (const [x, y] of manchas) png.data.set([250, 250, 250, 255], (y * ancho + x) * 4);
  return png;
}

describe('paginasDelSitio', () => {
  const paginas = paginasDelSitio(RAIZ);

  it('fotografía todas las páginas que se publican, una vez cada una', () => {
    const html = archivos('.html').filter((ruta) => !ruta.startsWith('docs/'));
    expect(paginas).toHaveLength(html.length);
    expect(new Set(paginas).size).toBe(paginas.length);
  });

  it('usa las rutas de la URL: carpeta para index.html, el archivo para las demás', () => {
    expect(paginas).toEqual(expect.arrayContaining(['/', '/404.html', '/pages/demo/', '/pages/demo/maquinas.html']));
    expect(paginas.some((p) => p.includes('index.html'))).toBe(false);
  });

  it('no fotografía lo que no se publica (docs/) ni la copia de publico/', () => {
    expect(paginas.filter((p) => p.startsWith('/docs/') || p.startsWith('/publico/'))).toEqual([]);
  });
});

describe('nombreArchivo', () => {
  it('nombre legible y único por página y ancho', () => {
    expect(nombreArchivo('/', 'movil')).toBe('inicio-movil.png');
    expect(nombreArchivo('/pages/demo/', 'tablet')).toBe('pages-demo-tablet.png');
    expect(nombreArchivo('/pages/demo/maquinas.html', 'escritorio')).toBe('pages-demo-maquinas-escritorio.png');
  });
});

describe('comparar', () => {
  it('dos imágenes iguales no tienen diferencias ni imagen de diferencias', () => {
    const r = comparar(imagen(20, 10), imagen(20, 10));
    expect(r).toMatchObject({ distintos: 0, total: 200, porcentaje: 0, altoAntes: 10, altoDespues: 10, diferencia: null });
  });

  it('cuenta los píxeles que cambian y devuelve la imagen de diferencias', () => {
    const r = comparar(imagen(20, 10), imagen(20, 10, [[3, 3], [4, 3]]));
    expect(r.distintos).toBe(2);
    expect(r.porcentaje).toBe(1);
    expect(r.diferencia.width).toBe(20);
  });

  it('si cambia el alto compara la parte común y lo dice', () => {
    const r = comparar(imagen(20, 12), imagen(20, 10));
    expect(r).toMatchObject({ distintos: 0, total: 200, altoAntes: 12, altoDespues: 10 });
    expect(r.diferencia).not.toBeNull();
  });
});

describe('celda y resumen', () => {
  const base = { pagina: '/', ancho: 'escritorio', distintos: 0, porcentaje: 0, altoAntes: 900, altoDespues: 900 };

  it('cada resultado se cuenta en pocas palabras', () => {
    expect(celda(base)).toBe('igual');
    expect(celda({ ...base, distintos: 50, porcentaje: 1.234 })).toBe('**cambia** 1.23 %');
    expect(celda({ ...base, distintos: 1, porcentaje: 0.001 })).toBe('**cambia** < 0.01 %');
    expect(celda({ ...base, altoDespues: 880 })).toBe('**cambia** 0 % · alto 900→880 px');
    expect(celda({ ...base, error: 'Chrome no respondió' })).toBe('⚠️ Chrome no respondió');
  });

  it('una fila por página y una columna por ancho; dice si todo quedó igual', () => {
    const resultados = ANCHOS.map((a) => ({ ...base, ancho: a.nombre }));
    const texto = resumen(resultados);
    expect(texto).toContain('✅ Las 1 páginas se ven igual');
    expect(texto).toContain('| `/` | igual | igual | igual |');
  });

  it('si algo cambia lo cuenta y avisa de las filtraciones de CSS', () => {
    const resultados = [{ ...base, distintos: 9, porcentaje: 0.5 }, { ...base, ancho: 'movil' }];
    const texto = resumen(resultados);
    expect(texto).toContain('Cambian **1** de 2 capturas');
    expect(texto).toContain('CSS que se filtra');
    expect(texto).toContain('| `/` | **cambia** 0.5 % | — | igual |');
    expect(texto).toContain('| Página | Escritorio (1440 px) | Tablet (820 px) | Móvil (390 px) |');
  });
});

describe('codigoDeSalida', () => {
  const igual = { distintos: 0, porcentaje: 0, altoAntes: 900, altoDespues: 900 };
  const cambia = { ...igual, distintos: 5, porcentaje: 0.1 };
  const falla = { error: 'Chrome no respondió' };

  it('las diferencias visuales solo informan; con --estricto, fallan', () => {
    expect(codigoDeSalida([igual, cambia])).toBe(0);
    expect(codigoDeSalida([igual, cambia], true)).toBe(1);
    expect(codigoDeSalida([igual], true)).toBe(0);
  });

  it('si la herramienta no pudo comparar alguna página, falla siempre', () => {
    expect(codigoDeSalida([igual, falla])).toBe(1);
  });

  it('el resumen lo dice arriba, antes de la tabla', () => {
    const texto = resumen([{ pagina: '/', ancho: 'escritorio', ...falla }]);
    expect(texto).toContain('❌ La herramienta no pudo comparar **1** capturas');
    expect(texto.indexOf('❌')).toBeLessThan(texto.indexOf('| Página'));
  });
});

describe('argumentos y Chrome', () => {
  it('lee --antes, --despues, --salida y --estricto', () => {
    expect(argumentos(['--antes', 'http://a/', '--despues', 'http://b'])).toEqual({ antes: 'http://a', despues: 'http://b', salida: 'capturas', estricto: false });
    expect(argumentos(['--antes', 'x', '--despues', 'y', '--salida', 'z', '--estricto'])).toMatchObject({ salida: 'z', estricto: true });
    expect(() => argumentos(['--antes', 'x'])).toThrow('Uso:');
  });

  it('usa la variable CHROME o el Chrome de cada sistema', () => {
    expect(rutaDeChrome({ CHROME: '/opt/chrome' }, 'linux')).toBe('/opt/chrome');
    expect(rutaDeChrome({}, 'linux')).toBe('google-chrome');
    expect(rutaDeChrome({}, 'darwin')).toContain('Google Chrome.app');
  });
});
