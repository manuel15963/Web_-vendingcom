/* Réplica del directorio de clientes (assets/js/features/clientes-listado.js) sobre el marcado
   REAL de pages/clientes/index.html: indicadores, buscador (sin tildes, Ctrl/⌘ + K), filtro por
   estado, orden por nombre, ficha editable, contactos, direcciones, documentos y repintado al cambiar de idioma.
   El motor de idioma (i18n.js) se simula con window.vcT y el diccionario inglés de verdad
   (assets/i18n/en/clientes.js), con la misma regla que el motor: clave en inglés si existe, si no
   el español, y las marcas {nombre} se rellenan con los parámetros. */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';
import { clavesDe, diccionarioDe } from '../sitio/apoyo-sitio.js';

const LISTADO = 'assets/js/features/clientes-listado.js';
const PAGINA = 'pages/clientes/index.html';
const DICCIONARIO_EN = 'assets/i18n/en/clientes.js';

/** Los cinco clientes de ejemplo en orden A-Z: [nombre, tipo, correo, estado]. */
const EJEMPLO = [
  ['Clínica San Gabriel S.A.', 'Empresa', 'administracion@sangabriel.pe', 'Activo'],
  ['Corporación Andina S.A.C.', 'Empresa', 'contacto@corpandina.pe', 'Activo'],
  ['Inversiones Pacífico S.A.C.', 'Empresa', 'compras@inversionespacifico.pe', 'Inactivo'],
  ['Lucía Fernández Rojas', 'Persona', 'lucia.fernandez@correo.pe', 'Activo'],
  ['Universidad del Valle E.I.R.L.', 'Institución', 'servicios@univalle.pe', 'Activo'],
];
const A_Z = EJEMPLO.map((cliente) => cliente[0]);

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
  await cargarScript(LISTADO);
}

/**
 * Simula i18n.js: window.vcT con el diccionario inglés real (apunta cada clave pedida) y un
 * cambiar(lang) que, como vcSetLang, pone el lang del documento y avisa con 'vc:langchange'.
 */
async function instalarMotorDeIdioma(lang = 'es') {
  await cargarScript(DICCIONARIO_EN);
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
const velo = () => $('#clVelo');
const fichaAbierta = () => !velo().hidden;
const aviso = () => $('#clAviso');

/** Filas de la lista: [nombre, tipo, correo, estado visible]. */
function filas() {
  return Array.from(document.querySelectorAll('#clFilas .cl-fila')).map((fila) => [
    fila.querySelector('.cl-nombre').textContent,
    fila.querySelector('.cl-tipo').textContent,
    fila.querySelector('.cl-correo').textContent,
    fila.querySelector('.cl-estado').textContent,
  ]);
}

const nombres = () => filas().map((fila) => fila[0]);

function buscar(valor) {
  const campo = $('#clBusqueda');
  campo.value = valor;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
}

const botonFiltro = (valor) => $(`[data-filtro="${valor}"]`);
const pulsados = () => Array.from(document.querySelectorAll('[data-filtro]')).map((b) => b.getAttribute('aria-pressed'));

function botonDe(accion, nombre) {
  const fila = Array.from(document.querySelectorAll('#clFilas .cl-fila')).find(
    (f) => f.querySelector('.cl-nombre').textContent === nombre,
  );
  return fila.querySelector(`[data-accion="${accion}"]`);
}

function pulsarTecla(key, opciones = {}) {
  const evento = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opciones });
  document.dispatchEvent(evento);
  return evento;
}

/** Lo que muestra la ficha: [iniciales, nombre, tipo, correo, estado]. */
function ficha() {
  return ['#clFichaAvatar', '#clFichaNombre', '#clFichaTipo', '#clFichaCorreo', '#clFichaEstado'].map(texto);
}

describe('clientes-listado.js · arranque', () => {
  it('pinta los cinco clientes de ejemplo de la A a la Z, con su tipo, correo, estado y acciones', async () => {
    await abrirPagina();

    expect(filas()).toEqual(EJEMPLO);
    const primera = $('#clFilas .cl-fila');
    expect(primera.querySelector('.cl-avatar').textContent).toBe('CS');
    expect(primera.querySelector('.cl-avatar').className).toBe('cl-avatar cl-tono-3');
    expect(primera.querySelector('.cl-avatar').getAttribute('aria-hidden')).toBe('true');
    expect(primera.querySelector('.cl-nombre').title).toBe('Clínica San Gabriel S.A.');
    expect(primera.querySelector('.cl-contacto small').textContent).toBe('Correo electrónico');
    expect(primera.querySelector('.cl-estado').className).toBe('cl-estado activo');
    expect($('#clFilas .cl-fila:nth-child(3) .cl-estado').className).toBe('cl-estado inactivo');

    const [ver, editar] = primera.querySelectorAll('.cl-accion');
    expect(ver.getAttribute('aria-label')).toBe('Ver la ficha de Clínica San Gabriel S.A.');
    expect(ver.title).toBe('Ver ficha');
    expect(ver.type).toBe('button');
    expect(ver.querySelector('use').getAttribute('href')).toBe('#cl-i-ver');
    expect(editar.getAttribute('aria-label')).toBe('Editar a Clínica San Gabriel S.A.');
    expect(editar.title).toBe('Editar');
    expect(editar.querySelector('use').getAttribute('href')).toBe('#cl-i-editar');
  });

  it('las iniciales dejan fuera la forma societaria y toman dos palabras', async () => {
    await abrirPagina();
    expect(Array.from(document.querySelectorAll('#clFilas .cl-avatar')).map((a) => a.textContent)).toEqual([
      'CS', 'CA', 'IP', 'LF', 'UD',
    ]);
  });

  it('cuenta clientes en los indicadores (a dos cifras), en el título y en cada filtro', async () => {
    await abrirPagina();

    expect(['#clTotal', '#clActivos', '#clInactivos', '#clTotalTitulo'].map(texto)).toEqual(['05', '04', '01', '05']);
    expect(['#clCuentaTodos', '#clCuentaActivos', '#clCuentaInactivos'].map(texto)).toEqual(['5', '4', '1']);
    expect(texto('#clResultados')).toBe('Mostrando 5 de 5 clientes');
    expect(texto('#clOrdenTexto')).toBe('Orden A-Z');
    expect(pulsados()).toEqual(['true', 'false', 'false']);
    expect($('#clFilas').hidden).toBe(false);
    expect($('#clVacio').hidden).toBe(true);
  });

  it('enseña el atajo del buscador de cada sistema: Ctrl K, o ⌘ K en un Mac', async () => {
    await abrirPagina();
    expect(texto('#clAtajo')).toBe('Ctrl K');

    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    await abrirPagina();
    expect(texto('#clAtajo')).toBe('⌘ K');
  });

  it('en una página sin la réplica (.clientes-listado-stage) no toca nada', async () => {
    document.body.innerHTML = '<ul id="clFilas"></ul><p id="clResultados">sin tocar</p>';
    await cargarScript(LISTADO);

    expect($('#clFilas').children).toHaveLength(0);
    expect(texto('#clResultados')).toBe('sin tocar');
  });

  it('pinta con nodos y texto: un nombre nunca se interpreta como HTML', () => {
    const codigo = readFileSync(new URL('../../' + LISTADO, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(codigo).toMatch(/textContent/);
    expect(codigo).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  });
});

describe('clientes-listado.js · buscador', () => {
  it('busca en nombre, tipo y correo sin distinguir mayúsculas, tildes ni espacios de los extremos', async () => {
    await abrirPagina();

    buscar('  CLINICA ');
    expect(nombres()).toEqual(['Clínica San Gabriel S.A.']);
    buscar('lucía');
    expect(nombres()).toEqual(['Lucía Fernández Rojas']);
    buscar('institucion');
    expect(nombres()).toEqual(['Universidad del Valle E.I.R.L.']);
    buscar('@corpandina');
    expect(nombres()).toEqual(['Corporación Andina S.A.C.']);
    expect(texto('#clResultados')).toBe('Mostrando 1 de 5 clientes');
    buscar('');
    expect(nombres()).toEqual(A_Z);
  });

  it('sin coincidencias oculta la lista y avisa; «Limpiar búsqueda» lo devuelve todo y vuelve al buscador', async () => {
    await abrirPagina();
    botonFiltro('inactivo').click();
    buscar('zzz');

    expect(nombres()).toEqual([]);
    expect($('#clFilas').hidden).toBe(true);
    expect($('#clVacio').hidden).toBe(false);
    expect(texto('#clResultados')).toBe('Mostrando 0 de 5 clientes');

    $('#clLimpiar').click();

    expect($('#clBusqueda').value).toBe('');
    expect(nombres()).toEqual(A_Z);
    expect(pulsados()).toEqual(['true', 'false', 'false']);
    expect($('#clVacio').hidden).toBe(true);
    expect(document.activeElement).toBe($('#clBusqueda'));
  });

  it('Ctrl + K y ⌘ + K llevan al buscador y seleccionan lo escrito; otras teclas no', async () => {
    await abrirPagina();
    const campo = $('#clBusqueda');
    campo.value = 'andina';
    const seleccionar = vi.spyOn(campo, 'select');

    expect(pulsarTecla('k').defaultPrevented).toBe(false);
    expect(pulsarTecla('j', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(document.activeElement).not.toBe(campo);

    expect(pulsarTecla('k', { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(campo);
    expect(seleccionar).toHaveBeenCalledTimes(1);

    campo.blur();
    expect(pulsarTecla('K', { metaKey: true }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(campo);
  });
});

describe('clientes-listado.js · filtro y orden', () => {
  it('el filtro por estado deja solo ese estado, marca su botón y se combina con la búsqueda', async () => {
    await abrirPagina();

    botonFiltro('inactivo').click();
    expect(nombres()).toEqual(['Inversiones Pacífico S.A.C.']);
    expect(pulsados()).toEqual(['false', 'false', 'true']);

    botonFiltro('activo').click();
    expect(nombres()).toEqual(['Clínica San Gabriel S.A.', 'Corporación Andina S.A.C.', 'Lucía Fernández Rojas', 'Universidad del Valle E.I.R.L.']);
    expect(pulsados()).toEqual(['false', 'true', 'false']);
    buscar('empresa');
    expect(nombres()).toEqual(['Clínica San Gabriel S.A.', 'Corporación Andina S.A.C.']);
    expect(texto('#clResultados')).toBe('Mostrando 2 de 5 clientes');

    botonFiltro('todos').click();
    expect(nombres()).toEqual(['Clínica San Gabriel S.A.', 'Corporación Andina S.A.C.', 'Inversiones Pacífico S.A.C.']);
    // Los contadores son del directorio entero, no de lo que se ve.
    expect(['#clTotal', '#clActivos', '#clInactivos'].map(texto)).toEqual(['05', '04', '01']);
  });

  it('«Orden» alterna entre A-Z y Z-A, y respeta el filtro', async () => {
    await abrirPagina();

    $('#clOrden').click();
    expect(nombres()).toEqual([...A_Z].reverse());
    expect(texto('#clOrdenTexto')).toBe('Orden Z-A');

    botonFiltro('activo').click();
    expect(nombres()).toEqual(['Universidad del Valle E.I.R.L.', 'Lucía Fernández Rojas', 'Corporación Andina S.A.C.', 'Clínica San Gabriel S.A.']);

    $('#clOrden').click();
    expect(nombres()[0]).toBe('Clínica San Gabriel S.A.');
    expect(texto('#clOrdenTexto')).toBe('Orden A-Z');
  });
});

describe('clientes-listado.js · ficha del cliente', () => {
  it('«Ver ficha» abre la ficha de ese cliente con el foco en cerrar; ✕ la cierra y devuelve el foco', async () => {
    await abrirPagina();
    expect(fichaAbierta()).toBe(false);
    const ver = botonDe('ver', 'Corporación Andina S.A.C.');

    ver.click();

    expect(fichaAbierta()).toBe(true);
    expect(ficha()).toEqual(['CA', 'Corporación Andina S.A.C.', 'Empresa', 'contacto@corpandina.pe', 'Activo']);
    expect($('#clFichaAvatar').className).toBe('cl-avatar cl-avatar--grande cl-tono-1');
    expect($('#clFichaEstado').className).toBe('cl-estado activo');
    expect(document.activeElement).toBe($('.cl-ficha-cerrar'));

    $('.cl-ficha-cerrar').click();

    expect(fichaAbierta()).toBe(false);
    expect(document.activeElement).toBe(ver);
  });

  it('el icono del botón también abre la ficha, y «Entendido» la cierra', async () => {
    await abrirPagina();
    botonDe('ver', 'Inversiones Pacífico S.A.C.').querySelector('use').dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(fichaAbierta()).toBe(true);
    expect(ficha()).toEqual(['IP', 'Inversiones Pacífico S.A.C.', 'Empresa', 'compras@inversionespacifico.pe', 'Inactivo']);
    expect($('#clFichaEstado').className).toBe('cl-estado inactivo');

    $('.cl-ficha-ok').click();
    expect(fichaAbierta()).toBe(false);
  });

  it('un clic en el velo la cierra; un clic dentro de la ficha, no', async () => {
    await abrirPagina();
    botonDe('ver', 'Lucía Fernández Rojas').click();

    $('#clFichaNombre').click();
    $('.cl-ficha').click();
    expect(fichaAbierta()).toBe(true);

    velo().click();
    expect(fichaAbierta()).toBe(false);
  });

  it('Escape la cierra; con la ficha cerrada, Escape no hace nada', async () => {
    await abrirPagina();
    const campo = $('#clBusqueda');
    campo.focus();
    pulsarTecla('Escape');
    expect(document.activeElement).toBe(campo);

    botonDe('ver', 'Universidad del Valle E.I.R.L.').click();
    expect(ficha()[2]).toBe('Institución');
    pulsarTecla('Escape');

    expect(fichaAbierta()).toBe(false);
    expect(document.activeElement).toBe(botonDe('ver', 'Universidad del Valle E.I.R.L.'));
  });

  it('con la ficha abierta, Ctrl + K no saca el foco de ella', async () => {
    await abrirPagina();
    botonDe('ver', 'Clínica San Gabriel S.A.').click();

    expect(pulsarTecla('k', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(document.activeElement).toBe($('.cl-ficha-cerrar'));
  });

  it('si su cliente ya no está en la lista al cerrar, la ficha se cierra igual (sin devolver el foco)', async () => {
    await abrirPagina();
    botonDe('ver', 'Clínica San Gabriel S.A.').click();
    buscar('andina');

    $('.cl-ficha-cerrar').click();

    expect(fichaAbierta()).toBe(false);
    expect(nombres()).toEqual(['Corporación Andina S.A.C.']);
    expect(document.activeElement.closest('#clFilas')).toBeNull();
  });

  it('un clic en la fila fuera de los botones no abre nada', async () => {
    await abrirPagina();
    $('#clFilas .cl-nombre').click();
    $('#clFilas').click();

    expect(fichaAbierta()).toBe(false);
    expect(aviso().classList.contains('visible')).toBe(false);
  });
});

const campo = (clave) => $('#clCampo-' + clave);
const guardar = () => $('#clEditorForm').requestSubmit();
const fichaDe = (nombre) => botonDe('ver', nombre).click();
const seccion = (clave) => $('[data-seccion="' + clave + '"]').click();
const agregar = () => $('#clAgregarEntrada').click();
const entradas = () => [...document.querySelectorAll('#clEntradasLista .cl-entrada')];

describe('clientes-listado.js · directorio editable', () => {
  it('valida los campos obligatorios y registra un cliente con datos que se descartan al recargar', async () => {
    await abrirPagina();
    const nuevo = $('#clNuevo');
    expect(nuevo.getAttribute('href')).toBe('cliente.html');
    nuevo.click();
    expect(document.activeElement).toBe(campo('nombre'));
    campo('nombre').value = '  ';
    campo('tipo').value = 'empresa';
    guardar();
    expect($('#clEditor').hidden).toBe(false);
    expect(campo('nombre').validity.customError).toBe(true);

    campo('nombre').value = 'Cafetería de prueba';
    campo('nombre').dispatchEvent(new Event('input'));
    campo('correo').value = 'cafeteria@example.test';
    guardar();
    expect(fichaAbierta()).toBe(false);
    expect(aviso().textContent).toBe('Cambios guardados en esta demostración.');
    expect(texto('#clTotal')).toBe('06');
    buscar('cafeteria');
    expect(nombres()).toEqual(['Cafetería de prueba']);

    await abrirPagina();
    expect(nombres()).toEqual(A_Z);
  });

  it('edita un cliente, conserva su estado y pide confirmar antes de eliminarlo', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    await abrirPagina();
    botonDe('editar', 'Inversiones Pacífico S.A.C.').click();
    expect(campo('nombre').value).toBe('Inversiones Pacífico S.A.C.');
    campo('nombre').value = 'Cliente editado';
    campo('telefono').value = '555 0100';
    guardar();
    expect(filas().find(([nombre]) => nombre === 'Cliente editado').at(-1)).toBe('Inactivo');
    expect(document.activeElement).toBe(botonDe('editar', 'Cliente editado'));

    fichaDe('Cliente editado');
    expect(texto('#clFichaTelefono')).toBe('555 0100');
    $('#clEditarFicha').click();
    campo('telefono').value = '555 0101';
    pulsarTecla('Escape');
    expect(texto('#clFichaTelefono')).toBe('555 0100');
    expect($('#clFicha').hidden).toBe(false);

    $('#clEliminarFicha').click();
    expect(fichaAbierta()).toBe(true);
    $('#clEliminarFicha').click();
    expect(confirmar).toHaveBeenCalledTimes(2);
    expect(fichaAbierta()).toBe(false);
    expect(nombres()).not.toContain('Cliente editado');
    expect(texto('#clTotal')).toBe('04');
    expect(texto('#clInactivos')).toBe('00');
  });

  it.each([
    ['contactos', 'Alex de prueba', 'cargo', 'Operaciones'],
    ['direcciones', 'Avenida de prueba 101', 'ciudad', 'Lima']
  ])('agrega, edita y elimina %s del cliente seleccionado', async (clave, nombre, otroCampo, valor) => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await abrirPagina();
    fichaDe(A_Z[0]);
    seccion(clave);
    agregar();
    campo('nombre').value = nombre;
    guardar();

    expect(entradas()).toHaveLength(1);
    expect(entradas()[0].textContent).toContain(nombre);
    entradas()[0].querySelector('button').click();
    campo(otroCampo).value = valor;
    guardar();
    expect(entradas()[0].textContent).toContain(valor);
    $('#clFicha .cl-ficha-cerrar').click();
    fichaDe(A_Z[1]);
    seccion(clave);
    expect(entradas()).toHaveLength(0);

    $('#clFicha .cl-ficha-cerrar').click();
    fichaDe(A_Z[0]);
    seccion(clave);
    entradas()[0].querySelector('.cl-eliminar').click();
    expect(entradas()).toHaveLength(0);
  });

  it('conserva el archivo de prueba al editar sus datos y deja un archivo grande como referencia', async () => {
    await abrirPagina();
    fichaDe(A_Z[0]);
    seccion('documentos');
    agregar();
    campo('nombre').value = 'contrato';
    campo('enlace').value = 'https://example.test/contrato';
    Object.defineProperty(campo('archivo'), 'files', { value: [new File(['demo'], 'prueba.txt')] });
    guardar();

    expect(entradas()[0].textContent).toContain('prueba.txt');
    expect(entradas()[0].querySelector('a').getAttribute('href')).toBe('https://example.test/contrato');
    expect(entradas()[0].textContent).toContain('Descargar archivo');
    entradas()[0].querySelector('.cl-grupos button').click();
    campo('numero').value = 'DEMO-1';
    guardar();
    expect(entradas()[0].textContent).toContain('DEMO-1');
    expect(entradas()[0].textContent).toContain('Descargar archivo');

    entradas()[0].querySelector('.cl-grupos button').click();
    const grande = new File([new Uint8Array(2 * 1024 * 1024)], 'referencia.txt');
    Object.defineProperty(campo('archivo'), 'files', { value: [grande] });
    guardar();
    expect(entradas()[0].textContent).toContain('referencia.txt');
    expect(entradas()[0].textContent).not.toContain('Descargar archivo');
    expect(texto('#clAvisoFicha')).toContain('referencia');
  });
});

describe('clientes-listado.js · idioma', () => {
  it('en inglés traduce tipos, estados, botones y resultados; busca por la etiqueta que se ve', async () => {
    vi.useFakeTimers();
    await instalarMotorDeIdioma('en');
    await abrirPagina();

    expect(filas().map((f) => [f[1], f[3]])).toEqual([
      ['Company', 'Active'],
      ['Company', 'Active'],
      ['Company', 'Inactive'],
      ['Individual', 'Active'],
      ['Institution', 'Active'],
    ]);
    expect(texto('#clFilas .cl-contacto small')).toBe('Email');
    expect(texto('#clResultados')).toBe('Showing 5 of 5 customers');
    expect(texto('#clOrdenTexto')).toBe('A-Z order');
    const ver = botonDe('ver', 'Clínica San Gabriel S.A.');
    expect(ver.getAttribute('aria-label')).toBe("View Clínica San Gabriel S.A.'s profile");
    expect(ver.title).toBe('View profile');
    expect(botonDe('editar', 'Clínica San Gabriel S.A.').getAttribute('aria-label')).toBe('Edit Clínica San Gabriel S.A.');

    buscar('individual');
    expect(nombres()).toEqual(['Lucía Fernández Rojas']);
    buscar('');

    $('#clOrden').click();
    expect(texto('#clOrdenTexto')).toBe('Z-A order');

    botonDe('editar', 'Lucía Fernández Rojas').click();
    expect(texto('#clEditorTitulo')).toBe('Edit customer');
    pulsarTecla('Escape');

    botonDe('ver', 'Universidad del Valle E.I.R.L.').click();
    expect(ficha().slice(2)).toEqual(['Institution', 'servicios@univalle.pe', 'Active']);
  });

  it('al cambiar de idioma repinta la lista respetando filtro y orden y, con la ficha abierta, la ficha', async () => {
    const motor = await instalarMotorDeIdioma('es');
    await abrirPagina();
    botonFiltro('activo').click();
    $('#clOrden').click();
    botonDe('ver', 'Lucía Fernández Rojas').click();

    motor.cambiar('en');

    expect(filas().map((f) => [f[0], f[1]])).toEqual([
      ['Universidad del Valle E.I.R.L.', 'Institution'],
      ['Lucía Fernández Rojas', 'Individual'],
      ['Corporación Andina S.A.C.', 'Company'],
      ['Clínica San Gabriel S.A.', 'Company'],
    ]);
    expect(texto('#clResultados')).toBe('Showing 4 of 5 customers');
    expect(texto('#clOrdenTexto')).toBe('Z-A order');
    expect(fichaAbierta()).toBe(true);
    expect(ficha()).toEqual(['LF', 'Lucía Fernández Rojas', 'Individual', 'lucia.fernandez@correo.pe', 'Active']);
  });

  it('con la ficha cerrada, el cambio de idioma no la toca (de eso se encarga i18n.js)', async () => {
    const motor = await instalarMotorDeIdioma('es');
    await abrirPagina();
    botonDe('ver', 'Lucía Fernández Rojas').click();
    $('.cl-ficha-cerrar').click();

    motor.cambiar('en');

    expect(ficha()[2]).toBe('Persona');
    expect(filas()[3][1]).toBe('Individual');
  });

  it('cada texto que pinta el script tiene su traducción al inglés', async () => {
    vi.useFakeTimers();
    const motor = await instalarMotorDeIdioma('en');
    await abrirPagina();
    $('#clOrden').click();
    botonDe('editar', 'Lucía Fernández Rojas').click();

    const faltan = [...motor.pedidas].filter((clave) => typeof window.VC_I18N_EN[clave] !== 'string');
    expect(motor.pedidas.size).toBeGreaterThan(10);
    expect(faltan).toEqual([]);
  });

  it.each([PAGINA, 'pages/clientes/cliente.html', 'pages/demo/index.html'])(
    '%s: cada texto del HTML tiene su traducción al inglés',
    (ruta) => {
      const diccionario = diccionarioDe(ruta);
      const faltan = clavesDe(ruta).filter((clave) => !(clave in diccionario));
      expect(faltan).toEqual([]);
    },
  );
});

describe('clientes-listado.js · el foco no sale de la ficha', () => {
  const inertes = () => Array.from(document.querySelectorAll('[inert]'));

  it('con la ficha abierta, todo lo de fuera queda inerte (cabecera, buscador, lista) y la ficha no; al cerrar, nada', async () => {
    await abrirPagina();
    botonDe('ver', 'Corporación Andina S.A.C.').click();

    expect(inertes().some((elemento) => elemento.contains($('#clVelo')))).toBe(false);
    for (const fuera of ['.site-header', '.site-footer', '#clBusqueda', '#clFilas']) {
      expect($(fuera).closest('[inert]'), fuera).not.toBeNull();
    }

    $('.cl-ficha-cerrar').click();
    expect(inertes()).toEqual([]);
  });

  it('lo que ya estaba inerte antes de abrir sigue inerte al cerrar', async () => {
    await abrirPagina();
    $('.site-footer').setAttribute('inert', '');

    botonDe('ver', 'Corporación Andina S.A.C.').click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(inertes()).toEqual([$('.site-footer')]);
  });
});
