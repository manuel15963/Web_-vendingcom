/*
 * Compara cómo se ve el sitio en dos servidores («antes» y «después») con capturas de Chrome.
 *
 *   node tools/capturas.mjs --antes http://127.0.0.1:8792 --despues http://127.0.0.1:8790 [--salida capturas] [--estricto]
 *
 * Fotografía cada página que se publica (las de paginasDelSitio) en escritorio, tablet y móvil, en los
 * dos servidores, y las compara píxel a píxel (pixelmatch). Deja en --salida:
 *   antes/ y despues/  las capturas;
 *   diferencias/       las que cambian, con los píxeles distintos en rojo;
 *   resumen.md         la tabla de resultados (también va al resumen del job si corre en Actions).
 * Las diferencias visuales solo se informan (sale con 0); con --estricto, también fallan. Si la
 * herramienta no pudo fotografiar o comparar alguna página, sale con 1: un fallo de ejecución no
 * puede pasar por «sin cambios».
 *
 * Para que solo cambie lo que cambió el código: «reducir movimiento» (sin animaciones ni la
 * aparición al desplazarse), sin WebGL (el cielo queda con su respaldo CSS, que no se mueve) y el
 * suavizado de bordes no cuenta como diferencia (includeAA: false).
 * Lo usa .github/workflows/visual.yml con tools/servidor-local.py; sus pruebas están en
 * tests/tools/capturas.test.js. Chrome: la variable CHROME o el de siempre en macOS y Linux.
 */
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

export const ANCHOS = [
  { nombre: 'escritorio', etiqueta: 'Escritorio', ancho: 1440, alto: 900, movil: false },
  { nombre: 'tablet', etiqueta: 'Tablet', ancho: 820, alto: 1180, movil: false },
  { nombre: 'movil', etiqueta: 'Móvil', ancho: 390, alto: 844, movil: true },
];
/** Tope del alto de una captura (px CSS): las páginas más largas no pasan de ~7000. */
export const ALTO_MAXIMO = 12000;

// Solo lo que publica Render: ni docs/ (el muestrario del tema) ni publico/ (la copia que arma
// tools/publicar.mjs, que el CI sirve en la raíz).
const FUERA = new Set(['node_modules', 'coverage', 'tests', 'tools', '.git', '.github', 'docs', 'publico', 'capturas', 'lighthouse']);

/** Las páginas del sitio como rutas de URL ('/', '/pages/demo/', '/pages/demo/maquinas.html'…). */
export function paginasDelSitio(raiz) {
  const paginas = [];
  const recorrer = (dir) => {
    for (const nombre of readdirSync(join(raiz, dir)).sort()) {
      const ruta = dir ? `${dir}/${nombre}` : nombre;
      if (FUERA.has(nombre)) continue;
      if (statSync(join(raiz, ruta)).isDirectory()) recorrer(ruta);
      else if (ruta.endsWith('.html')) paginas.push(`/${ruta.replace(/(^|\/)index\.html$/, '$1')}`);
    }
  };
  recorrer('');
  return paginas.sort();
}

/** Nombre de archivo de una captura: '/pages/demo/' + escritorio → 'pages-demo-escritorio.png'. */
export function nombreArchivo(pagina, ancho) {
  const base = pagina.replace(/\.html$/, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'inicio';
  return `${base}-${ancho}.png`;
}

/**
 * Compara dos PNG (objetos de pngjs). Si miden distinto, compara la parte común y lo dice.
 * Devuelve { distintos, total, porcentaje, altoAntes, altoDespues, diferencia (PNG o null) }.
 */
export function comparar(antes, despues) {
  const ancho = Math.min(antes.width, despues.width);
  const alto = Math.min(antes.height, despues.height);
  const recorte = (png) => {
    if (png.width === ancho && png.height === alto) return png.data;
    const salida = Buffer.alloc(ancho * alto * 4);
    for (let y = 0; y < alto; y++) png.data.copy(salida, y * ancho * 4, y * png.width * 4, (y * png.width + ancho) * 4);
    return salida;
  };
  const diferencia = new PNG({ width: ancho, height: alto });
  const distintos = pixelmatch(recorte(antes), recorte(despues), diferencia.data, ancho, alto, {
    threshold: 0.1,
    includeAA: false,
    alpha: 0.2,
  });
  const mismoTamano = antes.width === despues.width && antes.height === despues.height;
  return {
    distintos,
    total: ancho * alto,
    porcentaje: (100 * distintos) / (ancho * alto),
    altoAntes: antes.height,
    altoDespues: despues.height,
    diferencia: distintos > 0 || !mismoTamano ? diferencia : null,
  };
}

/** Lo que dice una celda de la tabla para un resultado. */
export function celda(r) {
  if (r.error) return `⚠️ ${r.error}`;
  const alto = r.altoAntes === r.altoDespues ? '' : ` · alto ${r.altoAntes}→${r.altoDespues} px`;
  if (r.distintos === 0 && !alto) return 'igual';
  const porcentaje = r.porcentaje > 0 && r.porcentaje < 0.01 ? '< 0.01' : r.porcentaje.toLocaleString('es-PE', { maximumFractionDigits: 2 });
  return `**cambia** ${porcentaje} %${alto}`;
}

/** El resumen en Markdown: una fila por página, una columna por ancho. */
export function resumen(resultados) {
  const paginas = [...new Set(resultados.map((r) => r.pagina))];
  const cambian = resultados.filter((r) => celda(r) !== 'igual');
  const fallidas = resultados.filter((r) => r.error);
  const filas = paginas.map((pagina) => {
    const de = (ancho) => resultados.find((r) => r.pagina === pagina && r.ancho === ancho);
    return `| \`${pagina}\` | ${ANCHOS.map((a) => (de(a.nombre) ? celda(de(a.nombre)) : '—')).join(' | ')} |`;
  });
  return [
    '## Comparación visual con la rama base',
    '',
    ...(fallidas.length ? [`❌ La herramienta no pudo comparar **${fallidas.length}** capturas (⚠️ en la tabla): el job falla hasta corregirlo.`, ''] : []),
    cambian.length === 0
      ? `✅ Las ${paginas.length} páginas se ven igual en los ${ANCHOS.length} anchos.`
      : `👀 Cambian **${cambian.length}** de ${resultados.length} capturas (${paginas.length} páginas × ${ANCHOS.length} anchos). Revisa que sean las que tocaba el PR: un cambio en páginas que el PR no tocó suele ser un CSS que se filtra.`,
    '',
    `| Página | ${ANCHOS.map((a) => `${a.etiqueta} (${a.ancho} px)`).join(' | ')} |`,
    `| --- | ${ANCHOS.map(() => '---').join(' | ')} |`,
    ...filas,
    '',
    'Capturas y diferencias (en rojo): artefacto **capturas** de esta corrida. Sin animaciones ni WebGL; el suavizado de bordes no cuenta.',
    '',
  ].join('\n');
}

/**
 * El código de salida: 1 si alguna captura falló (la herramienta no pudo hacer su trabajo) o, con
 * --estricto, si alguna cambia; 0 si solo hay diferencias que informar o ninguna.
 */
export function codigoDeSalida(resultados, estricto = false) {
  if (resultados.some((r) => r.error)) return 1;
  return estricto && resultados.some((r) => celda(r) !== 'igual') ? 1 : 0;
}

/** --antes URL --despues URL [--salida carpeta] [--estricto]. */
export function argumentos(argv) {
  const valor = (nombre) => {
    const i = argv.indexOf(`--${nombre}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const antes = valor('antes');
  const despues = valor('despues');
  if (!antes || !despues) throw new Error('Uso: node tools/capturas.mjs --antes URL --despues URL [--salida carpeta] [--estricto]');
  return { antes: antes.replace(/\/$/, ''), despues: despues.replace(/\/$/, ''), salida: valor('salida') ?? 'capturas', estricto: argv.includes('--estricto') };
}

/** La ruta de Chrome: la variable CHROME o la de siempre según el sistema. */
export function rutaDeChrome(entorno = process.env, plataforma = process.platform) {
  if (entorno.CHROME) return entorno.CHROME;
  return plataforma === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome';
}

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/** Abre Chrome sin ventana y devuelve { cdp(método, parámetros), cerrar() }. */
async function abrirChrome() {
  const puerto = 9300 + Math.floor(Math.random() * 600);
  const perfil = mkdtempSync(join(tmpdir(), 'capturas-'));
  const banderas = [
    '--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, '--hide-scrollbars',
    '--disable-webgl', '--disable-3d-apis', '--force-color-profile=srgb', '--no-first-run', 'about:blank',
  ];
  if (process.platform === 'linux') banderas.unshift('--no-sandbox');
  const chrome = spawn(rutaDeChrome(), banderas, { stdio: 'ignore' });
  let pagina;
  for (let i = 0; i < 100 && !pagina; i++) {
    await dormir(150);
    try {
      pagina = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()).find((t) => t.type === 'page');
    } catch {
      /* Chrome aún arranca */
    }
  }
  if (!pagina) throw new Error('Chrome no arrancó (¿variable CHROME?)');
  const ws = new WebSocket(pagina.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0;
  const pendientes = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pendientes.has(m.id)) {
      pendientes.get(m.id)(m);
      pendientes.delete(m.id);
    }
  });
  const cdp = (method, params = {}) =>
    new Promise((ok, mal) => {
      const n = ++id;
      pendientes.set(n, (m) => (m.error ? mal(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  return {
    cdp,
    cerrar: async () => {
      ws.close();
      const cerrado = new Promise((r) => chrome.once('exit', r));
      chrome.kill();
      await Promise.race([cerrado, dormir(3000)]);
      rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}

/** Captura una página entera (hasta ALTO_MAXIMO) con el ancho dado. */
async function capturar(cdp, url, { ancho, alto, movil }) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: movil });
  await cdp('Page.navigate', { url });
  await dormir(600);
  await cdp('Runtime.evaluate', {
    expression: "new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })))",
    awaitPromise: true,
  });
  await cdp('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true });
  await dormir(800);
  const { result } = await cdp('Runtime.evaluate', { expression: 'Math.ceil(document.documentElement.scrollHeight)', returnByValue: true });
  const total = Math.min(result.value, ALTO_MAXIMO);
  const foto = await cdp('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: ancho, height: total, scale: 1 },
  });
  return Buffer.from(foto.data, 'base64');
}

async function main() {
  const { antes, despues, salida, estricto } = argumentos(process.argv.slice(2));
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const paginas = paginasDelSitio(raiz);
  for (const carpeta of ['antes', 'despues', 'diferencias']) mkdirSync(join(salida, carpeta), { recursive: true });
  const chrome = await abrirChrome();
  const resultados = [];
  try {
    await chrome.cdp('Page.enable');
    await chrome.cdp('Network.enable');
    await chrome.cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await chrome.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    for (const pagina of paginas) {
      for (const formato of ANCHOS) {
        const archivo = nombreArchivo(pagina, formato.nombre);
        try {
          const a = await capturar(chrome.cdp, antes + pagina, formato);
          const d = await capturar(chrome.cdp, despues + pagina, formato);
          writeFileSync(join(salida, 'antes', archivo), a);
          writeFileSync(join(salida, 'despues', archivo), d);
          const r = comparar(PNG.sync.read(a), PNG.sync.read(d));
          if (r.diferencia) writeFileSync(join(salida, 'diferencias', archivo), PNG.sync.write(r.diferencia));
          resultados.push({ pagina, ancho: formato.nombre, ...r, diferencia: undefined });
        } catch (error) {
          resultados.push({ pagina, ancho: formato.nombre, error: error.message });
        }
        console.log(`${pagina} · ${formato.nombre}: ${celda(resultados.at(-1)).replace(/\*/g, '')}`);
      }
    }
  } finally {
    await chrome.cerrar();
  }
  const texto = resumen(resultados);
  writeFileSync(join(salida, 'resumen.md'), texto);
  if (process.env.GITHUB_STEP_SUMMARY && existsSync(dirname(process.env.GITHUB_STEP_SUMMARY))) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, texto);
  }
  const cambian = resultados.filter((r) => celda(r) !== 'igual').length;
  console.log(`\n${cambian} de ${resultados.length} capturas cambian. Resumen: ${join(salida, 'resumen.md')}`);
  for (const r of resultados.filter((x) => x.error)) console.log(`::error::${r.pagina} (${r.ancho}): ${r.error}`);
  process.exitCode = codigoDeSalida(resultados, estricto);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
