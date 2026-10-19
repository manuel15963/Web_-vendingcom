/*
 * Vigila que lo que hay en producción (Render) sea lo que dice el repositorio.
 *
 *   node tools/vigilar-produccion.mjs [--url https://web-vendingcom.onrender.com] [--esperar 600]
 *
 * El sitio de Render se creó desde el panel, que no lee render.yaml: sus cabeceras se copian a
 * mano y pueden quedar distintas sin que nadie lo note. Y Render sigue sirviendo archivos de
 * despliegues anteriores aunque ya no se publiquen. Este script comprueba en vivo:
 *   · publicados: cada archivo que arma tools/publicar.mjs es idéntico en el sitio;
 *   · cabeceras: las de render.yaml, con su valor exacto, en una ruta de cada regla y en la 404;
 *   · desarrollo: lo que no se publica (package.json, tests/, tools/…, node_modules/) da 404;
 *   · security.txt: le quedan al menos 30 días antes de vencer.
 * Con --esperar N (segundos), mientras los archivos no coincidan (Render aún despliega) vuelve a
 * mirar cada 15 s, hasta N. Escribe el resumen (también en el del job, en Actions) y sale con 1 si
 * algo falla. Lo usa .github/workflows/produccion.yml; pruebas en tests/tools/vigilar-produccion.test.js.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PUBLICADOS, RAIZ, listar, publicar } from './publicar.mjs';

export const URL_PRODUCCION = 'https://web-vendingcom.onrender.com';
/** Días que, como mínimo, le deben quedar a security.txt. */
export const DIAS_MINIMOS = 30;
const PAUSA_MS = 15_000;
const A_LA_VEZ = 8;

/** Las cabeceras de render.yaml, en su orden: [{ ruta: '/assets/js/*', nombre, valor }]. */
export function reglasDeRender(texto) {
  return [...texto.matchAll(/- path: (\S+)\n\s+name: (\S+)\n\s+value: (.+)/g)].map(([, ruta, nombre, valor]) => ({
    ruta,
    nombre,
    valor: valor.trim().replace(/^"(.*)"$/, '$1'),
  }));
}

/**
 * Las cabeceras que Render manda para un camino: de cada nombre, la primera regla que coincide
 * («/assets/js/*» vale para lo que empieza así; sin *, solo para ese camino). { nombre: valor }.
 */
export function cabecerasPara(camino, reglas) {
  const elegidas = {};
  for (const r of reglas) {
    const coincide = r.ruta.endsWith('*') ? camino.startsWith(r.ruta.slice(0, -1)) : camino === r.ruta;
    if (coincide && !Object.keys(elegidas).some((n) => n.toLowerCase() === r.nombre.toLowerCase())) {
      elegidas[r.nombre] = r.valor;
    }
  }
  return elegidas;
}

/** Un camino por regla de render.yaml (el primer archivo publicado que le toca) y una ruta que no existe. */
export function muestraDeCabeceras(reglas, publicados, inexistente = '/no-existe-vigilancia') {
  const caminos = new Set(['/']);
  for (const { ruta } of reglas) {
    if (!ruta.endsWith('*')) {
      caminos.add(ruta);
      continue;
    }
    const prefijo = ruta.slice(0, -1);
    const archivo = publicados.map((p) => `/${p}`).find((p) => p.startsWith(prefijo));
    if (archivo) caminos.add(archivo);
  }
  return [...caminos, inexistente];
}

/**
 * Lo que no se publica y no debe verse: un archivo de cada carpeta o archivo de la raíz del
 * repositorio que no está en PUBLICADOS, y node_modules/ (Render lo instala al desplegar).
 */
export function rutasDeDesarrollo(archivosDelRepo) {
  const porEntrada = new Map();
  for (const archivo of [...archivosDelRepo].sort()) {
    const entrada = archivo.split('/')[0];
    if (PUBLICADOS.includes(entrada) || porEntrada.has(entrada)) continue;
    porEntrada.set(entrada, archivo);
  }
  return [...porEntrada.values(), 'node_modules/vitest/package.json'].map((r) => `/${r}`);
}

/** Días que le quedan a un security.txt (por su campo Expires), o null si no lo trae. */
export function diasHastaQueVenza(texto, ahora) {
  const expira = /^Expires:\s*(\S+)\s*$/m.exec(texto)?.[1];
  const fecha = expira ? new Date(expira).getTime() : Number.NaN;
  return Number.isNaN(fecha) ? null : Math.floor((fecha - ahora) / 86_400_000);
}

const huella = (bytes) => createHash('sha256').update(bytes).digest('hex');
const conMarca = (camino, marca) => `${camino}${camino.includes('?') ? '&' : '?'}vigilancia=${marca}`;

/** Ejecuta las tareas de a pocas a la vez y devuelve sus resultados en orden. */
async function aLaVez(elementos, tarea) {
  const resultados = new Array(elementos.length);
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < elementos.length) {
      const i = siguiente++;
      resultados[i] = await tarea(elementos[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, elementos.length) }, trabajador));
  return resultados;
}

/** Compara cada archivo publicado con el del sitio: los que no coinciden, con su motivo. */
async function compararPublicados({ url, carpeta, publicados, pedir, marca }) {
  const resultados = await aLaVez(publicados, async (ruta) => {
    const respuesta = await pedir(url + conMarca(`/${ruta}`, marca));
    if (respuesta.status !== 200) return { grupo: 'publicados', ruta: `/${ruta}`, ok: false, detalle: `responde ${respuesta.status}` };
    const vivo = Buffer.from(await respuesta.arrayBuffer());
    const igual = huella(vivo) === huella(readFileSync(join(carpeta, ruta)));
    return { grupo: 'publicados', ruta: `/${ruta}`, ok: igual, detalle: igual ? '' : 'distinto del repositorio' };
  });
  return resultados;
}

/**
 * Todas las comprobaciones. pedir (fetch), ahora y dormir se pueden cambiar en las pruebas.
 * Devuelve [{ grupo, ruta, ok, detalle }].
 */
export async function comprobar({
  url = URL_PRODUCCION,
  carpeta,
  reglas,
  desarrollo,
  esperar = 0,
  pedir = fetch,
  ahora = Date.now,
  dormir = (ms) => new Promise((r) => setTimeout(r, ms)),
}) {
  const publicados = listar(carpeta);
  const inicio = ahora();
  let publicadosOk;
  for (;;) {
    publicadosOk = await compararPublicados({ url, carpeta, publicados, pedir, marca: ahora() });
    if (publicadosOk.every((r) => r.ok) || ahora() - inicio + PAUSA_MS > esperar * 1000) break;
    await dormir(PAUSA_MS);
  }
  const marca = ahora();

  const cabeceras = [];
  for (const camino of muestraDeCabeceras(reglas, publicados, `/no-existe-vigilancia-${marca}`)) {
    const respuesta = await pedir(url + conMarca(camino, marca));
    await respuesta.arrayBuffer();
    for (const [nombre, valor] of Object.entries(cabecerasPara(camino, reglas))) {
      const vivo = respuesta.headers.get(nombre);
      const ok = vivo === valor;
      cabeceras.push({ grupo: 'cabeceras', ruta: `${camino} · ${nombre}`, ok, detalle: ok ? '' : `en vivo: ${vivo ?? '(no la manda)'}` });
    }
  }

  const ocultos = await aLaVez(desarrollo, async (camino) => {
    const respuesta = await pedir(url + conMarca(camino, marca));
    await respuesta.arrayBuffer();
    const ok = respuesta.status === 404;
    return { grupo: 'desarrollo', ruta: camino, ok, detalle: ok ? '' : `responde ${respuesta.status}: se ve en el sitio` };
  });

  const respuesta = await pedir(url + conMarca('/.well-known/security.txt', marca));
  const dias = diasHastaQueVenza(await respuesta.text(), ahora());
  const vence = {
    grupo: 'security.txt',
    ruta: '/.well-known/security.txt',
    ok: dias !== null && dias >= DIAS_MINIMOS,
    detalle: dias === null ? 'sin Expires' : `vence en ${dias} días${dias < DIAS_MINIMOS ? ': renueva Expires' : ''}`,
  };

  return [...publicadosOk, ...cabeceras, ...ocultos, vence];
}

/** El resumen en Markdown: cuántas comprobaciones pasan por grupo y el detalle de las que fallan. */
export function resumen(resultados, url) {
  const grupos = [...new Set(resultados.map((r) => r.grupo))];
  const fallan = resultados.filter((r) => !r.ok);
  const filas = grupos.map((g) => {
    const delGrupo = resultados.filter((r) => r.grupo === g);
    const bien = delGrupo.filter((r) => r.ok).length;
    return `| ${g} | ${bien} de ${delGrupo.length} | ${bien === delGrupo.length ? '✅' : '❌'} |`;
  });
  const detalle = fallan.length
    ? ['', '**Lo que falla:**', '', ...fallan.map((r) => `- ${r.grupo} · \`${r.ruta}\`: ${r.detalle}`)]
    : ['', 'Producción es igual al repositorio.'];
  return ['## Producción', '', `Sitio: ${url}`, '', '| Comprobación | Bien | |', '| --- | ---: | --- |', ...filas, ...detalle, ''].join('\n');
}

/** Las opciones de la línea de órdenes: { url, esperar }. */
export function opciones(argv) {
  const valor = (nombre) => {
    const i = argv.indexOf(nombre);
    if (i === -1) return null;
    if (!argv[i + 1]) throw new Error(`Falta el valor de ${nombre}.`);
    return argv[i + 1];
  };
  const esperar = Number(valor('--esperar') ?? 0);
  if (!Number.isInteger(esperar) || esperar < 0) throw new Error('--esperar va en segundos (un entero ≥ 0).');
  return { url: (valor('--url') ?? URL_PRODUCCION).replace(/\/$/, ''), esperar };
}

async function main() {
  const { url, esperar } = opciones(process.argv.slice(2));
  const temporal = mkdtempSync(join(tmpdir(), 'vigilancia-'));
  try {
    const carpeta = join(temporal, 'publico');
    publicar(RAIZ, carpeta);
    const reglas = reglasDeRender(readFileSync(join(RAIZ, 'render.yaml'), 'utf8'));
    const repo = execFileSync('git', ['ls-files'], { cwd: RAIZ, encoding: 'utf8' }).split('\n').filter(Boolean);
    const resultados = await comprobar({ url, carpeta, reglas, desarrollo: rutasDeDesarrollo(repo), esperar });
    const texto = resumen(resultados, url);
    console.log(texto);
    if (process.env.GITHUB_STEP_SUMMARY && existsSync(dirname(process.env.GITHUB_STEP_SUMMARY))) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, texto);
    }
    for (const r of resultados.filter((x) => !x.ok)) console.log(`::error::${r.grupo} · ${r.ruta}: ${r.detalle}`);
    process.exitCode = resultados.every((r) => r.ok) ? 0 : 1;
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
