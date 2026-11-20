/* Feature Clientes (demostración): el directorio de clientes del aplicativo, con sus
   indicadores, el buscador (Ctrl/⌘ + K), el filtro por estado, el orden por nombre y la ficha
   de cada cliente. Diseño de Ronald Puma (APF2), integrado al sitio con su tema, su idioma y
   sus pruebas.
   APF3, Ronald Puma: altas, edición y ficha con contactos, direcciones y documentos de prueba.
   Los cambios viven en memoria y se descartan al salir de la página.
   Sin innerHTML: cada fila se arma con nodos y textContent, así un dato nunca se interpreta
   como HTML.
   Idioma: los textos que pinta este archivo pasan por vcT (assets/js/core/i18n.js) y se
   repintan con el evento 'vc:langchange'. Los nombres y los correos no se traducen, igual que
   en el aplicativo; el tipo y el estado se guardan como clave y solo se traduce la etiqueta. */
(function () {
  'use strict';

  var CLIENTES = [
    { id: 1, nombre: 'Corporación Andina S.A.C.', tipo: 'empresa', correo: 'contacto@corpandina.pe', estado: 'activo', tono: 1 },
    { id: 2, nombre: 'Universidad del Valle E.I.R.L.', tipo: 'institucion', correo: 'servicios@univalle.pe', estado: 'activo', tono: 2 },
    { id: 3, nombre: 'Clínica San Gabriel S.A.', tipo: 'empresa', correo: 'administracion@sangabriel.pe', estado: 'activo', tono: 3 },
    { id: 4, nombre: 'Lucía Fernández Rojas', tipo: 'persona', correo: 'lucia.fernandez@correo.pe', estado: 'activo', tono: 4 },
    { id: 5, nombre: 'Inversiones Pacífico S.A.C.', tipo: 'empresa', correo: 'compras@inversionespacifico.pe', estado: 'inactivo', tono: 5 }
  ];

  /* Las mismas claves y textos que el formulario «Nuevo cliente» (pages/clientes/cliente.html). */
  var TIPOS = {
    empresa: ['clientes.type.company', 'Empresa'],
    persona: ['clientes.type.person', 'Persona'],
    institucion: ['clientes.type.institution', 'Institución'],
    otro: ['clientes.type.other', 'Otro']
  };
  var ESTADOS = { activo: 'Activo', inactivo: 'Inactivo' };
  var AVISO_MS = 2700;
  var SVG = 'http://www.w3.org/2000/svg';

  var stage = document.querySelector('.clientes-listado-stage');
  if (!stage) { return; }

  function $(id) { return document.getElementById(id); }

  var filas = $('clFilas');
  var busqueda = $('clBusqueda');
  var velo = $('clVelo');
  var aviso = $('clAviso');
  var botonesFiltro = stage.querySelectorAll('[data-filtro]');

  var filtro = 'todos';
  var ascendente = true;
  var temporizador = null;

  /* Texto en el idioma elegido; sin el motor de idioma, el español de siempre. Aquí cada marca
     {nombre} llega siempre con su dato (son datos de ejemplo fijos, sin campos vacíos). */
  function t(clave, textoEs, params) {
    if (window.vcT) { return window.vcT(clave, textoEs, params); }
    return params ? textoEs.replace(/\{(\w+)\}/g, function (marca, nombre) { return params[nombre]; }) : textoEs;
  }

  function tipo(cliente) {
    return t(TIPOS[cliente.tipo][0], TIPOS[cliente.tipo][1]);
  }

  function estado(cliente) {
    return t('clientes.list.status.' + cliente.estado, ESTADOS[cliente.estado]);
  }

  /* Para buscar: minúsculas y sin tildes («clinica» encuentra «Clínica»). */
  function plano(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  function dosCifras(numero) {
    return String(numero).padStart(2, '0');
  }

  /* Dos letras del nombre, sin la forma societaria: «Clínica San Gabriel S.A.» → «CS». */
  function iniciales(nombre) {
    return nombre.replace(/\s+(S\.A\.C\.|E\.I\.R\.L\.|S\.A\.)$/, '').split(/\s+/).slice(0, 2)
      .map(function (palabra) { return palabra.charAt(0); }).join('').toUpperCase();
  }

  function nodo(etiqueta, clase, texto) {
    var elemento = document.createElement(etiqueta);
    elemento.className = clase;
    if (texto != null) { elemento.textContent = texto; }
    return elemento;
  }

  /* Un icono del sprite de la página (<symbol id="cl-i-…">). */
  function icono(nombre) {
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'cl-i');
    svg.setAttribute('aria-hidden', 'true');
    var uso = document.createElementNS(SVG, 'use');
    uso.setAttribute('href', '#cl-i-' + nombre);
    svg.appendChild(uso);
    return svg;
  }

  function pintarEstado(pastilla, cliente) {
    pastilla.className = 'cl-estado ' + cliente.estado;
    pastilla.textContent = estado(cliente);
  }

  function botonAccion(accion, cliente, etiqueta, titulo) {
    var boton = nodo('button', 'cl-accion');
    boton.type = 'button';
    boton.dataset.accion = accion;
    boton.dataset.id = String(cliente.id);
    boton.setAttribute('aria-label', etiqueta);
    boton.title = titulo;
    boton.appendChild(icono(accion));
    return boton;
  }

  function fila(cliente) {
    var elemento = nodo('li', 'cl-fila');

    var quien = nodo('div', 'cl-cliente');
    var avatar = nodo('span', 'cl-avatar cl-tono-' + cliente.tono, iniciales(cliente.nombre));
    avatar.setAttribute('aria-hidden', 'true');
    quien.appendChild(avatar);
    var datos = nodo('div', 'cl-cliente-datos');
    var nombre = nodo('strong', 'cl-nombre', cliente.nombre);
    nombre.title = cliente.nombre;
    datos.appendChild(nombre);
    datos.appendChild(nodo('span', 'cl-tipo', tipo(cliente)));
    quien.appendChild(datos);
    elemento.appendChild(quien);

    var contacto = nodo('div', 'cl-contacto');
    contacto.appendChild(nodo('span', 'cl-correo', cliente.correo));
    contacto.appendChild(nodo('small', '', t('clientes.list.emailLabel', 'Correo electrónico')));
    elemento.appendChild(contacto);

    var celdaEstado = nodo('div', 'cl-estado-celda');
    var pastilla = nodo('span', '');
    pintarEstado(pastilla, cliente);
    celdaEstado.appendChild(pastilla);
    elemento.appendChild(celdaEstado);

    var acciones = nodo('div', 'cl-acciones');
    acciones.appendChild(botonAccion('ver', cliente,
      t('clientes.list.view', 'Ver la ficha de {nombre}', { nombre: cliente.nombre }),
      t('clientes.list.viewTitle', 'Ver ficha')));
    acciones.appendChild(botonAccion('editar', cliente,
      t('clientes.list.edit', 'Editar a {nombre}', { nombre: cliente.nombre }),
      t('clientes.list.editTitle', 'Editar')));
    elemento.appendChild(acciones);

    return elemento;
  }

  /* Los clientes que se ven: filtro por estado + búsqueda en nombre, tipo y correo, ordenados
     por nombre según el idioma de la página. */
  function visibles() {
    var texto = plano(busqueda.value.trim());
    var idioma = document.documentElement.lang || 'es';
    return CLIENTES.filter(function (cliente) {
      if (filtro !== 'todos' && cliente.estado !== filtro) { return false; }
      return [cliente.nombre, tipo(cliente), cliente.correo].some(function (valor) {
        return plano(valor).indexOf(texto) !== -1;
      });
    }).sort(function (a, b) {
      var orden = a.nombre.localeCompare(b.nombre, idioma);
      return ascendente ? orden : -orden;
    });
  }

  function pintar() {
    var lista = visibles();
    var activos = CLIENTES.filter(function (cliente) { return cliente.estado === 'activo'; }).length;
    var inactivos = CLIENTES.length - activos;

    $('clTotal').textContent = dosCifras(CLIENTES.length);
    $('clTotalTitulo').textContent = dosCifras(CLIENTES.length);
    $('clActivos').textContent = dosCifras(activos);
    $('clInactivos').textContent = dosCifras(inactivos);
    $('clCuentaTodos').textContent = String(CLIENTES.length);
    $('clCuentaActivos').textContent = String(activos);
    $('clCuentaInactivos').textContent = String(inactivos);

    filas.textContent = '';
    lista.forEach(function (cliente) { filas.appendChild(fila(cliente)); });
    filas.hidden = lista.length === 0;
    $('clVacio').hidden = lista.length > 0;

    $('clResultados').textContent = t('clientes.list.results', 'Mostrando {n} de {total} clientes',
      { n: lista.length, total: CLIENTES.length });
    $('clOrdenTexto').textContent = ascendente ? t('clientes.list.sortAsc', 'Orden A-Z') : t('clientes.list.sortDesc', 'Orden Z-A');
  }

  function elegirFiltro(valor) {
    filtro = valor;
    Array.prototype.forEach.call(botonesFiltro, function (boton) {
      boton.setAttribute('aria-pressed', String(boton.dataset.filtro === valor));
    });
    pintar();
  }

  var enFicha = null;
  /* Ficha y edición en memoria. El directorio vuelve a sus datos de ejemplo al salir. */
  var camposCliente = [
    ['nombre', 'clientes.modal.businessName', 'Razón social', 'text', true],
    ['tipo', 'clientes.modal.type', 'Tipo de cliente', 'select', true, TIPOS],
    ['comercial', 'clientes.modal.tradeName', 'Nombre comercial', 'text'],
    ['correo', 'clientes.modal.email', 'Correo principal', 'email'],
    ['telefono', 'clientes.modal.phone', 'Teléfono principal', 'tel'],
    ['sitio', 'clientes.modal.website', 'Sitio web', 'url']
  ];

  var secciones = {
    contactos: {
      agregar: ['clientes.list.contact.add', 'Agregar contacto'],
      editar: ['clientes.list.contact.edit', 'Editar contacto'],
      vacio: ['clientes.list.contact.empty', 'Todavía no hay contactos.'],
      campos: [
        ['nombre', 'clientes.list.contact.name', 'Nombre completo', 'text', true],
        ['cargo', 'clientes.list.contact.role', 'Cargo / área', 'text'],
        ['correo', 'clientes.list.emailLabel', 'Correo electrónico', 'email'],
        ['telefono', 'clientes.modal.phone', 'Teléfono principal', 'tel']
      ]
    },
    direcciones: {
      agregar: ['clientes.list.address.add', 'Agregar dirección'],
      editar: ['clientes.list.address.edit', 'Editar dirección'],
      vacio: ['clientes.list.address.empty', 'Todavía no hay direcciones.'],
      campos: [
        ['nombre', 'clientes.list.address.street', 'Dirección completa', 'text', true],
        ['etiqueta', 'clientes.list.address.label', 'Tipo / etiqueta', 'text'],
        ['ciudad', 'clientes.list.address.city', 'Ciudad', 'text'],
        ['pais', 'clientes.list.address.country', 'País', 'text'],
        ['referencia', 'clientes.list.address.reference', 'Referencia', 'text']
      ]
    },
    documentos: {
      agregar: ['clientes.list.document.add', 'Agregar documento'],
      editar: ['clientes.list.document.edit', 'Editar documento'],
      vacio: ['clientes.list.document.empty', 'Todavía no hay documentos.'],
      campos: [
        ['nombre', 'clientes.list.document.type', 'Tipo de documento', 'select', true, {
          dni: ['clientes.list.document.dni', 'DNI'],
          ruc: ['clientes.list.document.ruc', 'RUC'],
          contrato: ['clientes.list.document.contract', 'Contrato'],
          ficha: ['clientes.list.document.form', 'Ficha / formulario'],
          otro: ['clientes.type.other', 'Otro']
        }],
        ['numero', 'clientes.list.document.number', 'Número', 'text'],
        ['enlace', 'clientes.list.document.link', 'Enlace', 'url'],
        ['archivo', 'clientes.list.document.file', 'Archivo de prueba (hasta 1,5 MB en memoria)', 'file']
      ]
    }
  };

  var ficha = $('clFicha');
  var editor = $('clEditor');
  var campos = $('clCampos');
  var formulario = $('clEditorForm');
  var nuevo = $('clNuevo');
  var grupos = ficha.querySelectorAll('[data-seccion]');
  var seccion = 'datos';
  var edicion = null;
  var volver = null;
  var siguienteId = CLIENTES.length + 1;
  var LIMITE_ARCHIVO = 1.5 * 1024 * 1024;

  function entradas() {
    return enFicha[seccion] || [];
  }

  function accion(texto, ejecutar, claseExtra) {
    var boton = nodo('button', 'cl-btn cl-btn-secundario' + (claseExtra || ''), texto);
    boton.type = 'button';
    boton.addEventListener('click', ejecutar);
    return boton;
  }

  function descargar(archivo) {
    var enlace = document.createElement('a');
    var url = URL.createObjectURL(archivo);
    enlace.href = url;
    enlace.download = archivo.name;
    enlace.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function pintarEntrada(entrada, config) {
    var tarjeta = nodo('article', 'cl-entrada');
    var titulo = config.campos[0];
    var nombre = titulo[5] ? t.apply(null, titulo[5][entrada.nombre]) : entrada.nombre;
    tarjeta.appendChild(nodo('strong', '', nombre));
    if (seccion === 'documentos') {
      var partes = [entrada.numero, entrada.nombreArchivo].filter(Boolean);
      tarjeta.appendChild(nodo('p', '', partes.join(' · ')));
      if (entrada.archivo) {
        tarjeta.appendChild(accion(t('clientes.list.document.download', 'Descargar archivo'), function () {
          descargar(entrada.archivo);
        }));
      }
      if (entrada.enlace) {
        var enlace = nodo('a', 'cl-enlace', t('clientes.list.document.open', 'Abrir enlace'));
        enlace.href = entrada.enlace;
        enlace.target = '_blank';
        enlace.rel = 'noopener noreferrer';
        tarjeta.appendChild(enlace);
      }
    } else {
      var valores = config.campos.slice(1).map(function (campo) { return entrada[campo[0]]; });
      tarjeta.appendChild(nodo('p', '', valores.filter(Boolean).join(' · ')));
    }
    var botones = nodo('div', 'cl-grupos');
    botones.appendChild(accion(t('clientes.list.editTitle', 'Editar'), function () {
      abrirEditor(entrada, config);
    }));
    botones.appendChild(accion(t('clientes.list.remove', 'Eliminar'), function () {
      if (!window.confirm(t('clientes.list.entry.confirm', '¿Eliminar este elemento de la demostración?'))) { return; }
      enFicha[seccion] = entradas().filter(function (item) { return item !== entrada; });
      pintarSeccion();
      $('clAgregarEntrada').focus();
      $('clAvisoFicha').textContent = t('clientes.list.removed', 'Elemento eliminado.');
    }, ' cl-eliminar'));
    tarjeta.appendChild(botones);
    return tarjeta;
  }

  function pintarSeccion() {
    grupos.forEach(function (boton) {
      boton.setAttribute('aria-pressed', String(boton.dataset.seccion === seccion));
    });
    $('clDatos').hidden = seccion !== 'datos';
    $('clEntradas').hidden = seccion === 'datos';
    if (seccion === 'datos') { return; }

    var config = secciones[seccion];
    var lista = $('clEntradasLista');
    $('clAgregarEntrada').textContent = t.apply(null, config.agregar);
    lista.replaceChildren();
    if (entradas().length === 0) {
      lista.appendChild(nodo('p', 'cl-ficha-nota', t.apply(null, config.vacio)));
    }
    entradas().forEach(function (entrada) { lista.appendChild(pintarEntrada(entrada, config)); });
  }

  function pintarFicha() {
    var avatar = $('clFichaAvatar');
    avatar.className = 'cl-avatar cl-avatar--grande cl-tono-' + enFicha.tono;
    avatar.textContent = iniciales(enFicha.nombre);
    $('clFichaNombre').textContent = enFicha.nombre;
    $('clFichaTipo').textContent = tipo(enFicha);
    $('clFichaCorreo').textContent = enFicha.correo || '—';
    $('clFichaComercial').textContent = enFicha.comercial || '—';
    $('clFichaTelefono').textContent = enFicha.telefono || '—';
    $('clFichaSitio').textContent = enFicha.sitio || '—';
    pintarEstado($('clFichaEstado'), enFicha);
    pintarSeccion();
  }

  /* Mientras está abierto el diálogo, el resto de la página queda inerte. */
  var inertes = [];

  function aislar() {
    for (var elemento = velo; elemento !== document.body; elemento = elemento.parentElement) {
      Array.prototype.forEach.call(elemento.parentElement.children, function (hermano) {
        if (hermano !== elemento && !hermano.hasAttribute('inert')) {
          hermano.setAttribute('inert', '');
          inertes.push(hermano);
        }
      });
    }
  }

  function mostrarVelo() {
    if (velo.hidden) {
      velo.hidden = false;
      aislar();
    }
  }

  function abrirFicha(cliente, boton) {
    volver = { id: cliente.id, accion: boton.dataset.accion };
    enFicha = cliente;
    seccion = 'datos';
    $('clAvisoFicha').textContent = '';
    mostrarFicha();
  }

  function mostrarFicha() {
    editor.hidden = true;
    ficha.hidden = false;
    pintarFicha();
    mostrarVelo();
    ficha.querySelector('.cl-ficha-cerrar').focus();
  }

  function cerrarVelo() {
    var origen = volver && filas.querySelector('[data-accion="' + volver.accion + '"][data-id="' + volver.id + '"]');
    enFicha = null;
    edicion = null;
    velo.hidden = true;
    campos.replaceChildren();
    inertes.forEach(function (elemento) { elemento.removeAttribute('inert'); });
    inertes = [];
    (origen || nuevo).focus();
    volver = null;
  }

  function cerrarPantalla() {
    if (edicion && enFicha) {
      var entrada = edicion.config;
      edicion = null;
      campos.replaceChildren();
      mostrarFicha();
      (entrada ? $('clAgregarEntrada') : $('clEditarFicha')).focus();
    } else {
      cerrarVelo();
    }
  }

  function crearCampo(definicion, datos) {
    var [clave, traduccion, etiqueta, tipoCampo, requerido, opciones] = definicion;
    var id = 'clCampo-' + clave;
    var grupo = nodo('div', 'cl-campo');
    var label = nodo('label', '', t(traduccion, etiqueta) + (requerido ? ' *' : ''));
    label.htmlFor = id;
    var campo = document.createElement(opciones ? 'select' : 'input');
    campo.id = id;
    campo.required = Boolean(requerido);
    if (opciones) {
      campo.appendChild(new Option(t('clientes.modal.typePlaceholder', 'Seleccione el tipo'), ''));
      Object.keys(opciones).forEach(function (valor) {
        campo.appendChild(new Option(t.apply(null, opciones[valor]), valor));
      });
    } else {
      campo.type = tipoCampo;
      if (tipoCampo !== 'file') { campo.maxLength = tipoCampo === 'url' ? 500 : 160; }
    }
    if (tipoCampo !== 'file') { campo.value = datos[clave] || ''; }
    campo.addEventListener('input', function () { campo.setCustomValidity(''); });
    grupo.append(label, campo);
    if (tipoCampo === 'file' && datos.nombreArchivo) {
      grupo.appendChild(nodo('small', '', datos.nombreArchivo));
    }
    return grupo;
  }

  function abrirEditor(registro, config) {
    var definiciones = config ? config.campos : camposCliente;
    var titulo = config ? (registro ? config.editar : config.agregar) : (registro
      ? ['clientes.list.editCustomer', 'Editar cliente']
      : ['clientes.list.add', 'Nuevo cliente']);
    edicion = { registro: registro, config: config, campos: definiciones };
    $('clEditorTitulo').textContent = t.apply(null, titulo);
    campos.replaceChildren();
    definiciones.forEach(function (definicion) { campos.appendChild(crearCampo(definicion, registro || {})); });
    ficha.hidden = true;
    editor.hidden = false;
    mostrarVelo();
    campos.querySelector('input, select').focus();
  }

  function datosFormulario(definiciones) {
    var datos = {};
    for (var [clave, , , tipoCampo, requerido] of definiciones) {
      var campo = $('clCampo-' + clave);
      if (tipoCampo === 'file') { continue; }
      var valor = campo.value.trim();
      if (requerido && !valor) {
        campo.setCustomValidity(t('clientes.list.required', 'Completa este campo.'));
      } else if (tipoCampo === 'url' && valor && !/^https?:\/\//i.test(valor)) {
        campo.setCustomValidity(t('clientes.list.webUrl', 'Escribe una dirección que empiece con https:// o http://.'));
      }
      if (!campo.reportValidity()) { return null; }
      datos[clave] = valor;
    }
    return datos;
  }

  function guardar(evento) {
    evento.preventDefault();
    var datos = datosFormulario(edicion.campos);
    if (!datos) { return; }
    var registro = edicion.registro;
    if (edicion.config) {
      guardarEntrada(registro, datos);
      return;
    }

    if (registro) {
      Object.assign(registro, datos);
      pintar();
    } else {
      var id = siguienteId++;
      CLIENTES.push(Object.assign({ id: id, estado: 'activo', tono: 1 + (id - 1) % 5 }, datos));
      busqueda.value = '';
      elegirFiltro('todos');
    }
    cerrarPantalla();
    var mensaje = t('clientes.list.saved', 'Cambios guardados en esta demostración.');
    if (enFicha) { $('clAvisoFicha').textContent = mensaje; }
    else { avisar(mensaje); }
  }

  function guardarEntrada(registro, datos) {
    var avisoArchivo = '';
    if (seccion === 'documentos') {
      var archivo = $('clCampo-archivo').files[0];
      if (archivo) {
        datos.nombreArchivo = archivo.name;
        datos.archivo = archivo.size <= LIMITE_ARCHIVO ? archivo : null;
        if (!datos.archivo) {
          avisoArchivo = t('clientes.list.document.tooLarge', 'Archivo mayor de 1,5 MB. Se conservó su nombre como referencia.');
        }
      }
    }

    if (registro) {
      Object.assign(registro, datos);
    } else {
      enFicha[seccion] = entradas().concat(datos);
    }
    cerrarPantalla();
    $('clAvisoFicha').textContent = avisoArchivo || t('clientes.list.saved', 'Cambios guardados en esta demostración.');
  }

  function borrarCliente() {
    if (!window.confirm(t('clientes.list.confirmRemove', '¿Eliminar a {nombre} de la demostración?', { nombre: enFicha.nombre }))) { return; }
    CLIENTES.splice(CLIENTES.indexOf(enFicha), 1);
    pintar();
    cerrarVelo();
    avisar(t('clientes.list.removed', 'Elemento eliminado.'));
  }

  function avisar(texto) {
    aviso.textContent = texto;
    aviso.classList.add('visible');
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { aviso.classList.remove('visible'); }, AVISO_MS);
  }

  // Eventos
  busqueda.addEventListener('input', pintar);

  Array.prototype.forEach.call(botonesFiltro, function (boton) {
    boton.addEventListener('click', function () { elegirFiltro(boton.dataset.filtro); });
  });

  $('clOrden').addEventListener('click', function () {
    ascendente = !ascendente;
    pintar();
  });

  $('clLimpiar').addEventListener('click', function () {
    busqueda.value = '';
    elegirFiltro('todos');
    busqueda.focus();
  });

  filas.addEventListener('click', function (evento) {
    var boton = evento.target.closest('[data-accion]');
    if (!boton) { return; }
    var cliente = CLIENTES.find(function (c) { return String(c.id) === boton.dataset.id; });
    if (boton.dataset.accion === 'ver') {
      abrirFicha(cliente, boton);
    } else {
      volver = { id: cliente.id, accion: boton.dataset.accion };
      abrirEditor(cliente);
    }
  });

  nuevo.addEventListener('click', function (evento) {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) { return; }
    evento.preventDefault();
    abrirEditor();
  });

  grupos.forEach(function (boton) {
    boton.addEventListener('click', function () {
      seccion = boton.dataset.seccion;
      $('clAvisoFicha').textContent = '';
      pintarSeccion();
    });
  });

  $('clEditarFicha').addEventListener('click', function () { abrirEditor(enFicha); });
  $('clEliminarFicha').addEventListener('click', borrarCliente);
  $('clAgregarEntrada').addEventListener('click', function () { abrirEditor(null, secciones[seccion]); });
  formulario.addEventListener('submit', guardar);

  velo.addEventListener('click', function (evento) {
    if (evento.target === velo || evento.target.closest('[data-cerrar-ficha]')) { cerrarPantalla(); }
  });

  /* Escape cierra la ficha; Ctrl + K (⌘ + K en Mac) lleva al buscador si la ficha no está abierta. */
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && !velo.hidden) {
      cerrarPantalla();
    } else if ((evento.ctrlKey || evento.metaKey) && /^k$/i.test(evento.key) && velo.hidden) {
      evento.preventDefault();
      busqueda.focus();
      busqueda.select();
    }
  });

  /* Cambio de idioma: se repintan la lista y, si está abierta, la ficha. */
  document.addEventListener('vc:langchange', function () {
    pintar();
    if (enFicha && !edicion) { pintarFicha(); }
  });

  $('clAtajo').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  pintar();
})();
