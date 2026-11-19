/* Integridad del sitio antes de publicar:
   - ningún archivo arrastra marcadores de un conflicto de Git sin resolver (un merge que se
     subió a medias deja «<<<<<<< HEAD» como texto en la página);
   - cada texto de cada página tiene su traducción al inglés (un texto nuevo sin su clave en el
     diccionario sale en español aunque se elija inglés). */
import { describe, expect, it } from 'vitest';
import { archivos, clavesDe, diccionarioDe, leer } from './apoyo-sitio.js';

// docs/legacy guarda el HTML inicial del proyecto tal cual, por trazabilidad: no se toca.
const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/'));
const FUENTES = ['.html', '.css', '.js', '.json', '.md', '.yaml', '.yml', '.xml', '.txt']
  .flatMap((extension) => archivos(extension))
  .filter((ruta) => !ruta.startsWith('docs/legacy/'));
// Un marcador ocupa la línea entera: «<<<<<<< rama», «=======», «>>>>>>> rama».
const MARCADOR = /^(<{7}|={7}|>{7})( .*)?$/m;

describe('integridad del sitio', () => {
  it('ningún archivo tiene marcadores de conflicto de Git sin resolver', () => {
    const conConflicto = FUENTES.filter((ruta) => MARCADOR.test(leer(ruta)));
    expect(conConflicto).toEqual([]);
  });

  it('el detector reconoce un conflicto de verdad (y no confunde una línea de iguales con texto)', () => {
    expect(MARCADOR.test('<div>\n<<<<<<< HEAD\na\n=======\nb\n>>>>>>> origin/x\n</div>')).toBe(true);
    expect(MARCADOR.test('<p>a ======= b</p>\n<!-- ======== -->')).toBe(false);
  });

  it.each(PAGINAS)('%s: cada texto tiene su traducción al inglés', (ruta) => {
    const diccionario = diccionarioDe(ruta);
    const faltan = clavesDe(ruta).filter((clave) => !(clave in diccionario));
    expect(faltan).toEqual([]);
  });
});
