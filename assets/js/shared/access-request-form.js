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
        form.reset();
        show(
          'ok',
          'Solicitud enviada. Te escribimos a tu correo para confirmar que está en revisión; ' +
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
    var motivo = value('asunto');
    var mensaje = value('mensaje');
    var etiquetas = {
      demostracion: 'Solicitar demostración',
      informacion: 'Solicitar información',
      proyecto: 'Consultar sobre el proyecto'
    };
    var motivoLegible = etiquetas[motivo] || motivo;

    return {
      fullName: value('nombre'),
      email: value('correo'),
      // La organización que escribe aquí es la que se creará en el sistema si se
      // aprueba la solicitud: el administrador no la teclea, sale de este campo.
      company: value('empresa'),
      phoneNumber: value('telefono'),
      reason: mensaje ? motivoLegible + ': ' + mensaje : motivoLegible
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
