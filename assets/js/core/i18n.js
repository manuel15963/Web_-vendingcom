/* ================================================================
   VENDINGCOM — Motor de idioma de la landing (ES | EN)
   Espejo de core/i18n del aplicativo (Transloco), sin librerías ni
   módulos: script clásico con defer, después de los diccionarios.

   - El español es el HTML original; el inglés vive en
     assets/i18n/en/<pagina>.js (window.VC_I18N_EN).
   - data-i18n="clave": cambia el texto propio del elemento. Si el
     elemento tiene hijos (un icono, una flecha, un <strong>), solo
     cambia sus nodos de texto directos y los hijos quedan intactos;
     con varios nodos de texto, la traducción es una lista (uno por
     nodo, en orden). Nunca se usa innerHTML.
   - data-i18n-attr="placeholder:clave; aria-label:clave2": atributos.
   - El español original de cada nodo y atributo se guarda la primera
     vez, para volver a ES sin recargar.
   - API: vcLang(), vcT(clave, textoEs, params), vcSetLang(lang),
     vcApplyI18n(raiz). Avisa con el evento 'vc:langchange' en document
     (detail: { lang }).
   - Avisos nativos de validación de los formularios: el navegador los
     escribe en SU idioma, no en el de la página. En inglés se cambian
     por los de common.js (common.validation.*); en español se dejan
     los del navegador, como siempre.
   ================================================================ */

(function () {
  'use strict';

  var CLAVE = 'vendingcom_landing_lang';
  var NOMBRES = { es: 'Español', en: 'English' };
  /* Lo que dura el deslizamiento de la pastilla (igual que en header.css y en el aplicativo). */
  var DESLIZAMIENTO_MS = 320;
  var TRANSICION = 'lang-switch';

  var html = document.documentElement;
  var textosOriginales = new WeakMap();   /* elemento -> [texto de cada nodo de texto directo] */
  var atributosOriginales = new WeakMap(); /* elemento -> { atributo: valor | null } */
  var idioma = 'es';                      /* el idioma pintado en este momento */
  var cambiando = false;                  /* un fundido en curso */
  var pendiente = null;                   /* lo último que se pidió mientras tanto */

  function normalizar(lang) {
    return lang === 'en' ? 'en' : 'es';
  }

  function leerGuardado() {
    try { return normalizar(localStorage.getItem(CLAVE)); } catch (error) { return 'es'; }
  }

  function guardar(lang) {
    try { localStorage.setItem(CLAVE, lang); } catch (error) { /* sin persistencia: vale para esta página */ }
  }

  function traduccion(clave) {
    var diccionario = window.VC_I18N_EN || {};
    return Object.prototype.hasOwnProperty.call(diccionario, clave) ? diccionario[clave] : null;
  }

  function interpolar(texto, params) {
    if (!params) { return texto; }
    return String(texto).replace(/\{(\w+)\}/g, function (marca, nombre) {
      return params[nombre] != null ? String(params[nombre]) : marca;
    });
  }

  /* Conserva los espacios de los extremos del original (separan el texto de su icono). */
  function conEspacios(original, texto) {
    var inicio = /^\s*/.exec(original)[0];
    var fin = /\s*$/.exec(original)[0];
    return inicio + texto + fin;
  }

  function nodosDeTexto(elemento) {
    var nodos = [];
    for (var nodo = elemento.firstChild; nodo; nodo = nodo.nextSibling) {
      if (nodo.nodeType === 3 && nodo.nodeValue.trim()) { nodos.push(nodo); }
    }
    return nodos;
  }

  function parsearAtributos(valor) {
    return String(valor).split(';').map(function (par) {
      var corte = par.indexOf(':');
      return corte === -1 ? null : { atributo: par.slice(0, corte).trim(), clave: par.slice(corte + 1).trim() };
    }).filter(function (par) { return par && par.atributo && par.clave; });
  }

  /* ---- Guardar el español original (una sola vez por elemento) ---- */

  function recordarTexto(elemento) {
    if (!textosOriginales.has(elemento)) {
      textosOriginales.set(elemento, nodosDeTexto(elemento).map(function (nodo) { return nodo.nodeValue; }));
    }
    return textosOriginales.get(elemento);
  }

  function recordarAtributo(elemento, atributo) {
    var originales = atributosOriginales.get(elemento);
    if (!originales) {
      originales = {};
      atributosOriginales.set(elemento, originales);
    }
    if (!Object.prototype.hasOwnProperty.call(originales, atributo)) {
      originales[atributo] = elemento.getAttribute(atributo);
    }
    return originales[atributo];
  }

  /* ---- Aplicar un idioma ---- */

  function traducirTexto(elemento, lang) {
    var originales = recordarTexto(elemento);
    var valor = lang === 'en' ? traduccion(elemento.getAttribute('data-i18n')) : null;
    var partes = valor == null ? [] : (Array.isArray(valor) ? valor : [valor]);

    nodosDeTexto(elemento).forEach(function (nodo, indice) {
      var original = originales[indice];
      if (original == null) { return; }
      var nuevo = partes[indice] == null ? original : conEspacios(original, partes[indice]);
      if (nodo.nodeValue !== nuevo) { nodo.nodeValue = nuevo; }
    });
  }

  function traducirAtributos(elemento, lang) {
    parsearAtributos(elemento.getAttribute('data-i18n-attr')).forEach(function (par) {
      var original = recordarAtributo(elemento, par.atributo);
      var valor = lang === 'en' ? traduccion(par.clave) : null;
      var nuevo = typeof valor === 'string' ? valor : original;

      if (nuevo == null) {
        elemento.removeAttribute(par.atributo);
      } else if (elemento.getAttribute(par.atributo) !== nuevo) {
        elemento.setAttribute(par.atributo, nuevo);
      }
    });
  }

  function cadaElemento(raiz, selector, accion) {
    if (raiz.nodeType === 1 && raiz.matches(selector)) { accion(raiz); }
    Array.prototype.forEach.call(raiz.querySelectorAll(selector), accion);
  }

  function traducir(raiz, lang) {
    cadaElemento(raiz, '[data-i18n]', function (elemento) { traducirTexto(elemento, lang); });
    cadaElemento(raiz, '[data-i18n-attr]', function (elemento) { traducirAtributos(elemento, lang); });
  }

  /* Guarda el español de todo lo traducible antes de tocar nada (aunque la página siga en ES):
     si otro script cambia luego un texto (p. ej. «Enviando…»), el original sigue a salvo. */
  function recordarTodo() {
    cadaElemento(document, '[data-i18n]', recordarTexto);
    cadaElemento(document, '[data-i18n-attr]', function (elemento) {
      parsearAtributos(elemento.getAttribute('data-i18n-attr')).forEach(function (par) {
        recordarAtributo(elemento, par.atributo);
      });
    });
  }

  /* ---- Selector de idioma ---- */

  function pintarSelectores(lang) {
    Array.prototype.forEach.call(document.querySelectorAll('.lang-switch .lang-option[data-lang]'), function (boton) {
      boton.setAttribute('aria-pressed', String(boton.getAttribute('data-lang') === lang));
    });
  }

  function aplicar(lang, guardarEleccion) {
    lang = normalizar(lang);
    var cambio = lang !== idioma;

    idioma = lang;
    html.lang = lang;
    traducir(document, lang);
    pintarSelectores(lang);
    if (guardarEleccion) { guardar(lang); }

    if (cambio) {
      document.dispatchEvent(new CustomEvent('vc:langchange', { detail: { lang: lang } }));
    }
  }

  function prefiereMenosMovimiento() {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* La foto vieja del selector, fuera; la nueva (en vivo), entera: la pastilla se ve deslizarse
     mientras el resto de la página se funde. */
  function ocultarFotoVieja() {
    var tiempo = { duration: DESLIZAMIENTO_MS, fill: 'both' };
    try {
      html.animate({ opacity: [0, 0] }, Object.assign({ pseudoElement: '::view-transition-old(' + TRANSICION + ')' }, tiempo));
      html.animate({ opacity: [1, 1] }, Object.assign({ pseudoElement: '::view-transition-new(' + TRANSICION + ')' }, tiempo));
    } catch (error) { /* sin animaciones de pseudoelementos: se ve el fundido normal */ }
  }

  function elegir(lang, grupo) {
    lang = normalizar(lang);
    if (cambiando) {
      pendiente = lang;
      return;
    }
    if (lang === idioma) { return; }

    /* Sin View Transitions (navegadores antiguos) o con menos movimiento: cambio directo. */
    if (typeof document.startViewTransition !== 'function' || prefiereMenosMovimiento()) {
      aplicar(lang, true);
      return;
    }

    cambiando = true;
    grupo.style.setProperty('view-transition-name', TRANSICION);

    var aplicado = false;
    var terminado = false;
    var reservaCambio = null;
    var reservaFin = null;

    function cambiar() {
      if (aplicado) { return; }
      aplicado = true;
      aplicar(lang, true);
    }

    function terminar() {
      if (terminado) { return; }
      terminado = true;
      clearTimeout(reservaCambio);
      clearTimeout(reservaFin);
      cambiar();
      grupo.style.removeProperty('view-transition-name');
      /* Sin restos en el marcado: el selector queda igual que en el HTML. */
      if (!grupo.getAttribute('style')) { grupo.removeAttribute('style'); }
      cambiando = false;
      var siguiente = pendiente;
      pendiente = null;
      if (siguiente && siguiente !== idioma) { aplicar(siguiente, true); }
    }

    try {
      var transicion = document.startViewTransition(cambiar);
      transicion.ready.then(ocultarFotoVieja, function () {});
      transicion.finished.then(terminar, terminar);
      /* Red de seguridad: si el navegador tarda en pintar (pestaña sin cuadros, equipo lento),
         el idioma cambia igual y el selector nunca queda bloqueado. */
      reservaCambio = setTimeout(cambiar, 400);
      reservaFin = setTimeout(terminar, 1200);
    } catch (error) {
      /* Otra transición en curso, por ejemplo: el idioma cambia igual. */
      terminar();
    }
  }

  function enlazarSelectores() {
    Array.prototype.forEach.call(document.querySelectorAll('.lang-switch'), function (grupo) {
      Array.prototype.forEach.call(grupo.querySelectorAll('.lang-option[data-lang]'), function (boton) {
        var lang = normalizar(boton.getAttribute('data-lang'));
        /* El nombre del idioma en su propio idioma (convención: no se traduce). */
        boton.setAttribute('lang', lang);
        if (!boton.hasAttribute('title')) { boton.setAttribute('title', NOMBRES[lang]); }
        boton.addEventListener('click', function () { elegir(lang, grupo); });
      });
    });
  }

  /* ---- Avisos de validación de los formularios ----
     La validación sigue siendo la nativa de HTML (required, type, pattern, minlength…); solo
     cambia el texto del globo. En inglés, al fallar un campo (evento 'invalid') se le pone el
     aviso con setCustomValidity; mientras la persona escribe se rehace (el navegador puede
     repintar el globo abierto: así nunca cambia al idioma del navegador) y se quita cuando el
     campo ya es válido, al volver a enviar y al cambiar de idioma. Solo se tocan los avisos
     que puso este motor. */

  var conAviso = new WeakSet();

  function quitarAviso(campo) {
    if (conAviso.has(campo)) {
      conAviso.delete(campo);
      campo.setCustomValidity('');
    }
  }

  function quitarAvisos(raiz) {
    Array.prototype.forEach.call(raiz.querySelectorAll('input, select, textarea'), quitarAviso);
  }

  /* Los dos valores válidos más cercanos de un número que no respeta el paso (step). */
  function pasosCercanos(campo) {
    var paso = campo.step === '' ? 1 : Number(campo.step);
    var base = campo.min === '' ? 0 : Number(campo.min);
    var valor = Number(campo.value);
    if (!(paso > 0) || isNaN(base) || isNaN(valor)) { return null; }
    var redondear = function (n) { return Number(n.toFixed(10)); };
    var abajo = redondear(base + Math.floor((valor - base) / paso) * paso);
    return { lower: abajo, upper: redondear(abajo + paso) };
  }

  /* Mismo orden que usan los navegadores: primero el dato ilegible, luego el campo vacío… */
  function avisoDe(campo) {
    var v = campo.validity;
    var tipo = String(campo.type || '').toLowerCase();

    if (v.badInput) { return tipo === 'number' ? ['common.validation.number'] : ['common.validation.invalid']; }
    if (v.valueMissing) {
      if (tipo === 'checkbox') { return ['common.validation.checkbox']; }
      if (tipo === 'radio') { return ['common.validation.radio']; }
      if (tipo === 'file') { return ['common.validation.file']; }
      if (campo.tagName === 'SELECT') { return ['common.validation.select']; }
      return ['common.validation.required'];
    }
    if (v.typeMismatch) {
      if (tipo === 'email') { return ['common.validation.email']; }
      if (tipo === 'url') { return ['common.validation.url']; }
      return ['common.validation.invalid'];
    }
    if (v.patternMismatch) { return ['common.validation.pattern']; }
    if (v.tooLong) { return ['common.validation.tooLong', { max: campo.maxLength, actual: campo.value.length }]; }
    if (v.tooShort) { return ['common.validation.tooShort', { min: campo.minLength, actual: campo.value.length }]; }
    if (v.rangeUnderflow) { return ['common.validation.min', { min: campo.min }]; }
    if (v.rangeOverflow) { return ['common.validation.max', { max: campo.max }]; }
    if (v.stepMismatch) {
      var cercanos = tipo === 'number' ? pasosCercanos(campo) : null;
      return cercanos ? ['common.validation.step', cercanos] : ['common.validation.invalid'];
    }
    return null;
  }

  /* Pone (o rehace) el aviso en inglés según el error que tenga ahora el campo. */
  function ponerAviso(campo) {
    quitarAviso(campo);
    if (idioma !== 'en' || campo.validity.valid) { return; }
    var aviso = avisoDe(campo);
    var texto = aviso && traduccion(aviso[0]);
    if (typeof texto !== 'string') { return; }

    campo.setCustomValidity(interpolar(texto, aviso[1]));
    conAviso.add(campo);
  }

  function avisar(evento) {
    var campo = evento.target;
    if (idioma !== 'en' || !campo || typeof campo.setCustomValidity !== 'function') { return; }
    /* Un aviso propio de otro script (no de este motor) se respeta tal cual. */
    if (campo.validity.customError && !conAviso.has(campo)) { return; }
    ponerAviso(campo);
  }

  function alCorregir(evento) {
    var campo = evento.target;
    if (!campo) { return; }
    /* En un grupo de radios el aviso está en todos: al elegir uno se rehace en todo el grupo. */
    if (campo.type === 'radio' && campo.name && campo.form) {
      Array.prototype.forEach.call(campo.form.querySelectorAll('input[type="radio"]'), function (radio) {
        if (radio.name === campo.name && conAviso.has(radio)) { ponerAviso(radio); }
      });
      return;
    }
    if (conAviso.has(campo)) { ponerAviso(campo); }
  }

  /* Antes de cada intento de envío (clic o Enter en el formulario, que el navegador convierte en
     clic) se borran los avisos puestos: si un script rellenó campos por código (la ventana de
     rutas al editar), un aviso viejo no puede bloquear el envío. Los que sigan mal se vuelven a
     avisar al validar. */
  function alIntentarEnviar(evento) {
    var boton = evento.target && evento.target.closest ? evento.target.closest('button, input') : null;
    if (boton && boton.form && (boton.type === 'submit' || boton.type === 'image')) { quitarAvisos(boton.form); }
  }

  /* 'invalid' no burbujea: se escucha en la fase de captura, para todos los formularios. */
  document.addEventListener('invalid', avisar, true);
  document.addEventListener('input', alCorregir, true);
  document.addEventListener('change', alCorregir, true);
  document.addEventListener('click', alIntentarEnviar, true);
  document.addEventListener('reset', function (evento) {
    if (evento.target && evento.target.querySelectorAll) { quitarAvisos(evento.target); }
  }, true);
  /* Al volver a ES quedan los avisos del navegador; al pasar a EN, el siguiente intento avisa en inglés. */
  document.addEventListener('vc:langchange', function () { quitarAvisos(document); });

  /* ---- API global ---- */

  window.vcLang = function () { return idioma; };

  window.vcT = function (clave, textoEs, params) {
    var valor = idioma === 'en' ? traduccion(clave) : null;
    return interpolar(typeof valor === 'string' ? valor : textoEs, params);
  };

  window.vcSetLang = function (lang) { aplicar(lang, true); };

  /* Vuelve a aplicar el idioma actual a un trozo de página (p. ej. tras restaurar un botón). */
  window.vcApplyI18n = function (raiz) { traducir(raiz || document, idioma); };

  /* ---- Arranque ---- */

  function mostrar() { html.classList.remove('i18n-pending'); }

  /* Con motor, el selector se muestra (lang-boot.js ya lo hizo; aquí por si faltara). */
  html.classList.add('i18n');
  recordarTodo();
  enlazarSelectores();
  aplicar(leerGuardado(), false);

  /* El contenido se muestra cuando ya corrieron también los scripts de página con defer
     (p. ej. la tabla de rutas), para no enseñar la página a medio pintar. */
  if (document.readyState === 'complete') {
    mostrar();
  } else {
    document.addEventListener('DOMContentLoaded', mostrar);
  }

  /* Otra pestaña cambió el idioma, o se vuelve atrás a una página guardada en caché. */
  window.addEventListener('storage', function (evento) {
    if (evento.key === CLAVE) { aplicar(evento.newValue, false); }
  });
  window.addEventListener('pageshow', function (evento) {
    if (evento.persisted && leerGuardado() !== idioma) { aplicar(leerGuardado(), false); }
  });
})();
