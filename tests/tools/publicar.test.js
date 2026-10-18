/* Lo que publica Render (tools/publicar.mjs): solo la web. Nada del resto del repositorio
   (package.json, tests, tools, .github, node_modules…) y, a la vez, nada de lo que piden las
   páginas, sus hojas, sus módulos o el manifiesto se queda fuera. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DESCARTADOS, PUBLICADOS, comprobarSalida, listar, opciones, publicar } from '../../tools/publicar.mjs';
import { RAIZ, archivos, importsCss, importsJs, leer, referenciasHtml, resolver, urlsCss } from '../sitio/apoyo-sitio.js';

/** Un repositorio de juguete en una carpeta temporal: { ruta: contenido }. */
function repoDePrueba(contenido) {
  const raiz = mkdtempSync(join(tmpdir(), 'vc-publicar-'));
  for (const [ruta, texto] of Object.entries(contenido)) {
    mkdirSync(join(raiz, dirname(ruta)), { recursive: true });
    writeFileSync(join(raiz, ruta), texto);
  }
  return raiz;
}

const MINIMO = Object.fromEntries(
  PUBLICADOS.map((nombre) => [/\.[a-z]+$/.test(nombre) ? nombre : `${nombre}/a.txt`, nombre]),
);

describe('lo que se publica del repositorio de verdad', () => {
  let salida;
  let publicados;

  beforeAll(() => {
    salida = join(mkdtempSync(join(tmpdir(), 'vc-publico-')), 'publico');
    publicados = publicar(RAIZ, salida);
  });

  afterAll(() => rmSync(dirname(salida), { recursive: true, force: true }));

  it('en la raíz solo hay lo que se publica', () => {
    expect(readdirSync(salida).sort()).toEqual([...PUBLICADOS].sort());
  });

  it('no publica nada de desarrollo ni archivos del sistema', () => {
    for (const ruta of ['package.json', 'package-lock.json', 'render.yaml', 'README.md', 'node_modules', 'tests', 'tools', 'docs', '.github', '.idea', 'coverage']) {
      expect(existsSync(join(salida, ruta)), ruta).toBe(false);
    }
    expect(publicados.filter((ruta) => DESCARTADOS.has(ruta.split('/').at(-1)))).toEqual([]);
  });

  it('publica las páginas, los recursos y security.txt', () => {
    expect(publicados).toEqual(expect.arrayContaining(['index.html', '404.html', 'pages/contacto/index.html', '.well-known/security.txt']));
    expect(publicados.filter((ruta) => ruta.endsWith('.html')).length).toBeGreaterThanOrEqual(13);
  });

  it('las páginas no piden nada que se haya quedado fuera (src, href y srcset)', () => {
    const faltan = archivos('.html', '', salida).flatMap((pagina) =>
      referenciasHtml(pagina, salida)
        .filter((r) => !existsSync(join(salida, r.ruta)))
        .map((r) => `${pagina} → ${r.valor}`),
    );
    expect(faltan).toEqual([]);
  });

  it('las hojas y los módulos tampoco (@import, url() e import)', () => {
    const referencias = [
      ...archivos('.css', '', salida).flatMap((hoja) => [...importsCss(hoja, salida), ...urlsCss(hoja, salida)].map((r) => ({ desde: hoja, ...r }))),
      ...archivos('.js', 'assets/js', salida).flatMap((modulo) => importsJs(modulo, salida).map((r) => ({ desde: modulo, ...r }))),
    ];
    expect(referencias.length).toBeGreaterThan(20);
    const faltan = referencias.filter((r) => r.ruta && !existsSync(join(salida, r.ruta))).map((r) => `${r.desde} → ${r.valor}`);
    expect(faltan).toEqual([]);
  });

  it('ni el manifiesto ni el sitemap (iconos y URL de las páginas)', () => {
    const iconos = JSON.parse(leer('site.webmanifest', salida)).icons.map((icono) => resolver('site.webmanifest', icono.src).ruta);
    const paginas = [...leer('sitemap.xml', salida).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => resolver('', new URL(m[1]).pathname).ruta);
    expect(iconos.length).toBeGreaterThan(0);
    expect(paginas.length).toBeGreaterThanOrEqual(12);
    expect([...iconos, ...paginas].filter((ruta) => !existsSync(join(salida, ruta)))).toEqual([]);
  });
});

describe('publicar', () => {
  it('copia lo publicado, sin archivos del sistema, y vacía la salida antes', () => {
    const raiz = repoDePrueba({
      ...MINIMO,
      'assets/.DS_Store': 'x',
      'pages/demo/Thumbs.db': 'x',
      'pages/demo/a.html': '<p>a</p>',
      'package.json': '{}',
      'tests/a.test.js': '',
    });
    try {
      const salida = join(raiz, 'publico');
      mkdirSync(salida);
      writeFileSync(join(salida, 'viejo.html'), 'de otra publicación');
      const copiados = publicar(raiz, salida);
      expect(copiados).toEqual(listar(salida));
      expect(copiados).toContain('pages/demo/a.html');
      expect(copiados).not.toContain('viejo.html');
      expect(copiados.some((ruta) => /\.DS_Store|Thumbs\.db|package\.json|tests\//.test(ruta))).toBe(false);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });

  it('avisa si falta algo de lo que se publica', () => {
    const { 'favicon.ico': _favicon, ...sinFavicon } = MINIMO;
    const raiz = repoDePrueba(sinFavicon);
    try {
      expect(() => publicar(raiz, join(raiz, 'publico'))).toThrow('Faltan en el repositorio: favicon.ico.');
      expect(existsSync(join(raiz, 'publico'))).toBe(false);
    } finally {
      rmSync(raiz, { recursive: true, force: true });
    }
  });
});

describe('comprobarSalida', () => {
  it('no deja vaciar la raíz ni una carpeta que la contenga', () => {
    expect(() => comprobarSalida('/repo', '/repo')).toThrow('no puede ser la raíz');
    expect(() => comprobarSalida('/repo', '/')).toThrow('no puede ser la raíz');
    expect(() => comprobarSalida('/a/repo', '/a')).toThrow('no puede ser la raíz');
  });

  it('no deja publicar dentro de lo que se publica', () => {
    expect(() => comprobarSalida('/repo', '/repo/assets/publico')).toThrow('dentro de lo que se publica (assets)');
    expect(() => comprobarSalida('/repo', '/repo/pages')).toThrow('(pages)');
  });

  it('acepta una carpeta propia, dentro o fuera del repositorio', () => {
    expect(() => comprobarSalida('/repo', '/repo/publico')).not.toThrow();
    expect(() => comprobarSalida('/repo', '/otra/publico')).not.toThrow();
    expect(() => comprobarSalida('/repo', '/repo-copia')).not.toThrow();
  });
});

describe('línea de órdenes', () => {
  it('por defecto publica en publico/ del repositorio; --salida la cambia', () => {
    expect(opciones([]).salida).toBe(join(RAIZ, 'publico'));
    expect(opciones(['--salida', '/tmp/x']).salida).toBe('/tmp/x');
    expect(() => opciones(['--salida'])).toThrow('Falta la carpeta');
  });

  it('node tools/publicar.mjs arma la carpeta y dice cuánto publicó', () => {
    const carpeta = mkdtempSync(join(tmpdir(), 'vc-cli-'));
    try {
      const salida = join(carpeta, 'publico');
      const r = spawnSync(process.execPath, ['tools/publicar.mjs', '--salida', salida], { cwd: RAIZ, encoding: 'utf8' });
      expect(r.status, r.stderr).toBe(0);
      expect(r.stdout).toMatch(/^Publicados \d+ archivos \(\d+ KB\) en .+publico\/\n$/);
      expect(existsSync(join(salida, 'index.html'))).toBe(true);
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });
});
