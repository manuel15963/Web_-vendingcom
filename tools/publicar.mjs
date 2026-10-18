/*
 * Arma la carpeta que publica Render: solo la web, sin el resto del repositorio.
 *
 *   node tools/publicar.mjs [--salida publico]
 *
 * Render publicaba la raíz del repositorio tal cual, así que cualquiera podía abrir /package.json,
 * /tests/…, /tools/…, /.github/…, /.idea/… o /node_modules/… (Render instala las dependencias de
 * desarrollo al ver el package.json). Ahora el panel de Render corre este script (Build Command)
 * y publica solo publico/ (Publish Directory), como dice render.yaml.
 * Entran las páginas (index.html, pages/), assets/ y lo que el navegador o un buscador piden en la
 * raíz: 404, favicon, robots, sitemap, manifiesto y /.well-known/security.txt. Se quedan fuera los
 * archivos que crea el sistema operativo (.DS_Store…). Si una página nueva necesita un archivo de
 * otra carpeta, se añade a PUBLICADOS: tests/tools/publicar.test.js comprueba que lo publicado no
 * pide nada que se haya quedado fuera.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Lo único que se publica (relativo a la raíz del repositorio). */
export const PUBLICADOS = [
  'index.html',
  '404.html',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  'site.webmanifest',
  '.well-known',
  'assets',
  'pages',
];

/** Archivos que crea el sistema operativo y nunca son parte del sitio. */
export const DESCARTADOS = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini']);

/** true si «ruta» es «carpeta» o está dentro de ella. */
const dentroDe = (ruta, carpeta) => {
  const camino = relative(carpeta, ruta);
  return camino === '' || (!camino.startsWith('..') && !camino.startsWith(sep) && !/^[A-Za-z]:/.test(camino));
};

/**
 * Comprueba que la carpeta de salida se puede vaciar sin peligro: ni la raíz ni una carpeta que la
 * contenga (se borraría el repositorio), ni una carpeta de lo publicado (se copiaría en sí misma).
 */
export function comprobarSalida(raiz, salida) {
  const r = resolve(raiz);
  const s = resolve(salida);
  if (dentroDe(r, s)) {
    throw new Error(`La salida (${salida}) no puede ser la raíz del repositorio ni una carpeta que la contenga.`);
  }
  const fuente = PUBLICADOS.find((nombre) => dentroDe(s, join(r, nombre)));
  if (fuente) {
    throw new Error(`La salida (${salida}) no puede estar dentro de lo que se publica (${fuente}).`);
  }
}

/** Las rutas (relativas, con «/») de todos los archivos de una carpeta, ordenadas. */
export function listar(carpeta) {
  const encontrados = [];
  const recorrer = (dir) => {
    for (const nombre of readdirSync(join(carpeta, dir))) {
      const ruta = dir ? `${dir}/${nombre}` : nombre;
      if (statSync(join(carpeta, ruta)).isDirectory()) {
        recorrer(ruta);
      } else {
        encontrados.push(ruta);
      }
    }
  };
  recorrer('');
  return encontrados.sort();
}

/** Vacía «salida» y copia en ella lo publicado. Devuelve la lista de archivos copiados. */
export function publicar(raiz = RAIZ, salida = join(raiz, 'publico')) {
  comprobarSalida(raiz, salida);
  const faltan = PUBLICADOS.filter((nombre) => !existsSync(join(raiz, nombre)));
  if (faltan.length) {
    throw new Error(`Faltan en el repositorio: ${faltan.join(', ')}.`);
  }
  rmSync(salida, { recursive: true, force: true });
  mkdirSync(salida, { recursive: true });
  for (const nombre of PUBLICADOS) {
    cpSync(join(raiz, nombre), join(salida, nombre), {
      recursive: true,
      filter: (origen) => !DESCARTADOS.has(basename(origen)),
    });
  }
  return listar(salida);
}

/** Las opciones de la línea de órdenes: { salida }. */
export function opciones(argv) {
  const i = argv.indexOf('--salida');
  if (i !== -1 && !argv[i + 1]) {
    throw new Error('Falta la carpeta después de --salida.');
  }
  return { salida: i === -1 ? join(RAIZ, 'publico') : resolve(argv[i + 1]) };
}

function main() {
  const { salida } = opciones(process.argv.slice(2));
  const copiados = publicar(RAIZ, salida);
  const bytes = copiados.reduce((total, ruta) => total + statSync(join(salida, ruta)).size, 0);
  const donde = relative(process.cwd(), salida);
  console.log(`Publicados ${copiados.length} archivos (${Math.round(bytes / 1024)} KB) en ${donde.startsWith('..') ? salida : donde || '.'}/`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
