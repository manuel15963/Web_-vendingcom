/* Formulario de solicitud de la demostración (assets/js/shared/access-request-form.js) sobre el
   marcado REAL de pages/contacto/index.html: validación nativa, envío al auth-service con fetch
   simulado, respuestas 2xx/4xx/5xx, caída de red, estado del botón y avisos, y cambio de idioma.
   El motor de idioma (i18n.js) se simula con window.vcT y el diccionario inglés de verdad
   (assets/i18n/en/contacto.js), con la misma regla que el motor. */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';

const FORMULARIO = 'assets/js/shared/access-request-form.js';
const PAGINA = 'pages/contacto/index.html';
const DICCIONARIO_EN = 'assets/i18n/en/contacto.js';
const API_URL = 'https://vendingcom-auth-service-529455822408.us-west1.run.app/api/v1/auth/access-requests';

const AVISO_OK = 'Listo. Te enviamos el acceso a la demostración a maria@empresa.com; revisa también el spam.';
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
    expect(aviso().textContent).toBe("Done! We've sent demo access to maria@empresa.com. Check your spam folder too.");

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
    expect(aviso().textContent).toBe("Done! We've sent demo access to maria@empresa.com. Check your spam folder too.");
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
