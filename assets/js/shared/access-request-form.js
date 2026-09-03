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

  var selectorTipo = form.querySelector('#asunto');
  var campoEmpresa = form.querySelector('#empresa');
  var grupoEmpresa = form.querySelector('#grupo-empresa');
  var marcaObligatorio = grupoEmpresa ? grupoEmpresa.querySelector('.marca-obligatorio') : null;
  var textoAyudaEmpresa = grupoEmpresa ? grupoEmpresa.querySelector('.field-hint') : null;

  /*
   * La organización solo se pide a quien va a contratar: ese texto es el nombre
   * con el que se creará su empresa en el sistema. A quien solo tiene una consulta
   * exigírsela no tiene sentido, y era lo que hacía el formulario hasta ahora.
   */
  function ajustarOrganizacion() {
    if (!selectorTipo || !campoEmpresa) {
      return;
    }

    var contrata = selectorTipo.value === 'contratacion';

    campoEmpresa.required = contrata;

    if (marcaObligatorio) {
      marcaObligatorio.hidden = !contrata;
    }

    if (textoAyudaEmpresa) {
      textoAyudaEmpresa.textContent = contrata
        ? 'Así se llamará tu espacio en VENDING.COM. Podrás cambiarlo después.'
        : 'Opcional. Solo si quieres que sepamos de dónde escribes.';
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
    var contrata = value('asunto') === 'contratacion';

    return {
      fullName: value('nombre'),
      email: value('correo'),
      // La organización que escribe aquí es la que se creará en el sistema si se
      // aprueba la solicitud: el administrador no la teclea, sale de este campo.
      company: value('empresa'),
      phoneNumber: value('telefono'),
      // Lo que decide si aprobar esta solicitud crea una empresa o solo se responde.
      requestType: contrata ? TIPO_CONTRATACION : TIPO_CONSULTA,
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
