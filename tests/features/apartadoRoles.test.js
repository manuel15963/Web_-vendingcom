import { beforeEach, describe, expect, it } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';
import { leer } from '../sitio/apoyo-sitio.js';

const porId = (id) => document.getElementById(id);
const enviar = () => porId('formRol').requestSubmit();

function elegirRol(valor) {
  const rol = porId('rol');
  rol.value = valor;
  rol.dispatchEvent(new Event('change', { bubbles: true }));
}

function completar(nombre = 'Persona de prueba') {
  porId('nombre').value = nombre;
  porId('correo').value = 'prueba@example.com';
  elegirRol('supervisor');
}

beforeEach(async () => {
  const html = leer('pages/apartadoRoles/roles.html');
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  document.body.append(pagina.querySelector('.roles-stage'));
  const modal = porId('modalRol');
  // jsdom no implementa el diálogo nativo. Su comportamiento real se comprueba en Chrome.
  modal.showModal = () => { modal.open = true; };
  modal.close = () => {
    modal.open = false;
    modal.dispatchEvent(new Event('close'));
  };
  await cargarScript('assets/js/features/apartadoRoles.js');
});

describe('demo de roles', () => {
  it('abre el menú y vuelve al botón al cerrarlo con Escape', () => {
    const boton = porId('btnMenu');
    const menu = porId('menuRoles');
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    boton.click();
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(menu.classList.contains('abierto')).toBe(true);

    menu.querySelector('a').focus();
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    expect(menu.classList.contains('abierto')).toBe(false);
    expect(document.activeElement).toBe(boton);
  });

  it('rechaza un nombre vacío al quitar espacios, correo inválido y rol sin elegir', () => {
    porId('nombre').value = '   ';
    porId('correo').value = 'sin-arroba';
    enviar();
    expect(porId('modalRol').open).toBe(false);
    expect(document.activeElement).toBe(porId('nombre'));
    const invalidos = [...document.querySelectorAll('[aria-invalid="true"]')];
    expect(invalidos.map((campo) => campo.id)).toEqual(['nombre', 'correo', 'rol']);
    expect(porId('error-correo').textContent).toContain('correo válido');

    porId('correo').value = 'prueba@example.com';
    porId('correo').dispatchEvent(new Event('input', { bubbles: true }));
    expect(porId('correo').hasAttribute('aria-invalid')).toBe(false);
    expect(porId('error-correo').textContent).toBe('');
  });

  it.each([
    ['admin', 'Gestiona usuarios'],
    ['supervisor', 'Ve la auditoría'],
    ['operador', 'Registra operaciones'],
  ])('muestra los permisos y resalta solo la tarjeta de %s', (rol, texto) => {
    elegirRol(rol);
    expect(porId('descRol').textContent).toContain(texto);
    expect([...document.querySelectorAll('.tarjeta-rol.seleccionada')].map((tarjeta) => tarjeta.dataset.rol)).toEqual([rol]);
  });

  it('muestra el resumen como texto y limpia el formulario al cerrar', () => {
    completar('Prueba & ejemplo');
    enviar();
    expect(porId('modalRol').open).toBe(true);
    expect(porId('modalResumen').textContent).toBe('Usuario: Prueba & ejemplo · Rol: Supervisor');
    expect(porId('modalResumen').children).toHaveLength(0);

    porId('cerrarModal').click();
    expect(porId('nombre').value).toBe('');
    expect(porId('modalRol').open).toBe(false);
    expect(porId('correo').value).toBe('');
    expect(porId('rol').value).toBe('');
    expect(porId('descRol').textContent).toBe('');
    expect(document.querySelector('.tarjeta-rol.seleccionada')).toBeNull();
  });

  it('actualiza al inglés los errores visibles y el resumen', async () => {
    await cargarScript('assets/i18n/en/roles.js');
    await cargarScript('assets/js/core/i18n.js');
    enviar();
    window.vcSetLang('en');
    expect(porId('error-nombre').textContent).toBe('Enter at least 3 characters for the name.');
    completar();
    expect(porId('descRol').textContent).toBe('Views the audit log and records operations.');
    enviar();
    expect(porId('modalResumen').textContent).toBe('User: Persona de prueba · Role: Supervisor');
  });
});
