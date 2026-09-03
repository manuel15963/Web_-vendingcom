/* ================================================================
   VENDINGCOM — Solicitud de la demostración

   Dos campos y ya: nombre y correo. Nada de organización ni motivo —
   eso solo tiene sentido cuando alguien va a contratar. Cada campo de
   más en este formulario es gente que se va sin probar el producto.

   El backend responde mandando el enlace de la demostración al correo,
   sin esperar aprobación de nadie.
   ================================================================ */

(function () {
  'use strict';

  /* Único lugar donde vive la URL del servicio. */
  var API_URL = 'https://vendingcom-auth-service-529455822408.us-west1.run.app/api/v1/auth/access-requests';

  /* Código de auth_access_requests.request_type. */
  var TIPO_DEMOSTRACION = 3;

  var forms = document.querySelectorAll('[data-demo-form]');

  Array.prototype.forEach.call(forms, function (form) {
    var status = form.querySelector('[data-demo-status]');
    var button = form.querySelector('button[type="submit"]');
    var originalHtml = button ? button.innerHTML : '';

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var nombre = value(form, 'nombre');
      var correo = value(form, 'correo');

      if (nombre.length < 3) {
        return show(status, 'error', 'Escribe tu nombre para saber a quién saludamos.');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return show(status, 'error', 'Revisa el correo: ahí es donde te llega el acceso.');
      }

      setBusy(true);
      show(status, '', '');

      fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: nombre,
          email: correo,
          requestType: TIPO_DEMOSTRACION
        })
      })
        .then(function (response) {
          if (response.ok) {
            form.reset();
            return show(status, 'ok', 'Listo. Te enviamos el acceso a ' + correo + '; revisa también el spam.');
          }

          return response.json()
            .catch(function () { return {}; })
            .then(function (body) {
              show(status, 'error', body.message || 'No pudimos enviarlo. Inténtalo de nuevo en un momento.');
            });
        })
        .catch(function () {
          show(status, 'error', 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.');
        })
        .then(function () {
          setBusy(false);
        });
    });

    function setBusy(busy) {
      if (!button) {
        return;
      }

      button.disabled = busy;
      button.innerHTML = busy ? 'Enviando…' : originalHtml;
    }
  });

  function value(form, name) {
    var field = form.querySelector('[name="' + name + '"]');
    return field ? field.value.trim() : '';
  }

  function show(box, kind, message) {
    if (!box) {
      return;
    }

    box.textContent = message;
    box.className = 'demo-form-status' + (kind ? ' is-' + kind : '');
  }
})();
