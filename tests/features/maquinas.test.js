/* Demo de Máquinas: los datos compartidos (assets/js/features/maquinas-datos.js) y el listado
   (assets/js/features/maquinas.js) sobre el marcado REAL de pages/demo/maquinas.html: tarjetas,
   paginación, buscador, filtro por estado, ficha, aviso al volver del formulario e idioma.
   La fecha del sistema se fija en el 15 de octubre de 2026: las fechas del ejemplo son relativas
   a hoy, así que con otra fecha cambian los textos de la ficha (no las alertas).
   El motor de idioma (i18n.js) se simula con window.vcT y el diccionario inglés de verdad. */
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';
import { clavesDe, diccionarioDe } from '../sitio/apoyo-sitio.js';

const DATOS = 'assets/js/features/maquinas-datos.js';
const LISTADO = 'assets/js/features/maquinas.js';
const PAGINA = 'pages/demo/maquinas.html';
const CLAVE = 'vendingcom_maquinas_demo';
const ACTIVAS = ['VEND-000001', 'VEND-000014', 'VEND-000033', 'VEND-000036', 'VEND-000040', 'VEND-000042', 'VEND-000051'];
const CODIGOS = [
  'VEND-000001', 'VEND-000008', 'VEND-000014', 'VEND-000021', 'VEND-000027', 'VEND-000033',
  'VEND-000036', 'VEND-000040', 'VEND-000042', 'VEND-000047', 'VEND-000051', 'VEND-000055',
];

/* ---------- Apoyo de este archivo ---------- */

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 15, 9, 30));
  window.history.replaceState(null, '', '/pages/demo/maquinas.html');
});

function montar(ruta) {
  const html = readFileSync(new URL('../../' + ruta, import.meta.url), 'utf8');
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  pagina.querySelectorAll('script').forEach((script) => script.remove());
  document.body.replaceChildren(...Array.from(pagina.body.childNodes));
}

async function cargarDatos() {
  await cargarScript(DATOS);
  return window.vcMaquinasDemo;
}

/** Abre el listado; con `busqueda` simula la dirección de vuelta del formulario (?creada=…). */
async function abrirListado(busqueda = '') {
  window.history.replaceState(null, '', '/pages/demo/maquinas.html' + busqueda);
  montar(PAGINA);
  await cargarDatos();
  await cargarScript(LISTADO);
}

async function instalarMotorDeIdioma(lang = 'es') {
  await cargarScript('assets/i18n/en/maquinas.js');
  const motor = { lang, pedidas: new Set() };
  document.documentElement.lang = lang;
  vi.stubGlobal('vcT', (clave, textoEs, params) => {
    motor.pedidas.add(clave);
    const valor = motor.lang === 'en' ? window.VC_I18N_EN[clave] : null;
    const texto = typeof valor === 'string' ? valor : textoEs;
    if (!params) {
      return texto;
    }
    return texto.replace(/\{(\w+)\}/g, (marca, nombre) => (params[nombre] != null ? params[nombre] : marca));
  });
  motor.cambiar = (nuevo) => {
    motor.lang = nuevo;
    document.documentElement.lang = nuevo;
    document.dispatchEvent(new CustomEvent('vc:langchange', { detail: { lang: nuevo } }));
  };
  return motor;
}

const $ = (selector) => document.querySelector(selector);
const texto = (selector) => $(selector).textContent;
const tarjetas = () => Array.from(document.querySelectorAll('.vc-machine-cards .vc-machine-card'));
const codigosVisibles = () => tarjetas().map((t) => t.querySelector('small').textContent.split(' · ')[0]);
const tarjetaDe = (codigo) => tarjetas().find((t) => t.querySelector('small').textContent.startsWith(codigo));

/** Lo que muestra una tarjeta: [iniciales, nombre, subtítulo, estado, llenado, alerta]. */
function verTarjeta(tarjeta) {
  const alerta = tarjeta.querySelector('.vc-maint-alert');
  return [
    tarjeta.querySelector('.vc-avatar').textContent,
    tarjeta.querySelector('strong').textContent,
    tarjeta.querySelector('small').textContent,
    tarjeta.querySelector('.vc-status').textContent,
    tarjeta.querySelector('.vc-fill').textContent,
    alerta ? alerta.getAttribute('aria-label') : null,
  ];
}

/** La ficha: [título, [[etiqueta, valor]…]]. */
function ficha() {
  return [
    texto('#fichaTitulo'),
    Array.from(document.querySelectorAll('#fichaDatos > div')).map((fila) => [
      fila.querySelector('dt').textContent,
      fila.querySelector('dd').textContent,
    ]),
  ];
}

function buscar(valor) {
  const campo = $('#buscar');
  campo.value = valor;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
}

function filtrar(estado) {
  const opcion = $(`input[name="estado"][value="${estado}"]`);
  opcion.checked = true;
  opcion.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Guarda en la pestaña el ejemplo + las máquinas dadas, como lo haría el formulario. */
async function guardarConEjemplo(...nuevas) {
  const datos = await cargarDatos();
  datos.guardar([...datos.leer(), ...nuevas]);
}

const NUEVA = {
  codigo: 'VEND-000056', modelo: '', marca: '', tipo: '', serie: '', cliente: 'Clínica San Gabriel',
  ubicacion: 'Clínica Norte · Sala principal', estado: 'activa', llenado: 0, agotadas: 0,
  instalacion: '', ultimoMantenimiento: '', intervalo: 10, notas: '',
};

describe('maquinas-datos.js', () => {
  it('sin nada guardado da las doce máquinas de ejemplo, con fechas relativas a hoy', async () => {
    const datos = await cargarDatos();
    const ejemplo = datos.leer();

    expect(ejemplo.map((m) => m.codigo)).toEqual(CODIGOS);
    expect(ejemplo[0]).toEqual({
      codigo: 'VEND-000001', modelo: 'Snack Master 3000', marca: 'Vendo', tipo: 'Snacks', serie: 'SM3K-2025-0147',
      cliente: 'Grupo Corporativo Andino', ubicacion: 'Torre Central · Piso 1', estado: 'activa', llenado: 82,
      agotadas: 0, instalacion: '2026-01-15', ultimoMantenimiento: '2026-10-10', intervalo: 30, notas: '',
    });
    expect(ejemplo[3].intervalo).toBeNull();
  });

  it('guarda en la pestaña y lee lo guardado; con datos dañados vuelve al ejemplo', async () => {
    const datos = await cargarDatos();
    datos.guardar([NUEVA]);
    expect(JSON.parse(sessionStorage.getItem(CLAVE))).toEqual([NUEVA]);
    expect(datos.leer()).toEqual([NUEVA]);

    sessionStorage.setItem(CLAVE, '{roto');
    expect(datos.leer().map((m) => m.codigo)).toEqual(CODIGOS);
  });

  it('sin sessionStorage trabaja con el ejemplo y guardar no rompe nada', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const datos = await cargarDatos();

    expect(datos.leer()).toHaveLength(12);
    expect(() => datos.guardar([NUEVA])).not.toThrow();
  });

  it('el código siguiente es el mayor + 1, con seis cifras', async () => {
    const datos = await cargarDatos();
    expect(datos.siguienteCodigo(datos.leer())).toBe('VEND-000056');
    expect(datos.siguienteCodigo([{ codigo: 'VEND-000099' }, { codigo: 'VEND-000005' }])).toBe('VEND-000100');
    expect(datos.siguienteCodigo([])).toBe('VEND-000001');
  });

  it('el próximo mantenimiento parte del último (o de la instalación) más el intervalo', async () => {
    const datos = await cargarDatos();
    const fecha = (m) => {
      const proximo = datos.proximoMantenimiento(m);
      return proximo && [proximo.getFullYear(), proximo.getMonth() + 1, proximo.getDate()];
    };

    expect(fecha({ instalacion: '2026-01-15', ultimoMantenimiento: '2026-10-10', intervalo: 30 })).toEqual([2026, 11, 9]);
    expect(fecha({ instalacion: '2026-01-15', ultimoMantenimiento: '', intervalo: 20 })).toEqual([2026, 2, 4]);
    expect(fecha({ instalacion: '2026-01-15', ultimoMantenimiento: '2026-10-10', intervalo: null })).toBeNull();
    expect(fecha({ instalacion: '', ultimoMantenimiento: '', intervalo: 30 })).toBeNull();
  });

  it('avisa del mantenimiento vencido o de los próximos siete días', async () => {
    const datos = await cargarDatos();
    const conProximo = (dias) => ({ ultimoMantenimiento: '2026-10-15', intervalo: dias });

    expect(datos.alerta({ ultimoMantenimiento: '2026-10-01', intervalo: 13 })).toBe('vencido');
    expect(datos.alerta(conProximo(7))).toBe('proximo');
    expect(datos.alerta({ ultimoMantenimiento: '2026-10-01', intervalo: 14 })).toBe('proximo');
    expect(datos.alerta(conProximo(8))).toBeNull();
    expect(datos.alerta({ ultimoMantenimiento: '', instalacion: '', intervalo: 30 })).toBeNull();
  });
});

describe('maquinas.js · listado', () => {
  it('pinta la primera página (10 de 12, como el aplicativo) con estado, llenado y alertas de mantenimiento', async () => {
    await abrirListado();

    expect(tarjetas()).toHaveLength(10);
    expect(tarjetas().slice(0, 5).map(verTarjeta)).toEqual([
      ['SM', 'Snack Master 3000', 'VEND-000001 · Snacks', 'Activa', '82% llena', null],
      ['CV', 'Combo Vend Pro', 'VEND-000008 · Combinada', 'En mantenimiento', '31% llena · 2 agotadas', 'Mantenimiento vencido'],
      ['FS', 'Fresh Select 24', 'VEND-000014 · Bebidas frías', 'Activa', '68% llena', 'Mantenimiento próximo'],
      ['MC', 'Maxi Coffee Touch', 'VEND-000021 · Café', 'Fuera de servicio', '14% llena · 4 agotadas', null],
      ['SM', 'Snack Mini 12', 'VEND-000027 · Snacks', 'Inactiva', '45% llena', null],
    ]);
    expect(tarjetas().slice(0, 5).map((t) => t.querySelector('.vc-status').className)).toEqual([
      'vc-status active', 'vc-status maintenance', 'vc-status active', 'vc-status out', 'vc-status',
    ]);
    // Umbrales del aplicativo: low < 40 %, mid 40–69 %, high ≥ 70 % (74 % ya es high).
    expect(tarjetas().map((t) => t.querySelector('.vc-fill').className.split(' ')[1])).toEqual([
      'high', 'low', 'mid', 'low', 'mid', 'high', 'high', 'mid', 'high', 'low',
    ]);

    const vencido = tarjetaDe('VEND-000008').querySelector('.vc-maint-alert');
    expect([vencido.className, vencido.textContent, vencido.title, vencido.getAttribute('role')]).toEqual([
      'vc-maint-alert overdue', '!', 'Mantenimiento vencido', 'img',
    ]);
    expect(tarjetaDe('VEND-000014').querySelector('.vc-maint-alert').className).toBe('vc-maint-alert soon');
    expect(tarjetas().some((t) => t.classList.contains('is-highlighted'))).toBe(false);
  });

  it('cada tarjeta lleva a su ficha y a su edición', async () => {
    await abrirListado();
    const [ver, editar] = tarjetaDe('VEND-000001').querySelectorAll('.vc-row-actions a');

    expect(ver.getAttribute('href')).toBe('#ficha-maquina');
    expect(ver.getAttribute('aria-label')).toBe('Ver ficha de Snack Master 3000');
    expect(ver.querySelector('.vc-eye-icon').getAttribute('aria-hidden')).toBe('true');
    expect(editar.getAttribute('href')).toBe('nueva-maquina.html?editar=VEND-000001');
    expect(editar.getAttribute('aria-label')).toBe('Editar Snack Master 3000');
  });

  it('la paginación es real: 10 por página, con sus botones activos solo cuando hay adónde ir', async () => {
    await abrirListado();
    expect(texto('#paginaTexto')).toBe('Página 1 de 2 · 12 máquinas');
    expect($('#paginaTexto').hasAttribute('data-i18n')).toBe(false);
    expect([$('#paginaAnterior').disabled, $('#paginaSiguiente').disabled]).toEqual([true, false]);

    $('#paginaSiguiente').click();
    expect(codigosVisibles()).toEqual(['VEND-000051', 'VEND-000055']);
    expect(texto('#paginaTexto')).toBe('Página 2 de 2 · 12 máquinas');
    expect([$('#paginaAnterior').disabled, $('#paginaSiguiente').disabled]).toEqual([false, true]);

    $('#paginaAnterior').click();
    expect(codigosVisibles()).toEqual(CODIGOS.slice(0, 10));
  });

  it('busca por código, serie o modelo sin mayúsculas, tildes ni espacios, y vuelve a la página 1', async () => {
    await abrirListado();
    $('#paginaSiguiente').click();

    buscar('  vend-000014 ');
    expect(codigosVisibles()).toEqual(['VEND-000014']);
    expect(texto('#paginaTexto')).toBe('Página 1 de 1 · 1 máquina');
    buscar('CDP-7781');
    expect(codigosVisibles()).toEqual(['VEND-000033']);
    buscar('máxi');
    expect(codigosVisibles()).toEqual(['VEND-000021', 'VEND-000042']);
    buscar('snack');
    expect(codigosVisibles()).toEqual(['VEND-000001', 'VEND-000027', 'VEND-000047', 'VEND-000055']);
    // El cliente no es un campo de búsqueda (el buscador dice «código, serie o modelo»).
    buscar('Clínica');
    expect(codigosVisibles()).toEqual([]);
    expect($('#sinMaquinas').hidden).toBe(false);
    expect(texto('#paginaTexto')).toBe('Página 1 de 1 · 0 máquinas');
    expect([$('#paginaAnterior').disabled, $('#paginaSiguiente').disabled]).toEqual([true, true]);

    buscar('');
    expect($('#sinMaquinas').hidden).toBe(true);
    expect(codigosVisibles()).toEqual(CODIGOS.slice(0, 10));
  });

  it('el botón «Buscar» ya no recarga la página: filtra ahí mismo', async () => {
    await abrirListado();
    $('#buscar').value = 'combo';
    const envio = new Event('submit', { bubbles: true, cancelable: true });
    $('#buscar').form.dispatchEvent(envio);

    expect(envio.defaultPrevented).toBe(true);
    expect(codigosVisibles()).toEqual(['VEND-000008', 'VEND-000036']);
  });

  it('el filtro por estado deja solo ese estado, se combina con la búsqueda y vuelve a la página 1', async () => {
    await abrirListado();
    $('#paginaSiguiente').click();

    filtrar('activa');
    expect(codigosVisibles()).toEqual(ACTIVAS);
    expect(texto('#paginaTexto')).toBe('Página 1 de 1 · 7 máquinas');
    filtrar('mantenimiento');
    expect(codigosVisibles()).toEqual(['VEND-000008', 'VEND-000047']);
    filtrar('fuera-servicio');
    expect(codigosVisibles()).toEqual(['VEND-000021', 'VEND-000055']);
    filtrar('inactiva');
    expect(codigosVisibles()).toEqual(['VEND-000027']);
    filtrar('activa');
    buscar('fresh');
    expect(codigosVisibles()).toEqual(['VEND-000014', 'VEND-000040']);
    filtrar('');
    buscar('');
    expect(codigosVisibles()).toEqual(CODIGOS.slice(0, 10));
  });

  it('una máquina con 1 producto agotado lo dice en singular', async () => {
    await abrirListado();
    expect(verTarjeta(tarjetaDe('VEND-000040'))[4]).toBe('57% llena · 1 agotada');
  });

  it('en una página sin el listado, o sin maquinas-datos.js, no toca nada', async () => {
    document.body.innerHTML = '<p id="paginaTexto" data-i18n="x">sin tocar</p>';
    await cargarDatos();
    await cargarScript(LISTADO);
    expect($('#paginaTexto').getAttribute('data-i18n')).toBe('x');

    delete window.vcMaquinasDemo;
    montar(PAGINA);
    await cargarScript(LISTADO);
    expect(tarjetas()).toHaveLength(4);
    expect(texto('#paginaTexto')).toBe('Página 1 de 2 · 12 máquinas');
  });

  it('pinta con nodos y texto: un dato del formulario nunca se interpreta como HTML', async () => {
    for (const ruta of [DATOS, LISTADO, 'assets/js/features/nueva-maquina.js']) {
      const codigo = readFileSync(new URL('../../' + ruta, import.meta.url), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      expect(codigo).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
    }
    await guardarConEjemplo({ ...NUEVA, modelo: '<img src=x onerror=alert(1)>' });
    await abrirListado();
    $('#paginaSiguiente').click();

    expect(tarjetaDe('VEND-000056').querySelector('strong').textContent).toBe('<img src=x onerror=alert(1)>');
    expect(document.querySelector('.vc-machine-cards img')).toBeNull();
  });
});

describe('maquinas.js · ficha', () => {
  it('arranca con la ficha de la primera máquina, con todos sus datos', async () => {
    await abrirListado();

    expect(ficha()).toEqual([
      'VEND-000001 · Snack Master 3000',
      [
        ['Marca', 'Vendo'],
        ['Número de serie', 'SM3K-2025-0147'],
        ['Cliente', 'Grupo Corporativo Andino'],
        ['Ubicación', 'Torre Central · Piso 1'],
        ['Instalación', '15 de enero de 2026'],
        ['Último mantenimiento', '10 de octubre de 2026'],
        ['Intervalo', 'Cada 30 días · próximo 9 de noviembre de 2026'],
      ],
    ]);
    // Nodos nuevos, sin data-i18n: i18n.js no les devuelve el texto de la maqueta estática.
    expect(document.querySelectorAll('#fichaDatos [data-i18n]')).toHaveLength(0);
  });

  it('el ojo de una tarjeta (o su icono) rellena la ficha con esa máquina; otro clic en la tarjeta, no', async () => {
    await abrirListado();

    tarjetaDe('VEND-000021').querySelector('.vc-eye-icon').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(ficha()[0]).toBe('VEND-000021 · Maxi Coffee Touch');
    expect(ficha()[1][6]).toEqual(['Intervalo', 'Sin programar']);

    tarjetaDe('VEND-000008').querySelector('strong').click();
    tarjetaDe('VEND-000008').click();
    expect(ficha()[0]).toBe('VEND-000021 · Maxi Coffee Touch');

    tarjetaDe('VEND-000014').querySelector('.vc-icon-button.view').click();
    expect(ficha()[0]).toBe('VEND-000014 · Fresh Select 24');
  });

  it('con la pestaña vacía no hay tarjetas ni páginas, y la ficha estática se queda como está', async () => {
    sessionStorage.setItem(CLAVE, '[]');
    await abrirListado();

    expect(tarjetas()).toHaveLength(0);
    expect($('#sinMaquinas').hidden).toBe(false);
    expect(texto('#paginaTexto')).toBe('Página 1 de 1 · 0 máquinas');
    expect(texto('#fichaTitulo')).toBe('VEND-000001 · Snack Master 3000');
    expect($('#fichaDatos [data-i18n="maquinas.detail.brand"]')).not.toBeNull();
  });
});

describe('maquinas.js · volver con «Atrás»', () => {
  const restaurar = (persisted) => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted }));

  it('si el navegador restaura la página de su caché, relee las máquinas y repinta tarjetas y ficha', async () => {
    await abrirListado();
    tarjetaDe('VEND-000014').querySelector('.vc-icon-button.view').click();
    const datos = window.vcMaquinasDemo;
    datos.guardar(datos.leer().map((m) => (m.codigo === 'VEND-000014' ? { ...m, modelo: 'Fresh Select 30' } : m)).concat(NUEVA));

    restaurar(false);
    expect(verTarjeta(tarjetaDe('VEND-000014'))[1]).toBe('Fresh Select 24');

    restaurar(true);
    expect(verTarjeta(tarjetaDe('VEND-000014'))[1]).toBe('Fresh Select 30');
    expect(ficha()[0]).toBe('VEND-000014 · Fresh Select 30');
    expect(texto('#paginaTexto')).toBe('Página 1 de 2 · 13 máquinas');
  });

  it('si la máquina de la ficha ya no está, la ficha pasa a la primera', async () => {
    await abrirListado();
    tarjetaDe('VEND-000021').querySelector('.vc-icon-button.view').click();
    window.vcMaquinasDemo.guardar(window.vcMaquinasDemo.leer().filter((m) => m.codigo !== 'VEND-000021'));

    restaurar(true);
    expect(ficha()[0]).toBe('VEND-000001 · Snack Master 3000');
  });

  it('con la pestaña vacía sigue sin tarjetas y sin tocar la ficha estática', async () => {
    sessionStorage.setItem(CLAVE, '[]');
    await abrirListado();

    restaurar(true);
    expect(tarjetas()).toHaveLength(0);
    expect(texto('#fichaTitulo')).toBe('VEND-000001 · Snack Master 3000');
  });
});

describe('maquinas.js · vuelta del formulario', () => {
  it('?creada=: avisa, abre su página, la resalta, muestra su ficha y limpia la dirección', async () => {
    await guardarConEjemplo(NUEVA);
    await abrirListado('?creada=VEND-000056#arriba');

    expect(texto('#avisoMaquinas')).toBe('Máquina VEND-000056 creada. Solo vive en esta pestaña: desaparece al cerrarla.');
    expect(codigosVisibles()).toEqual(['VEND-000051', 'VEND-000055', 'VEND-000056']);
    expect(texto('#paginaTexto')).toBe('Página 2 de 2 · 13 máquinas');
    const nueva = tarjetaDe('VEND-000056');
    expect(nueva.classList.contains('is-highlighted')).toBe(true);
    expect(tarjetaDe('VEND-000051').classList.contains('is-highlighted')).toBe(false);
    expect(verTarjeta(nueva)).toEqual(['M', 'Sin modelo', 'VEND-000056', 'Activa', '0% llena', null]);
    expect(ficha()).toEqual([
      'VEND-000056 · Sin modelo',
      [
        ['Marca', '—'],
        ['Número de serie', '—'],
        ['Cliente', 'Clínica San Gabriel'],
        ['Ubicación', 'Clínica Norte · Sala principal'],
        ['Instalación', '—'],
        ['Último mantenimiento', '—'],
        ['Intervalo', 'Cada 10 días'],
      ],
    ]);
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#arriba');
  });

  it('?editada=: avisa de los cambios y resalta la máquina en su página', async () => {
    await abrirListado('?editada=VEND-000008');

    expect(texto('#avisoMaquinas')).toBe('Cambios de VEND-000008 guardados en esta pestaña.');
    expect(texto('#paginaTexto')).toBe('Página 1 de 2 · 12 máquinas');
    expect(tarjetaDe('VEND-000008').classList.contains('is-highlighted')).toBe(true);
    expect(ficha()[0]).toBe('VEND-000008 · Combo Vend Pro');
    expect(window.location.search).toBe('');
  });

  it('un código que no existe no avisa ni resalta nada, pero también se quita de la dirección', async () => {
    await abrirListado('?creada=VEND-999999');

    expect(texto('#avisoMaquinas')).toBe('');
    expect(tarjetas().some((t) => t.classList.contains('is-highlighted'))).toBe(false);
    expect(ficha()[0]).toBe('VEND-000001 · Snack Master 3000');
    expect(window.location.search).toBe('');
  });

  it('sin marca de vuelta no toca la dirección', async () => {
    const reemplazar = vi.spyOn(window.history, 'replaceState');
    await abrirListado('?otra=1');
    expect(reemplazar).toHaveBeenCalledTimes(1);
    expect(window.location.search).toBe('?otra=1');
    expect(texto('#avisoMaquinas')).toBe('');
  });
});

describe('maquinas.js · idioma', () => {
  it('en inglés traduce estados, tipos, llenado, alertas, enlaces, paginación, ficha y aviso', async () => {
    await instalarMotorDeIdioma('en');
    await guardarConEjemplo(NUEVA);
    await abrirListado('?creada=VEND-000056');

    expect(texto('#avisoMaquinas')).toBe('Machine VEND-000056 created. It only lives in this tab: it disappears when you close it.');
    expect(verTarjeta(tarjetaDe('VEND-000056'))).toEqual(['M', 'No model', 'VEND-000056', 'Active', '0% full', null]);
    expect(texto('#paginaTexto')).toBe('Page 2 of 2 · 13 machines');

    $('#paginaAnterior').click();
    expect(tarjetas().slice(0, 4).map(verTarjeta)).toEqual([
      ['SM', 'Snack Master 3000', 'VEND-000001 · Snacks', 'Active', '82% full', null],
      ['CV', 'Combo Vend Pro', 'VEND-000008 · Combo', 'Under maintenance', '31% full · 2 sold out', 'Maintenance overdue'],
      ['FS', 'Fresh Select 24', 'VEND-000014 · Cold drinks', 'Active', '68% full', 'Maintenance due soon'],
      ['MC', 'Maxi Coffee Touch', 'VEND-000021 · Coffee', 'Out of service', '14% full · 4 sold out', null],
    ]);
    expect(tarjetas()[4].querySelector('.vc-status').textContent).toBe('Inactive');
    expect(tarjetaDe('VEND-000001').querySelector('.view').getAttribute('aria-label')).toBe('View details of Snack Master 3000');
    expect(tarjetaDe('VEND-000001').querySelector('.edit').getAttribute('aria-label')).toBe('Edit Snack Master 3000');

    tarjetaDe('VEND-000001').querySelector('.view').click();
    expect(ficha()[1]).toEqual([
      ['Brand', 'Vendo'],
      ['Serial number', 'SM3K-2025-0147'],
      ['Customer', 'Grupo Corporativo Andino'],
      ['Location', 'Torre Central · Piso 1'],
      ['Installed', 'January 15, 2026'],
      ['Last maintenance', 'October 10, 2026'],
      ['Interval', 'Every 30 days · next due November 9, 2026'],
    ]);
    tarjetaDe('VEND-000021').querySelector('.view').click();
    expect(ficha()[1][6][1]).toBe('Not scheduled');
    buscar('VEND-000033');
    expect(texto('#paginaTexto')).toBe('Page 1 of 1 · 1 machine');
  });

  it('al cambiar de idioma repinta tarjetas, paginación, ficha y aviso sin perder página ni filtro', async () => {
    const motor = await instalarMotorDeIdioma('es');
    await abrirListado('?editada=VEND-000033');
    filtrar('activa');
    $('#buscar').value = '';

    motor.cambiar('en');

    expect(codigosVisibles()).toEqual(ACTIVAS);
    expect(texto('#paginaTexto')).toBe('Page 1 of 1 · 7 machines');
    expect(verTarjeta(tarjetaDe('VEND-000033'))[3]).toBe('Active');
    expect(ficha()[1][0]).toEqual(['Brand', 'Royal Vendors']);
    expect(texto('#avisoMaquinas')).toBe('Changes to VEND-000033 saved in this tab.');
  });

  it('cada texto que pinta el script tiene su traducción al inglés', async () => {
    const motor = await instalarMotorDeIdioma('en');
    await guardarConEjemplo({ ...NUEVA, agotadas: 1 }, { ...NUEVA, codigo: 'VEND-000057' });
    await abrirListado('?creada=VEND-000056');
    $('#paginaAnterior').click();
    tarjetaDe('VEND-000021').querySelector('.view').click();
    buscar('VEND-000001');
    window.history.replaceState(null, '', '/pages/demo/maquinas.html?editada=VEND-000001');
    montar(PAGINA);
    await cargarScript(LISTADO);

    const faltan = [...motor.pedidas].filter((clave) => typeof window.VC_I18N_EN[clave] !== 'string');
    expect(motor.pedidas.size).toBeGreaterThan(25);
    expect(faltan).toEqual([]);
  });

  it.each([PAGINA, 'pages/demo/nueva-maquina.html', 'pages/demo/index.html', 'pages/privacidad/index.html'])(
    '%s: cada texto del HTML tiene su traducción al inglés',
    (ruta) => {
      const diccionario = diccionarioDe(ruta);
      const faltan = clavesDe(ruta).filter((clave) => !(clave in diccionario));
      expect(faltan).toEqual([]);
    },
  );
});
