/* Feature Rutas (demostración): buscador, filtro por estado y alta, edición
   y baja de rutas sobre una copia en memoria.
   Los datos se guardan en sessionStorage: sobreviven a un refresco y
   desaparecen al cerrar la pestaña, igual que el modo demostración del
   aplicativo. Nada sale del navegador.
   Idioma: los textos que pinta este archivo pasan por vcT (assets/js/core/i18n.js)
   y se repintan con el evento 'vc:langchange'. Los datos de las rutas (nombres,
   lugares, responsables) no se traducen, igual que en el aplicativo; el estado se
   guarda en español y solo se traduce la etiqueta que se ve. */
(function () {
  'use strict';

  var CLAVE = 'vendingcom_rutas_demo';

  var RUTAS_INICIALES = [
    { codigo: 'RT-001', nombre: 'Ruta Norte', origen: 'Almacén Central', destino: 'Callao', responsable: 'Adolfo Berrocal', estado: 'Activo' },
    { codigo: 'RT-002', nombre: 'Ruta Centro', origen: 'Almacén Central', destino: 'San Isidro', responsable: 'María Torres', estado: 'Activo' },
    { codigo: 'RT-003', nombre: 'Ruta Sur', origen: 'Almacén Central', destino: 'Villa El Salvador', responsable: 'Carlos Mendoza', estado: 'Pausado' }
  ];

  var stage = document.querySelector('.rutas-stage');
  if (!stage) { return; }

  var cuerpoTabla = document.getElementById('tablaRutas');
  var sinResultados = document.getElementById('sinResultados');
  var busqueda = document.getElementById('busqueda');
  var filtroEstado = document.getElementById('filtroEstado');
  var modal = document.getElementById('modal');
  var tituloModal = document.getElementById('tituloModal');
  var formulario = document.getElementById('formRuta');

  var CAMPOS = ['codigo', 'nombre', 'origen', 'destino', 'responsable', 'estado'];
  var rutas = leer();
  var editando = null;

  /* Texto en el idioma elegido; sin el motor de idioma, el español de siempre. */
  function t(clave, textoEs, params) {
    if (window.vcT) { return window.vcT(clave, textoEs, params); }
    return textoEs.replace(/\{(\w+)\}/g, function (marca, nombre) {
      return params && params[nombre] != null ? params[nombre] : marca;
    });
  }

  function etiquetaEstado(estado) {
    return t('rutas.status.' + estado, estado);
  }

  function leer() {
    try {
      var guardadas = sessionStorage.getItem(CLAVE);
      if (guardadas) { return JSON.parse(guardadas); }
    } catch (error) { /* sessionStorage no disponible: se trabaja en memoria */ }
    return RUTAS_INICIALES.slice();
  }

  function guardar() {
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(rutas));
    } catch (error) { /* sin persistencia: los cambios viven hasta recargar */ }
  }

  function celda(texto) {
    var td = document.createElement('td');
    td.textContent = texto;
    return td;
  }

  function boton(clase, texto, accion, codigo) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'accion ' + clase;
    b.textContent = texto;
    b.dataset.accion = accion;
    b.dataset.codigo = codigo;
    return b;
  }

  function mostrar(lista) {
    cuerpoTabla.textContent = '';
    sinResultados.hidden = lista.length > 0;

    lista.forEach(function (ruta) {
      var fila = document.createElement('tr');

      var tdCodigo = document.createElement('td');
      var fuerte = document.createElement('strong');
      fuerte.textContent = ruta.codigo;
      tdCodigo.appendChild(fuerte);
      fila.appendChild(tdCodigo);

      fila.appendChild(celda(ruta.nombre));
      fila.appendChild(celda(ruta.origen));
      fila.appendChild(celda(ruta.destino));
      fila.appendChild(celda(ruta.responsable));

      var tdEstado = document.createElement('td');
      var pastilla = document.createElement('span');
      pastilla.className = 'estado ' + ruta.estado.toLowerCase();
      pastilla.textContent = etiquetaEstado(ruta.estado);
      tdEstado.appendChild(pastilla);
      fila.appendChild(tdEstado);

      var tdAcciones = document.createElement('td');
      var grupo = document.createElement('div');
      grupo.className = 'acciones';
      grupo.appendChild(boton('editar', t('rutas.row.edit', 'Editar'), 'editar', ruta.codigo));
      grupo.appendChild(boton('eliminar', t('rutas.row.delete', 'Eliminar'), 'eliminar', ruta.codigo));
      tdAcciones.appendChild(grupo);
      fila.appendChild(tdAcciones);

      cuerpoTabla.appendChild(fila);
    });
  }

  function filtrar() {
    var texto = busqueda.value.trim().toLowerCase();
    var estado = filtroEstado.value;

    mostrar(rutas.filter(function (ruta) {
      var coincideTexto = !texto || CAMPOS.some(function (campo) {
        return String(ruta[campo]).toLowerCase().indexOf(texto) !== -1;
      }) || etiquetaEstado(ruta.estado).toLowerCase().indexOf(texto) !== -1;
      return coincideTexto && (!estado || ruta.estado === estado);
    }));
  }

  function pintarTitulo() {
    tituloModal.textContent = editando ? t('rutas.form.editTitle', 'Editar ruta') : t('rutas.form.addTitle', 'Añadir ruta');
  }

  /* Mientras la ventana está abierta, el resto de la página queda inerte (atributo inert): ni el
     Tab ni el lector de pantalla salen de ella. Al cerrarla todo vuelve como estaba y el foco
     regresa al botón que la abrió; si la tabla se repintó, al «Editar» de la ruta guardada o, si
     ya no se ve, a «Añadir ruta». */
  var botonNueva = document.getElementById('nuevaRuta');
  var origen = botonNueva;
  var inertes = [];

  function aislar() {
    for (var nodo = modal; nodo !== document.body; nodo = nodo.parentElement) {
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

  function abrirModal(codigo) {
    editando = codigo || null;
    pintarTitulo();

    if (editando) {
      var ruta = rutas.find(function (r) { return r.codigo === editando; });
      if (!ruta) { return; }
      CAMPOS.forEach(function (campo) { document.getElementById(campo).value = ruta[campo]; });
    } else {
      formulario.reset();
    }

    origen = document.activeElement;
    modal.classList.add('abierto');
    aislar();
    document.getElementById(editando ? 'nombre' : 'codigo').focus();
  }

  function cerrarModal(codigoGuardado) {
    modal.classList.remove('abierto');
    editando = null;
    liberar();
    var destino = origen.isConnected
      ? origen
      : (codigoGuardado && cuerpoTabla.querySelector('[data-accion="editar"][data-codigo="' + codigoGuardado + '"]')) || botonNueva;
    destino.focus();
  }

  function eliminar(codigo) {
    var ruta = rutas.find(function (r) { return r.codigo === codigo; });
    if (!ruta) { return; }

    var confirmado = window.confirm(t(
      'rutas.confirm.delete',
      '¿Deseas eliminar la ruta "{nombre}" ({codigo})?\n\n' +
      'Es solo la demostración: la ruta vuelve al cerrar la pestaña.',
      { nombre: ruta.nombre, codigo: ruta.codigo }
    ));
    if (!confirmado) { return; }

    rutas = rutas.filter(function (r) { return r.codigo !== codigo; });
    guardar();
    filtrar();
  }

  // Eventos
  busqueda.addEventListener('input', filtrar);
  filtroEstado.addEventListener('change', filtrar);

  botonNueva.addEventListener('click', function () { abrirModal(null); });

  Array.prototype.forEach.call(stage.querySelectorAll('[data-cerrar]'), function (elemento) {
    elemento.addEventListener('click', function () { cerrarModal(); });
  });

  cuerpoTabla.addEventListener('click', function (evento) {
    var boton = evento.target.closest('[data-accion]');
    if (!boton) { return; }
    if (boton.dataset.accion === 'editar') { abrirModal(boton.dataset.codigo); }
    if (boton.dataset.accion === 'eliminar') { eliminar(boton.dataset.codigo); }
  });

  modal.addEventListener('click', function (evento) {
    if (evento.target === modal) { cerrarModal(); }
  });

  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && modal.classList.contains('abierto')) { cerrarModal(); }
  });

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    var ruta = {};
    CAMPOS.forEach(function (campo) { ruta[campo] = document.getElementById(campo).value.trim(); });

    /* El código no puede repetirse ni al añadir ni al editar (al editar, sí puede quedarse con el
       suyo): dos rutas con el mismo código se editaban y se borraban juntas. */
    if (rutas.some(function (r) { return r.codigo === ruta.codigo && r.codigo !== editando; })) {
      window.alert(t('rutas.alert.duplicate', 'Ese código de ruta ya existe.'));
      return;
    }

    if (editando) {
      var indice = rutas.findIndex(function (r) { return r.codigo === editando; });
      if (indice === -1) { return; }
      rutas[indice] = ruta;
    } else {
      rutas.push(ruta);
    }

    guardar();
    filtrar();
    cerrarModal(ruta.codigo);
  });

  /* Cambio de idioma: se repintan la tabla y, si está abierta, el título de la ventana. */
  document.addEventListener('vc:langchange', function () {
    filtrar();
    if (modal.classList.contains('abierto')) { pintarTitulo(); }
  });

  filtrar();
})();
