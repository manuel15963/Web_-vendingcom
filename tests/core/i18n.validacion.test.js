/* Motor de idioma (assets/js/core/i18n.js): los avisos nativos de validación de los formularios.
   En inglés se cambian por los de common.validation.* (el diccionario común de verdad,
   assets/i18n/en/common.js); en español se dejan los del navegador.
   jsdom valida de verdad casi todo (required, type, pattern, min, max, step); lo que no calcula
   como el navegador (dato ilegible, longitud tras teclear, algunos pasos) se simula con
   simularValidez() sobre un campo real. */
import { afterEach, describe, expect, it } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';
import {
  CLAVE_IDIOMA,
  DICCIONARIO_COMUN,
  MOTOR,
  escucharErrores,
  limpiarIdioma,
  pintar,
  simularValidez,
} from '../apoyo/idioma.js';

const AVISO = {
  required: 'Please fill out this field.',
  checkbox: 'Please check this box if you want to proceed.',
  radio: 'Please select one of these options.',
  select: 'Please select an item in the list.',
  file: 'Please select a file.',
  email: 'Please enter a valid email address, like name@company.com.',
  url: 'Please enter a valid web address, starting with https://.',
  number: 'Please enter a number.',
  pattern: 'Please match the requested format.',
  invalid: 'Please enter a valid value.',
};

const $ = (selector) => document.querySelector(selector);

/** Carga la página como en el sitio: marcado, diccionario común y motor (con o sin inglés guardado). */
async function cargarPagina(marcado, { lang = 'en', diccionario = true } = {}) {
  localStorage.setItem(CLAVE_IDIOMA, lang);
  pintar(marcado);
  if (diccionario) {
    await cargarScript(DICCIONARIO_COMUN);
  }
  await cargarScript(MOTOR);
}

/** Lo que hace el navegador cuando la persona escribe en el campo. */
function escribir(campo, valor) {
  campo.value = valor;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Un evento cuyo target no existe (defensa del motor ante eventos sintéticos raros). */
function eventoSinObjetivo(tipo) {
  const evento = new Event(tipo, { bubbles: true });
  Object.defineProperty(evento, 'target', { get: () => null });
  return evento;
}

/** Recoge los envíos que llegan a producirse (sin navegar: jsdom no envía formularios). */
function contarEnvios(formulario) {
  const envios = [];
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    envios.push(evento);
  });
  return envios;
}

afterEach(() => {
  limpiarIdioma();
});

describe('i18n.js · avisos de validación en inglés', () => {
  it('un campo obligatorio vacío avisa en inglés al validar', async () => {
    await cargarPagina('<form><input id="nombre" name="nombre" required></form>');
    const campo = $('#nombre');

    expect(campo.checkValidity()).toBe(false);

    expect(campo.validationMessage).toBe(AVISO.required);
    expect(campo.validity.customError).toBe(true);
  });

  it('en español deja el aviso del navegador', async () => {
    await cargarPagina('<form><input id="nombre" required></form>', { lang: 'es' });
    const campo = $('#nombre');

    expect(campo.checkValidity()).toBe(false);

    expect(campo.validity.customError).toBe(false);
    expect(campo.validationMessage).not.toBe(AVISO.required);
  });

  it('sin el texto inglés en el diccionario deja el aviso del navegador', async () => {
    window.VC_I18N_EN = { 'pruebas.otra': 'Other' };
    await cargarPagina('<form><input id="nombre" required></form>', { diccionario: false });
    const campo = $('#nombre');

    campo.checkValidity();

    expect(window.vcLang()).toBe('en');
    expect(campo.validity.customError).toBe(false);
  });

  it.each([
    ['casilla obligatoria', '<input id="campo" type="checkbox" required>', AVISO.checkbox],
    ['opción obligatoria', '<input id="campo" type="radio" name="plan" required>', AVISO.radio],
    ['archivo obligatorio', '<input id="campo" type="file" required>', AVISO.file],
    ['lista obligatoria', '<select id="campo" required><option value="">--</option><option>Lima</option></select>', AVISO.select],
    ['área de texto obligatoria', '<textarea id="campo" required></textarea>', AVISO.required],
    ['correo mal escrito', '<input id="campo" type="email" value="ana">', AVISO.email],
    ['dirección web mal escrita', '<input id="campo" type="url" value="hola">', AVISO.url],
    ['formato pedido', '<input id="campo" pattern="[0-9]+" value="ab">', AVISO.pattern],
    ['número por debajo del mínimo', '<input id="campo" type="number" min="5" value="2">', 'Value must be greater than or equal to 5.'],
    ['número por encima del máximo', '<input id="campo" type="number" max="5" value="9">', 'Value must be less than or equal to 5.'],
    ['número fuera del paso', '<input id="campo" type="number" step="0.5" min="0" value="0.3">',
      'Please enter a valid value. The two nearest valid values are 0 and 0.5.'],
    ['número fuera del paso, contado desde el mínimo', '<input id="campo" type="number" step="0.5" min="1" value="1.3">',
      'Please enter a valid value. The two nearest valid values are 1 and 1.5.'],
    ['fecha fuera del paso', '<input id="campo" type="date" step="7" min="2026-01-01" value="2026-01-03">', AVISO.invalid],
  ])('%s', async (_caso, marcado, esperado) => {
    await cargarPagina(`<form>${marcado}</form>`);
    const campo = $('#campo');

    expect(campo.checkValidity()).toBe(false);

    expect(campo.validationMessage).toBe(esperado);
  });

  it.each([
    ['número ilegible', '<input id="campo" type="number">', { badInput: true }, AVISO.number],
    ['fecha ilegible', '<input id="campo" type="date">', { badInput: true }, AVISO.invalid],
    ['dato ilegible antes que vacío (orden del navegador)', '<input id="campo" type="number" required>',
      { badInput: true, valueMissing: true }, AVISO.number],
    ['vacío antes que formato', '<input id="campo" required pattern="[0-9]+">',
      { valueMissing: true, patternMismatch: true }, AVISO.required],
    ['tipo que no es correo ni web', '<input id="campo" type="tel">', { typeMismatch: true }, AVISO.invalid],
    ['demasiado largo tras teclear', '<input id="campo" maxlength="10" value="abcdefghijkl">', { tooLong: true },
      "Please enter no more than 10 characters (you've entered 12)."],
    ['demasiado corto tras teclear', '<input id="campo" minlength="8" value="abc">', { tooShort: true },
      "Please enter at least 8 characters (you've entered 3)."],
    ['paso por defecto (1)', '<input id="campo" type="number" value="1.5">', { stepMismatch: true },
      'Please enter a valid value. The two nearest valid values are 1 and 2.'],
    ['paso decimal sin restos de coma flotante', '<input id="campo" type="number" step="0.1" value="0.35">', { stepMismatch: true },
      'Please enter a valid value. The two nearest valid values are 0.3 and 0.4.'],
    ['paso ilegible', '<input id="campo" type="number" step="abc" value="1.5">', { stepMismatch: true }, AVISO.invalid],
    ['mínimo ilegible', '<input id="campo" type="number" step="0.5" min="abc" value="0.3">', { stepMismatch: true }, AVISO.invalid],
  ])('%s (validez que jsdom no calcula)', async (_caso, marcado, banderas, esperado) => {
    await cargarPagina(`<form>${marcado}</form>`);
    const campo = $('#campo');
    simularValidez(campo, banderas);

    campo.dispatchEvent(new Event('invalid'));

    expect(campo.validationMessage).toBe(esperado);
  });

  it('un valor de número que no se puede leer no inventa valores cercanos', async () => {
    await cargarPagina('<form><input id="campo" type="number" step="0.5"></form>');
    const campo = $('#campo');
    simularValidez(campo, { stepMismatch: true });
    Object.defineProperty(campo, 'value', { configurable: true, get: () => 'ilegible' });

    campo.dispatchEvent(new Event('invalid'));

    expect(campo.validationMessage).toBe(AVISO.invalid);
  });

  it('un componente propio sin "type" (con su validity y setCustomValidity) recibe el aviso genérico y se corrige', async () => {
    /* Como un campo hecho a medida que se valida igual que los nativos. */
    class CampoPropio extends HTMLElement {
      constructor() {
        super();
        this.aviso = '';
        this.validity = { valid: false, valueMissing: true, customError: false };
      }

      setCustomValidity(texto) {
        this.aviso = texto;
      }
    }
    customElements.define('vc-campo-propio', CampoPropio);
    await cargarPagina('<form><vc-campo-propio id="campo"></vc-campo-propio></form>');
    const campo = $('#campo');
    expect(campo.type).toBeUndefined();

    campo.dispatchEvent(new Event('invalid'));
    expect(campo.aviso).toBe(AVISO.required);

    campo.validity = { valid: true, customError: true };
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(campo.aviso).toBe('');
  });

  it('un error que el motor no conoce deja el aviso del navegador', async () => {
    await cargarPagina('<form><input id="campo"></form>');
    const campo = $('#campo');
    simularValidez(campo, { valid: false });

    campo.dispatchEvent(new Event('invalid'));

    expect(campo.validationMessage).toBe('');
  });
});

describe('i18n.js · el aviso sigue a la persona mientras corrige', () => {
  it('al escribir se rehace según el error de ahora y se quita cuando el campo ya vale', async () => {
    await cargarPagina('<form><input id="correo" type="email" required></form>');
    const campo = $('#correo');

    campo.checkValidity();
    expect(campo.validationMessage).toBe(AVISO.required);

    escribir(campo, 'ana');
    expect(campo.validationMessage).toBe(AVISO.email);

    escribir(campo, 'ana@empresa.com');
    expect(campo.validity.valid).toBe(true);
    expect(campo.validationMessage).toBe('');
  });

  it('escribir en un campo que aún no se validó no le pone aviso', async () => {
    await cargarPagina('<form><input id="correo" type="email" required></form>');
    const campo = $('#correo');

    escribir(campo, 'ana');

    expect(campo.validity.customError).toBe(false);
    expect(campo.validity.typeMismatch).toBe(true);
  });

  it('volver a validar un campo con aviso propio lo rehace con el error actual', async () => {
    await cargarPagina('<form><input id="correo" type="email" required></form>');
    const campo = $('#correo');
    campo.checkValidity();

    campo.value = 'ana';  // un script lo rellena por código: no hay evento 'input'
    campo.checkValidity();

    expect(campo.validationMessage).toBe(AVISO.email);
  });

  it('respeta el aviso propio de otro script (no lo traduce ni lo quita al escribir)', async () => {
    await cargarPagina('<form><input id="correo" type="email" value="ana@empresa.com"></form>');
    const campo = $('#correo');
    campo.setCustomValidity('Ese correo ya está registrado');

    campo.checkValidity();
    expect(campo.validationMessage).toBe('Ese correo ya está registrado');

    escribir(campo, 'otra@empresa.com');
    expect(campo.validationMessage).toBe('Ese correo ya está registrado');
  });

  it('respeta el aviso propio de otro script aunque el campo tenga además un error nativo: no lo cambia por el aviso inglés', async () => {
    await cargarPagina('<form><input id="plan" name="plan" required></form>');
    const campo = $('#plan');
    // El otro script avisa antes de que la persona escriba nada: el campo sigue vacío (required).
    campo.setCustomValidity('Elige un plan de la lista');

    expect(campo.checkValidity()).toBe(false);
    expect(campo.validity.valueMissing).toBe(true);
    expect(campo.validationMessage).toBe('Elige un plan de la lista');

    // Escribir tampoco lo quita: es de ese script, y es él quien lo retira.
    escribir(campo, 'Pro');
    expect(campo.validity.customError).toBe(true);
    expect(campo.validationMessage).toBe('Elige un plan de la lista');
  });

  it('en un grupo de radios, elegir uno quita el aviso de todo su grupo y solo de su grupo', async () => {
    await cargarPagina(`<form>
      <input type="radio" name="plan" value="basico" required><input type="radio" name="plan" value="pro">
      <input type="radio" name="pago" value="tarjeta" required><input type="radio" name="pago" value="efectivo">
    </form>`);
    const plan = document.querySelectorAll('input[name="plan"]');
    const pago = document.querySelectorAll('input[name="pago"]');

    expect($('form').checkValidity()).toBe(false);
    for (const radio of [...plan, ...pago]) {
      expect(radio.validationMessage).toBe(AVISO.radio);
    }

    plan[1].click();

    for (const radio of plan) {
      expect(radio.validity.customError).toBe(false);
      expect(radio.validity.valid).toBe(true);
    }
    for (const radio of pago) {
      expect(radio.validationMessage).toBe(AVISO.radio);
    }
  });

  it('un radio sin nombre, o fuera de un formulario, se corrige solo', async () => {
    await cargarPagina('<form><input id="suelto" type="radio" required></form><input id="fuera" type="radio" name="x" required>');
    const suelto = $('#suelto');
    const fuera = $('#fuera');
    suelto.checkValidity();
    fuera.checkValidity();
    expect(suelto.validationMessage).toBe(AVISO.radio);
    expect(fuera.validationMessage).toBe(AVISO.radio);

    suelto.click();
    fuera.click();

    expect(suelto.validity.customError).toBe(false);
    expect(fuera.validity.customError).toBe(false);
  });
});

describe('i18n.js · avisos al enviar, reiniciar y cambiar de idioma', () => {
  it('un aviso viejo no bloquea el envío si un script rellenó el campo por código', async () => {
    await cargarPagina('<form><input id="nombre" required><button id="enviar" type="submit"><span>Enviar</span></button></form>');
    const campo = $('#nombre');
    const envios = contarEnvios($('form'));

    $('#enviar').click();
    expect(envios).toHaveLength(0);
    expect(campo.validationMessage).toBe(AVISO.required);

    campo.value = 'Ana';  // p. ej. la ventana de rutas al editar
    $('#enviar span').click();

    expect(envios).toHaveLength(1);
    expect(campo.validity.customError).toBe(false);
  });

  it('al reintentar el envío, lo que sigue mal se vuelve a avisar en inglés', async () => {
    await cargarPagina('<form><input id="nombre" required><input type="submit" value="Enviar"></form>');
    const envios = contarEnvios($('form'));

    $('input[type="submit"]').click();
    $('input[type="submit"]').click();

    expect(envios).toHaveLength(0);
    expect($('#nombre').validationMessage).toBe(AVISO.required);
  });

  it('un botón de imagen también cuenta como intento de envío', async () => {
    await cargarPagina('<form><input id="nombre" required><input id="imagen" type="image" alt="Enviar"></form>');
    const envios = contarEnvios($('form'));
    const campo = $('#nombre');
    campo.checkValidity();
    campo.value = 'Ana';

    $('#imagen').click();

    // El aviso viejo se quita ANTES de validar: el formulario se envía al primer clic.
    expect(envios).toHaveLength(1);
    expect(campo.validity.customError).toBe(false);
  });

  it('otros clics (botón normal, texto del formulario, botón de otro formulario) no tocan los avisos', async () => {
    await cargarPagina(`<form id="uno"><input id="nombre" required><button id="normal" type="button">Ver</button><p id="texto">Ayuda</p></form>
      <form id="dos"><button id="otro" type="submit">Enviar dos</button></form>
      <button id="huerfano" type="submit">Sin formulario</button>`);
    contarEnvios($('#dos'));
    const campo = $('#nombre');
    campo.checkValidity();

    $('#normal').click();
    $('#texto').click();
    $('#otro').click();
    $('#huerfano').click();
    document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    $('#texto').firstChild.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(campo.validationMessage).toBe(AVISO.required);
  });

  it('reiniciar el formulario quita sus avisos (y solo los suyos)', async () => {
    await cargarPagina('<form id="uno"><input id="a" required></form><form id="dos"><input id="b" required></form>');
    $('#a').checkValidity();
    $('#b').checkValidity();

    $('#uno').reset();

    expect($('#a').validity.customError).toBe(false);
    expect($('#b').validationMessage).toBe(AVISO.required);
  });

  it('al volver a español quita los avisos en inglés y, de nuevo en inglés, el siguiente intento avisa en inglés', async () => {
    await cargarPagina('<form><input id="nombre" required></form>');
    const campo = $('#nombre');
    campo.checkValidity();

    window.vcSetLang('es');
    expect(campo.validity.customError).toBe(false);
    campo.checkValidity();
    expect(campo.validity.customError).toBe(false);

    window.vcSetLang('en');
    expect(campo.validity.customError).toBe(false);
    campo.checkValidity();
    expect(campo.validationMessage).toBe(AVISO.required);
  });

  it('un campo que estaba fuera de la página al volver a español pierde el aviso inglés en cuanto se escribe', async () => {
    await cargarPagina('<form><input id="nombre" required></form>');
    const formulario = $('form');
    const campo = $('#nombre');
    campo.checkValidity();

    formulario.remove();  // p. ej. una ventana que se cierra y se vuelve a abrir
    window.vcSetLang('es');
    document.body.append(formulario);
    expect(campo.validationMessage).toBe(AVISO.required);

    escribir(campo, '');

    expect(campo.validity.customError).toBe(false);
  });
});

describe('i18n.js · eventos raros no rompen nada', () => {
  it('"invalid" en algo que no es un campo, o eventos sin objetivo, no lanzan errores', async () => {
    const errores = escucharErrores();
    await cargarPagina('<form><div id="bloque">x</div><input id="nombre" required></form>');
    const campo = $('#nombre');
    campo.checkValidity();

    $('#bloque').dispatchEvent(new Event('invalid'));
    for (const tipo of ['invalid', 'input', 'change', 'click', 'reset']) {
      campo.dispatchEvent(eventoSinObjetivo(tipo));
    }
    $('#bloque').firstChild.dispatchEvent(new Event('reset', { bubbles: true }));

    expect(errores).toEqual([]);
    expect(campo.validationMessage).toBe(AVISO.required);
  });
});
