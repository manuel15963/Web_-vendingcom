/* Apoyo de las pruebas del sitio publicado: lee las páginas HTML, el CSS y los módulos JS del
   repositorio (lo mismo que sirve Render) y resuelve sus referencias a archivos locales. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** Dirección pública del sitio (Render). Si cambia, cambia aquí y en canonical / og:url / sitemap. */
export const BASE = 'https://web-vendingcom.onrender.com';

const FUERA = new Set(['node_modules', 'coverage', 'tests', 'tools', '.git', '.github']);

/** Rutas (relativas a la raíz, con «/») de los archivos con esa extensión, sin carpetas de apoyo. */
export function archivos(extension, carpeta = '') {
  const encontrados = [];
  const recorrer = (dir) => {
    for (const nombre of readdirSync(join(RAIZ, dir))) {
      const ruta = dir ? `${dir}/${nombre}` : nombre;
      if (FUERA.has(nombre) && !dir) continue;
      if (statSync(join(RAIZ, ruta)).isDirectory()) {
        recorrer(ruta);
      } else if (ruta.endsWith(extension)) {
        encontrados.push(ruta);
      }
    }
  };
  recorrer(carpeta);
  return encontrados.sort();
}

export const leer = (ruta) => readFileSync(join(RAIZ, ruta), 'utf8');
export const existe = (ruta) => existsSync(join(RAIZ, ruta));

/** Documento HTML (jsdom) de una página del repositorio. */
export function documento(ruta) {
  return new DOMParser().parseFromString(leer(ruta), 'text/html');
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
export function referenciasHtml(ruta) {
  const doc = documento(ruta);
  return [...doc.querySelectorAll('[src], [href], source[srcset]')]
    .flatMap((el) => [el.getAttribute('src'), el.getAttribute('href'), el.getAttribute('srcset')])
    .filter(Boolean)
    .map((valor) => ({ valor, ...resolver(ruta, valor.trim().split(/\s+/)[0]) }))
    .filter((r) => r.ruta);
}

/** Los @import de una hoja CSS. */
export function importsCss(ruta) {
  return [...leer(ruta).matchAll(/@import\s+url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => ({
    valor: m[1],
    ...resolver(ruta, m[1]),
  }));
}

/** Los import / export … from / import() con texto fijo de un módulo JS. */
export function importsJs(ruta) {
  const codigo = leer(ruta);
  const estaticos = [...codigo.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]/g)];
  const dinamicos = [...codigo.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)];
  return [...estaticos, ...dinamicos].map((m) => ({ valor: m[1], ...resolver(ruta, m[1]) }));
}

export const relativa = (ruta) => relative(RAIZ, ruta);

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

/** Ancho y alto de un PNG o un JPEG del repositorio (leídos de su cabecera). */
export function medidas(ruta) {
  const b = readFileSync(join(RAIZ, ruta));
  if (b.readUInt32BE(0) === 0x89504e47) {
    return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20) };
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
