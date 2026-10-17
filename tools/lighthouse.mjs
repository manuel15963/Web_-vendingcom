/*
 * Lighthouse sobre las páginas principales del sitio servido en local.
 *
 *   node tools/lighthouse.mjs --url http://127.0.0.1:8790 [--salida lighthouse]
 *
 * Exige 100 en accesibilidad, buenas prácticas y SEO (si alguna baja, sale con 1). El rendimiento
 * solo se informa: en un runner compartido varía de una corrida a otra, y el servidor local no
 * comprime como Render. Deja los informes JSON y resumen.md en --salida (y el resumen en el job
 * si corre en Actions). Lo usa .github/workflows/visual.yml; pruebas en tests/tools/lighthouse.test.js.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const PAGINAS = ['/', '/pages/soluciones/', '/pages/demo/maquinas.html', '/pages/clientes/', '/pages/contacto/', '/pages/acceso/'];
/** Las categorías que deben quedarse en 100. */
export const EXIGIDAS = ['accessibility', 'best-practices', 'seo'];
export const NOMBRES = { performance: 'Rendimiento', accessibility: 'Accesibilidad', 'best-practices': 'Buenas prácticas', seo: 'SEO' };
const VERSION = '12.8.2';

/** Puntuaciones (0–100) de un informe de Lighthouse. */
export function puntuaciones(informe) {
  return Object.fromEntries(Object.entries(informe.categories).map(([clave, c]) => [clave, Math.round(c.score * 100)]));
}

/** Lo que falla: [«/pagina: Accesibilidad 96»] por cada categoría exigida por debajo de 100. */
export function fallos(resultados) {
  return resultados.flatMap(({ pagina, notas, error }) => {
    if (error) return [`${pagina}: ${error}`];
    return EXIGIDAS.filter((c) => notas[c] !== 100).map((c) => `${pagina}: ${NOMBRES[c]} ${notas[c] ?? '—'}`);
  });
}

/** El resumen en Markdown. */
export function resumen(resultados) {
  const columnas = ['performance', ...EXIGIDAS];
  const nota = (r, c) => (r.error ? '⚠️' : c === 'performance' || r.notas[c] === 100 ? String(r.notas[c]) : `**${r.notas[c]}** ❌`);
  const malas = fallos(resultados);
  return [
    '## Lighthouse (móvil)',
    '',
    malas.length === 0 ? '✅ Accesibilidad, buenas prácticas y SEO en 100 en todas las páginas.' : `❌ Bajó de 100: ${malas.join(' · ')}`,
    '',
    `| Página | ${columnas.map((c) => NOMBRES[c]).join(' | ')} |`,
    `| --- | ${columnas.map(() => '---').join(' | ')} |`,
    ...resultados.map((r) => `| \`${r.pagina}\` | ${columnas.map((c) => nota(r, c)).join(' | ')} |`),
    '',
    'El rendimiento solo se informa: en el CI se sirve sin compresión y el runner varía.',
    '',
  ].join('\n');
}

/** --url URL [--salida carpeta]. */
export function argumentos(argv) {
  const i = argv.indexOf('--url');
  if (i < 0 || !argv[i + 1]) throw new Error('Uso: node tools/lighthouse.mjs --url URL [--salida carpeta]');
  const s = argv.indexOf('--salida');
  return { url: argv[i + 1].replace(/\/$/, ''), salida: s >= 0 ? argv[s + 1] : 'lighthouse' };
}

function main() {
  const { url, salida } = argumentos(process.argv.slice(2));
  mkdirSync(salida, { recursive: true });
  const resultados = PAGINAS.map((pagina) => {
    const archivo = join(salida, `${pagina.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'inicio'}.json`);
    const banderas = process.platform === 'linux' ? '--headless=new --no-sandbox' : '--headless=new';
    const corrida = spawnSync(
      'npx',
      ['-y', `lighthouse@${VERSION}`, url + pagina, '--quiet', `--chrome-flags=${banderas}`, '--output=json', `--output-path=${archivo}`, `--only-categories=performance,${EXIGIDAS.join(',')}`],
      { stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' },
    );
    if (corrida.status !== 0 || !existsSync(archivo)) return { pagina, error: `Lighthouse no corrió (${(corrida.stderr || '').trim().split('\n').pop()})` };
    const notas = puntuaciones(JSON.parse(readFileSync(archivo, 'utf8')));
    console.log(`${pagina}: ${Object.entries(notas).map(([c, n]) => `${NOMBRES[c]} ${n}`).join(' · ')}`);
    return { pagina, notas };
  });
  const texto = resumen(resultados);
  writeFileSync(join(salida, 'resumen.md'), texto);
  if (process.env.GITHUB_STEP_SUMMARY && existsSync(dirname(process.env.GITHUB_STEP_SUMMARY))) appendFileSync(process.env.GITHUB_STEP_SUMMARY, texto);
  const malas = fallos(resultados);
  for (const f of malas) console.log(`::error::${f}`);
  if (malas.length) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
