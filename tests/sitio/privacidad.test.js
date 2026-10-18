/* Política de privacidad (pages/privacidad/index.html). La pide la Ley N.° 29733: el formulario
   de Contacto recoge datos personales. Aquí se comprueba que existe, que se llega a ella desde
   el pie de todas las páginas y desde la casilla de consentimiento, que está traducida y que
   nombra cada dato que el formulario envía (si el formulario cambia, la política también). */
import { describe, expect, it } from 'vitest';
import { archivos, clavesDe, diccionarioDe, documento, resolver } from './apoyo-sitio.js';

const POLITICA = 'pages/privacidad/index.html';
const CORREO = 'adolfo.berrocal@vallegrande.edu.pe';
// docs/legacy guarda el HTML inicial del proyecto tal cual, por trazabilidad: no se toca.
const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/'));

const texto = (doc) => doc.body.textContent.replace(/\s+/g, ' ');

describe('política de privacidad', () => {
  it.each(PAGINAS)('%s: el pie enlaza la política', (ruta) => {
    const enlace = documento(ruta).querySelector('.footer-bottom a[data-i18n="common.footer.privacy"]');
    expect(enlace).not.toBeNull();
    expect(resolver(ruta === '404.html' ? '' : ruta, enlace.getAttribute('href')).ruta).toBe(POLITICA);
  });

  it('la casilla de consentimiento de Contacto enlaza la política, en otra pestaña', () => {
    const doc = documento('pages/contacto/index.html');
    const enlace = doc.querySelector('label.consent input[name="acepta"][required] ~ span a');
    expect(resolver('pages/contacto/index.html', enlace.getAttribute('href')).ruta).toBe(POLITICA);
    expect(enlace.getAttribute('target')).toBe('_blank');
    expect(enlace.getAttribute('rel')).toContain('noopener');
  });

  it('nombra cada dato que envía el formulario de Contacto', () => {
    // Si el formulario pide un dato nuevo, primero va a la política (apartado 2) y luego aquí.
    // La trampa para robots (.vc-trampa) no se envía nunca: no es un dato.
    const campos = [...documento('pages/contacto/index.html').querySelectorAll('form [name]')]
      .filter((campo) => !campo.closest('.vc-trampa'))
      .map((campo) => campo.getAttribute('name'))
      .sort();
    expect(campos).toEqual(['acepta', 'correo', 'mensaje', 'nombre', 'telefono']);
    const datos = documento(POLITICA).querySelector('#pp-datos').parentElement.textContent;
    for (const dato of ['nombre completo', 'correo electrónico', 'teléfono', 'mensaje', 'aceptación', 'dirección IP']) {
      expect(datos).toContain(dato);
    }
  });

  it('dice quién es el responsable, a dónde escribir, la ley y los derechos', () => {
    const doc = documento(POLITICA);
    const correos = [...doc.querySelectorAll('a[href^="mailto:"]')].map((a) => a.getAttribute('href'));
    expect(correos).toEqual([`mailto:${CORREO}`, `mailto:${CORREO}`]);
    const todo = texto(doc);
    for (const frase of [
      'Adolfo Berrocal Sánchez',
      'Ley N.° 29733',
      'Estados Unidos',
      'flujo transfronterizo',
      '(acceso)',
      '(rectificación)',
      '(cancelación)',
      '(oposición)',
      'Autoridad Nacional de Protección de Datos Personales',
      'no usa cookies',
    ]) {
      expect(todo).toContain(frase);
    }
  });

  it('tiene la fecha de su última actualización', () => {
    const fecha = documento(POLITICA).querySelector('.privacy-updated time');
    expect(fecha.getAttribute('datetime')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it.each([POLITICA, 'pages/contacto/index.html', 'index.html', '404.html'])(
    '%s: cada texto tiene su traducción al inglés',
    (ruta) => {
      const diccionario = diccionarioDe(ruta);
      const faltan = clavesDe(ruta).filter((clave) => !(clave in diccionario));
      expect(faltan).toEqual([]);
    },
  );

  it('los textos con un enlace dentro se traducen por trozos (uno por nodo de texto)', () => {
    const politica = diccionarioDe(POLITICA);
    for (const clave of ['privacidad.who.text', 'privacidad.data.intro', 'privacidad.rights.how']) {
      expect(politica[clave]).toHaveLength(2);
    }
    expect(diccionarioDe('pages/contacto/index.html')['contacto.form.consent']).toHaveLength(2);
  });
});
