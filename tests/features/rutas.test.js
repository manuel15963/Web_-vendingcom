/* Réplica del módulo de rutas (assets/js/features/rutas.js) sobre el marcado REAL de
   pages/demo/rutas.html: buscador, filtro por estado, alta, edición, baja, persistencia en
   sessionStorage y repintado al cambiar de idioma.
   El motor de idioma (i18n.js) se simula con window.vcT y el diccionario inglés de verdad
   (assets/i18n/en/rutas.js), con la misma regla que el motor: clave en inglés si existe,
   si no el español, y las marcas {nombre} se rellenan con los parámetros. */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';

const RUTAS = 'assets/js/features/rutas.js';
const PAGINA = 'pages/demo/rutas.html';
const DICCIONARIO_EN = 'assets/i18n/en/rutas.js';
const CLAVE = 'vendingcom_rutas_demo';

/** Las tres rutas de ejemplo tal como se ven en la tabla (estado en español). */
const EJEMPLO = [
  ['RT-001', 'Ruta Norte', 'Almacén Central', 'Callao', 'Adolfo Berrocal', 'Activo'],
  ['RT-002', 'Ruta Centro', 'Almacén Central', 'San Isidro', 'María Torres', 'Activo'],
  ['RT-003', 'Ruta Sur', 'Almacén Central', 'Villa El Salvador', 'Carlos Mendoza', 'Pausado'],
];

/* ---------- Apoyo de este archivo ---------- */

/** Pone en el body de jsdom el body de la página real, sin sus <script>. */
function montarPagina() {
  const html = readFileSync(new URL('../../' + PAGINA, import.meta.url), 'utf8');
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  pagina.querySelectorAll('script').forEach((script) => script.remove());
  document.body.replaceChildren(...Array.from(pagina.body.childNodes));
}

async function abrirPagina() {
  montarPagina();
  await cargarScript(RUTAS);
}

/**
 * Simula i18n.js: window.vcT con el diccionario inglés real y un cambiar(lang) que,
 * como vcSetLang, avisa con 'vc:langchange' en document.
 */
async function instalarMotorDeIdioma(lang = 'es') {
  await cargarScript(DICCIONARIO_EN);
  const motor = { lang };
  vi.stubGlobal('vcT', (clave, textoEs, params) => {
    const valor = motor.lang === 'en' ? window.VC_I18N_EN[clave] : null;
    const texto = typeof valor === 'string' ? valor : textoEs;
    if (!params) {
      return texto;
    }
    return texto.replace(/\{(\w+)\}/g, (marca, nombre) => (params[nombre] != null ? params[nombre] : marca));
  });
  motor.cambiar = (nuevo) => {
    motor.lang = nuevo;
    document.dispatchEvent(new CustomEvent('vc:langchange', { detail: { lang: nuevo } }));
  };
  return motor;
}

const $ = (selector) => document.querySelector(selector);
const modal = () => $('#modal');
const ventanaAbierta = () => modal().classList.contains('abierto');
const sinResultados = () => $('#sinResultados');

/** Filas de la tabla: [código, nombre, origen, destino, responsable, estado visible]. */
function filas() {
  return Array.from(document.querySelectorAll('#tablaRutas tr')).map((fila) =>
    Array.from(fila.cells).slice(0, 6).map((celda) => celda.textContent),
  );
}

const codigos = () => filas().map((fila) => fila[0]);

function guardadas() {
  const texto = sessionStorage.getItem(CLAVE);
  return texto === null ? null : JSON.parse(texto);
}

function buscar(texto) {
  const campo = $('#busqueda');
  campo.value = texto;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
}

function filtrarPorEstado(estado) {
  const filtro = $('#filtroEstado');
  filtro.value = estado;
  filtro.dispatchEvent(new Event('change', { bubbles: true }));
}

function botonDeFila(accion, codigo) {
  return $(`#tablaRutas [data-accion="${accion}"][data-codigo="${codigo}"]`);
}

function rellenar(campos) {
  for (const [id, valor] of Object.entries(campos)) {
    $('#' + id).value = valor;
  }
}

/** Pulsa «Guardar ruta» como el usuario (pasa por la validación nativa del formulario). */
function pulsarGuardar() {
  $('#formRuta button[type="submit"]').click();
}

function pulsarTecla(key) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
}

const NUEVA = {
  codigo: 'RT-004',
  nombre: 'Ruta Este',
  origen: 'Almacén Central',
  destino: 'Ate',
  responsable: 'Lucía Paredes',
  estado: 'Inactivo',
};

/* ---------- Pruebas ---------- */

describe('rutas.js · arranque', () => {
  it('sin datos guardados pinta las tres rutas de ejemplo, con su estado y sus acciones', async () => {
    await abrirPagina();

    expect(filas()).toEqual(EJEMPLO);
    expect(sinResultados().hidden).toBe(true);

    const pastillas = Array.from(document.querySelectorAll('#tablaRutas .estado')).map((p) => p.className);
    expect(pastillas).toEqual(['estado activo', 'estado activo', 'estado pausado']);

    const primera = $('#tablaRutas tr');
    expect(primera.cells[0].querySelector('strong').textContent).toBe('RT-001');
    const acciones = Array.from(primera.querySelectorAll('.acciones button'));
    expect(acciones.map((b) => [b.type, b.className, b.textContent, b.dataset.accion, b.dataset.codigo])).toEqual([
      ['button', 'accion editar', 'Editar', 'editar', 'RT-001'],
      ['button', 'accion eliminar', 'Eliminar', 'eliminar', 'RT-001'],
    ]);

    // Solo se lee: nada se guarda hasta el primer cambio.
    expect(guardadas()).toBeNull();
    expect(ventanaAbierta()).toBe(false);
  });

  it('en una página sin la réplica (.rutas-stage) no toca nada', async () => {
    document.body.innerHTML =
      '<table><tbody id="tablaRutas"></tbody></table><p id="sinResultados" hidden>No se encontraron rutas.</p>';

    await cargarScript(RUTAS);

    expect($('#tablaRutas').children).toHaveLength(0);
    expect(sinResultados().hidden).toBe(true);
    expect(guardadas()).toBeNull();
  });

  it('si la pestaña ya tenía rutas guardadas, muestra esas y no las de ejemplo', async () => {
    sessionStorage.setItem(
      CLAVE,
      JSON.stringify([{ ...NUEVA, codigo: 'RT-050', nombre: 'Ruta Guardada', estado: 'Activo' }]),
    );

    await abrirPagina();

    expect(filas()).toEqual([['RT-050', 'Ruta Guardada', 'Almacén Central', 'Ate', 'Lucía Paredes', 'Activo']]);
  });

  it('con datos guardados corruptos arranca con las rutas de ejemplo', async () => {
    sessionStorage.setItem(CLAVE, '{esto no es JSON');

    await abrirPagina();

    expect(codigos()).toEqual(['RT-001', 'RT-002', 'RT-003']);
  });

  it('si sessionStorage está bloqueado, trabaja en memoria: arranca con el ejemplo y las altas se ven igual', async () => {
    const bloqueado = () => {
      throw new DOMException('El acceso al almacenamiento está bloqueado', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(bloqueado);
    const escribir = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(bloqueado);
    await abrirPagina();
    expect(codigos()).toEqual(['RT-001', 'RT-002', 'RT-003']);

    $('#nuevaRuta').click();
    rellenar(NUEVA);
    pulsarGuardar();

    expect(escribir).toHaveBeenCalledWith(CLAVE, expect.any(String));
    expect(codigos()).toEqual(['RT-001', 'RT-002', 'RT-003', 'RT-004']);
    expect(ventanaAbierta()).toBe(false);
  });
});

describe('rutas.js · buscador y filtro por estado', () => {
  it('busca en cualquier columna, sin distinguir mayúsculas y sin los espacios de los extremos', async () => {
    await abrirPagina();

    buscar('  CALLAO ');
    expect(codigos()).toEqual(['RT-001']);

    buscar('mendoza');
    expect(codigos()).toEqual(['RT-003']);

    buscar('rt-002');
    expect(codigos()).toEqual(['RT-002']);

    buscar('almacén central');
    expect(codigos()).toEqual(['RT-001', 'RT-002', 'RT-003']);

    // Sin motor de idioma el estado se busca por su nombre en español.
    buscar('pausado');
    expect(codigos()).toEqual(['RT-003']);
  });

  it('sin coincidencias vacía la tabla y avisa; al borrar la búsqueda vuelve todo', async () => {
    await abrirPagina();

    buscar('Arequipa');
    expect(filas()).toEqual([]);
    expect(sinResultados().hidden).toBe(false);
    expect(sinResultados().textContent).toBe('No se encontraron rutas.');

    buscar('');
    expect(filas()).toEqual(EJEMPLO);
    expect(sinResultados().hidden).toBe(true);
  });

  it('el filtro por estado deja solo las rutas de ese estado y se combina con la búsqueda', async () => {
    await abrirPagina();

    filtrarPorEstado('Pausado');
    expect(codigos()).toEqual(['RT-003']);

    filtrarPorEstado('Inactivo');
    expect(codigos()).toEqual([]);
    expect(sinResultados().hidden).toBe(false);

    filtrarPorEstado('Activo');
    buscar('centro');
    expect(codigos()).toEqual(['RT-002']);

    // «Sur» existe, pero está pausada: con el filtro en Activo no sale.
    buscar('sur');
    expect(codigos()).toEqual([]);

    filtrarPorEstado('');
    expect(codigos()).toEqual(['RT-003']);
  });
});

describe('rutas.js · alta', () => {
  it('«Añadir ruta» abre la ventana vacía con el foco en el código y guarda la ruta sin espacios de más', async () => {
    await abrirPagina();

    $('#nuevaRuta').click();

    expect(ventanaAbierta()).toBe(true);
    expect($('#tituloModal').textContent).toBe('Añadir ruta');
    expect(document.activeElement).toBe($('#codigo'));
    expect($('#codigo').value).toBe('');
    expect($('#estado').value).toBe('Activo');

    rellenar({ ...NUEVA, codigo: '  RT-004 ', nombre: ' Ruta Este  ' });
    pulsarGuardar();

    expect(ventanaAbierta()).toBe(false);
    expect(filas().at(-1)).toEqual(['RT-004', 'Ruta Este', 'Almacén Central', 'Ate', 'Lucía Paredes', 'Inactivo']);
    expect($('#tablaRutas tr:last-child .estado').className).toBe('estado inactivo');
    expect(guardadas()).toEqual([
      ...EJEMPLO.map(([codigo, nombre, origen, destino, responsable, estado]) => ({
        codigo,
        nombre,
        origen,
        destino,
        responsable,
        estado,
      })),
      NUEVA,
    ]);
  });

  it('con campos obligatorios vacíos el navegador no deja guardar', async () => {
    await abrirPagina();
    $('#nuevaRuta').click();
    rellenar({ codigo: 'RT-009' });

    pulsarGuardar();

    expect(ventanaAbierta()).toBe(true);
    expect(codigos()).toEqual(['RT-001', 'RT-002', 'RT-003']);
    expect(guardadas()).toBeNull();
  });

  it('un código que ya existe no se guarda: avisa y la ventana sigue abierta con lo escrito', async () => {
    const alerta = vi.spyOn(window, 'alert').mockImplementation(() => {});
    await abrirPagina();
    $('#nuevaRuta').click();
    rellenar({ ...NUEVA, codigo: 'RT-002' });

    pulsarGuardar();

    expect(alerta).toHaveBeenCalledTimes(1);
    expect(alerta).toHaveBeenCalledWith('Ese código de ruta ya existe.');
    expect(ventanaAbierta()).toBe(true);
    expect($('#nombre').value).toBe('Ruta Este');
    expect(filas()).toEqual(EJEMPLO);
    expect(guardadas()).toBeNull();
  });

  it('tras editar una ruta, «Añadir ruta» vuelve a abrir el formulario en blanco', async () => {
    await abrirPagina();
    botonDeFila('editar', 'RT-003').click();
    expect($('#nombre').value).toBe('Ruta Sur');
    $('#formRuta [data-cerrar]').click();

    $('#nuevaRuta').click();

    expect($('#tituloModal').textContent).toBe('Añadir ruta');
    expect(['codigo', 'nombre', 'origen', 'destino', 'responsable'].map((id) => $('#' + id).value)).toEqual([
      '',
      '',
      '',
      '',
      '',
    ]);
    expect($('#estado').value).toBe('Activo');
  });

  it('lo guardado sobrevive a recargar la página en la misma pestaña', async () => {
    await abrirPagina();
    $('#nuevaRuta').click();
    rellenar(NUEVA);
    pulsarGuardar();

    await abrirPagina();

    expect(codigos()).toEqual(['RT-001', 'RT-002', 'RT-003', 'RT-004']);
  });
});

describe('rutas.js · edición', () => {
  it('«Editar» abre la ventana con los datos de la fila, el foco en el nombre, y guarda en el mismo sitio', async () => {
    await abrirPagina();

    botonDeFila('editar', 'RT-002').click();

    expect(ventanaAbierta()).toBe(true);
    expect($('#tituloModal').textContent).toBe('Editar ruta');
    expect(document.activeElement).toBe($('#nombre'));
    expect(['codigo', 'nombre', 'origen', 'destino', 'responsable', 'estado'].map((id) => $('#' + id).value)).toEqual(
      EJEMPLO[1],
    );

    rellenar({ nombre: 'Ruta Centro Lima', estado: 'Pausado' });
    pulsarGuardar();

    expect(ventanaAbierta()).toBe(false);
    expect(filas()).toEqual([
      EJEMPLO[0],
      ['RT-002', 'Ruta Centro Lima', 'Almacén Central', 'San Isidro', 'María Torres', 'Pausado'],
      EJEMPLO[2],
    ]);
    expect(guardadas()[1]).toEqual({
      codigo: 'RT-002',
      nombre: 'Ruta Centro Lima',
      origen: 'Almacén Central',
      destino: 'San Isidro',
      responsable: 'María Torres',
      estado: 'Pausado',
    });
  });

  it('al editar no se puede poner el código de otra ruta: avisa, no guarda y la ventana sigue abierta', async () => {
    const alerta = vi.spyOn(window, 'alert').mockImplementation(() => {});
    await abrirPagina();

    botonDeFila('editar', 'RT-001').click();
    rellenar({ codigo: 'RT-002' });
    pulsarGuardar();

    expect(alerta).toHaveBeenCalledTimes(1);
    expect(alerta).toHaveBeenCalledWith('Ese código de ruta ya existe.');
    expect(ventanaAbierta()).toBe(true);
    expect(filas()).toEqual(EJEMPLO);
    expect(guardadas()).toBeNull();
  });

  it('al guardar se respeta la búsqueda activa: la ruta editada que ya no coincide desaparece de la vista', async () => {
    await abrirPagina();
    buscar('norte');
    botonDeFila('editar', 'RT-001').click();

    rellenar({ nombre: 'Ruta Callao' });
    pulsarGuardar();

    expect(codigos()).toEqual([]);
    expect(sinResultados().hidden).toBe(false);
    expect(guardadas().map((r) => r.nombre)).toEqual(['Ruta Callao', 'Ruta Centro', 'Ruta Sur']);
  });

  it('si la ruta en edición se elimina antes de guardar, guardar no la resucita y la ventana no se cierra', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await abrirPagina();
    botonDeFila('editar', 'RT-001').click();
    botonDeFila('eliminar', 'RT-001').click();
    expect(codigos()).toEqual(['RT-002', 'RT-003']);

    rellenar({ nombre: 'Ruta Norte bis' });
    pulsarGuardar();

    expect(codigos()).toEqual(['RT-002', 'RT-003']);
    expect(guardadas().map((r) => r.codigo)).toEqual(['RT-002', 'RT-003']);
    expect(ventanaAbierta()).toBe(true);
  });
});

describe('rutas.js · cerrar la ventana', () => {
  it('se cierra con la ×, con «Cancelar», con un clic en el fondo y con Escape, sin guardar nada', async () => {
    await abrirPagina();
    const formas = [
      () => $('.modal-head [data-cerrar]').click(),
      () => $('.form-footer [data-cerrar]').click(),
      () => modal().dispatchEvent(new MouseEvent('click', { bubbles: true })),
      () => pulsarTecla('Escape'),
    ];

    for (const cerrar of formas) {
      botonDeFila('editar', 'RT-001').click();
      rellenar({ nombre: 'Cambio sin guardar' });
      expect(ventanaAbierta()).toBe(true);

      cerrar();

      expect(ventanaAbierta()).toBe(false);
    }
    expect(filas()).toEqual(EJEMPLO);
    expect(guardadas()).toBeNull();
  });

  it('un clic dentro de la caja o una tecla que no es Escape no la cierran', async () => {
    await abrirPagina();
    $('#nuevaRuta').click();

    $('.modal-box').click();
    $('#codigo').click();
    pulsarTecla('Enter');

    expect(ventanaAbierta()).toBe(true);
  });

  it('Escape con la ventana cerrada no hace nada', async () => {
    await abrirPagina();
    botonDeFila('editar', 'RT-002').click();
    pulsarTecla('Escape');
    expect(ventanaAbierta()).toBe(false);

    pulsarTecla('Escape');

    expect(ventanaAbierta()).toBe(false);
    expect(modal().className).toBe('modal');
  });
});

describe('rutas.js · baja', () => {
  it('pide confirmación con el nombre y el código; al aceptar quita la ruta y lo guarda', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await abrirPagina();

    botonDeFila('eliminar', 'RT-003').click();

    expect(confirmar).toHaveBeenCalledWith(
      '¿Deseas eliminar la ruta "Ruta Sur" (RT-003)?\n\nEs solo la demostración: la ruta vuelve al cerrar la pestaña.',
    );
    expect(codigos()).toEqual(['RT-001', 'RT-002']);
    expect(guardadas().map((r) => r.codigo)).toEqual(['RT-001', 'RT-002']);
  });

  it('si se cancela la confirmación no cambia nada', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await abrirPagina();

    botonDeFila('eliminar', 'RT-001').click();

    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(filas()).toEqual(EJEMPLO);
    expect(guardadas()).toBeNull();
  });

  it('al borrar la última ruta visible de un filtro aparece el aviso de sin resultados', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await abrirPagina();
    filtrarPorEstado('Pausado');

    botonDeFila('eliminar', 'RT-003').click();

    expect(codigos()).toEqual([]);
    expect(sinResultados().hidden).toBe(false);
    filtrarPorEstado('');
    expect(codigos()).toEqual(['RT-001', 'RT-002']);
  });

  it('sin motor de idioma, una marca sin dato se deja tal cual en la confirmación (no «undefined»)', async () => {
    sessionStorage.setItem(CLAVE, JSON.stringify([{ codigo: 'RT-009', estado: 'Activo' }]));
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await abrirPagina();

    botonDeFila('eliminar', 'RT-009').click();

    expect(confirmar.mock.calls[0][0]).toMatch(/^¿Deseas eliminar la ruta "\{nombre\}" \(RT-009\)\?/);
  });
});

describe('rutas.js · clics en la tabla que no son acciones', () => {
  it('un clic en una celda o en un botón sin acción conocida no abre nada', async () => {
    const confirmar = vi.spyOn(window, 'confirm');
    await abrirPagina();

    $('#tablaRutas td:nth-child(2)').click();
    const raro = document.createElement('button');
    raro.dataset.accion = 'duplicar';
    raro.dataset.codigo = 'RT-001';
    $('#tablaRutas td').appendChild(raro);
    raro.click();

    expect(ventanaAbierta()).toBe(false);
    expect(confirmar).not.toHaveBeenCalled();
    expect(codigos()).toEqual(['RT-001', 'RT-002', 'RT-003']);
  });

  it('un botón que apunta a una ruta que ya no existe no abre la ventana ni pide confirmación', async () => {
    const confirmar = vi.spyOn(window, 'confirm');
    await abrirPagina();
    const celda = $('#tablaRutas td');
    for (const accion of ['editar', 'eliminar']) {
      const huerfano = document.createElement('button');
      huerfano.dataset.accion = accion;
      huerfano.dataset.codigo = 'RT-404';
      celda.appendChild(huerfano);
      huerfano.click();
    }

    expect(ventanaAbierta()).toBe(false);
    expect(confirmar).not.toHaveBeenCalled();
    expect(guardadas()).toBeNull();
  });
});

describe('rutas.js · idioma', () => {
  it('en inglés traduce estados, botones, título, confirmación y aviso; los datos y el estado guardado no cambian', async () => {
    await instalarMotorDeIdioma('en');
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const alerta = vi.spyOn(window, 'alert').mockImplementation(() => {});
    await abrirPagina();

    expect(filas().map((f) => f[5])).toEqual(['Active', 'Active', 'Paused']);
    expect($('#tablaRutas tr').cells[1].textContent).toBe('Ruta Norte');
    expect(Array.from($('#tablaRutas tr .acciones').children).map((b) => b.textContent)).toEqual(['Edit', 'Delete']);
    expect($('#tablaRutas tr:last-child .estado').className).toBe('estado pausado');

    // Se busca también por la etiqueta que se ve.
    buscar('paused');
    expect(codigos()).toEqual(['RT-003']);
    buscar('');

    botonDeFila('editar', 'RT-001').click();
    expect($('#tituloModal').textContent).toBe('Edit route');
    $('.modal-head [data-cerrar]').click();

    $('#nuevaRuta').click();
    expect($('#tituloModal').textContent).toBe('Add route');
    rellenar({ ...NUEVA, codigo: 'RT-001' });
    pulsarGuardar();
    expect(alerta).toHaveBeenCalledWith('That route code already exists.');
    $('.modal-head [data-cerrar]').click();

    botonDeFila('eliminar', 'RT-002').click();
    expect(confirmar).toHaveBeenCalledWith(
      'Delete the route "Ruta Centro" (RT-002)?\n\nThis is just the demo: the route will be back when you close the tab.',
    );
    expect(guardadas().map((r) => r.estado)).toEqual(['Activo', 'Pausado']);
  });

  it('al cambiar de idioma repinta la tabla respetando el filtro y, con la ventana abierta, su título', async () => {
    const motor = await instalarMotorDeIdioma('es');
    await abrirPagina();
    filtrarPorEstado('Activo');
    botonDeFila('editar', 'RT-001').click();
    expect($('#tituloModal').textContent).toBe('Editar ruta');

    motor.cambiar('en');

    expect(filas().map((f) => [f[0], f[5]])).toEqual([
      ['RT-001', 'Active'],
      ['RT-002', 'Active'],
    ]);
    expect($('#tablaRutas .accion.editar').textContent).toBe('Edit');
    expect($('#tituloModal').textContent).toBe('Edit route');
    expect(ventanaAbierta()).toBe(true);
  });

  it('con la ventana cerrada, el cambio de idioma no toca su título (de eso se encarga i18n.js)', async () => {
    const motor = await instalarMotorDeIdioma('es');
    await abrirPagina();
    botonDeFila('editar', 'RT-001').click();
    $('.modal-head [data-cerrar]').click();
    expect($('#tituloModal').textContent).toBe('Editar ruta');

    motor.cambiar('en');

    expect($('#tituloModal').textContent).toBe('Editar ruta');
    expect(filas().map((f) => f[5])).toEqual(['Active', 'Active', 'Paused']);
  });
});

describe('rutas.js · el foco no sale de la ventana', () => {
  const inertes = () => Array.from(document.querySelectorAll('[inert]'));

  it('al abrir, todo lo de fuera queda inerte (cabecera, buscador, tabla) y la ventana no; al cerrar, nada', async () => {
    await abrirPagina();
    $('#nuevaRuta').focus();
    $('#nuevaRuta').click();

    expect(inertes().length).toBeGreaterThan(0);
    expect(inertes().some((elemento) => elemento.contains(modal()))).toBe(false);
    for (const fuera of ['.site-header', '.site-footer', '#busqueda', '#tablaRutas']) {
      expect($(fuera).closest('[inert]'), fuera).not.toBeNull();
    }

    pulsarTecla('Escape');
    expect(inertes()).toEqual([]);
    expect(document.activeElement).toBe($('#nuevaRuta'));
  });

  it('lo que ya estaba inerte antes de abrir sigue inerte al cerrar', async () => {
    await abrirPagina();
    $('.site-footer').setAttribute('inert', '');

    $('#nuevaRuta').click();
    $('.modal-head [data-cerrar]').click();

    expect(inertes()).toEqual([$('.site-footer')]);
  });

  it('tras guardar una edición, el foco vuelve al «Editar» de esa ruta en la tabla repintada', async () => {
    await abrirPagina();
    botonDeFila('editar', 'RT-002').focus();
    botonDeFila('editar', 'RT-002').click();
    rellenar({ nombre: 'Ruta Centro Lima' });

    pulsarGuardar();

    expect(ventanaAbierta()).toBe(false);
    expect(document.activeElement).toBe(botonDeFila('editar', 'RT-002'));
  });

  it('si la ruta guardada ya no se ve (por la búsqueda), el foco va a «Añadir ruta»', async () => {
    await abrirPagina();
    buscar('Norte');
    botonDeFila('editar', 'RT-001').focus();
    botonDeFila('editar', 'RT-001').click();
    rellenar({ nombre: 'Ruta Oeste' });

    pulsarGuardar();

    expect(codigos()).toEqual([]);
    expect(document.activeElement).toBe($('#nuevaRuta'));
  });

  it('si la tabla se repinta con la ventana abierta y se cierra sin guardar, el foco va a «Añadir ruta»', async () => {
    const motor = await instalarMotorDeIdioma();
    await abrirPagina();
    botonDeFila('editar', 'RT-003').focus();
    botonDeFila('editar', 'RT-003').click();

    motor.cambiar('en');
    pulsarTecla('Escape');

    expect(document.activeElement).toBe($('#nuevaRuta'));
  });
});
