/* ================================================================
   VENDINGCOM — Envío del formulario de solicitud de acceso
   Espejo de features/access-requests del aplicativo.

   Mejora progresiva: el <form> funciona por sí solo con la validación
   nativa de HTML (requisito del entregable). Este archivo añade las
   reglas del auth-service y envía la solicitud al aplicativo. Si el
   navegador no ejecuta el script, el formulario sigue validando y no
   queda roto.

   Validación: las MISMAS reglas que el auth-service y el aplicativo
   (copia literal de access-request-rules.ts, que repite las de
   ReglasSolicitudAcceso del backend). Cada campo normaliza lo que se
   escribe o se pega (el celular solo admite dígitos y pierde el +51; el
   correo y el nombre se limpian al salir) y fija su aviso con
   setCustomValidity: el navegador enseña NUESTRO texto, en el idioma de
   la página, en su globo y marca el campo (:user-invalid). El evento
   submit solo llega con el formulario ya válido, así que la validez se
   fija antes: al escribir, al salir del campo y al pulsar el botón.
   Si el servicio rechaza un dato (400 con fieldErrors), el aviso va al
   campo y se explica sin el nombre técnico («phoneNumber: …»).

   Privacidad: esta página nunca dice si un correo ya tiene usuario; el
   backend tampoco lo mira en este envío.

   Idioma: los mensajes pasan por vcT (assets/js/core/i18n.js) y el
   último aviso y los de los campos se repintan si se cambia de idioma
   ('vc:langchange'). Los avisos nativos que estas reglas no cubren los
   pone el navegador; con la página en inglés, i18n.js les cambia el
   texto (common.validation.*) y respeta los de este archivo.
   ================================================================ */

(function () {
  'use strict';

  /* Único lugar donde vive la URL del servicio. */
  var API_URL = 'https://vendingcom-auth-service-529455822408.us-west1.run.app/api/v1/auth/access-requests';

  /* ---- Reglas de la solicitud (V1–V3) ----
     Basadas en access-request-rules.ts del aplicativo. El backend valida la solicitud; la web
     comprueba los campos antes de enviar y también rechaza los números en el nombre completo.
     Paridad Java/JS: \s y trim() no significan lo mismo en los dos lenguajes, así que los espacios van en
     una clase EXPLÍCITA y nunca se usa \s ni trim(). */

  /* Espacios que se recortan: los ASCII y los «invisibles» que llegan al pegar (NBSP, espacio de cifra, NNBSP, BOM). */
  var ESPACIOS = ' \\t\\n\\r\\f\\x0B\\u00A0\\u2007\\u202F\\uFEFF';
  var ESPACIO_CLASE = '[' + ESPACIOS + ']';
  var ESPACIOS_EN_BORDES = new RegExp('^' + ESPACIO_CLASE + '+|' + ESPACIO_CLASE + '+$', 'g');
  var RACHAS_DE_ESPACIOS = new RegExp(ESPACIO_CLASE + '+', 'g');
  /* Lo que se quita de un celular: espacios, paréntesis, puntos y guiones. Las letras NO se quitan (las rechaza la regla). */
  var SEPARADOR_CELULAR = new RegExp('[' + ESPACIOS + '().-]', 'g');

  /* Correo (sobre el valor ya normalizado, en minúsculas). Idéntica a la de Java. */
  var CORREO = /^[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/;
  /* Celular peruano: 9 dígitos y empieza por 9. */
  var CELULAR = /^9\d{8}$/;
  var UNA_LETRA = /\p{L}/u;
  var NUMERO_EN_NOMBRE = /\p{N}/u;

  var MIN_NOMBRE = 3;
  var MAX_NOMBRE = 150;
  var MAX_CORREO = 120;
  var DIGITOS_CELULAR = 9;
  var MAX_MOTIVO = 500;

  /* Prefijos de Perú tal como quedan en dígitos («+51» pierde el «+»), del más largo al más corto. */
  var PREFIJOS_PERU = ['0051', '51'];

  /* Quita los espacios del principio y del final. Vacío → '' (no enviado). */
  function limpiar(valor) {
    return (valor == null ? '' : valor).replace(ESPACIOS_EN_BORDES, '');
  }

  /* limpiar + cada racha interior de espacios → un espacio. */
  function colapsar(valor) {
    return limpiar(valor).replace(RACHAS_DE_ESPACIOS, ' ');
  }

  /* limpiar + minúsculas (lo no ASCII lo rechaza la expresión, así que el locale no cambia el resultado). */
  function normalizarCorreo(valor) {
    return limpiar(valor).toLowerCase();
  }

  /* Sin separadores y sin el prefijo de Perú (+51, 0051 o 51 delante de 9 dígitos). Vacío → null.
     Las letras se quedan: así 98765432a1 falla en vez de convertirse en un número que nadie escribió. */
  function normalizarCelular(valor) {
    if (valor == null) {
      return null;
    }
    var celular = valor.replace(SEPARADOR_CELULAR, '');
    if (!celular) {
      return null;
    }
    if (celular.startsWith('+51')) {
      celular = celular.slice(3);
    } else if (celular.startsWith('0051')) {
      celular = celular.slice(4);
    } else if (celular.length === 11 && celular.startsWith('51')) {
      celular = celular.slice(2);
    }
    return celular;
  }

  /* Lo que queda en el campo del celular tras cada tecla o pegado: solo dígitos y como mucho 9. Lo que
     empieza por «51» o «0051» es el prefijo de Perú (un celular empieza por 9): se deja crecer hasta que
     detrás hay 9 dígitos y entonces se quita. Así pegar o teclear «+51 987 654 321» deja «987654321». */
  function filtrarCelularAlEscribir(valor) {
    var digitos = (valor == null ? '' : valor).replace(/[^0-9]/g, '');
    var prefijo = PREFIJOS_PERU.find(function (p) { return digitos.startsWith(p); });
    if (prefijo) {
      var celular = digitos.slice(prefijo.length);
      return celular.length >= DIGITOS_CELULAR ? celular.slice(0, DIGITOS_CELULAR) : digitos;
    }
    return digitos.slice(0, DIGITOS_CELULAR);
  }

  /* Una regla por campo: devuelven por qué no vale ('required', 'minLength', 'maxLength', 'letters',
     'format') o null. Normalizan antes de mirar, como el backend. */

  function reglaNombre(valor) {
    var nombre = colapsar(valor);
    if (!nombre) {
      return 'required';
    }
    if (nombre.length < MIN_NOMBRE) {
      return 'minLength';
    }
    if (nombre.length > MAX_NOMBRE) {
      return 'maxLength';
    }
    if (!UNA_LETRA.test(nombre)) {
      return 'letters';
    }
    return NUMERO_EN_NOMBRE.test(nombre) ? 'numbers' : null;
  }

  function reglaCorreo(valor) {
    var correo = normalizarCorreo(valor);
    if (!correo) {
      return 'required';
    }
    if (correo.length > MAX_CORREO) {
      return 'maxLength';
    }
    return CORREO.test(correo) ? null : 'format';
  }

  /* Opcional: vacío vale (viaja vacío y el backend lo guarda como no enviado). */
  function reglaCelular(valor) {
    var celular = normalizarCelular(valor);
    return celular == null || CELULAR.test(celular) ? null : 'format';
  }

  /* Opcional. */
  function reglaMotivo(valor) {
    return limpiar(valor).length > MAX_MOTIVO ? 'maxLength' : null;
  }

  /* ---- Formulario ---- */

  var form = document.querySelector('#formulario form');
  if (!form) {
    return;
  }

  var statusBox = document.querySelector('#estado-envio');
  var submitButton = form.querySelector('button[type="submit"]');
  /* Se toma al empezar cada envío: así conserva el idioma que se ve en ese momento. */
  var originalButtonHtml = '';
  var busyNow = false;
  /* El último aviso mostrado, para repintarlo en el otro idioma. */
  var lastMessage = null;

  /*
   * Código de auth_access_requests.request_type. En la web solo se pide probar la
   * demostración: es la puerta de quien todavía no conoce el producto. Contratar se
   * hace desde dentro del aplicativo, ya con el producto visto.
   */
  var TIPO_DEMOSTRACION = 3;

  /*
   * Los campos que validan estas reglas, en el orden en que se ven (el primero que falle es el que se
   * explica). contrato: su nombre en el servicio (y en sus fieldErrors y en las claves de texto);
   * alSalir: lo que se ve al salir del campo, que es lo que se enviará.
   */
  var CAMPOS = [
    { nombre: 'nombre', contrato: 'fullName', regla: reglaNombre, alSalir: colapsar },
    { nombre: 'correo', contrato: 'email', regla: reglaCorreo, alSalir: normalizarCorreo },
    { nombre: 'telefono', contrato: 'phoneNumber', regla: reglaCelular, alSalir: null },
    { nombre: 'mensaje', contrato: 'reason', regla: reglaMotivo, alSalir: null }
  ];

  /* Los avisos en español (los mismos del aplicativo); el inglés, en assets/i18n/en/contacto.js
     con la clave contacto.validation.<contrato>.<regla>. */
  var AVISOS = {
    fullName: {
      required: 'Escribe tu nombre completo.',
      minLength: 'El nombre debe tener al menos 3 caracteres.',
      maxLength: 'El nombre no puede superar 150 caracteres.',
      letters: 'El nombre debe contener letras.',
      numbers: 'El nombre no puede contener números.'
    },
    email: {
      required: 'Escribe tu correo electrónico.',
      maxLength: 'El correo no puede superar 120 caracteres.',
      format: 'Escribe un correo válido, por ejemplo nombre@empresa.com.'
    },
    phoneNumber: {
      format: 'El celular debe tener 9 dígitos y empezar por 9, por ejemplo 987654321.'
    },
    reason: {
      maxLength: 'Tu mensaje no puede superar {max} caracteres.'
    }
  };
  var PARAMETROS = { reason: { max: MAX_MOTIVO } };

  /* Lo que el servicio rechazó de cada campo (su texto, en español), hasta que se cambia el campo: con
     el mismo dato el envío se frena (volvería a fallar). */
  var delServidor = {};
  /* Los campos con aviso propio puesto, para repintarlo al cambiar de idioma. */
  var revisados = {};

  CAMPOS.forEach(function (def) {
    var campo = campoDe(def);
    if (!campo) {
      return;
    }
    campo.addEventListener('input', function () {
      if (def.nombre === 'telefono') {
        var filtrado = filtrarCelularAlEscribir(campo.value);
        if (filtrado !== campo.value) {
          campo.value = filtrado;
        }
      }
      delete delServidor[def.nombre];
      validar(def);
    });
    campo.addEventListener('blur', function () {
      normalizarYValidar(def);
    });
  });

  /* Al pulsar el botón (también con Intro, que el navegador convierte en un clic) y ANTES de que el
     navegador valide: todo queda normalizado y con su aviso. Así cuenta también lo que se rellenó
     sin escribir (autorrelleno, Intro sin salir del campo). */
  if (submitButton) {
    submitButton.addEventListener('click', normalizarYValidarTodo);
  }

  form.addEventListener('submit', function (event) {
    normalizarYValidarTodo();
    if (!form.checkValidity()) {
      /* Un envío de verdad (botón, Intro o requestSubmit) que llega con un dato que solo estas reglas
         rechazan (puesto por código, sin escribirlo): se frena y se explica, sin el envío nativo. Un
         'submit' lanzado a mano no envía nada por sí solo: se deja al navegador, como siempre. */
      if (event.isTrusted) {
        event.preventDefault();
        form.reportValidity();
      }
      return;
    }

    event.preventDefault();
    /* Un robot rellena todo, también la trampa (.vc-trampa, invisible para una persona): se le
       contesta como si se hubiera enviado y no se manda nada, ni solicitud ni correo. */
    if (limpiar(valor('sitio_web'))) {
      sent(normalizarCorreo(valor('correo')));
      return;
    }
    send();
  });

  function campoDe(def) {
    var campo = form.elements[def.nombre];
    return campo && typeof campo.setCustomValidity === 'function' ? campo : null;
  }

  /* El aviso de un campo, en el idioma de la página: el de su regla o, si la cumple, el del servicio. */
  function avisoDe(def, texto) {
    var regla = def.regla(texto);
    if (regla) {
      return t('contacto.validation.' + def.contrato + '.' + regla, AVISOS[def.contrato][regla], PARAMETROS[def.contrato]);
    }
    if (Object.prototype.hasOwnProperty.call(delServidor, def.nombre)) {
      /* El servicio responde en español: en inglés, «Revisa este dato» propio. */
      return t('contacto.validation.server', delServidor[def.nombre] || 'Revisa este dato.');
    }
    return '';
  }

  function validar(def) {
    var campo = campoDe(def);
    if (!campo) {
      return;
    }
    revisados[def.nombre] = true;
    campo.setCustomValidity(avisoDe(def, campo.value));
  }

  function normalizarYValidar(def) {
    var campo = campoDe(def);
    if (campo && def.alSalir) {
      var normalizado = def.alSalir(campo.value);
      if (normalizado !== campo.value) {
        campo.value = normalizado;
      }
    }
    validar(def);
  }

  function normalizarYValidarTodo() {
    CAMPOS.forEach(normalizarYValidar);
  }

  /*
   * 400 del servicio con detalle por campo (VALIDATION_ERROR + fieldErrors [{ field, message }]): cada
   * campo que esta página tiene lleva su aviso y el foco va al primero. Devuelve el texto que explica el
   * rechazo sin el nombre técnico del campo: el del primero que se ve en el formulario o, si ninguno es
   * de un campo de la página, el primero que llegó. null si no hay detalle.
   */
  function marcarErroresDelServidor(fieldErrors) {
    if (!Array.isArray(fieldErrors) || !fieldErrors.length) {
      return null;
    }
    var primero = null;
    CAMPOS.forEach(function (def) {
      var campo = campoDe(def);
      var error = fieldErrors.find(function (e) { return e && e.field === def.contrato; });
      if (!campo || !error) {
        return;
      }
      delServidor[def.nombre] = typeof error.message === 'string' ? error.message : '';
      validar(def);
      if (!primero) {
        primero = { campo: campo, texto: delServidor[def.nombre] };
      }
    });
    if (primero) {
      primero.campo.focus();
      primero.campo.reportValidity();
      return primero.texto;
    }
    var otro = fieldErrors[0];
    return otro && typeof otro.message === 'string' ? otro.message : null;
  }

  function send() {
    setBusy(true);
    show('', '');

    /* Lo enviado se guarda: el aviso nombra el correo al que de verdad se mandó el acceso, aunque
       el campo se cambie mientras se espera la respuesta. */
    var payload = buildPayload();

    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        return response.json()
          .catch(function () { return {}; })
          .then(function (body) {
            if (!response.ok) {
              /* El servicio responde en español: en inglés se muestra un aviso propio. */
              var rejected = new Error(body.message || 'No se pudo enviar la solicitud.');
              rejected.rejected = true;
              rejected.fieldErrors = body.code === 'VALIDATION_ERROR' ? body.fieldErrors : null;
              throw rejected;
            }
            return body;
          });
      })
      .then(function () {
        sent(payload.email);
      })
      .catch(function (error) {
        /* Si el servicio rechazó la solicitud, su mensaje (en español): el de un campo, sin su nombre
           técnico, o el general. Si no hubo respuesta, el aviso de conexión: el error de red del
           navegador («Failed to fetch») no se muestra. */
        if (error && error.rejected) {
          var delCampo = marcarErroresDelServidor(error.fieldErrors);
          show('error', { key: 'contacto.send.rejected', es: delCampo || error.message });
        } else {
          show('error', {
            key: 'contacto.send.offline',
            es: 'No pudimos conectar con el sistema. Intenta de nuevo en unos minutos.'
          });
        }
      })
      .then(function () {
        setBusy(false);
      });
  }

  /* Enviado: el formulario se vacía y el aviso nombra el correo. Es el mismo para cualquier correo:
     nunca dice si ya tiene usuario. Tampoco promete un correo NUEVO: el auth-service contesta el
     mismo 200 a la solicitud repetida (mismo correo y tipo en su ventana de unos minutos) y entonces
     no lo reenvía; el aviso lo dice para todos, sin delatar a nadie (como /solicitar-acceso de la app). */
  function sent(correo) {
    form.reset();
    show('ok', {
      key: 'contacto.send.ok',
      es: 'Listo. Te enviamos el acceso a la demostración a {correo}; si no lo ves, búscalo también en la carpeta de spam. Si ya lo habías pedido hace poco, no hace falta repetirlo: no te llegará otro correo.',
      params: { correo: correo }
    });
  }

  /* Los campos del formulario se traducen al contrato del servicio, normalizados como los normaliza
     él (la trampa no va). Los opcionales vacíos viajan como texto vacío: el servicio los guarda como
     no enviados. */
  function buildPayload() {
    return {
      fullName: colapsar(valor('nombre')),
      email: normalizarCorreo(valor('correo')),
      phoneNumber: normalizarCelular(valor('telefono')) || '',
      requestType: TIPO_DEMOSTRACION,
      reason: limpiar(valor('mensaje'))
    };
  }

  function valor(name) {
    var field = form.elements[name];
    return field && field.value ? field.value : '';
  }

  /* Texto en el idioma elegido; sin el motor de idioma, el español de siempre. */
  function t(key, es, params) {
    if (window.vcT) {
      return window.vcT(key, es, params);
    }
    return es.replace(/\{(\w+)\}/g, function (mark, name) {
      return params && params[name] != null ? params[name] : mark;
    });
  }

  function setBusy(busy) {
    if (!submitButton) {
      return;
    }
    submitButton.disabled = busy;
    busyNow = busy;
    if (busy) {
      originalButtonHtml = submitButton.innerHTML;
      submitButton.textContent = t('contacto.send.sending', 'Enviando…');
    } else {
      submitButton.innerHTML = originalButtonHtml;
      /* Si mientras tanto se cambió de idioma, el botón restaurado se traduce otra vez. */
      if (window.vcApplyI18n) {
        window.vcApplyI18n(submitButton);
      }
    }
  }

  /* message: '' para ocultar, o { key, es, params } para mostrar un aviso traducible. */
  function show(kind, message) {
    if (!statusBox) {
      return;
    }
    lastMessage = message ? { kind: kind, message: message } : null;
    var text = message ? t(message.key, message.es, message.params) : '';
    statusBox.textContent = text;
    statusBox.className = text ? 'form-status ' + kind : 'form-status';
    statusBox.hidden = !text;
  }

  document.addEventListener('vc:langchange', function () {
    if (lastMessage) {
      show(lastMessage.kind, lastMessage.message);
    }
    if (busyNow && submitButton) {
      submitButton.textContent = t('contacto.send.sending', 'Enviando…');
    }
    /* Los avisos de los campos, en el idioma nuevo. */
    CAMPOS.forEach(function (def) {
      if (revisados[def.nombre]) {
        validar(def);
      }
    });
  });
})();
