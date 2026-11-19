/* tools/servidor-local.py sirve el sitio como Render: con TODAS las cabeceras de render.yaml
   (caché, CSP, permisos, tipo del manifiesto), la 404 propia y el POST con el cuerpo vacío. El CI
   (capturas y Lighthouse) lo usa con la carpeta publicada, que no lleva render.yaml: entonces lo
   lee del repositorio. Si el servidor no imitara las cabeceras, una CSP que bloquea algo pasaría
   el CI y fallaría en producción. */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { publicar } from '../../tools/publicar.mjs';
import { RAIZ, cabeceraPara, cabecerasDeRender, leer } from '../sitio/apoyo-sitio.js';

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

/**
 * Pide una dirección y lee la respuesta entera: { status, headers, cuerpo }. Sin leerla, fetch
 * (undici) deja la conexión a medias y, cuando el servidor (HTTP/1.0) la cierra, falla por su cuenta.
 */
async function pedir(url, opciones) {
  const respuesta = await fetch(url, opciones);
  return { status: respuesta.status, headers: respuesta.headers, cuerpo: await respuesta.text() };
}

/** Arranca tools/servidor-local.py sobre una carpeta: { base, proceso }. */
async function arrancar(sitio) {
  const puerto = await puertoLibre();
  const proceso = spawn('python3', ['tools/servidor-local.py', sitio, String(puerto)], { cwd: RAIZ });
  await new Promise((listo, fallo) => {
    let errores = '';
    proceso.stderr.on('data', (trozo) => (errores += trozo));
    proceso.stdout.on('data', (trozo) => String(trozo).includes('Sirviendo') && listo());
    proceso.on('exit', (codigo) => fallo(new Error(`El servidor se cerró (${codigo}): ${errores}`)));
  });
  return { base: `http://127.0.0.1:${puerto}`, proceso };
}

let carpeta;
let servidor;
let base;

beforeAll(async () => {
  carpeta = mkdtempSync(join(tmpdir(), 'vc-servidor-'));
  publicar(RAIZ, join(carpeta, 'publico'));
  servidor = await arrancar(join(carpeta, 'publico'));
  base = servidor.base;
}, 20_000);

afterAll(() => {
  servidor?.proceso.kill();
  rmSync(carpeta, { recursive: true, force: true });
});

describe('servidor local como Render', () => {
  it('render.yaml publica la carpeta de tools/publicar.mjs y no la raíz', () => {
    const yaml = leer('render.yaml');
    expect(yaml).toMatch(/^\s+buildCommand: node tools\/publicar\.mjs$/m);
    expect(yaml).toMatch(/^\s+staticPublishPath: publico$/m);
  });

  it('una página lleva todas las cabeceras de render.yaml para /*', async () => {
    const respuesta = await pedir(`${base}/pages/contacto/`);
    expect(respuesta.status).toBe(200);
    const generales = cabecerasDeRender().filter((r) => r.ruta === '/*');
    expect(generales.map((r) => r.nombre)).toEqual(
      expect.arrayContaining(['Content-Security-Policy', 'Permissions-Policy', 'Cross-Origin-Opener-Policy', 'X-Frame-Options']),
    );
    for (const { nombre, valor } of generales) {
      expect(respuesta.headers.get(nombre), nombre).toBe(valor);
    }
  });

  it('cada recurso, su caché; y el manifiesto, su tipo', async () => {
    const hoja = await pedir(`${base}/assets/css/sitio.css?v=1`);
    expect(hoja.headers.get('cache-control')).toBe(cabeceraPara('/assets/css/sitio.css', 'Cache-Control'));
    expect(hoja.headers.get('cache-control')).toMatch(/immutable/);
    const imagen = await pedir(`${base}/assets/images/og/vendingcom-og.jpg`);
    expect(imagen.headers.get('cache-control')).toBe(cabeceraPara('/assets/images/og/vendingcom-og.jpg', 'Cache-Control'));
    const manifiesto = await pedir(`${base}/site.webmanifest`);
    expect(manifiesto.headers.get('content-type')).toBe('application/manifest+json');
    expect(cabeceraPara('/site.webmanifest', 'Content-Type')).toBe('application/manifest+json');
    expect(cabeceraPara('/', 'Cache-Control')).toBeNull();
  });

  it('lo que no existe (o no se publica) da la 404 propia, también con la CSP', async () => {
    for (const camino of ['/no-existe', '/package.json', '/tests/', '/node_modules/']) {
      const respuesta = await pedir(base + camino);
      expect(respuesta.status, camino).toBe(404);
      expect(respuesta.cuerpo).toContain('VENDINGCOM');
      expect(respuesta.headers.get('content-security-policy')).toBe(cabeceraPara('/', 'Content-Security-Policy'));
    }
  });

  it('a un POST contesta 200 con el cuerpo vacío, como Render', async () => {
    const respuesta = await pedir(`${base}/pages/contacto/`, { method: 'POST', body: 'nombre=Ana' });
    expect(respuesta.status).toBe(200);
    expect(respuesta.cuerpo).toBe('');
  });

  it('security.txt se sirve desde /.well-known', async () => {
    const respuesta = await pedir(`${base}/.well-known/security.txt`);
    expect(respuesta.status).toBe(200);
    expect(respuesta.cuerpo).toMatch(/^Contact: mailto:/m);
  });
});

describe('servidor local con el render.yaml de la carpeta servida', () => {
  it('aplica sus reglas: un Content-Type propio manda sobre el que adivina Python, y * vale para todo', async () => {
    const sitio = mkdtempSync(join(tmpdir(), 'vc-reglas-'));
    writeFileSync(join(sitio, 'index.html'), '<p>hola</p>');
    writeFileSync(join(sitio, 'dato.txt'), 'dato');
    writeFileSync(join(sitio, 'otro.txt'), 'otro');
    writeFileSync(
      join(sitio, 'render.yaml'),
      ['    headers:', '      - path: /dato.txt', '        name: Content-Type', '        value: text/x-prueba', '      - path: /*', '        name: X-Prueba', '        value: "uno; dos"', ''].join('\n'),
    );
    const propio = await arrancar(sitio);
    try {
      const dato = await pedir(`${propio.base}/dato.txt`);
      expect(dato.headers.get('content-type')).toBe('text/x-prueba');
      expect(dato.headers.get('x-prueba')).toBe('uno; dos');
      const otro = await pedir(`${propio.base}/otro.txt`);
      expect(otro.headers.get('content-type')).toMatch(/^text\/plain/);
      expect(otro.headers.get('x-prueba')).toBe('uno; dos');
      expect(otro.headers.get('content-security-policy')).toBeNull();
    } finally {
      propio.proceso.kill();
      rmSync(sitio, { recursive: true, force: true });
    }
  });
});
