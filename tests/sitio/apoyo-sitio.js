/* Apoyo de las pruebas del sitio publicado: lee las páginas HTML, el CSS y los módulos JS del
   repositorio (lo mismo que sirve Render) y resuelve sus referencias a archivos locales. */
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Dirección pública del sitio (Render). Si cambia, cambia aquí y en canonical / og:url / sitemap. */
export const BASE = 'https://web-vendingcom.onrender.com';

// publico/ es la copia que arma tools/publicar.mjs: sus páginas ya se revisan en el original.
const FUERA = new Set(['node_modules', 'coverage', 'tests', 'tools', '.git', '.github', 'publico']);

/**
 * Rutas (relativas a la raíz, con «/») de los archivos con esa extensión, sin carpetas de apoyo.
 * raiz, en esta y en las siguientes, permite leer otro árbol (el de main, ver arbolDeMain).
 */
export function archivos(extension, carpeta = '', raiz = RAIZ) {
  const encontrados = [];
  const recorrer = (dir) => {
    for (const nombre of readdirSync(join(raiz, dir))) {
      const ruta = dir ? `${dir}/${nombre}` : nombre;
      if (FUERA.has(nombre) && !dir) continue;
      if (statSync(join(raiz, ruta)).isDirectory()) {
        recorrer(ruta);
      } else if (ruta.endsWith(extension)) {
        encontrados.push(ruta);
      }
    }
  };
  recorrer(carpeta);
  return encontrados.sort();
}

export const leer = (ruta, raiz = RAIZ) => readFileSync(join(raiz, ruta), 'utf8');
export const existe = (ruta, raiz = RAIZ) => existsSync(join(raiz, ruta));

/** Documento HTML (jsdom) de una página del repositorio. */
export function documento(ruta, raiz = RAIZ) {
  return new DOMParser().parseFromString(leer(ruta, raiz), 'text/html');
}

/**
 * Resuelve una referencia (src, href, import, @import) hecha desde el archivo «desde». Devuelve
 * { ruta, version } con la ruta relativa a la raíz, o null si no es un archivo local del sitio.
 */
export function resolver(desde, referencia) {
  if (!referencia || /^(?:[a-z]+:|\/\/|#|data:)/i.test(referencia)) return null;
  const [sinAncla] = referencia.split('#');
  const [camino, consulta = ''] = sinAncla.split('?');
  if (!camino) return null;
  const ruta = camino.startsWith('/')
    ? camino.slice(1)
    : posix.normalize(posix.join(posix.dirname(desde), camino));
  const version = /(?:^|&)v=(\d+)(?:&|$)/.exec(consulta)?.[1] ?? null;
  return { ruta: ruta.endsWith('/') || ruta === '' ? `${ruta}index.html` : ruta, version };
}

/** Todas las referencias locales de una página: src y href de cualquier etiqueta. */
export function referenciasHtml(ruta, raiz = RAIZ) {
  const doc = documento(ruta, raiz);
  return [...doc.querySelectorAll('[src], [href], source[srcset]')]
    .flatMap((el) => [el.getAttribute('src'), el.getAttribute('href'), el.getAttribute('srcset')])
    .filter(Boolean)
    .map((valor) => ({ valor, ...resolver(ruta, valor.trim().split(/\s+/)[0]) }))
    .filter((r) => r.ruta);
}

/** Los @import de una hoja CSS. */
export function importsCss(ruta, raiz = RAIZ) {
  return [...leer(ruta, raiz).matchAll(/@import\s+url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => ({
    valor: m[1],
    ...resolver(ruta, m[1]),
  }));
}

/** Las url() de una hoja CSS que apuntan a archivos del sitio (no data:, ni otros dominios). */
export function urlsCss(ruta, raiz = RAIZ) {
  return [...leer(ruta, raiz).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)]
    .filter((m) => !/@import\s+$/.test(leer(ruta, raiz).slice(Math.max(0, m.index - 12), m.index)))
    .map((m) => ({ valor: m[1], ...resolver(ruta, m[1]) }))
    .filter((r) => r.ruta);
}

/** Los import / export … from / import() con texto fijo de un módulo JS. */
export function importsJs(ruta, raiz = RAIZ) {
  const codigo = leer(ruta, raiz);
  const estaticos = [...codigo.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]/g)];
  const dinamicos = [...codigo.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)];
  return [...estaticos, ...dinamicos].map((m) => ({ valor: m[1], ...resolver(ruta, m[1]) }));
}

export const relativa = (ruta) => relative(RAIZ, ruta);

/** Las cabeceras de render.yaml, en su orden: [{ ruta: '/assets/js/*', nombre, valor }]. */
export function cabecerasDeRender(raiz = RAIZ) {
  return [...leer('render.yaml', raiz).matchAll(/- path: (\S+)\n\s+name: (\S+)\n\s+value: (.+)/g)].map(([, ruta, nombre, valor]) => ({
    ruta,
    nombre,
    valor: valor.trim().replace(/^"(.*)"$/, '$1'),
  }));
}

/**
 * La cabecera que Render manda para una ruta: la primera regla de render.yaml con ese nombre que
 * coincide («/assets/js/*» vale para lo que empieza así; sin *, solo para esa ruta). null si no hay.
 */
export function cabeceraPara(camino, nombre, raiz = RAIZ) {
  const regla = cabecerasDeRender(raiz).find(
    (r) => r.nombre.toLowerCase() === nombre.toLowerCase() && (r.ruta.endsWith('*') ? camino.startsWith(r.ruta.slice(0, -1)) : camino === r.ruta),
  );
  return regla?.valor ?? null;
}

/**
 * El árbol de origin/main (lo publicado) extraído en una carpeta temporal, para comparar con lo
 * que se está cambiando. null si no hay git o no se conoce origin/main (el CI baja toda la
 * historia, con fetch-depth: 0).
 */
export function arbolDeMain() {
  try {
    execSync('git rev-parse --verify --quiet origin/main', { cwd: RAIZ, stdio: 'ignore' });
  } catch {
    return null;
  }
  const destino = mkdtempSync(join(tmpdir(), 'vc-main-'));
  execSync(`git archive origin/main | tar -x -C "${destino}"`, { cwd: RAIZ, stdio: ['ignore', 'ignore', 'inherit'] });
  return destino;
}

/**
 * El día (AAAA-MM-DD) del último commit que cambió un archivo, sin contar merges. null si no hay
 * git o la historia está recortada (un clon superficial no sabe cuándo cambió de verdad).
 */
export function fechaDelUltimoCambio(ruta) {
  try {
    const git = (...args) => execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (git('rev-parse', '--is-shallow-repository') !== 'false') return null;
    return git('log', '-1', '--no-merges', '--format=%cs', '--', ruta) || null;
  } catch {
    return null;
  }
}

/** El diccionario inglés que arma una página con sus <script src="…/i18n/en/*.js">. */
export function diccionarioDe(ruta) {
  const ventana = {};
  for (const script of documento(ruta).querySelectorAll('script[src*="i18n/en/"]')) {
    const archivo = resolver(ruta, script.getAttribute('src')).ruta;
    new Function('window', leer(archivo))(ventana);
  }
  return ventana.VC_I18N_EN ?? {};
}

/** Las claves de idioma que usa una página (data-i18n y data-i18n-attr="attr:clave"). */
export function clavesDe(ruta) {
  const doc = documento(ruta);
  const claves = [...doc.querySelectorAll('[data-i18n]')].map((el) => el.getAttribute('data-i18n'));
  for (const el of doc.querySelectorAll('[data-i18n-attr]')) {
    for (const par of el.getAttribute('data-i18n-attr').split(/[;,]/)) {
      const clave = par.split(':')[1]?.trim();
      if (clave) claves.push(clave);
    }
  }
  return claves;
}

/** Ancho y alto de un PNG, un WebP o un JPEG del repositorio (leídos de su cabecera). */
export function medidas(ruta) {
  const b = readFileSync(join(RAIZ, ruta));
  if (b.readUInt32BE(0) === 0x89504e47) {
    return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20) };
  }
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const bloque = b.toString('ascii', 12, 16);
    if (bloque === 'VP8X') {
      return { ancho: 1 + b.readUIntLE(24, 3), alto: 1 + b.readUIntLE(27, 3) };
    }
    if (bloque === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return { ancho: 1 + (bits & 0x3fff), alto: 1 + ((bits >> 14) & 0x3fff) };
    }
    return { ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff };
  }
  for (let i = 2; i < b.length; ) {
    const marca = b.readUInt16BE(i);
    if (marca >= 0xffc0 && marca <= 0xffc2) {
      return { ancho: b.readUInt16BE(i + 7), alto: b.readUInt16BE(i + 5) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`No sé leer las medidas de ${ruta}`);
}

export const peso = (ruta) => statSync(join(RAIZ, ruta)).size;
