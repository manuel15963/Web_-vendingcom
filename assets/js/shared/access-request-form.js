/* ================================================================
   VENDINGCOM — Envío del formulario de solicitud de acceso
   Espejo de features/access-requests del aplicativo.

   Mejora progresiva: el <form> funciona por sí solo con la validación
   nativa de HTML (requisito del entregable). Este archivo solo intercepta
   el envío para mandarlo al aplicativo. Si el navegador no ejecuta el
   script, el formulario sigue validando y no queda roto.

   Idioma: los mensajes pasan por vcT (assets/js/core/i18n.js) y el
   último aviso se repinta si se cambia de idioma ('vc:langchange').
   Los avisos nativos de validación los pone el navegador; con la página
   en inglés, i18n.js les cambia el texto (common.validation.*).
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

  form.addEventListener('submit', function (event) {
    /* Deja que el navegador muestre sus propios mensajes de validación. */
    if (!form.checkValidity()) {
      return;
    }

    event.preventDefault();
    /* Un robot rellena todo, también la trampa (.vc-trampa, invisible para una persona): se le
       contesta como si se hubiera enviado y no se manda nada, ni solicitud ni correo. */
    if (value('sitio_web')) {
      sent(value('correo'));
      return;
    }
    send();
  });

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
              throw rejected;
            }
            return body;
          });
      })
      .then(function () {
        sent(payload.email);
      })
      .catch(function (error) {
        /* Si el servicio rechazó la solicitud, su mensaje (en español). Si no hubo respuesta,
           el aviso de conexión: el error de red del navegador («Failed to fetch») no se muestra. */
        if (error && error.rejected) {
          show('error', { key: 'contacto.send.rejected', es: error.message });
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

  /* Enviado: el formulario se vacía y el aviso nombra el correo. */
  function sent(correo) {
    form.reset();
    show('ok', {
      key: 'contacto.send.ok',
      es: 'Listo. Te enviamos el acceso a la demostración a {correo}; revisa también el spam.',
      params: { correo: correo }
    });
  }

  /* Los campos del formulario se traducen al contrato del servicio (la trampa no va). */
  function buildPayload() {
    return {
      fullName: value('nombre'),
      email: value('correo'),
      phoneNumber: value('telefono'),
      requestType: TIPO_DEMOSTRACION,
      reason: value('mensaje')
    };
  }

  function value(name) {
    var field = form.elements[name];
    return field && field.value ? field.value.trim() : '';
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
  });
})();
