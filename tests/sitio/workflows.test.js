/* Seguridad de los workflows de GitHub Actions:
   · Ninguna expresión ${{ … }} se pega dentro de un script (run:). GitHub sustituye la expresión
     ANTES de que Bash lea el script, así que un valor que elige quien abre el PR (el nombre de su
     rama, el título…) con comillas o «;» se ejecutaría como comando (inyección de scripts). Los
     valores van por env: y el script usa "$VARIABLE".
   · Cada acción de terceros se fija por commit (40 caracteres), no por etiqueta: una etiqueta
     (v7) puede moverse a otro código; un commit no. Dependabot propone las versiones nuevas.
   · El flujo de ramas deja entrar lo que debe (y Dependabot hacia develop) y nada más. */
import { describe, expect, it } from 'vitest';
import { RAIZ, leer } from './apoyo-sitio.js';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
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

/** Los uses: que no están fijados por commit: «archivo:línea uses». */
export function accionesSinFijar(texto, archivo = '') {
  return texto
    .split('\n')
    .map((linea, i) => ({ linea, i }))
    .filter(({ linea }) => /^\s*(?:- )?uses:/.test(linea))
    .filter(({ linea }) => !/uses:\s*[\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+(?:\.\d+)*\s*$/.test(linea) && !/uses:\s*\.\//.test(linea))
    .map(({ linea, i }) => `${archivo}:${i + 1} ${linea.trim()}`);
}

/** El script (bloque run: |) de un paso de un workflow, por el nombre del paso. */
function scriptDelPaso(texto, nombre) {
  const lineas = texto.split('\n');
  const inicio = lineas.findIndex((linea) => linea.includes(`name: ${nombre}`));
  const run = lineas.findIndex((linea, i) => i > inicio && /^\s*run: \|\s*$/.test(linea));
  const sangria = lineas[run + 1].length - lineas[run + 1].trimStart().length;
  const cuerpo = [];
  for (const linea of lineas.slice(run + 1)) {
    if (linea.trim() && linea.length - linea.trimStart().length < sangria) break;
    cuerpo.push(linea.slice(sangria));
  }
  return cuerpo.join('\n');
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

describe('acciones fijadas por commit', () => {
  it.each(WORKFLOWS)('%s: cada uses: lleva el commit de 40 caracteres y su versión en un comentario', (nombre) => {
    expect(accionesSinFijar(leer(`${CARPETA}/${nombre}`), nombre)).toEqual([]);
  });

  it('la comprobación detecta una acción fijada por etiqueta o por rama', () => {
    const texto = [
      'steps:',
      '  - uses: actions/checkout@v7',
      '  - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0',
      '  - uses: org/accion@main',
      '  - uses: org/accion@949feb2413d6458794dcd2491c4babbbce0c15c1',
      '  - uses: ./.github/actions/local',
    ].join('\n');
    expect(accionesSinFijar(texto, 'x.yml')).toEqual(['x.yml:2 - uses: actions/checkout@v7', 'x.yml:4 - uses: org/accion@main', 'x.yml:5 - uses: org/accion@949feb2413d6458794dcd2491c4babbbce0c15c1']);
  });

  it('Dependabot propone hacia develop, una vez al mes y solo versiones con 14 días publicadas', () => {
    const config = leer('.github/dependabot.yml');
    const bloques = config.split(/\n(?=\s*- package-ecosystem:)/).filter((b) => b.includes('package-ecosystem:'));
    expect(bloques.map((b) => /package-ecosystem: (\S+)/.exec(b)[1])).toEqual(['github-actions', 'npm']);
    for (const bloque of bloques) {
      expect(bloque).toMatch(/^\s+target-branch: develop$/m);
      expect(bloque).toMatch(/^\s+interval: monthly$/m);
      expect(Number(/default-days: (\d+)/.exec(bloque)[1])).toBeGreaterThanOrEqual(14);
    }
  });
});

describe('flujo de ramas', () => {
  const script = scriptDelPaso(leer(`${CARPETA}/flujo-de-ramas.yml`), 'Comprobar que el PR respeta el flujo');
  // Corre fuera del repositorio: si un cambio lo rompiera, lo que creara no ensucia el proyecto.
  const flujo = (ORIGEN, DESTINO, cwd = tmpdir()) => spawnSync('bash', ['-c', script], { cwd, env: { ...process.env, ORIGEN, DESTINO }, encoding: 'utf8' }).status;

  it.each([
    ['feature/desarrollo', 'develop'],
    ['dependabot/npm_and_yarn/desarrollo-1a2b', 'develop'],
    ['dependabot/github_actions/acciones-3c4d', 'develop'],
    ['develop', 'main'],
  ])('%s → %s: pasa', (origen, destino) => {
    expect(flujo(origen, destino)).toBe(0);
  });

  it.each([
    ['otra-rama', 'develop'],
    ['feature/desarrollo', 'main'],
    ['dependabot/npm_and_yarn/x', 'main'],
    ['main', 'develop'],
  ])('%s → %s: se rechaza', (origen, destino) => {
    expect(flujo(origen, destino)).toBe(1);
  });

  it('un nombre de rama con comandos no se ejecuta (va por variable, entre comillas)', () => {
    // Nombres válidos para git (sin espacios: ${IFS} hace de espacio) que, pegados en el script
    // o interpretados, crearían el archivo «m» en la carpeta donde corre.
    const carpeta = mkdtempSync(join(tmpdir(), 'vc-flujo-'));
    try {
      for (const rama of ['feature/x;touch${IFS}m', 'feature/x";touch${IFS}m;echo${IFS}"', 'feature/$(touch${IFS}m)']) {
        expect(flujo(rama, 'develop', carpeta), rama).toBe(0);
      }
      expect(readdirSync(carpeta)).toEqual([]);
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });
});
