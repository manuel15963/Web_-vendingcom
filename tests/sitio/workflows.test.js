/* Seguridad de los workflows de GitHub Actions: ninguna expresión ${{ … }} se pega dentro de un
   script (run:). GitHub sustituye la expresión ANTES de que Bash lea el script, así que un valor
   que elige quien abre el PR (el nombre de su rama, el título…) con comillas o «;» se ejecutaría
   como comando (inyección de scripts). Los valores van por env: y el script usa "$VARIABLE". */
import { describe, expect, it } from 'vitest';
import { RAIZ, leer } from './apoyo-sitio.js';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const CARPETA = '.github/workflows';
const WORKFLOWS = readdirSync(join(RAIZ, CARPETA)).filter((nombre) => /\.ya?ml$/.test(nombre));

/** Las líneas de los scripts (run: y su bloque) que llevan una expresión ${{ … }}: «archivo:línea». */
export function expresionesEnScripts(texto, archivo = '') {
  const encontradas = [];
  let sangria = -1;
  texto.split('\n').forEach((linea, i) => {
    const run = /^(\s*)(?:- )?run:(.*)$/.exec(linea);
    if (run) {
      sangria = run[1].length;
      if (run[2].includes('${{')) encontradas.push(`${archivo}:${i + 1}`);
      return;
    }
    if (sangria < 0) return;
    if (linea.trim() && linea.length - linea.trimStart().length <= sangria) {
      sangria = -1;
    } else if (linea.includes('${{')) {
      encontradas.push(`${archivo}:${i + 1}`);
    }
  });
  return encontradas;
}

describe('workflows sin inyección de scripts', () => {
  it('hay workflows que revisar', () => {
    expect(WORKFLOWS).toEqual(expect.arrayContaining(['calidad.yml', 'flujo-de-ramas.yml', 'visual.yml']));
  });

  it.each(WORKFLOWS)('%s: ningún ${{ }} dentro de un run (van por env:)', (nombre) => {
    expect(expresionesEnScripts(leer(`${CARPETA}/${nombre}`), nombre)).toEqual([]);
  });

  it('la comprobación detecta una expresión en un run, en su línea o en el bloque', () => {
    const malo = [
      'steps:',
      '  - name: a',
      '    run: echo "${{ github.head_ref }}"',
      '  - name: b',
      '    env:',
      '      RAMA: ${{ github.head_ref }}',
      '    run: |',
      '      echo "$RAMA"',
      '      echo "${{ github.base_ref }}"',
      '  - name: c',
      '    if: ${{ !cancelled() }}',
    ].join('\n');
    expect(expresionesEnScripts(malo, 'x.yml')).toEqual(['x.yml:3', 'x.yml:9']);
  });
});
