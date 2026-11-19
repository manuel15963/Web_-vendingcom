/* El HTML y el CSS del sitio son válidos según el estándar, también lo que escriben los compañeros
   en sus módulos: un error de marcado o una propiedad mal escrita no rompe nada a la vista (el
   navegador la ignora en silencio), pero sí la accesibilidad o el diseño en otro navegador.
   · HTML: html-validate con sus reglas «standard» (lo que exige la especificación) y «a11y»
     (accesibilidad). Sin las de estilo (mayúsculas del DOCTYPE…). Una excepción, explicada abajo.
   · CSS: css-tree compara cada declaración con la gramática de su propiedad (la de MDN): avisa de
     una propiedad que no existe (widht) o de un valor que no le corresponde (color: rojo). */
import { lexer, parse, walk } from 'css-tree';
import { HtmlValidate } from 'html-validate';
import { describe, expect, it } from 'vitest';
import { archivos, leer } from './apoyo-sitio.js';

const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/'));
// sitio.css es la suma de estas hojas (tools/generar-css.mjs): se revisan las hojas, que es donde
// se corrige, y así el aviso dice en qué archivo y línea está.
const HOJAS = archivos('.css', 'assets/css').filter((ruta) => ruta !== 'assets/css/sitio.css');

const validador = new HtmlValidate({
  extends: ['html-validate:standard', 'html-validate:a11y'],
  rules: {
    // <label for="x"><input id="x"></label>: el for sobra para el navegador, pero algunos
    // programas de control por voz solo entienden la etiqueta explícita. Se permite.
    'no-redundant-for': 'off',
  },
});

/** Los errores de html-validate en un texto HTML: «archivo:línea:columna regla: mensaje». */
async function erroresHtml(texto, nombre) {
  const informe = await validador.validateString(texto, nombre);
  return informe.results.flatMap((r) => r.messages.map((m) => `${nombre}:${m.line}:${m.column} ${m.ruleId}: ${m.message}`));
}

// Reglas con descriptores propios, no propiedades (src, font-display… en @font-face).
const SIN_PROPIEDADES = new Set(['font-face', 'view-transition', 'property', 'page', 'counter-style']);

/** Los errores de css-tree en una hoja: de sintaxis y de cada declaración que no casa con su propiedad. */
export function erroresCss(texto, nombre) {
  const errores = [];
  // Los preludios de @supports/@media no se analizan: css-tree aún no entiende «(a) or (b)) and (c)».
  const arbol = parse(texto, {
    positions: true,
    parseAtrulePrelude: false,
    onParseError: (error) => errores.push(`${nombre}:${error.line} sintaxis: ${error.message}`),
  });
  const reglas = [];
  walk(arbol, {
    enter(nodo) {
      if (nodo.type === 'Atrule') reglas.push(nodo.name);
      if (nodo.type !== 'Declaration' || nodo.property.startsWith('--') || reglas.some((r) => SIN_PROPIEDADES.has(r))) return;
      const { error } = lexer.matchDeclaration(nodo);
      // Con var() el valor solo se conoce en el navegador: css-tree no puede compararlo.
      if (error && !/var\(\) is not supported/.test(error.message)) {
        errores.push(`${nombre}:${nodo.loc.start.line} ${nodo.property}: ${error.message.split('\n')[0]}`);
      }
    },
    leave(nodo) {
      if (nodo.type === 'Atrule') reglas.pop();
    },
  });
  return errores;
}

describe('HTML válido', () => {
  it.each(PAGINAS)('%s', async (ruta) => {
    expect(await erroresHtml(leer(ruta), ruta)).toEqual([]);
  });

  it('el validador encuentra errores de verdad', async () => {
    const malo = '<!doctype html><html lang="es"><head><title>x</title></head><body><main><h2></h2><img src="a.png"><div aria-label="x">y</div><p><div>z</div></p></main></body></html>';
    const errores = (await erroresHtml(malo, 'x.html')).map((e) => e.split(' ')[1]);
    // Título vacío, imagen sin alt, aria-label en un div sin rol y un <div> dentro de un <p>.
    expect(errores).toEqual(['empty-heading:', 'wcag/h37:', 'aria-label-misuse:', 'close-order:']);
  });
});

describe('CSS válido', () => {
  it('hay hojas que revisar', () => {
    expect(HOJAS.length).toBeGreaterThan(20);
  });

  it.each(HOJAS)('%s', (ruta) => {
    expect(erroresCss(leer(ruta), ruta)).toEqual([]);
  });

  it('la revisión encuentra propiedades y valores mal escritos, y llaves que sobran', () => {
    const malo = 'a { widht: 10px; color: rojo; margin: 4px; }\n@media (min-width: 1px) { b { display: flexx; } }\n}';
    const errores = erroresCss(malo, 'x.css');
    // Primero los de sintaxis (al leer la hoja) y luego los de cada declaración; margin está bien.
    expect(errores).toEqual([
      'x.css:3 sintaxis: Selector is expected',
      'x.css:3 sintaxis: "{" is expected',
      'x.css:1 widht: Unknown property `widht`',
      'x.css:1 color: Mismatch',
      'x.css:2 display: Mismatch',
    ]);
  });

  it('respeta var(), las variables y los descriptores de @font-face y @view-transition', () => {
    const bueno = ':root { --x: algo raro; }\na { color: var(--x); }\n@font-face { font-family: "I"; src: url(i.woff2); font-display: swap; font-weight: 100 900; }\n@view-transition { navigation: auto; }';
    expect(erroresCss(bueno, 'x.css')).toEqual([]);
  });
});
