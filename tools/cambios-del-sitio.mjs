/*
 * ¿Este Pull Request cambia lo que ve un visitante? Lo pregunta .github/workflows/visual.yml antes
 * de fotografiar las páginas y de pasar Lighthouse: un PR que solo sube una dependencia de
 * desarrollo, cambia una prueba o la documentación no necesita 5 minutos de capturas.
 *
 *   node tools/cambios-del-sitio.mjs <base> <head>
 *
 * Compara los dos commits (git diff base...head: lo que el PR añade sobre su rama base) y escribe
 * «sitio=true» o «sitio=false» en $GITHUB_OUTPUT (y la lista en el resumen del job). Cuenta como
 * cambio del sitio todo lo que se publica (PUBLICADOS de tools/publicar.mjs) y lo que decide cómo
 * se publica, se sirve o se mide (HERRAMIENTAS). Pruebas en tests/tools/cambios-del-sitio.test.js.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PUBLICADOS, RAIZ } from './publicar.mjs';

/** Lo que no se publica pero cambia lo que se publica, cómo se sirve o cómo se mide. */
export const HERRAMIENTAS = [
  'render.yaml',
  'tools/publicar.mjs',
  'tools/servidor-local.py',
  'tools/capturas.mjs',
  'tools/lighthouse.mjs',
  '.github/workflows/visual.yml',
];

/** true si alguno de los archivos (rutas del repositorio, con «/») cambia el sitio. */
export function tocaElSitio(archivos) {
  const vigilados = [...PUBLICADOS, ...HERRAMIENTAS];
  return archivos.some((archivo) => vigilados.some((v) => archivo === v || archivo.startsWith(`${v}/`)));
}

/** Los archivos que cambia head respecto de su punto de partida con base (git diff base...head). */
export function archivosCambiados(base, head, raiz = RAIZ) {
  const salida = execFileSync('git', ['diff', '--name-only', `${base}...${head}`], { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return salida.split('\n').filter(Boolean);
}

/**
 * La decisión para un PR: { archivos, sitio, aviso }. Si no se puede comparar (un commit que no
 * está, git que falla), sitio es true: mejor unos minutos de capturas de más que un cambio sin revisar.
 */
export function decidir(base, head, raiz = RAIZ) {
  try {
    const archivos = archivosCambiados(base, head, raiz);
    return { archivos, sitio: tocaElSitio(archivos), aviso: null };
  } catch {
    return { archivos: [], sitio: true, aviso: `No se pudo comparar ${base}...${head}: se revisa el sitio igual.` };
  }
}

/** El resumen en Markdown. */
export function resumen({ archivos, sitio, aviso }) {
  const lista = archivos.map((a) => `- \`${a}\``).join('\n') || '- (ninguno)';
  const decision = sitio ? 'se fotografía y se pasa Lighthouse' : 'las capturas y Lighthouse se saltan (cuentan como aprobados)';
  return `### ¿Cambia el sitio?\n\n**${sitio ? 'Sí' : 'No'}**: ${decision}.\n\n${aviso ? `⚠️ ${aviso}\n\n` : ''}${lista}\n`;
}

function main() {
  const [base, head] = process.argv.slice(2);
  if (!base || !head) {
    throw new Error('Uso: node tools/cambios-del-sitio.mjs <base> <head>');
  }
  const resultado = decidir(base, head);
  const texto = resumen(resultado);
  console.log(texto);
  if (resultado.aviso) console.log(`::warning::${resultado.aviso}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `sitio=${resultado.sitio}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, texto);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
