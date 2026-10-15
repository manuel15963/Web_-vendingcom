/* Feature Nueva máquina (demostración): el formulario modal del aplicativo crea o edita de
   verdad una máquina de la demo y vuelve al listado, que la muestra resaltada.
   - Crear (nueva-maquina.html): el código lo genera el sistema (el siguiente VEND-…); la
     máquina nace activa y vacía (0 % de llenado), como en el aplicativo.
   - Editar (nueva-maquina.html?editar=VEND-000008): el formulario se abre con sus datos y al
     guardar conserva su código, estado y llenado.
   Se guarda con maquinas-datos.js (sessionStorage: solo en esta pestaña). Al terminar se va a
   la dirección del atributo data-volver del formulario con ?creada= o ?editada=. Sin
   JavaScript el formulario sigue validando en HTML y muestra su confirmación (#registro-confirmado).
   Los títulos y el botón tienen sus dos textos en el HTML (data-modo="crear" / "editar"): este
   archivo solo elige cuál se ve, y i18n.js traduce los dos. */
(function () {
  'use strict';

  /* propiedad guardada → id de su campo en el formulario */
  var CAMPOS = {
    cliente: 'cliente',
    ubicacion: 'ubicacion',
    tipo: 'tipo',
    modelo: 'modelo',
    marca: 'marca',
    serie: 'serie',
    instalacion: 'instalacion',
    ultimoMantenimiento: 'mantenimiento',
    intervalo: 'intervalo',
    notas: 'notas'
  };

  var datos = window.vcMaquinasDemo;
  var formulario = document.querySelector('.vc-machine-modal form[data-volver]');
  if (!formulario || !datos) { return; }

  function campo(id) { return document.getElementById(id); }

  var maquinas = datos.leer();
  var codigo = new URLSearchParams(window.location.search).get('editar');
  var enEdicion = maquinas.find(function (maquina) { return maquina.codigo === codigo; }) || null;

  if (enEdicion) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-modo]'), function (texto) {
      texto.hidden = texto.dataset.modo !== 'editar';
    });
    var etiquetaCodigo = campo('codigoEnEdicion');
    etiquetaCodigo.textContent = enEdicion.codigo;
    etiquetaCodigo.hidden = false;
    Object.keys(CAMPOS).forEach(function (propiedad) {
      var valor = enEdicion[propiedad];
      campo(CAMPOS[propiedad]).value = valor == null ? '' : String(valor);
    });
  }

  /* El evento submit solo llega si el formulario pasó la validación HTML (cliente y ubicación). */
  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    var valores = {};
    Object.keys(CAMPOS).forEach(function (propiedad) {
      valores[propiedad] = campo(CAMPOS[propiedad]).value.trim();
    });
    valores.intervalo = valores.intervalo ? Number(valores.intervalo) : null;

    var maquina;
    if (enEdicion) {
      maquina = Object.assign({}, enEdicion, valores);
      maquinas[maquinas.indexOf(enEdicion)] = maquina;
    } else {
      maquina = Object.assign({ codigo: datos.siguienteCodigo(maquinas), estado: 'activa', llenado: 0, agotadas: 0 }, valores);
      maquinas.push(maquina);
    }
    datos.guardar(maquinas);

    window.location.assign(formulario.dataset.volver + '?' + (enEdicion ? 'editada' : 'creada') + '=' + encodeURIComponent(maquina.codigo));
  });
})();
