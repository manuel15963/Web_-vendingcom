/* ¿Un PR cambia el sitio? (tools/cambios-del-sitio.mjs). Si no, la revisión visual se salta: un
   PR de Dependabot, de pruebas o de documentación no gasta minutos en capturas ni Lighthouse. Si
   no se puede saber, se revisa igual. */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HERRAMIENTAS, archivosCambiados, decidir, resumen, tocaElSitio } from '../../tools/cambios-del-sitio.mjs';
import { PUBLICADOS } from '../../tools/publicar.mjs';
import { RAIZ, existe } from '../sitio/apoyo-sitio.js';

/** Un repositorio git de juguete: commit «base» con unos archivos y commit «pr» que cambia otros. */
function repoDePrueba(base, cambios) {
  const raiz = mkdtempSync(join(tmpdir(), 'vc-cambios-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=Prueba', '-c', 'user.email=prueba@ejemplo.pe', ...args], { cwd: raiz, encoding: 'utf8' }).trim();
  const escribir = (archivos) => {
    for (const [ruta, texto] of Object.entries(archivos)) {
      mkdirSync(join(raiz, dirname(ruta)), { recursive: true });
      writeFileSync(join(raiz, ruta), texto);
    }
  };
  git('init', '-q');
  escribir(base);
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  const commitBase = git('rev-parse', 'HEAD');
  escribir(cambios);
  git('add', '-A');
  git('commit', '-q', '-m', 'pr');
  return { raiz, base: commitBase, head: git('rev-parse', 'HEAD') };
}

describe('tocaElSitio', () => {
  it('lo que se publica cambia el sitio', () => {
    for (const archivo of ['index.html', 'pages/demo/rutas.html', 'assets/css/sitio.css', '.well-known/security.txt', 'site.webmanifest']) {
      expect(tocaElSitio([archivo]), archivo).toBe(true);
    }
  });

  it('también cómo se publica, se sirve o se mide', () => {
    for (const archivo of HERRAMIENTAS) expect(tocaElSitio([archivo]), archivo).toBe(true);
  });

  it('las dependencias, las pruebas y la documentación no', () => {
    expect(tocaElSitio(['package.json', 'package-lock.json'])).toBe(false);
    expect(tocaElSitio(['tests/sitio/seo.test.js', 'docs/ARQUITECTURA.md', 'README.md', '.github/dependabot.yml'])).toBe(false);
    expect(tocaElSitio(['tools/generar-css.mjs', '.github/workflows/calidad.yml'])).toBe(false);
    expect(tocaElSitio([])).toBe(false);
  });

  it('una carpeta cuenta por su nombre entero, no por cómo empieza', () => {
    expect(tocaElSitio(['assets-viejos/a.css', 'pages.md', 'index.html.bak'])).toBe(false);
  });

  it('las herramientas vigiladas existen (si se renombra una, se cambia aquí)', () => {
    expect([...PUBLICADOS, ...HERRAMIENTAS].filter((r) => !existe(r))).toEqual([]);
  });
});

describe('decidir', () => {
  it('compara lo que el PR añade sobre su base', () => {
    const repo = repoDePrueba({ 'index.html': '<p>a</p>', 'package.json': '{}' }, { 'package.json': '{"x":1}', 'tests/a.test.js': '' });
    try {
      expect(archivosCambiados(repo.base, repo.head, repo.raiz)).toEqual(['package.json', 'tests/a.test.js']);
      expect(decidir(repo.base, repo.head, repo.raiz)).toEqual({ archivos: ['package.json', 'tests/a.test.js'], sitio: false, aviso: null });
    } finally {
      rmSync(repo.raiz, { recursive: true, force: true });
    }
  });

  it('un PR que toca una página cambia el sitio', () => {
    const repo = repoDePrueba({ 'index.html': '<p>a</p>' }, { 'pages/demo/rutas.html': '<p>b</p>' });
    try {
      expect(decidir(repo.base, repo.head, repo.raiz).sitio).toBe(true);
    } finally {
      rmSync(repo.raiz, { recursive: true, force: true });
    }
  });

  it('si no puede comparar, revisa el sitio igual y lo avisa', () => {
    const resultado = decidir('no-existe', 'HEAD', RAIZ);
    expect(resultado.sitio).toBe(true);
    expect(resultado.archivos).toEqual([]);
    expect(resultado.aviso).toContain('no-existe...HEAD');
  });
});

describe('resumen', () => {
  it('dice la decisión y la lista de archivos', () => {
    const texto = resumen({ archivos: ['package.json'], sitio: false, aviso: null });
    expect(texto).toContain('**No**');
    expect(texto).toContain('se saltan');
    expect(texto).toContain('- `package.json`');
    expect(resumen({ archivos: [], sitio: true, aviso: 'Ojo' })).toMatch(/\*\*Sí\*\*[\s\S]*⚠️ Ojo[\s\S]*\(ninguno\)/);
  });
});

describe('línea de órdenes', () => {
  it('escribe sitio=… en GITHUB_OUTPUT y el resumen en el del job', () => {
    const carpeta = mkdtempSync(join(tmpdir(), 'vc-salida-'));
    try {
      const env = { ...process.env, GITHUB_OUTPUT: join(carpeta, 'salida'), GITHUB_STEP_SUMMARY: join(carpeta, 'resumen') };
      const r = spawnSync(process.execPath, ['tools/cambios-del-sitio.mjs', 'HEAD', 'HEAD'], { cwd: RAIZ, env, encoding: 'utf8' });
      expect(r.status, r.stderr).toBe(0);
      expect(readFileSync(env.GITHUB_OUTPUT, 'utf8')).toBe('sitio=false\n');
      expect(readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8')).toContain('(ninguno)');
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  it('sin los dos commits, falla y dice cómo se usa', () => {
    const r = spawnSync(process.execPath, ['tools/cambios-del-sitio.mjs', 'HEAD'], { cwd: RAIZ, encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('Uso: node tools/cambios-del-sitio.mjs <base> <head>');
  });
});
