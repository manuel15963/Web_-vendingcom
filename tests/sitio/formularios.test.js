/* Formularios y diálogos sin datos personales en la dirección ni lectores de pantalla atrapados.
   · Un formulario por GET pone lo escrito en la dirección (?nombre=…&correo=…): queda en el
     historial y en los registros del servidor. Y Render contesta a un POST con una página vacía.
     Por eso: el de Contacto (el único que envía datos de verdad, con JavaScript) va por POST; los
     de la demostración no envían nada: sus campos no llevan name (el navegador valida igual y la
     confirmación se ve, pero lo escrito no sale de la página); el buscador de Máquinas sí va por
     GET (role="search"): buscar un código no es un dato personal.
   · aria-modal="true" dice al lector de pantalla que fuera del diálogo no hay nada: solo lo llevan
     las ventanas que un script abre y cierra (y que dejan inerte el resto), no las réplicas
     estáticas de un formulario modal, que son contenido normal de la página. */
import { describe, expect, it } from 'vitest';
import { archivos, documento } from './apoyo-sitio.js';

const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/'));
const CAMPOS = 'input, select, textarea';

/** Los diálogos de verdad: página → selector. */
const DIALOGOS = {
  'pages/acceso/index.html': '.acc-launch-card',
  'pages/clientes/index.html': '.cl-ficha',
  'pages/demo/rutas.html': '#modal',
};

const formularios = PAGINAS.flatMap((ruta) => [...documento(ruta).querySelectorAll('form')].map((form) => ({ ruta, form })));

describe('formularios sin datos personales en la dirección', () => {
  it('hay formularios que revisar (contacto, buscador y demos)', () => {
    expect(formularios.length).toBeGreaterThanOrEqual(7);
  });

  it('el de Contacto va por POST y avisa si falta JavaScript', () => {
    const contacto = formularios.filter((f) => f.ruta === 'pages/contacto/index.html');
    expect(contacto).toHaveLength(1);
    expect(contacto[0].form.getAttribute('method')).toBe('post');
    expect(contacto[0].form.querySelector('noscript')).not.toBeNull();
  });

  it('los buscadores van por GET y se anuncian como búsqueda', () => {
    const buscadores = formularios.filter((f) => f.form.getAttribute('role') === 'search');
    expect(buscadores.map((f) => f.ruta)).toEqual(['pages/demo/maquinas.html']);
    for (const { form } of buscadores) expect(form.getAttribute('method')).toBe('get');
  });

  it.each(formularios.filter((f) => f.ruta !== 'pages/contacto/index.html' && f.form.getAttribute('role') !== 'search'))(
    '$ruta: el formulario de la demo no envía lo escrito (ningún campo con name)',
    ({ form }) => {
      const conNombre = [...form.querySelectorAll(CAMPOS)].filter((campo) => campo.hasAttribute('name')).map((c) => c.getAttribute('name'));
      expect(conNombre).toEqual([]);
      expect(form.getAttribute('method') ?? 'get').toBe('get');
    },
  );
});

describe('diálogos', () => {
  it.each(PAGINAS)('%s: solo los diálogos de verdad llevan aria-modal', (ruta) => {
    const modales = [...documento(ruta).querySelectorAll('[aria-modal="true"]')];
    const permitido = DIALOGOS[ruta];
    for (const elemento of modales) {
      expect(permitido && elemento.matches(permitido), `${ruta}: ${elemento.outerHTML.slice(0, 80)}`).toBe(true);
    }
  });

  it('cada diálogo de verdad existe y está oculto al cargar', () => {
    for (const [ruta, selector] of Object.entries(DIALOGOS)) {
      const dialogo = documento(ruta).querySelector(selector);
      expect(dialogo, ruta).not.toBeNull();
      expect(dialogo.getAttribute('aria-modal'), ruta).toBe('true');
      expect(Boolean(dialogo.closest('[hidden]')) || !dialogo.closest('.abierto'), ruta).toBe(true);
    }
  });
});
