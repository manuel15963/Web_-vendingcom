/* Formulario de solicitud de la demostración (assets/js/shared/access-request-form.js) sobre el
   marcado REAL de pages/contacto/index.html: validación nativa, las reglas del auth-service (V1–V3,
   con la tabla de casos compartida con el backend y el aplicativo), envío al auth-service con fetch
   simulado, respuestas 2xx/4xx/5xx (y el 400 con fieldErrors), caída de red, estado del botón y
   avisos, privacidad y cambio de idioma.
   El motor de idioma (i18n.js) se simula con window.vcT y el diccionario inglés de verdad
   (assets/i18n/en/contacto.js), con la misma regla que el motor. */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';

const FORMULARIO = 'assets/js/shared/access-request-form.js';
const PAGINA = 'pages/contacto/index.html';
const DICCIONARIO_EN = 'assets/i18n/en/contacto.js';
const API_URL = 'https://vendingcom-auth-service-529455822408.us-west1.run.app/api/v1/auth/access-requests';

const AVISO_OK =
  'Listo. Te enviamos el acceso a la demostración a maria@empresa.com; si no lo ves, búscalo también en la carpeta de spam. ' +
  'Si ya lo habías pedido hace poco, no hace falta repetirlo: no te llegará otro correo.';
const AVISO_OK_EN =
  "Done! We've sent demo access to maria@empresa.com. If you don't see it, check your spam folder too. " +
  "If you already requested it recently, there's no need to do it again: you won't get another email.";
const AVISO_SIN_CONEXION = 'No pudimos conectar con el sistema. Intenta de nuevo en unos minutos.';
const AVISO_RECHAZO_GENERICO = 'No se pudo enviar la solicitud.';
const BOTON_ORIGINAL = 'Enviarme el acceso a la demostración <span aria-hidden="true">→</span>';

/* ---------- Apoyo de este archivo ---------- */

function leerPagina() {
  const html = readFileSync(new URL('../../' + PAGINA, import.meta.url), 'utf8');
  return new DOMParser().parseFromString(html, 'text/html');
}

/** Pone en el body de jsdom el body de la página real, sin sus <script>. */
function montarPagina() {
  const pagina = leerPagina();
  pagina.querySelectorAll('script').forEach((script) => script.remove());
  document.body.replaceChildren(...Array.from(pagina.body.childNodes));
}

/** Monta la página y corre el script; antes, `retocar` puede quitar piezas del marcado. */
async function abrirPagina(retocar) {
  montarPagina();
  if (retocar) {
    retocar();
  }
  await cargarScript(FORMULARIO);
}

/** Simula i18n.js: window.vcT con el diccionario inglés real y cambiar(lang) con 'vc:langchange'. */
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

/** Respuesta HTTP del servicio: objeto → JSON; texto → tal cual; null → sin cuerpo. */
function respuesta(status, cuerpo) {
  if (cuerpo === null) {
    return new Response(null, { status });
  }
  const texto = typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo);
  return new Response(texto, { status, headers: { 'Content-Type': 'application/json' } });
}

/** fetch simulado que responde lo indicado (una Response o una función que la devuelve). */
function simularFetch(resultado) {
  const fetchSimulado = vi.fn(typeof resultado === 'function' ? resultado : async () => resultado);
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

/** fetch simulado que queda pendiente hasta que la prueba lo resuelva. */
function simularFetchPendiente() {
  const control = {};
  control.fetch = simularFetch(
    () =>
      new Promise((resolver, rechazar) => {
        control.responder = resolver;
        control.fallar = rechazar;
      }),
  );
  return control;
}

const $ = (selector) => document.querySelector(selector);
const form = () => $('#formulario form');
const campo = (nombre) => form().elements[nombre];
const boton = () => $('#formulario button[type="submit"]');
const aviso = () => $('#estado-envio');

function rellenar({ nombre = 'María Torres', correo = 'maria@empresa.com', telefono = '', mensaje = '', acepta = true } = {}) {
  campo('nombre').value = nombre;
  campo('correo').value = correo;
  campo('telefono').value = telefono;
  campo('mensaje').value = mensaje;
  campo('acepta').checked = acepta;
}

/** Pulsa el botón de envío, como el usuario (pasa por la validación nativa). */
function enviar() {
  boton().click();
}

/** Espera a que termine el envío: el script vuelve a habilitar el botón al final. */
async function esperarFin() {
  await vi.waitFor(() => expect(boton().disabled).toBe(false));
}

function cuerpoEnviado(fetchSimulado, llamada = 0) {
  return JSON.parse(fetchSimulado.mock.calls[llamada][1].body);
}

/** Escribe en un campo como la persona: cambia el valor y avisa con 'input' (pegar es UN solo 'input'). */
function escribir(nombre, texto) {
  campo(nombre).value = texto;
  campo(nombre).dispatchEvent(new Event('input', { bubbles: true }));
}

/** Teclea letra a letra: un 'input' por carácter, sobre lo que el filtro dejó en el campo. */
function teclear(nombre, texto) {
  for (const letra of texto) {
    escribir(nombre, campo(nombre).value + letra);
  }
}

/** Sale del campo (blur). */
function salir(nombre) {
  campo(nombre).dispatchEvent(new Event('blur'));
}

/** El aviso propio del campo ('' si no tiene): el texto que el navegador enseña en su globo. */
function avisoDelCampo(nombre) {
  return campo(nombre).validity.customError ? campo(nombre).validationMessage : '';
}

/* Los avisos de cada regla en español y en inglés. */
const AVISOS = {
  nombreFalta: ['Escribe tu nombre completo.', 'Enter your full name.'],
  nombreCorto: ['El nombre debe tener al menos 3 caracteres.', 'Your name must be at least 3 characters.'],
  nombreLargo: ['El nombre no puede superar 150 caracteres.', "Your name can't exceed 150 characters."],
  nombreSinLetras: ['El nombre debe contener letras.', 'Your name must contain letters.'],
  nombreConNumeros: ['El nombre no puede contener números.', 'Your name cannot contain numbers.'],
  correoFalta: ['Escribe tu correo electrónico.', 'Enter your email.'],
  correoLargo: ['El correo no puede superar 120 caracteres.', "The email can't exceed 120 characters."],
  correo: ['Escribe un correo válido, por ejemplo nombre@empresa.com.', 'Enter a valid email, for example name@company.com.'],
  celular: [
    'El celular debe tener 9 dígitos y empezar por 9, por ejemplo 987654321.',
    'The mobile number must have 9 digits and start with 9, for example 987654321.',
  ],
  mensajeLargo: ['Tu mensaje no puede superar 500 caracteres.', "Your message can't exceed 500 characters."],
};
const ES = 0;
const EN = 1;

/** Un 400 del auth-service nuevo: VALIDATION_ERROR con «campo: mensaje» y el detalle en fieldErrors. */
function error400(...fieldErrors) {
  return respuesta(400, {
    status: 400,
    code: 'VALIDATION_ERROR',
    message: fieldErrors.map((e) => `${e.field}: ${e.message}`).join(', '),
    fieldErrors,
  });
}

/* ---------- Pruebas ---------- */

describe('access-request-form.js · envío correcto', () => {
  it('manda al auth-service un POST JSON con el contrato del servicio y los campos sin espacios de más', async () => {
    const fetchSimulado = simularFetch(respuesta(201, { id: 41, status: 'PENDIENTE' }));
    await abrirPagina();
    rellenar({
      nombre: '  María Torres ',
      correo: 'maria@empresa.com',
      telefono: '987654321',
      mensaje: '  Tengo 12 máquinas de snacks.  ',
    });

    enviar();
    await esperarFin();

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    const [url, opciones] = fetchSimulado.mock.calls[0];
    expect(url).toBe(API_URL);
    expect(opciones.method).toBe('POST');
    expect(opciones.headers).toEqual({ 'Content-Type': 'application/json' });
    // Solo el contrato: el consentimiento no viaja y el tipo es siempre «demostración» (3).
    expect(cuerpoEnviado(fetchSimulado)).toEqual({
      fullName: 'María Torres',
      email: 'maria@empresa.com',
      phoneNumber: '987654321',
      requestType: 3,
      reason: 'Tengo 12 máquinas de snacks.',
    });
  });

  it('los campos opcionales vacíos viajan como texto vacío', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(cuerpoEnviado(fetchSimulado)).toEqual({
      fullName: 'María Torres',
      email: 'maria@empresa.com',
      phoneNumber: '',
      requestType: 3,
      reason: '',
    });
  });

  it('al aceptarse avisa con el correo, vacía el formulario y deja el botón como estaba', async () => {
    simularFetch(respuesta(201, { id: 41 }));
    await abrirPagina();
    rellenar({ telefono: '987654321', mensaje: 'Hola' });

    enviar();
    await esperarFin();

    expect(aviso().hidden).toBe(false);
    expect(aviso().textContent).toBe(AVISO_OK);
    expect(aviso().className).toBe('form-status ok');
    expect(aviso().getAttribute('role')).toBe('status');
    expect(['nombre', 'correo', 'telefono', 'mensaje'].map((n) => campo(n).value)).toEqual(['', '', '', '']);
    expect(campo('acepta').checked).toBe(false);
    expect(boton().disabled).toBe(false);
    expect(boton().innerHTML).toBe(BOTON_ORIGINAL);
  });

  it('el aviso nombra el correo que se ENVIÓ aunque el campo se cambie mientras se espera', async () => {
    const pendiente = simularFetchPendiente();
    await abrirPagina();
    rellenar();

    enviar();
    campo('correo').value = 'otra@empresa.com';
    pendiente.responder(respuesta(201, {}));
    await esperarFin();

    expect(cuerpoEnviado(pendiente.fetch).email).toBe('maria@empresa.com');
    expect(aviso().textContent).toBe(AVISO_OK);
  });

  it('una respuesta 204 sin cuerpo también cuenta como solicitud recibida', async () => {
    simularFetch(respuesta(204, null));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe(AVISO_OK);
    expect(aviso().className).toBe('form-status ok');
  });

  it('la política de seguridad (CSP) de la página permite conectar con el servicio al que se envía', () => {
    const csp = leerPagina().querySelector('meta[http-equiv="Content-Security-Policy"]').content;
    const connectSrc = csp
      .split(';')
      .map((directiva) => directiva.trim().split(/\s+/))
      .find(([nombre]) => nombre === 'connect-src');

    expect(connectSrc).toContain(new URL(API_URL).origin);
  });
});

describe('access-request-form.js · mientras se envía', () => {
  it('deshabilita el botón con «Enviando…» y oculta el aviso anterior hasta que llega la respuesta', async () => {
    const control = simularFetchPendiente();
    await abrirPagina();

    // Un primer intento fallido deja un aviso de error a la vista.
    rellenar();
    enviar();
    control.fallar(new TypeError('Failed to fetch'));
    await esperarFin();
    expect(aviso().hidden).toBe(false);

    enviar();

    expect(boton().disabled).toBe(true);
    expect(boton().textContent).toBe('Enviando…');
    expect(aviso().hidden).toBe(true);
    expect(aviso().textContent).toBe('');
    expect(aviso().className).toBe('form-status');

    control.responder(respuesta(201, {}));
    await esperarFin();
    expect(boton().innerHTML).toBe(BOTON_ORIGINAL);
    expect(aviso().textContent).toBe(AVISO_OK);
  });
});

describe('access-request-form.js · validación', () => {
  it.each([
    // minlength="3" del nombre no se puede probar aquí: el navegador solo lo aplica a lo que
    // escribe el usuario (tooShort), no a un value puesto desde código.
    ['sin nombre', { nombre: '' }],
    ['sin correo', { correo: '' }],
    ['con un correo inválido', { correo: 'maria-sin-arroba' }],
    ['con un teléfono que no son 9 dígitos', { telefono: '98765' }],
    ['sin aceptar el uso de los datos', { acepta: false }],
  ])('%s el navegador no deja enviar y no se llama al servicio', async (_caso, datos) => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar(datos);

    enviar();

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(boton().disabled).toBe(false);
    expect(aviso().hidden).toBe(true);
  });

  it('si otro código lanza el envío de un formulario inválido, no lo intercepta: lo deja al navegador', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar({ correo: '' });

    const envio = new Event('submit', { cancelable: true });
    form().dispatchEvent(envio);

    expect(envio.defaultPrevented).toBe(false);
    expect(fetchSimulado).not.toHaveBeenCalled();
  });
});

describe('pages/contacto/index.html · límites sin JavaScript (los mismos que el auth-service)', () => {
  it('nombre 3..150, correo sin pattern ni maxlength, celular que empieza por 9 y mensaje sin maxlength', () => {
    montarPagina();

    expect(campo('nombre').minLength).toBe(3);
    expect(campo('nombre').maxLength).toBe(150);
    expect(campo('nombre').required).toBe(true);
    // El correo se valida en JavaScript: con el flag v de los navegadores, la clase [a-z0-9_%+-] de la
    // expresión del servicio sería un pattern inválido (el navegador lo ignora) y además distingue mayúsculas.
    expect(campo('correo').type).toBe('email');
    expect(campo('correo').hasAttribute('pattern')).toBe(false);
    expect(campo('telefono').type).toBe('tel');
    expect(campo('telefono').getAttribute('pattern')).toBe('9[0-9]{8}');
    expect(campo('telefono').maxLength).toBe(20);
    expect(campo('telefono').getAttribute('inputmode')).toBe('numeric');
    expect(campo('telefono').required).toBe(false);
    expect($('label[for="telefono"]').textContent).toBe('Celular');
  });

  it('el correo y el mensaje no llevan maxlength: el navegador recortaría EN SILENCIO lo que se pega', () => {
    // Medido en Chrome: pegar un correo de 123 caracteres «…@empresa.com.pe» dejaba «…@empresa.com», OTRO
    // correo válido al que se mandaría el acceso, sin aviso; y un mensaje de 614 perdía el final sin aviso.
    // El máximo (120 y 500) lo explica la regla con su aviso, y sin JavaScript el formulario no se envía
    // (<noscript>), así que el atributo no protegía ningún envío.
    montarPagina();

    expect(campo('correo').hasAttribute('maxlength')).toBe(false);
    expect(campo('mensaje').hasAttribute('maxlength')).toBe(false);
  });

  it('un correo de 123 caracteres pegado se queda entero y el campo explica el máximo (no se envía otro correo)', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    const pegado = `nombre.apellido.${'x'.repeat(92)}@empresa.com.pe`;
    expect(pegado).toHaveLength(123);
    rellenar();

    escribir('correo', pegado);
    enviar();

    expect(campo('correo').value).toBe(pegado);
    expect(avisoDelCampo('correo')).toBe(AVISOS.correoLargo[ES]);
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it('un mensaje de 614 caracteres pegado se queda entero y el campo explica el máximo', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    const pegado = `${'x'.repeat(600)}FIN-IMPORTANTE`;
    expect(pegado).toHaveLength(614);
    rellenar();

    escribir('mensaje', pegado);
    enviar();

    expect(campo('mensaje').value).toBe(pegado);
    expect(avisoDelCampo('mensaje')).toBe(AVISOS.mensajeLargo[ES]);
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it.each([
    ['123456789', false],
    ['012345678', false],
    ['98765432', false],
    ['987654321', true],
  ])('sin el script, el navegador solo acepta un celular que empieza por 9: %s → %s', (celular, valido) => {
    montarPagina();
    campo('telefono').value = celular;
    expect(campo('telefono').validity.valid).toBe(valido);
  });
});

describe('access-request-form.js · reglas del auth-service (tabla de casos compartida)', () => {
  it.each([
    ['maria@empresa.com', 'maria@empresa.com'],
    ['maria.torres+x@empresa.com.pe', 'maria.torres+x@empresa.com.pe'],
    ['a_b-c@sub.dominio.pe', 'a_b-c@sub.dominio.pe'],
    ['duenoabc@vendingcom.test', 'duenoabc@vendingcom.test'],
    ['  MARIA@Empresa.COM ', 'maria@empresa.com'],
    [' maria@empresa.com', 'maria@empresa.com'],
    [' Maria@Empresa.COM ', 'maria@empresa.com'],
    // Los demás espacios de la clase explícita (espacio de cifra, NNBSP y BOM), que llegan al pegar.
    ['\uFEFF\u2007Maria@Empresa.COM\u202F', 'maria@empresa.com'],
  ])('correo válido %j: al salir del campo queda %j y sin aviso', async (escrito, normalizado) => {
    await abrirPagina();
    escribir('correo', escrito);
    salir('correo');

    expect(campo('correo').value).toBe(normalizado);
    expect(avisoDelCampo('correo')).toBe('');
  });

  it.each([
    ['a@b'],
    ['a..b@x.com'],
    ['.a@x.com'],
    ['a.@x.com'],
    ['a@x..com'],
    ['a b@x.com'],
    ['a@x.c'],
    ['a@@x.com'],
    ['ñandu@x.com'],
    ['a@x.com.'],
    // El dominio no admite «_» (la parte local sí): lo fija la regla, no solo type="email".
    ['a@x_y.com'],
    // U+3000 no es un espacio para el servicio (Java no lo recorta): con trim() la web lo quitaría
    // y enviaría un correo que el servicio rechaza con un 400.
    ['\u3000maria@empresa.com'],
  ])('correo inválido %j: su aviso y no se envía', async (correo) => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    escribir('correo', correo);
    salir('correo');
    expect(avisoDelCampo('correo')).toBe(AVISOS.correo[ES]);

    rellenar({ correo });
    enviar();

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(avisoDelCampo('correo')).toBe(AVISOS.correo[ES]);
  });

  it('un correo de 121 caracteres no vale (120 como mucho) aunque tenga buena forma', async () => {
    await abrirPagina();
    const largo = `${'a'.repeat(109)}@empresa.com`;
    expect(largo).toHaveLength(121);

    escribir('correo', largo);
    expect(avisoDelCampo('correo')).toBe(AVISOS.correoLargo[ES]);
    escribir('correo', largo.slice(1));
    expect(avisoDelCampo('correo')).toBe('');
  });

  it.each([
    ['987654321'],
    ['+51 987 654 321'],
    ['+51987654321'],
    ['0051 987 654 321'],
    ['51987654321'],
    ['987-654-321'],
    ['(987) 654.321'],
    [' 987 654 321'],
    [' 987 654 321'],
  ])('celular %j pegado: queda 987654321 y sin aviso', async (pegado) => {
    await abrirPagina();
    escribir('telefono', pegado);

    expect(campo('telefono').value).toBe('987654321');
    expect(avisoDelCampo('telefono')).toBe('');
  });

  it.each([
    ['987654321'],
    ['+51 987 654 321'],
    ['+51987654321'],
    ['0051 987 654 321'],
    ['51987654321'],
    ['987-654-321'],
    ['(987) 654.321'],
    [' 987 654 321'],
    [' 987 654 321'],
  ])('celular %j puesto sin teclear (autorrelleno): la regla lo da por bueno, sin aviso propio', async (celular) => {
    await abrirPagina();
    campo('telefono').value = celular;
    salir('telefono');

    expect(avisoDelCampo('telefono')).toBe('');
  });

  it.each([['123456789'], ['98765432'], ['9876543210'], ['98765432a1'], ['+52 987654321']])(
    'celular %j: su aviso (las letras no se quitan, otro prefijo no es Perú)',
    async (celular) => {
      await abrirPagina();
      campo('telefono').value = celular;
      salir('telefono');

      expect(avisoDelCampo('telefono')).toBe(AVISOS.celular[ES]);
    },
  );

  it.each([[''], ['   '], [' ']])('celular %j: es opcional, queda vacío y sin aviso', async (escrito) => {
    await abrirPagina();
    escribir('telefono', escrito);

    expect(campo('telefono').value).toBe('');
    expect(avisoDelCampo('telefono')).toBe('');
  });

  it.each([
    ['abc9', '9'],
    ['98765432100', '987654321'],
    ['+51 987 654 321', '987654321'],
  ])('el celular solo admite dígitos y como mucho 9: %j → %j', async (pegado, queda) => {
    await abrirPagina();
    escribir('telefono', pegado);
    expect(campo('telefono').value).toBe(queda);
  });

  it.each([['+51 987 654 321'], ['0051 987 654 321'], ['51 987 654 321']])(
    'teclear %j letra a letra también deja 987654321 (el prefijo se quita al completarse)',
    async (tecleado) => {
      await abrirPagina();
      teclear('telefono', tecleado);

      expect(campo('telefono').value).toBe('987654321');
      expect(avisoDelCampo('telefono')).toBe('');
    },
  );

  it.each([
    ['  Maria   Torres ', 'Maria Torres', ''],
    [' María  Torres ', 'María Torres', ''],
    ['Ñux', 'Ñux', ''],
    ['  ab  ', 'ab', AVISOS.nombreCorto[ES]],
    ['123', '123', AVISOS.nombreSinLetras[ES]],
    ['María123', 'María123', AVISOS.nombreConNumeros[ES]],
    ['Ana٢', 'Ana٢', AVISOS.nombreConNumeros[ES]],
    ['   ', '', AVISOS.nombreFalta[ES]],
    // Una letra es cualquier letra (\p{L}, como el backend), no solo las del alfabeto latino.
    ['中文字', '中文字', ''],
    // Los espacios de la clase explícita también se recortan y se colapsan.
    ['\u2007\u202F\uFEFF Ana\u202F\u2007Torres \t\f\x0B', 'Ana Torres', ''],
    // U+3000 no es un espacio para el servicio: ni se recorta (con trim() quedaría «ab», corto) ni
    // se colapsa (con \s quedaría «Ana Torres»), como en Java.
    ['\u3000ab', '\u3000ab', ''],
    ['Ana\u3000\u3000Torres', 'Ana\u3000\u3000Torres', ''],
  ])('nombre %j: al salir queda %j con el aviso %j', async (escrito, queda, avisoEsperado) => {
    await abrirPagina();
    escribir('nombre', escrito);
    salir('nombre');

    expect(campo('nombre').value).toBe(queda);
    expect(avisoDelCampo('nombre')).toBe(avisoEsperado);
  });

  it('bloquea el envío con números en el nombre y lo permite tras corregirlo', async () => {
    const fetchSimulado = simularFetch(respuesta(200, {}));
    await abrirPagina();
    rellenar({ nombre: 'María123' });

    boton().click();

    expect(campo('nombre').validationMessage).toBe(AVISOS.nombreConNumeros[ES]);
    expect(fetchSimulado).not.toHaveBeenCalled();

    escribir('nombre', 'María Núñez');
    boton().click();
    await esperarFin();

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    const [, opciones] = fetchSimulado.mock.calls[0];
    expect(JSON.parse(opciones.body).fullName).toBe('María Núñez');
  });

  it('un nombre de 151 letras no vale (150 como mucho)', async () => {
    await abrirPagina();
    campo('nombre').value = 'a'.repeat(151);
    salir('nombre');
    expect(avisoDelCampo('nombre')).toBe(AVISOS.nombreLargo[ES]);

    escribir('nombre', 'a'.repeat(150));
    expect(avisoDelCampo('nombre')).toBe('');
  });

  it('el mensaje admite 500 caracteres (sin contar los espacios de los extremos) y no 501', async () => {
    await abrirPagina();
    escribir('mensaje', `  ${'x'.repeat(500)}  `);
    expect(avisoDelCampo('mensaje')).toBe('');

    campo('mensaje').value = 'x'.repeat(501);
    salir('mensaje');
    expect(avisoDelCampo('mensaje')).toBe(AVISOS.mensajeLargo[ES]);
  });

  it('el correo vacío se explica con su propio aviso', async () => {
    await abrirPagina();
    escribir('correo', '  ');
    expect(avisoDelCampo('correo')).toBe(AVISOS.correoFalta[ES]);
  });

  it('el mensaje viaja sin los espacios de los extremos de la tabla del aplicativo y con sus saltos interiores', async () => {
    // Los dos casos de limpiar() en access-request-rules.spec.ts del aplicativo: espacio de cifra, NNBSP,
    // BOM y los de control ASCII (\t \n \r \f \x0B) se quitan de los extremos; los saltos interiores se quedan.
    const fetchSimulado = simularFetch(async () => respuesta(201, {}));
    await abrirPagina();

    rellenar({ mensaje: '\u2007\u202F\uFEFF hola \t\n\r\f\x0B' });
    enviar();
    await esperarFin();
    expect(cuerpoEnviado(fetchSimulado).reason).toBe('hola');

    rellenar({ mensaje: '  línea 1\n\nlínea 2  ' });
    enviar();
    await esperarFin();
    expect(cuerpoEnviado(fetchSimulado, 1).reason).toBe('línea 1\n\nlínea 2');
  });
});

describe('access-request-form.js · envío con las reglas del auth-service', () => {
  it('pegar «+51 987 654 321» envía 987654321', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar();
    escribir('telefono', '+51 987 654 321');

    enviar();
    await esperarFin();

    expect(cuerpoEnviado(fetchSimulado).phoneNumber).toBe('987654321');
  });

  it('un celular que no empieza por 9 (123456789) no se envía y el campo dice por qué', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar();
    escribir('telefono', '123456789');

    enviar();

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(campo('telefono').validationMessage).toBe(AVISOS.celular[ES]);
    expect(boton().disabled).toBe(false);
  });

  it('«Maria@Empresa.COM » viaja en minúsculas y el aviso nombra ese correo', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar({ correo: 'Maria@Empresa.COM ' });

    enviar();
    await esperarFin();

    expect(cuerpoEnviado(fetchSimulado).email).toBe('maria@empresa.com');
    expect(aviso().textContent).toBe(AVISO_OK);
  });

  it('con Intro sin salir del campo también se normaliza antes de que valide el navegador (un NBSP pegado)', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    // Puesto sin 'blur': el navegador lo daría por malo (el NBSP no es un espacio para él).
    rellenar({ nombre: ' María   Torres ', correo: ' Maria@Empresa.COM' });

    enviar();
    await esperarFin();

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    expect(cuerpoEnviado(fetchSimulado)).toMatchObject({ fullName: 'María Torres', email: 'maria@empresa.com' });
  });

  it.each([['a@b'], ['123'], ['x'.repeat(501)]])(
    'requestSubmit() con un dato que solo rechazan estas reglas (%#) se frena sin el envío nativo',
    async (dato) => {
      const fetchSimulado = simularFetch(respuesta(201, {}));
      await abrirPagina(() => boton().remove());
      rellenar(dato === 'a@b' ? { correo: dato } : dato === '123' ? { nombre: dato } : { mensaje: dato });
      const envios = [];
      form().addEventListener('submit', (evento) => envios.push(evento));
      // Frenarlo no basta: hay que explicarlo, abriendo el globo del campo (reportValidity del formulario).
      const explicado = vi.spyOn(form(), 'reportValidity');

      form().requestSubmit();

      expect(envios).toHaveLength(1);
      expect(envios[0].defaultPrevented).toBe(true);
      expect(explicado).toHaveBeenCalledTimes(1);
      expect(fetchSimulado).not.toHaveBeenCalled();
      expect(form().checkValidity()).toBe(false);
    },
  );
});

describe('access-request-form.js · el 400 del servicio con fieldErrors', () => {
  const CELULAR_SERVIDOR = 'El celular debe tener 9 dígitos y empezar por 9, por ejemplo 987654321.';
  const CORREO_SERVIDOR = 'Escribe un correo válido, por ejemplo nombre@empresa.com.';

  it('lo explica sin el nombre técnico del campo, lo marca en el campo y lleva el foco allí', async () => {
    simularFetch(error400({ field: 'phoneNumber', message: CELULAR_SERVIDOR }));
    await abrirPagina();
    rellenar({ telefono: '987654321' });

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe(CELULAR_SERVIDOR);
    expect(aviso().textContent).not.toContain('phoneNumber');
    expect(aviso().className).toBe('form-status error');
    expect(avisoDelCampo('telefono')).toBe(CELULAR_SERVIDOR);
    expect(document.activeElement).toBe(campo('telefono'));
    expect(campo('telefono').value).toBe('987654321');
  });

  it('abre el globo del campo rechazado (reportValidity: el navegador lanza «invalid» en ese campo y solo en él)', async () => {
    simularFetch(error400({ field: 'phoneNumber', message: CELULAR_SERVIDOR }));
    await abrirPagina();
    rellenar({ telefono: '987654321' });
    // 'invalid' no burbujea: se escucha en la fase de captura.
    const invalidos = [];
    form().addEventListener('invalid', (evento) => invalidos.push(evento.target.name), true);

    enviar();
    await esperarFin();

    expect(invalidos).toEqual(['telefono']);
  });

  it('con el mismo dato no se vuelve a enviar (fallaría igual); al cambiarlo, sí', async () => {
    const fetchSimulado = simularFetch(async () => error400({ field: 'phoneNumber', message: CELULAR_SERVIDOR }));
    await abrirPagina();
    rellenar({ telefono: '987654321' });
    enviar();
    await esperarFin();

    enviar();
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    expect(avisoDelCampo('telefono')).toBe(CELULAR_SERVIDOR);

    escribir('telefono', '912345678');
    expect(avisoDelCampo('telefono')).toBe('');
    fetchSimulado.mockImplementation(async () => respuesta(201, {}));
    enviar();
    await esperarFin();
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(aviso().textContent).toBe(AVISO_OK);
  });

  it('con varios, marca cada campo y explica el primero del formulario (no el primero que llegó)', async () => {
    simularFetch(error400({ field: 'phoneNumber', message: CELULAR_SERVIDOR }, { field: 'email', message: CORREO_SERVIDOR }));
    await abrirPagina();
    rellenar({ telefono: '987654321' });

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe(CORREO_SERVIDOR);
    expect(avisoDelCampo('correo')).toBe(CORREO_SERVIDOR);
    expect(avisoDelCampo('telefono')).toBe(CELULAR_SERVIDOR);
    expect(avisoDelCampo('nombre')).toBe('');
    expect(document.activeElement).toBe(campo('correo'));
  });

  it('si el campo no es de esta página, explica su mensaje sin el nombre técnico y no marca ninguno', async () => {
    simularFetch(error400({ field: 'planReferenceComplete', message: 'Indica el plan y su versión juntos.' }));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe('Indica el plan y su versión juntos.');
    expect(['nombre', 'correo', 'telefono', 'mensaje'].map(avisoDelCampo)).toEqual(['', '', '', '']);
  });

  it('un campo rechazado sin texto se marca con «Revisa este dato.» y el aviso queda el general', async () => {
    simularFetch(respuesta(400, { code: 'VALIDATION_ERROR', message: 'Datos no válidos.', fieldErrors: [{ field: 'fullName' }] }));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(avisoDelCampo('nombre')).toBe('Revisa este dato.');
    expect(aviso().textContent).toBe('Datos no válidos.');
  });

  it.each([
    ['el backend de hoy (VALIDATION_ERROR sin fieldErrors)', { code: 'VALIDATION_ERROR', message: 'email: must be a well-formed email address' }],
    ['otro código con una lista', { code: 'RATE_LIMITED', message: 'Demasiadas solicitudes.', fieldErrors: [{ field: 'email', message: 'x' }] }],
    ['una lista vacía', { code: 'VALIDATION_ERROR', message: 'La solicitud tiene datos no válidos.', fieldErrors: [] }],
    ['un error sin texto de un campo ajeno', { code: 'VALIDATION_ERROR', message: 'requestType: no válido', fieldErrors: [{ field: 'requestType' }] }],
  ])('con %s se muestra el mensaje general, como antes', async (_caso, cuerpo) => {
    simularFetch(respuesta(400, cuerpo));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe(cuerpo.message);
    expect(avisoDelCampo('correo')).toBe('');
  });

  it('en inglés: aviso propio y «Please check this field.» en el campo; al volver a español, el texto del servicio', async () => {
    const motor = await instalarMotorDeIdioma('en');
    simularFetch(error400({ field: 'phoneNumber', message: CELULAR_SERVIDOR }));
    await abrirPagina();
    rellenar({ telefono: '987654321' });

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe("We couldn't send your request. Please check your details and try again.");
    expect(avisoDelCampo('telefono')).toBe('Please check this field.');

    motor.cambiar('es');
    expect(aviso().textContent).toBe(CELULAR_SERVIDOR);
    expect(avisoDelCampo('telefono')).toBe(CELULAR_SERVIDOR);
  });
});

describe('access-request-form.js · los avisos de los campos en inglés', () => {
  it.each([
    ['nombre', '', 'nombreFalta'],
    ['nombre', 'ab', 'nombreCorto'],
    ['nombre', 'a'.repeat(151), 'nombreLargo'],
    ['nombre', '123', 'nombreSinLetras'],
    ['nombre', 'María123', 'nombreConNumeros'],
    ['correo', '', 'correoFalta'],
    ['correo', `${'a'.repeat(109)}@empresa.com`, 'correoLargo'],
    ['correo', 'a@b', 'correo'],
    ['telefono', '123456789', 'celular'],
    ['mensaje', 'x'.repeat(501), 'mensajeLargo'],
  ])('%s %j → el aviso %s en inglés (su clave está en el diccionario)', async (nombre, valor, aviso) => {
    await instalarMotorDeIdioma('en');
    await abrirPagina();
    campo(nombre).value = valor;
    salir(nombre);

    expect(avisoDelCampo(nombre)).toBe(AVISOS[aviso][EN]);
  });

  it('al cambiar de idioma, el aviso de un campo ya revisado se repinta; los no revisados siguen sin aviso', async () => {
    const motor = await instalarMotorDeIdioma('es');
    await abrirPagina();
    escribir('nombre', '123');
    expect(avisoDelCampo('nombre')).toBe(AVISOS.nombreSinLetras[ES]);

    motor.cambiar('en');
    expect(avisoDelCampo('nombre')).toBe(AVISOS.nombreSinLetras[EN]);
    expect(avisoDelCampo('correo')).toBe('');

    motor.cambiar('es');
    expect(avisoDelCampo('nombre')).toBe(AVISOS.nombreSinLetras[ES]);
  });
});

describe('access-request-form.js · privacidad', () => {
  it.each([[{ emailHasUser: true }], [{ emailHasUser: false }], [{}]])(
    'la respuesta (%j) nunca cambia lo que se ve: el formulario no revela si un correo ya tiene usuario',
    async (cuerpo) => {
      const fetchSimulado = simularFetch(respuesta(200, { code: 'ACCESS_REQUEST_RECEIVED', message: 'Solicitud recibida.', ...cuerpo }));
      await abrirPagina();
      rellenar();

      enviar();
      await esperarFin();

      expect(aviso().textContent).toBe(AVISO_OK);
      expect(aviso().className).toBe('form-status ok');
      // Una sola petición, al servicio, y nada que pregunte por usuarios.
      expect(fetchSimulado.mock.calls.map(([url]) => url)).toEqual([API_URL]);
      expect(Object.keys(cuerpoEnviado(fetchSimulado)).sort()).toEqual(['email', 'fullName', 'phoneNumber', 'reason', 'requestType']);
    },
  );
});

describe('access-request-form.js · solicitud repetida', () => {
  /* El auth-service contesta el mismo 200 ACCESS_REQUEST_RECEIVED a la repetida (mismo correo y tipo
     dentro de su ventana) y entonces no reenvía el correo: el aviso no puede prometer uno nuevo, y
     tiene que ser el mismo para la primera y la repetida (no delata nada). */
  it('la primera y la repetida ven el mismo aviso, que avisa de que no llegará otro correo', async () => {
    const recibida = () => respuesta(200, { code: 'ACCESS_REQUEST_RECEIVED', message: 'Solicitud recibida.' });
    const fetchSimulado = simularFetch(recibida());
    await abrirPagina();

    rellenar();
    enviar();
    await esperarFin();
    const primera = aviso().textContent;

    fetchSimulado.mockResolvedValueOnce(recibida());
    rellenar();
    enviar();
    await esperarFin();

    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(aviso().textContent).toBe(primera);
    expect(primera).toBe(AVISO_OK);
    expect(primera).toContain('no te llegará otro correo');
  });

  it('en inglés dice lo mismo', async () => {
    await instalarMotorDeIdioma('en');
    simularFetch(respuesta(200, { code: 'ACCESS_REQUEST_RECEIVED' }));
    await abrirPagina();

    rellenar();
    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe(AVISO_OK_EN);
    expect(aviso().textContent).toContain("you won't get another email");
  });
});

describe('access-request-form.js · errores', () => {
  it('si el servicio rechaza la solicitud (4xx) muestra su mensaje y conserva lo escrito', async () => {
    simularFetch(respuesta(409, { message: 'Ya existe una solicitud pendiente para este correo.' }));
    await abrirPagina();
    rellenar({ telefono: '987654321' });

    enviar();
    await esperarFin();

    expect(aviso().hidden).toBe(false);
    expect(aviso().textContent).toBe('Ya existe una solicitud pendiente para este correo.');
    expect(aviso().className).toBe('form-status error');
    expect(campo('correo').value).toBe('maria@empresa.com');
    expect(campo('telefono').value).toBe('987654321');
    expect(campo('acepta').checked).toBe(true);
    expect(boton().innerHTML).toBe(BOTON_ORIGINAL);
  });

  it.each([
    ['un 400 con JSON sin mensaje', () => respuesta(400, { errors: ['email'] })],
    ['un 500 con JSON sin mensaje', () => respuesta(500, {})],
    ['un 502 con una página HTML en vez de JSON', () => respuesta(502, '<html><body>Bad Gateway</body></html>')],
  ])('con %s muestra el aviso genérico de rechazo', async (_caso, crear) => {
    simularFetch(crear());
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe(AVISO_RECHAZO_GENERICO);
    expect(aviso().className).toBe('form-status error');
    expect(campo('nombre').value).toBe('María Torres');
  });

  it('si no hay conexión muestra el aviso propio, nunca el «Failed to fetch» del navegador', async () => {
    simularFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe(AVISO_SIN_CONEXION);
    expect(aviso().textContent).not.toContain('Failed to fetch');
    expect(aviso().className).toBe('form-status error');
    expect(campo('correo').value).toBe('maria@empresa.com');
  });

  it('un fallo sin objeto de error también se trata como falta de conexión', async () => {
    simularFetch(() => Promise.reject(undefined));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe(AVISO_SIN_CONEXION);
  });

  it('sin motor de idioma, un mensaje del servicio con llaves se muestra literal', async () => {
    simularFetch(respuesta(422, { message: 'El campo {email} no es válido.' }));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(aviso().textContent).toBe('El campo {email} no es válido.');
  });
});

describe('access-request-form.js · idioma', () => {
  it('en inglés: «Sending…», aviso de éxito traducido con el correo y avisos de error propios', async () => {
    await instalarMotorDeIdioma('en');
    const control = simularFetchPendiente();
    await abrirPagina();

    rellenar();
    enviar();
    expect(boton().textContent).toBe('Sending…');
    control.responder(respuesta(201, {}));
    await esperarFin();
    expect(aviso().textContent).toBe(AVISO_OK_EN);

    // El servicio responde en español: en inglés se muestra el aviso propio.
    rellenar();
    enviar();
    control.responder(respuesta(409, { message: 'Ya existe una solicitud pendiente para este correo.' }));
    await esperarFin();
    expect(aviso().textContent).toBe("We couldn't send your request. Please check your details and try again.");

    enviar();
    control.fallar(new TypeError('Failed to fetch'));
    await esperarFin();
    expect(aviso().textContent).toBe("We couldn't reach the system. Please try again in a few minutes.");
  });

  it('al cambiar de idioma repinta el último aviso en el idioma nuevo, con su tipo', async () => {
    const motor = await instalarMotorDeIdioma('es');
    simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar();
    enviar();
    await esperarFin();
    expect(aviso().textContent).toBe(AVISO_OK);

    motor.cambiar('en');
    expect(aviso().textContent).toBe(AVISO_OK_EN);
    expect(aviso().className).toBe('form-status ok');
    expect(aviso().hidden).toBe(false);

    motor.cambiar('es');
    expect(aviso().textContent).toBe(AVISO_OK);
  });

  it('sin ningún aviso a la vista, cambiar de idioma no muestra nada ni toca el botón', async () => {
    const motor = await instalarMotorDeIdioma('es');
    await abrirPagina();

    motor.cambiar('en');

    expect(aviso().hidden).toBe(true);
    expect(aviso().textContent).toBe('');
    expect(boton().innerHTML).toBe(BOTON_ORIGINAL);
  });

  it('si se cambia de idioma durante el envío, el botón dice «Sending…» y al terminar se vuelve a traducir', async () => {
    const motor = await instalarMotorDeIdioma('es');
    const aplicar = vi.fn();
    vi.stubGlobal('vcApplyI18n', aplicar);
    const control = simularFetchPendiente();
    await abrirPagina();
    rellenar();
    enviar();
    expect(boton().textContent).toBe('Enviando…');

    motor.cambiar('en');
    expect(boton().textContent).toBe('Sending…');
    expect(boton().disabled).toBe(true);

    control.responder(respuesta(201, {}));
    await esperarFin();

    // Se restaura el HTML que había al empezar y se le pide a i18n.js que lo traduzca de nuevo.
    expect(boton().innerHTML).toBe(BOTON_ORIGINAL);
    expect(aplicar).toHaveBeenCalledTimes(1);
    expect(aplicar).toHaveBeenCalledWith(boton());
  });
});

describe('access-request-form.js · páginas incompletas', () => {
  it('sin el formulario de #formulario no intercepta ningún otro formulario de la página', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    document.body.innerHTML =
      '<form id="otro"><input name="correo" value="maria@empresa.com"><button type="submit">Ir</button></form>' +
      '<p class="form-status" id="estado-envio" hidden></p>';
    await cargarScript(FORMULARIO);

    const envio = new Event('submit', { cancelable: true });
    $('#otro').dispatchEvent(envio);
    document.dispatchEvent(new CustomEvent('vc:langchange', { detail: { lang: 'en' } }));

    expect(envio.defaultPrevented).toBe(false);
    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(aviso().hidden).toBe(true);
  });

  it('sin la caja de aviso el envío funciona igual: se manda y se vacía el formulario', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina(() => aviso().remove());
    rellenar();

    enviar();
    await esperarFin();

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    expect(campo('nombre').value).toBe('');
  });

  it('sin botón de envío (envío con Intro o desde código) manda la solicitud y avisa', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina(() => boton().remove());
    rellenar();

    form().requestSubmit();
    await vi.waitFor(() => expect(aviso().textContent).toBe(AVISO_OK));

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });

  it('sin el campo de teléfono, phoneNumber viaja vacío', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina(() => campo('telefono').closest('.form-group').remove());
    campo('nombre').value = 'María Torres';
    campo('correo').value = 'maria@empresa.com';
    campo('acepta').checked = true;

    enviar();
    await esperarFin();

    expect(cuerpoEnviado(fetchSimulado).phoneNumber).toBe('');
  });
});

describe('access-request-form.js · trampa para robots', () => {
  it('la trampa no se ve, no se alcanza con el teclado ni la oye un lector de pantalla', async () => {
    await abrirPagina();
    const trampa = campo('sitio_web');
    expect(trampa.closest('.vc-trampa').getAttribute('aria-hidden')).toBe('true');
    expect(trampa.getAttribute('tabindex')).toBe('-1');
    expect(trampa.getAttribute('autocomplete')).toBe('off');
    expect(trampa.required).toBe(false);
  });

  it('una persona no la rellena: la solicitud se envía y la trampa no viaja', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar();

    enviar();
    await esperarFin();

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    expect(cuerpoEnviado(fetchSimulado)).not.toHaveProperty('sitio_web');
  });

  it('un robot la rellena: no se manda nada, pero ve el mismo «enviado» y el formulario se vacía', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar();
    campo('sitio_web').value = 'https://spam.example';

    enviar();

    expect(fetchSimulado).not.toHaveBeenCalled();
    expect(aviso().hidden).toBe(false);
    expect(aviso().textContent).toBe(AVISO_OK);
    expect(aviso().className).toBe('form-status ok');
    expect(campo('correo').value).toBe('');
    expect(campo('sitio_web').value).toBe('');
    expect(boton().disabled).toBe(false);
  });

  it('con espacios nada más, la trampa cuenta como vacía', async () => {
    const fetchSimulado = simularFetch(respuesta(201, {}));
    await abrirPagina();
    rellenar();
    campo('sitio_web').value = '   ';

    enviar();
    await esperarFin();

    expect(fetchSimulado).toHaveBeenCalledTimes(1);
  });
});
