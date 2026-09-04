/* ================================================================
   VENDINGCOM — Envío del formulario de solicitud de acceso
   Espejo de features/access-requests del aplicativo.

   Mejora progresiva: el <form> funciona por sí solo con la validación
   nativa de HTML (requisito del entregable). Este archivo solo intercepta
   el envío para mandarlo al aplicativo. Si el navegador no ejecuta el
   script, el formulario sigue validando y no queda roto.
   ================================================================ */

(function () {
  'use strict';

  /* Único lugar donde vive la URL del servicio. */
  var API_URL = 'https://vendingcom-auth-service-529455822408.us-west1.run.app/api/v1/auth/access-requests';

  var form = document.querySelector('#formulario form');
  if (!form) {
    return;
  }

  var statusBox = document.querySelector('#estado-envio');
  var submitButton = form.querySelector('button[type="submit"]');
  var originalButtonHtml = submitButton ? submitButton.innerHTML : '';

  /* Códigos de auth_access_requests.request_type. */
  var TIPO_CONTRATACION = 1;
  var TIPO_CONSULTA = 2;
  var TIPO_DEMOSTRACION = 3;

  var TIPOS = {
    contratacion: TIPO_CONTRATACION,
    consulta: TIPO_CONSULTA,
    demostracion: TIPO_DEMOSTRACION
  };

  var selectorTipo = form.querySelector('#asunto');
  var campoEmpresa = form.querySelector('#empresa');
  var grupoEmpresa = form.querySelector('#grupo-empresa');
  var marcaObligatorio = grupoEmpresa ? grupoEmpresa.querySelector('.marca-obligatorio') : null;
  var textoAyudaEmpresa = grupoEmpresa ? grupoEmpresa.querySelector('.field-hint') : null;
  var campoMensaje = form.querySelector('#mensaje');
  var marcaMensaje = form.querySelector('.marca-mensaje');

  /*
   * La organización solo se pide a quien va a contratar: ese texto es el nombre
   * con el que se creará su empresa en el sistema. A quien solo tiene una consulta
   * exigírsela no tiene sentido, y era lo que hacía el formulario hasta ahora.
   */
  function ajustarOrganizacion() {
    if (!selectorTipo) {
      return;
    }

    var contrata = selectorTipo.value === 'contratacion';
    var pruebaLaDemo = selectorTipo.value === 'demostracion';

    if (campoEmpresa) {
      campoEmpresa.required = contrata;
    }

    if (marcaObligatorio) {
      marcaObligatorio.hidden = !contrata;
    }

    if (textoAyudaEmpresa) {
      textoAyudaEmpresa.textContent = contrata
        ? 'Así se llamará tu espacio en VENDING.COM. Podrás cambiarlo después.'
        : 'Opcional. Solo si quieres que sepamos de dónde escribes.';
    }

    /*
     * A quien solo quiere probar no hay nada que preguntarle: obligarle a escribir
     * un párrafo para recibir un enlace automático es perderlo por el camino.
     */
    if (campoMensaje) {
      campoMensaje.required = !pruebaLaDemo;
      campoMensaje.placeholder = pruebaLaDemo
        ? 'Opcional: cuéntanos qué te gustaría ver.'
        : 'Escribe aquí tu consulta...';
    }

    if (marcaMensaje) {
      marcaMensaje.hidden = pruebaLaDemo;
    }
  }

  if (selectorTipo) {
    selectorTipo.addEventListener('change', ajustarOrganizacion);
    ajustarOrganizacion();
  }

  form.addEventListener('submit', function (event) {
    /* Deja que el navegador muestre sus propios mensajes de validación. */
    if (!form.checkValidity()) {
      return;
    }

    event.preventDefault();
    send();
  });

  function send() {
    setBusy(true);
    show('', '');

    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload())
    })
      .then(function (response) {
        return response.json()
          .catch(function () { return {}; })
          .then(function (body) {
            if (!response.ok) {
              throw new Error(body.message || 'No se pudo enviar la solicitud.');
            }
            return body;
          });
      })
      .then(function () {
        var correo = value('correo');
        var pedirDemo = value('asunto') === 'demostracion';

        form.reset();
        ajustarOrganizacion();

        /* Pedir la demostración no espera a nadie: decir "está en revisión" sería
           mentir y encima haría esperar a quien ya tiene su acceso en el buzón. */
        show(
          'ok',
          pedirDemo
            ? 'Listo. Te enviamos el acceso a la demostración a ' + correo + '; revisa también el spam.'
            : 'Solicitud enviada. Te escribimos a tu correo para confirmar que está en revisión; ' +
              'cuando un administrador la apruebe recibirás tus datos de acceso.'
        );
      })
      .catch(function (error) {
        show(
          'error',
          error && error.message
            ? error.message
            : 'No pudimos conectar con el sistema. Intenta de nuevo en unos minutos.'
        );
      })
      .then(function () {
        setBusy(false);
      });
  }

  /* Los campos del formulario se traducen al contrato del servicio. */
  function buildPayload() {
    return {
      fullName: value('nombre'),
      email: value('correo'),
      // La organización que escribe aquí es la que se creará en el sistema si se
      // aprueba la solicitud: el administrador no la teclea, sale de este campo.
      company: value('empresa'),
      phoneNumber: value('telefono'),
      // Decide qué pasa al otro lado: crear una empresa, responder una consulta,
      // o mandar el enlace de la demostración en el momento.
      requestType: TIPOS[value('asunto')] || TIPO_CONSULTA,
      reason: value('mensaje')
    };
  }

  function value(name) {
    var field = form.elements[name];
    return field && field.value ? field.value.trim() : '';
  }

  function setBusy(busy) {
    if (!submitButton) {
      return;
    }
    submitButton.disabled = busy;
    submitButton.innerHTML = busy ? 'Enviando…' : originalButtonHtml;
  }

  function show(kind, message) {
    if (!statusBox) {
      return;
    }
    statusBox.textContent = message;
    statusBox.className = message ? 'form-status ' + kind : 'form-status';
    statusBox.hidden = !message;
  }
})();
