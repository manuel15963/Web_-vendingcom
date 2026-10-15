/*
 * Genera assets/js/features/aurora-sky.js: el cielo del login de vendingcom-app (WebGL) para la web.
 *
 *   node tools/generar-aurora-sky.mjs "<ruta de vendingcom-app>"
 *
 * Usa el esbuild que ya tiene instalado vendingcom-app (la web no tiene build ni dependencias de
 * producción). El motor se toma tal cual del aplicativo; aquí solo se quita lo que la web no usa:
 *   · Los comentarios de los shaders. Van dentro de plantillas de texto (`...`), así que esbuild no
 *     los toca: llegaban al navegador y al compilador GLSL, que no los necesita. Eran ~1/3 del texto
 *     de cada shader y traían tildes y comillas angulares: GLSL ES 1.00 solo define caracteres
 *     ASCII en su código fuente. Las líneas del preprocesador (#define, #ifdef…) se quedan cada una
 *     en su línea; solo se quitan comentarios, sangría y líneas vacías.
 *   · Lo que el aplicativo exporta para sus pruebas: la web solo importa LoginSky y SKY_INTRO_MS.
 *   · Espacios y nombres largos del JavaScript (minificado), y los escapes \xNN de las tildes
 *     (charset utf8).
 * Las pruebas de este generador están en tests/tools/generar-aurora-sky.test.js.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Carpeta del motor dentro de vendingcom-app. */
export const CARPETA_MOTOR = 'src/app/features/auth/pages/login';

/** Los archivos del motor (login-sky.ts arrastra los otros tres). */
export const FUENTES = ['login-sky.ts', 'sky-astro.ts', 'sky-intro.ts', 'sky-place.ts'];

/** Las plantillas de login-sky.ts que son código GLSL. */
export const PLANTILLAS_GLSL = ['VERT', 'GLSL_COMMON', 'GLSL_CLOUDS', 'GLSL_ASTRO', 'FRAG', 'FRAG_ASTRO'];

/** Lo único que la web importa del motor (acceso.js y site-sky.js). */
export const EXPORTS_WEB = ['LoginSky', 'SKY_INTRO_MS'];

const SALIDA = 'assets/js/features/aurora-sky.js';

/** Índice justo después de la «}» que cierra la interpolación que empieza en i (tras «${»). */
function finInterpolacion(texto, i) {
  let profundidad = 1;
  let comilla = null;
  for (let j = i; j < texto.length; j++) {
    const c = texto[j];
    if (comilla) {
      if (c === '\\') {
        j++;
      } else if (c === comilla) {
        comilla = null;
      }
    } else if (c === '"' || c === "'") {
      comilla = c;
    } else if (c === '{') {
      profundidad++;
    } else if (c === '}' && --profundidad === 0) {
      return j + 1;
    } else if (c === '`' || c === '\n') {
      throw new Error('Interpolación con «`» o salto de línea en un shader: no se sabe limpiar.');
    }
  }
  throw new Error('Interpolación sin cerrar en un shader.');
}

/**
 * Quita de una plantilla GLSL (su texto entre las comillas «`», con sus ${...}) los comentarios
 * // y /* *\/, la sangría, los espacios del final y las líneas vacías. Las interpolaciones se dejan
 * tal cual, salvo las que están dentro de un comentario, que se van con él.
 */
export function limpiarGlsl(plantilla) {
  let sinComentarios = '';
  let i = 0;
  const saltarInterpolacion = () => {
    const fin = finInterpolacion(plantilla, i + 2);
    const trozo = plantilla.slice(i, fin);
    i = fin;
    return trozo;
  };
  while (i < plantilla.length) {
    if (plantilla.startsWith('${', i)) {
      sinComentarios += saltarInterpolacion();
    } else if (plantilla.startsWith('//', i)) {
      while (i < plantilla.length && plantilla[i] !== '\n') {
        if (plantilla.startsWith('${', i)) {
          saltarInterpolacion();
        } else {
          i++;
        }
      }
    } else if (plantilla.startsWith('/*', i)) {
      const fin = plantilla.indexOf('*/', i + 2);
      if (fin < 0) {
        throw new Error('Comentario /* sin cerrar en un shader.');
      }
      i = fin + 2;
    } else if (plantilla[i] === '\\') {
      sinComentarios += plantilla.slice(i, i + 2);
      i += 2;
    } else {
      sinComentarios += plantilla[i++];
    }
  }
  const lineas = sinComentarios
    .split('\n')
    .map((linea) => linea.trim())
    .filter(Boolean);
  // El salto de línea del principio y el del final se conservan si estaban: así cada plantilla
  // sigue empezando y terminando en línea propia cuando se encadena con otra.
  const antes = plantilla.startsWith('\n') ? '\n' : '';
  const despues = plantilla.endsWith('\n') ? '\n' : '';
  return antes + lineas.join('\n') + despues;
}

/** login-sky.ts con los comentarios fuera de sus plantillas GLSL. Falla si falta alguna. */
export function limpiarShadersDe(codigo) {
  let resultado = codigo;
  for (const nombre of PLANTILLAS_GLSL) {
    const inicio = new RegExp(`^(?:export )?const ${nombre} = \``, 'm').exec(resultado);
    if (!inicio) {
      throw new Error(`No encuentro la plantilla GLSL ${nombre} en login-sky.ts.`);
    }
    const desde = inicio.index + inicio[0].length;
    let i = desde;
    while (i < resultado.length && resultado[i] !== '`') {
      if (resultado.startsWith('${', i)) {
        i = finInterpolacion(resultado, i + 2);
      } else {
        i += resultado[i] === '\\' ? 2 : 1;
      }
    }
    if (i >= resultado.length) {
      throw new Error(`La plantilla GLSL ${nombre} no se cierra.`);
    }
    resultado = resultado.slice(0, desde) + limpiarGlsl(resultado.slice(desde, i)) + resultado.slice(i);
  }
  return resultado;
}

/** Commit de vendingcom-app del que sale el motor. Falla si sus fuentes tienen cambios sin commit. */
function commitDelMotor(app) {
  const git = (...args) => execFileSync('git', ['-C', app, ...args], { encoding: 'utf8' }).trim();
  const rutas = FUENTES.map((f) => `${CARPETA_MOTOR}/${f}`);
  if (git('status', '--porcelain', '--', ...rutas)) {
    throw new Error('El motor tiene cambios sin commit en vendingcom-app: commitéalos antes de generar.');
  }
  return git('rev-parse', '--short=8', 'HEAD');
}

function cabecera(commit) {
  return `/*
 * CIELO DE AURORA (WebGL) — ARCHIVO GENERADO, NO SE EDITA A MANO.
 *
 * Sale del aplicativo VENDINGCOM (repositorio vendingcom-app, commit ${commit}): es el mismo
 * motor que pinta el cielo del login real (${CARPETA_MOTOR}/login-sky.ts, con
 * sky-astro.ts, sky-intro.ts y sky-place.ts), empaquetado con esbuild. El código legible y sus
 * comentarios están allí; aquí va minificado, con los shaders sin comentarios y solo con lo que la
 * web importa (${EXPORTS_WEB.join(' y ')}). No arrastra Angular ni ninguna librería: solo WebGL 1
 * y matemática. Sin red, sin eval ni workers: cumple la CSP del sitio. Lo usan
 * assets/js/features/acceso.js (página Acceso) y assets/js/shared/site-sky.js (hero).
 *
 * Para regenerarlo, desde la carpeta de este sitio:
 *   node tools/generar-aurora-sky.mjs "<ruta de vendingcom-app>"
 * y se sube la marca de caché (?v=NN) en los import que lo cargan.
 */`;
}

/** Genera el bundle y devuelve su texto (sin escribirlo). */
export async function generar(app) {
  const carpeta = join(app, CARPETA_MOTOR);
  if (!existsSync(join(carpeta, 'login-sky.ts'))) {
    throw new Error(`No encuentro ${CARPETA_MOTOR}/login-sky.ts en ${app}.`);
  }
  const esbuild = createRequire(join(app, 'package.json'))('esbuild');
  const commit = commitDelMotor(app);
  const limpiarShaders = {
    name: 'vendingcom:shaders-sin-comentarios',
    setup(build) {
      build.onLoad({ filter: /[\\/]login-sky\.ts$/ }, (args) => ({
        contents: limpiarShadersDe(readFileSync(args.path, 'utf8')),
        loader: 'ts',
      }));
    },
  };
  const resultado = await esbuild.build({
    stdin: {
      contents: `export { ${EXPORTS_WEB.join(', ')} } from './login-sky.ts';`,
      resolveDir: carpeta,
      sourcefile: 'aurora-sky-web.ts',
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    target: 'es2020',
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    banner: { js: cabecera(commit) },
    plugins: [limpiarShaders],
    write: false,
    logLevel: 'warning',
  });
  return resultado.outputFiles[0].text;
}

async function main() {
  const app = process.argv[2];
  if (!app) {
    console.error('Uso: node tools/generar-aurora-sky.mjs "<ruta de vendingcom-app>"');
    process.exit(2);
  }
  const sitio = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const salida = join(sitio, SALIDA);
  const texto = await generar(resolve(app));
  writeFileSync(salida, texto);
  console.log(`${relative(process.cwd(), salida)}: ${Buffer.byteLength(texto)} bytes`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
