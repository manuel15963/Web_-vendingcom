/* Feature Clientes (demostración): el directorio de clientes del aplicativo, con sus
   indicadores, el buscador (Ctrl/⌘ + K), el filtro por estado, el orden por nombre y la ficha
   de cada cliente. Diseño de Ronald Puma (APF2), integrado al sitio con su tema, su idioma y
   sus pruebas.
   Solo lectura: los clientes son de ejemplo y viven en memoria; nada sale del navegador.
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
    institucion: ['clientes.type.institution', 'Institución']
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
  var enFicha = null;
  var temporizador = null;

  /* Texto en el idioma elegido; sin el motor de idioma, el español de siempre. Aquí cada marca
     {nombre} llega siempre con su dato (son datos de ejemplo fijos, sin campos vacíos). */
  function t(clave, textoEs, params) {
    if (window.vcT) { return window.vcT(clave, textoEs, params); }
    return textoEs.replace(/\{(\w+)\}/g, function (marca, nombre) { return params[nombre]; });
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

  /* ---------- Ficha del cliente ---------- */
  function pintarFicha() {
    var avatar = $('clFichaAvatar');
    avatar.className = 'cl-avatar cl-avatar--grande cl-tono-' + enFicha.tono;
    avatar.textContent = iniciales(enFicha.nombre);
    $('clFichaNombre').textContent = enFicha.nombre;
    $('clFichaTipo').textContent = tipo(enFicha);
    $('clFichaCorreo').textContent = enFicha.correo;
    pintarEstado($('clFichaEstado'), enFicha);
  }

  /* Mientras la ficha está abierta, el resto de la página queda inerte (atributo inert): ni el Tab
     ni el lector de pantalla salen de ella. Al cerrarla todo vuelve como estaba. */
  var inertes = [];

  function aislar() {
    for (var nodo = velo; nodo !== document.body; nodo = nodo.parentElement) {
      Array.prototype.forEach.call(nodo.parentElement.children, function (hermano) {
        if (hermano !== nodo && !hermano.hasAttribute('inert')) {
          hermano.setAttribute('inert', '');
          inertes.push(hermano);
        }
      });
    }
  }

  function liberar() {
    inertes.forEach(function (elemento) { elemento.removeAttribute('inert'); });
    inertes = [];
  }

  function abrirFicha(cliente) {
    enFicha = cliente;
    pintarFicha();
    velo.hidden = false;
    aislar();
    velo.querySelector('.cl-ficha-cerrar').focus();
  }

  /* Al cerrar, el foco vuelve al botón «Ver ficha» de ese cliente (si sigue en la lista). */
  function cerrarFicha() {
    if (!enFicha) { return; }
    var origen = filas.querySelector('[data-accion="ver"][data-id="' + enFicha.id + '"]');
    enFicha = null;
    velo.hidden = true;
    liberar();
    if (origen) { origen.focus(); }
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
      abrirFicha(cliente);
    } else {
      avisar(t('clientes.list.editToast',
        'Editar a {nombre} es solo demostrativo: para registrar un cliente usa «Nuevo cliente».',
        { nombre: cliente.nombre }));
    }
  });

  velo.addEventListener('click', function (evento) {
    if (evento.target === velo || evento.target.closest('[data-cerrar-ficha]')) { cerrarFicha(); }
  });

  /* Escape cierra la ficha; Ctrl + K (⌘ + K en Mac) lleva al buscador si la ficha no está abierta. */
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape') {
      cerrarFicha();
    } else if ((evento.ctrlKey || evento.metaKey) && /^k$/i.test(evento.key) && !enFicha) {
      evento.preventDefault();
      busqueda.focus();
      busqueda.select();
    }
  });

  /* Cambio de idioma: se repintan la lista y, si está abierta, la ficha. */
  document.addEventListener('vc:langchange', function () {
    pintar();
    if (enFicha) { pintarFicha(); }
  });

  $('clAtajo').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
  pintar();
})();
