/*
 * Genera assets/css/sitio.css: todas las hojas de main.css en un solo archivo.
 *
 *   node tools/generar-css.mjs
 *
 * main.css sigue siendo el manifiesto (core → components → pages → responsive) y las hojas se
 * escriben igual que siempre, cada una en su archivo. Pero el navegador no descarga los @import a
 * la vez: primero main.css y, al leerlo, las 23 hojas, todo antes de poder pintar la página. Las
 * páginas cargan sitio.css, que es lo mismo en una sola petición. Este generador:
 *   · pega las hojas en el orden de los @import de main.css (la cascada no cambia);
 *   · corrige las url() relativas, que pasan de la carpeta de cada hoja a assets/css/;
 *   · quita comentarios, sangría y líneas vacías, sin tocar nada entre comillas.
 * No reordena ni reescribe reglas: solo eso. Después de cambiar una hoja hay que volver a generar y
 * subir el ?v= de sitio.css en las páginas (lo exigen tests/tools/generar-css.test.js, que compara
 * sitio.css con lo que generaría, y tests/sitio/cache.test.js).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ENTRADA = 'assets/css/main.css';
export const SALIDA = 'assets/css/sitio.css';

const CABECERA =
  '/* VENDINGCOM · sitio.css — GENERADO por tools/generar-css.mjs desde assets/css/main.css y sus hojas.\n' +
  '   No se edita a mano: se cambia la hoja que toca y se vuelve a generar. */\n';

/** Índice del final de la cadena que empieza en i (la comilla de apertura), contando escapes. */
function finDeCadena(css, i) {
  const comilla = css[i];
  for (let j = i + 1; j < css.length; j++) {
    if (css[j] === '\\') {
      j++;
    } else if (css[j] === comilla) {
      return j + 1;
    }
  }
  throw new Error('Cadena sin cerrar en el CSS.');
}

/** Quita los comentarios /* … *\/ del CSS; lo que va entre comillas no se toca. */
export function quitarComentarios(css) {
  let salida = '';
  let i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") {
      const fin = finDeCadena(css, i);
      salida += css.slice(i, fin);
      i = fin;
    } else if (css.startsWith('/*', i)) {
      const fin = css.indexOf('*/', i + 2);
      if (fin === -1) throw new Error('Comentario sin cerrar en el CSS.');
      i = fin + 2;
    } else {
      salida += c;
      i++;
    }
  }
  return salida;
}

/** Sin comentarios, sin sangría, sin espacios al final y sin líneas vacías. */
export function compactar(css) {
  return quitarComentarios(css)
    .split('\n')
    .map((linea) => linea.trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Corrige las url() relativas de una hoja que estaba en la carpeta «desde» para que sigan
 * apuntando al mismo archivo desde la carpeta «hacia». data:, http(s):, //, /… y # no cambian.
 */
export function reubicarUrls(css, desde, hacia) {
  return css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (todo, comilla, destino) => {
    if (/^(?:[a-z]+:|\/|#)/i.test(destino)) return todo;
    const nuevo = posix.relative(hacia, posix.normalize(posix.join(desde, destino)));
    return `url(${comilla}${nuevo}${comilla})`;
  });
}

/** Las hojas de main.css, en orden: rutas desde la raíz del sitio, sin ?v=. */
export function hojas(manifiesto) {
  return [...manifiesto.matchAll(/@import\s+url\(\s*["']?([^"'?)]+)(?:\?[^"')]*)?["']?\s*\)\s*;/g)].map((m) =>
    posix.join(posix.dirname(ENTRADA), m[1]),
  );
}

/** El contenido de sitio.css para el sitio que está en «raiz». */
export function generar(raiz) {
  const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');
  const partes = hojas(leer(ENTRADA)).map((hoja) => {
    const css = leer(hoja);
    if (/@import\b/.test(quitarComentarios(css))) {
      throw new Error(`${hoja} tiene su propio @import: solo main.css importa hojas.`);
    }
    return compactar(reubicarUrls(css, posix.dirname(hoja), posix.dirname(SALIDA)));
  });
  return `${CABECERA}${partes.join('\n')}\n`;
}

function main() {
  const sitio = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const texto = generar(sitio);
  writeFileSync(join(sitio, SALIDA), texto);
  console.log(`${relative(process.cwd(), join(sitio, SALIDA))}: ${Buffer.byteLength(texto)} bytes`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
