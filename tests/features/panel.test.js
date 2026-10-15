/* Panel de la demo (assets/js/features/panel.js) sobre el marcado REAL de pages/demo/index.html:
   los indicadores cuentan lo mismo que los módulos (Máquinas, Rutas, Clientes), la recaudación
   es coherente con «Sin ventas este mes» y la réplica no tiene enlaces muertos («#»).
   La coherencia se comprueba contra los módulos de verdad: se cargan rutas.js y
   clientes-listado.js en sus páginas (solo se leen, no se tocan) y se comparan sus números con
   los del panel. Si un compañero cambia sus datos de ejemplo, esta prueba avisa. */
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';

const PANEL = 'assets/js/features/panel.js';
const DATOS = 'assets/js/features/maquinas-datos.js';
const PAGINA = 'pages/demo/index.html';
const CLAVE_MAQUINAS = 'vendingcom_maquinas_demo';
const CLAVE_RUTAS = 'vendingcom_rutas_demo';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 15, 9, 30));
});

function montar(ruta) {
  const html = readFileSync(new URL('../../' + ruta, import.meta.url), 'utf8');
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  pagina.querySelectorAll('script').forEach((script) => script.remove());
  document.body.replaceChildren(...Array.from(pagina.body.childNodes));
}

async function abrirPanel({ conDatos = true } = {}) {
  montar(PAGINA);
  if (conDatos) {
    await cargarScript(DATOS);
  }
  await cargarScript(PANEL);
}

const $ = (selector) => document.querySelector(selector);
const indicadores = () => ['#kpiMaquinas', '#kpiClientes', '#kpiRutas', '#kpiRecaudacion'].map((s) => $(s).textContent);

/** Las máquinas de ejemplo, cambiadas con `cambio`, guardadas en la pestaña como lo haría el formulario. */
async function guardarMaquinas(cambio) {
  await cargarScript(DATOS);
  window.vcMaquinasDemo.guardar(cambio(window.vcMaquinasDemo.leer()));
  delete window.vcMaquinasDemo;
}

describe('panel.js · indicadores', () => {
  it('sin nada guardado: 7 máquinas activas, 4 clientes, 2 rutas y S/ 0.00 de recaudación', async () => {
    await abrirPanel();
    expect(indicadores()).toEqual(['7', '4', '2', 'S/ 0.00']);
  });

  it('las máquinas activas siguen a lo que se crea o edita en la pestaña', async () => {
    await guardarMaquinas((lista) => [...lista, { ...lista[0], codigo: 'VEND-000056', estado: 'activa' }]);
    await abrirPanel();
    expect($('#kpiMaquinas').textContent).toBe('8');

    await guardarMaquinas((lista) => lista.map((m) => (m.codigo === 'VEND-000001' ? { ...m, estado: 'inactiva' } : m)));
    await abrirPanel();
    expect($('#kpiMaquinas').textContent).toBe('7');
  });

  it('las rutas activas son las «Activo» que la demo de Rutas guardó en la pestaña', async () => {
    sessionStorage.setItem(CLAVE_RUTAS, JSON.stringify([{ estado: 'Activo' }, { estado: 'Pausado' }, { estado: 'Inactivo' }]));
    await abrirPanel();
    expect($('#kpiRutas').textContent).toBe('1');
  });

  it('con datos de Rutas dañados, o sin sessionStorage, quedan las del ejemplo', async () => {
    sessionStorage.setItem(CLAVE_RUTAS, '{roto');
    await abrirPanel();
    expect($('#kpiRutas').textContent).toBe('2');

    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    await abrirPanel();
    expect(indicadores()).toEqual(['7', '4', '2', 'S/ 0.00']);
  });

  it('sin maquinas-datos.js deja el valor del HTML; en otra página no toca nada', async () => {
    sessionStorage.setItem(CLAVE_MAQUINAS, '[]');
    await abrirPanel({ conDatos: false });
    expect($('#kpiMaquinas').textContent).toBe('7');

    document.body.innerHTML = '<strong id="kpiMaquinas">x</strong>';
    await cargarScript(DATOS);
    await cargarScript(PANEL);
    expect($('#kpiMaquinas').textContent).toBe('x');
  });

  it('al volver con «Atrás» (página restaurada de la caché) cuenta de nuevo; en una carga normal, no', async () => {
    await abrirPanel();
    sessionStorage.setItem(CLAVE_RUTAS, JSON.stringify([]));

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }));
    expect($('#kpiRutas').textContent).toBe('2');

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    expect($('#kpiRutas').textContent).toBe('0');
  });
});

describe('panel · coherencia con los módulos de la demo', () => {
  it('sin JavaScript, el HTML ya muestra las máquinas activas del ejemplo', async () => {
    montar(PAGINA);
    const delHtml = $('#kpiMaquinas').textContent;
    await cargarScript(DATOS);
    const activas = window.vcMaquinasDemo.leer().filter((m) => m.estado === 'activa').length;
    expect(delHtml).toBe(String(activas));
  });

  it('las rutas activas del panel son las que muestra la demo de Rutas', async () => {
    montar('pages/demo/rutas.html');
    await cargarScript('assets/js/features/rutas.js');
    const activasEnRutas = Array.from(document.querySelectorAll('#tablaRutas .estado')).filter((e) => e.textContent === 'Activo').length;

    await abrirPanel();
    expect($('#kpiRutas').textContent).toBe(String(activasEnRutas));
  });

  it('los clientes activos del panel son los del directorio de Clientes', async () => {
    montar('pages/clientes/index.html');
    await cargarScript('assets/js/features/clientes-listado.js');
    const activosEnDirectorio = Number($('#clActivos').textContent);

    await abrirPanel();
    expect(Number($('#kpiClientes').textContent)).toBe(activosEnDirectorio);
  });

  it('la recaudación de hoy es S/ 0.00, coherente con «Sin ventas este mes» en el rendimiento', () => {
    montar(PAGINA);
    const vacias = Array.from(document.querySelectorAll('.vd-rank p[data-i18n="demo.rankings.noSales"]'));
    expect(vacias).toHaveLength(3);
    expect($('#kpiRecaudacion').textContent).toBe('S/ 0.00');
  });
});

describe('panel · enlaces de la réplica', () => {
  it('no hay enlaces muertos («#»): los módulos que no están en la demo son marcadores con su aviso', () => {
    montar(PAGINA);
    expect(document.querySelectorAll('a[href="#"]')).toHaveLength(0);
    const marcadores = Array.from(document.querySelectorAll('.vd-replica a:not([href]):not([aria-current])'));
    expect(marcadores.length).toBeGreaterThan(10);
    for (const marcador of marcadores) {
      expect(marcador.title).toBe('Disponible en el aplicativo completo');
      expect(marcador.getAttribute('data-i18n-attr')).toBe('title:demo.nav.inApp');
    }
    expect($('.vd-nav a.active').getAttribute('aria-current')).toBe('page');
  });

  it('los módulos que sí están en la demo siguen enlazados', () => {
    montar(PAGINA);
    const destinos = Array.from(document.querySelectorAll('.vd-replica a[href]')).map((a) => a.getAttribute('href'));
    expect(new Set(destinos)).toEqual(new Set(['rutas.html', 'maquinas.html', '../clientes/index.html', '../apartadoRoles/roles.html']));
  });
});
