/* Vigilancia de producción (tools/vigilar-produccion.mjs): que el sitio en vivo sea lo que dice el
   repositorio. Contra un Render de mentira (pedir simulado) se comprueba que detecta cada desvío:
   un archivo distinto, una cabecera que falta o cambió, algo de desarrollo a la vista y un
   security.txt por vencer. Y contra tools/servidor-local.py sirviendo lo publicado, que todo pasa. */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { listar, publicar } from '../../tools/publicar.mjs';
import {
  DIAS_MINIMOS,
  URL_PRODUCCION,
  cabecerasPara,
  comprobar,
  diasHastaQueVenza,
  muestraDeCabeceras,
  opciones,
  reglasDeRender,
  resumen,
  rutasDeDesarrollo,
} from '../../tools/vigilar-produccion.mjs';
import { RAIZ, leer } from '../sitio/apoyo-sitio.js';

const REGLAS = reglasDeRender(leer('render.yaml'));
const HOY = Date.parse('2026-10-18T12:00:00Z');
const URL = 'https://sitio.ejemplo';

let temporal;
let carpeta;

beforeAll(() => {
  temporal = mkdtempSync(join(tmpdir(), 'vc-vigilancia-'));
  carpeta = join(temporal, 'publico');
  publicar(RAIZ, carpeta);
});

afterAll(() => rmSync(temporal, { recursive: true, force: true }));

/**
 * Un Render de mentira: sirve lo publicado con las cabeceras de render.yaml y la 404 para lo demás.
 * cambios: { '/ruta': { cuerpo?, estado?, cabeceras? } } altera lo que responde una ruta.
 */
function renderSimulado(cambios = {}) {
  return vi.fn(async (direccion) => {
    const camino = new globalThis.URL(direccion).pathname;
    const propio = cambios[camino] ?? {};
    const archivo = camino.slice(1) || 'index.html';
    const hay = listar(carpeta).includes(archivo);
    const cuerpo = propio.cuerpo ?? readFileSync(join(carpeta, hay ? archivo : '404.html'));
    const cabeceras = { ...cabecerasPara(camino, REGLAS), ...propio.cabeceras };
    for (const [nombre, valor] of Object.entries(cabeceras)) if (valor === null) delete cabeceras[nombre];
    return new Response(cuerpo, { status: propio.estado ?? (hay ? 200 : 404), headers: cabeceras });
  });
}

const desarrollo = rutasDeDesarrollo(['package.json', 'tests/a.test.js', 'tools/x.mjs', 'index.html', 'pages/a.html']);
const vigilar = (pedir, extra = {}) => comprobar({ url: URL, carpeta, reglas: REGLAS, desarrollo, pedir, ahora: () => HOY, dormir: async () => {}, ...extra });
const fallos = (resultados) => resultados.filter((r) => !r.ok).map((r) => `${r.grupo} · ${r.ruta}: ${r.detalle}`);

describe('render.yaml y las rutas que se miran', () => {
  it('lee las reglas de render.yaml: la CSP, los permisos y la caché', () => {
    const nombres = REGLAS.map((r) => r.nombre);
    expect(nombres).toEqual(expect.arrayContaining(['Content-Security-Policy', 'Permissions-Policy', 'Cache-Control', 'Content-Type']));
    expect(REGLAS.find((r) => r.nombre === 'Content-Security-Policy').valor).toMatch(/^default-src 'self';/);
  });

  it('cabecerasPara: de cada nombre, la primera regla que coincide', () => {
    const reglas = [
      { ruta: '/a/*', nombre: 'Cache-Control', valor: 'uno' },
      { ruta: '/*', nombre: 'cache-control', valor: 'dos' },
      { ruta: '/m.json', nombre: 'Content-Type', valor: 'tres' },
    ];
    expect(cabecerasPara('/a/x.js', reglas)).toEqual({ 'Cache-Control': 'uno' });
    expect(cabecerasPara('/b', reglas)).toEqual({ 'cache-control': 'dos' });
    expect(cabecerasPara('/m.json', reglas)).toEqual({ 'cache-control': 'dos', 'Content-Type': 'tres' });
    expect(cabecerasPara('/m.json.bak', reglas)).toEqual({ 'cache-control': 'dos' });
  });

  it('mira la portada, un archivo de cada regla con *, cada ruta exacta y una que no existe', () => {
    const muestra = muestraDeCabeceras(REGLAS, listar(carpeta), '/nada');
    expect(muestra[0]).toBe('/');
    expect(muestra.at(-1)).toBe('/nada');
    expect(muestra).toContain('/site.webmanifest');
    for (const prefijo of ['/assets/js/', '/assets/css/', '/assets/i18n/', '/assets/fonts/', '/assets/images/']) {
      expect(muestra.filter((c) => c.startsWith(prefijo)), prefijo).toHaveLength(1);
    }
  });

  it('lo de desarrollo: un archivo por entrada que no se publica, y node_modules', () => {
    expect(desarrollo).toEqual(['/package.json', '/tests/a.test.js', '/tools/x.mjs', '/node_modules/vitest/package.json']);
  });

  it('cuenta los días que le quedan a security.txt', () => {
    expect(diasHastaQueVenza('Contact: x\nExpires: 2026-11-18T12:00:00.000Z\n', HOY)).toBe(31);
    expect(diasHastaQueVenza('Expires: 2026-10-01T00:00:00Z', HOY)).toBeLessThan(0);
    expect(diasHastaQueVenza('<html>404</html>', HOY)).toBeNull();
    expect(diasHastaQueVenza('Expires: mañana', HOY)).toBeNull();
  });
});

describe('comprobar contra un Render de mentira', () => {
  it('si producción es igual al repositorio, todo pasa', async () => {
    const resultados = await vigilar(renderSimulado());
    expect(fallos(resultados)).toEqual([]);
    const grupos = new Set(resultados.map((r) => r.grupo));
    expect([...grupos]).toEqual(['publicados', 'cabeceras', 'desarrollo', 'security.txt']);
    expect(resultados.filter((r) => r.grupo === 'publicados')).toHaveLength(listar(carpeta).length);
  });

  it('detecta un archivo publicado distinto o que no responde', async () => {
    const resultados = await vigilar(renderSimulado({ '/index.html': { cuerpo: 'otra cosa' }, '/robots.txt': { estado: 500 } }));
    expect(fallos(resultados)).toEqual(['publicados · /index.html: distinto del repositorio', 'publicados · /robots.txt: responde 500']);
  });

  it('detecta una cabecera que el panel no manda o con otro valor', async () => {
    const resultados = await vigilar(
      renderSimulado({
        '/': { cabeceras: { 'Permissions-Policy': null } },
        '/site.webmanifest': { cabeceras: { 'Content-Type': 'binary/octet-stream' } },
      }),
    );
    expect(fallos(resultados)).toEqual([
      '/ · Permissions-Policy: en vivo: (no la manda)',
      '/site.webmanifest · Content-Type: en vivo: binary/octet-stream',
    ].map((f) => `cabeceras · ${f}`));
  });

  it('detecta algo de desarrollo a la vista (los archivos que Render guarda de despliegues viejos)', async () => {
    const resultados = await vigilar(renderSimulado({ '/package.json': { cuerpo: '{}', estado: 200 } }));
    expect(fallos(resultados)).toEqual(['desarrollo · /package.json: responde 200: se ve en el sitio']);
  });

  it(`avisa si a security.txt le quedan menos de ${DIAS_MINIMOS} días`, async () => {
    const resultados = await vigilar(renderSimulado(), { ahora: () => Date.parse('2027-10-01T00:00:00Z') });
    expect(fallos(resultados)).toEqual([expect.stringMatching(/^security\.txt · \/\.well-known\/security\.txt: vence en 14 días: renueva Expires$/)]);
  });

  it('tras un push, espera a que Render termine de desplegar (y no más de lo pedido)', async () => {
    let intentos = 0;
    const despliega = renderSimulado();
    const pedir = vi.fn(async (direccion) => {
      if (new globalThis.URL(direccion).pathname === '/index.html') intentos++;
      return intentos < 3 && new globalThis.URL(direccion).pathname === '/index.html' ? new Response('vieja', { status: 200 }) : despliega(direccion);
    });
    let reloj = HOY;
    const dormir = vi.fn(async (ms) => {
      reloj += ms;
    });
    const resultados = await vigilar(pedir, { esperar: 600, ahora: () => reloj, dormir });
    expect(fallos(resultados)).toEqual([]);
    expect(dormir).toHaveBeenCalledTimes(2);

    intentos = 0;
    const sinEspera = await vigilar(pedir, { esperar: 0 });
    expect(fallos(sinEspera)).toEqual(['publicados · /index.html: distinto del repositorio']);

    intentos = -100;
    reloj = HOY;
    dormir.mockClear();
    const agotado = await vigilar(pedir, { esperar: 40, ahora: () => reloj, dormir });
    expect(dormir).toHaveBeenCalledTimes(2);
    expect(fallos(agotado)).toEqual(['publicados · /index.html: distinto del repositorio']);
  });
});

describe('resumen y opciones', () => {
  it('el resumen cuenta por grupo y detalla lo que falla', () => {
    const texto = resumen([
      { grupo: 'publicados', ruta: '/a', ok: true, detalle: '' },
      { grupo: 'desarrollo', ruta: '/package.json', ok: false, detalle: 'responde 200' },
    ], URL);
    expect(texto).toContain('| publicados | 1 de 1 | ✅ |');
    expect(texto).toContain('| desarrollo | 0 de 1 | ❌ |');
    expect(texto).toContain('- desarrollo · `/package.json`: responde 200');
    expect(resumen([{ grupo: 'publicados', ruta: '/a', ok: true, detalle: '' }], URL)).toContain('Producción es igual al repositorio.');
  });

  it('por defecto mira producción sin esperar; --url y --esperar lo cambian', () => {
    expect(opciones([])).toEqual({ url: URL_PRODUCCION, esperar: 0 });
    expect(opciones(['--url', 'http://127.0.0.1:8790/', '--esperar', '600'])).toEqual({ url: 'http://127.0.0.1:8790', esperar: 600 });
    expect(() => opciones(['--esperar'])).toThrow('Falta el valor de --esperar');
    expect(() => opciones(['--esperar', '-1'])).toThrow('--esperar va en segundos');
    expect(() => opciones(['--esperar', 'diez'])).toThrow('--esperar va en segundos');
  });
});

/** Un puerto libre de esta máquina. */
function puertoLibre() {
  return new Promise((listo, fallo) => {
    const servidor = createServer();
    servidor.on('error', fallo);
    servidor.listen(0, '127.0.0.1', () => {
      const { port } = servidor.address();
      servidor.close(() => listo(port));
    });
  });
}

describe('contra tools/servidor-local.py, que imita a Render', () => {
  it('lo publicado, servido con las cabeceras de render.yaml, pasa todas las comprobaciones', async () => {
    const puerto = await puertoLibre();
    const proceso = spawn('python3', ['tools/servidor-local.py', carpeta, String(puerto)], { cwd: RAIZ });
    try {
      await new Promise((listo, fallo) => {
        proceso.stdout.on('data', (trozo) => String(trozo).includes('Sirviendo') && listo());
        proceso.on('exit', (codigo) => fallo(new Error(`El servidor se cerró (${codigo})`)));
      });
      const repo = ['package.json', 'tests/a.test.js', 'tools/x.mjs', 'docs/a.md', '.github/dependabot.yml', 'index.html'];
      const resultados = await comprobar({
        url: `http://127.0.0.1:${puerto}`,
        carpeta,
        reglas: REGLAS,
        desarrollo: rutasDeDesarrollo(repo),
        ahora: () => HOY,
      });
      expect(fallos(resultados)).toEqual([]);
    } finally {
      proceso.kill();
    }
  }, 30_000);
});
