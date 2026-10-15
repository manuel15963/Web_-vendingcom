/* Formulario «Nueva máquina» (assets/js/features/nueva-maquina.js) sobre el marcado REAL de
   pages/demo/nueva-maquina.html: crear, editar (?editar=VEND-…), validación HTML y vuelta al
   listado.
   location.assign no se puede espiar (no es configurable): en las pruebas el data-volver del
   formulario apunta a '#listado' y la vuelta se comprueba en location.hash. */
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';

const DATOS = 'assets/js/features/maquinas-datos.js';
const FORMULARIO = 'assets/js/features/nueva-maquina.js';
const PAGINA = 'pages/demo/nueva-maquina.html';
const CLAVE = 'vendingcom_maquinas_demo';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 15, 9, 30));
  window.history.replaceState(null, '', '/pages/demo/nueva-maquina.html');
});

function montar() {
  const html = readFileSync(new URL('../../' + PAGINA, import.meta.url), 'utf8');
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  pagina.querySelectorAll('script').forEach((script) => script.remove());
  document.body.replaceChildren(...Array.from(pagina.body.childNodes));
}

/** Abre el formulario (con `busqueda` = '?editar=VEND-…' para editar). */
async function abrirFormulario(busqueda = '') {
  window.history.replaceState(null, '', '/pages/demo/nueva-maquina.html' + busqueda);
  montar();
  $('form[data-volver]').dataset.volver = '#listado';
  await cargarScript(DATOS);
  await cargarScript(FORMULARIO);
}

const $ = (selector) => document.querySelector(selector);
const guardadas = () => JSON.parse(sessionStorage.getItem(CLAVE));
const visibles = (modo) => Array.from(document.querySelectorAll(`[data-modo="${modo}"]`)).map((el) => !el.hidden);

function rellenar(campos) {
  for (const [id, valor] of Object.entries(campos)) {
    $('#' + id).value = valor;
  }
}

/** Pulsa «Crear máquina» / «Guardar cambios» como el usuario (pasa por la validación HTML). */
function pulsarGuardar() {
  $('.vc-modal-footer button[type="submit"]').click();
}

describe('nueva-maquina.js · crear', () => {
  it('crea la máquina con el código siguiente, activa y vacía, y vuelve al listado con ?creada=', async () => {
    await abrirFormulario();
    expect(visibles('crear')).toEqual([true, true, true]);
    expect(visibles('editar')).toEqual([false, false, false]);
    expect($('#codigoEnEdicion').hidden).toBe(true);

    rellenar({
      cliente: 'Clínica San Gabriel', ubicacion: 'Clínica Norte · Sala principal', tipo: 'Café', modelo: '  Barista One ',
      marca: 'Necta', serie: 'BO-1', instalacion: '2026-10-01', mantenimiento: '', intervalo: '45', notas: ' Junto a la cafetería ',
    });
    pulsarGuardar();

    const maquinas = guardadas();
    expect(maquinas).toHaveLength(13);
    expect(maquinas.at(-1)).toEqual({
      codigo: 'VEND-000056', estado: 'activa', llenado: 0, agotadas: 0,
      cliente: 'Clínica San Gabriel', ubicacion: 'Clínica Norte · Sala principal', tipo: 'Café', modelo: 'Barista One',
      marca: 'Necta', serie: 'BO-1', instalacion: '2026-10-01', ultimoMantenimiento: '', intervalo: 45, notas: 'Junto a la cafetería',
    });
    expect(window.location.hash).toBe('#listado?creada=VEND-000056');
  });

  it('sin intervalo lo guarda vacío (null), y la siguiente máquina toma el código siguiente', async () => {
    await abrirFormulario();
    rellenar({ cliente: 'Grupo Corporativo Andino', ubicacion: 'Torre Central · Piso 1' });
    pulsarGuardar();
    expect(guardadas().at(-1).intervalo).toBeNull();

    await abrirFormulario();
    rellenar({ cliente: 'Instituto Tecnológico Sur', ubicacion: 'Instituto Sur · Pabellón B' });
    pulsarGuardar();

    expect(guardadas().map((m) => m.codigo).slice(-2)).toEqual(['VEND-000056', 'VEND-000057']);
    expect(window.location.hash).toBe('#listado?creada=VEND-000057');
  });

  it('sin cliente o sin ubicación la validación HTML no deja guardar ni salir', async () => {
    await abrirFormulario();
    rellenar({ cliente: 'Clínica San Gabriel', modelo: 'Sin ubicación' });
    pulsarGuardar();
    rellenar({ cliente: '', ubicacion: 'Torre Central · Piso 1' });
    pulsarGuardar();

    expect(sessionStorage.getItem(CLAVE)).toBeNull();
    expect(window.location.hash).toBe('');
  });

  it('el formulario real vuelve a maquinas.html', () => {
    montar();
    expect($('form[data-volver]').dataset.volver).toBe('maquinas.html');
  });
});

describe('nueva-maquina.js · editar', () => {
  it('?editar= abre el formulario en modo edición con los datos de la máquina', async () => {
    await abrirFormulario('?editar=VEND-000008');

    expect(visibles('crear')).toEqual([false, false, false]);
    expect(visibles('editar')).toEqual([true, true, true]);
    expect($('#codigoEnEdicion').hidden).toBe(false);
    expect($('#codigoEnEdicion').textContent).toBe('VEND-000008');
    expect(['cliente', 'ubicacion', 'tipo', 'modelo', 'marca', 'serie', 'instalacion', 'mantenimiento', 'intervalo', 'notas'].map((id) => $('#' + id).value)).toEqual([
      'Clínica San Gabriel', 'Clínica Norte · Sala principal', 'Combinada', 'Combo Vend Pro', 'Crane', 'CVP-88-2210',
      '2025-09-10', '2026-09-05', '30', '',
    ]);
  });

  it('al guardar conserva el código, el estado y el llenado, y vuelve con ?editada=', async () => {
    await abrirFormulario('?editar=VEND-000008');
    rellenar({ modelo: 'Combo Vend Pro 2', mantenimiento: '2026-10-15' });
    pulsarGuardar();

    const maquinas = guardadas();
    expect(maquinas).toHaveLength(12);
    expect(maquinas[1]).toMatchObject({
      codigo: 'VEND-000008', modelo: 'Combo Vend Pro 2', ultimoMantenimiento: '2026-10-15',
      estado: 'mantenimiento', llenado: 31, agotadas: 2, intervalo: 30,
    });
    expect(maquinas[0].modelo).toBe('Snack Master 3000');
    expect(window.location.hash).toBe('#listado?editada=VEND-000008');
  });

  it('una máquina sin intervalo deja ese campo vacío', async () => {
    await abrirFormulario('?editar=VEND-000021');
    expect($('#intervalo').value).toBe('');
  });

  it('si el código no existe, abre el formulario para crear', async () => {
    await abrirFormulario('?editar=VEND-999999');
    expect(visibles('crear')).toEqual([true, true, true]);
    expect($('#codigoEnEdicion').hidden).toBe(true);

    rellenar({ cliente: 'Clínica San Gabriel', ubicacion: 'Clínica Norte · Sala principal' });
    pulsarGuardar();
    expect(window.location.hash).toBe('#listado?creada=VEND-000056');
  });
});

describe('nueva-maquina.js · sin lo necesario', () => {
  it('sin el formulario con data-volver, o sin maquinas-datos.js, no toca nada', async () => {
    montar();
    $('form[data-volver]').removeAttribute('data-volver');
    await cargarScript(DATOS);
    await cargarScript(FORMULARIO);
    // Sin el script, el envío sería el de HTML (a #registro-confirmado): jsdom no navega.
    const envio = vi.fn((evento) => evento.preventDefault());
    $('.vc-machine-modal form').addEventListener('submit', envio);
    rellenar({ cliente: 'Clínica San Gabriel', ubicacion: 'Clínica Norte · Sala principal' });
    pulsarGuardar();
    expect(envio).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(CLAVE)).toBeNull();

    window.history.replaceState(null, '', '/pages/demo/nueva-maquina.html?editar=VEND-000008');
    delete window.vcMaquinasDemo;
    montar();
    await cargarScript(FORMULARIO);
    expect($('#modelo').value).toBe('');
    expect(visibles('editar')).toEqual([false, false, false]);
  });
});
