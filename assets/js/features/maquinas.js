/* Feature Máquinas (demostración): el listado del módulo de máquinas del aplicativo, con
   buscador, filtro por estado, paginación, la ficha de cada máquina y el aviso al volver de
   crear o editar una (pages/demo/nueva-maquina.html?editar=VEND-…).
   Los datos (el ejemplo + lo registrado en esta pestaña) vienen de maquinas-datos.js. Sin
   JavaScript queda la maqueta estática del HTML.
   Sin innerHTML: cada tarjeta se arma con nodos y textContent, así un dato escrito en el
   formulario nunca se interpreta como HTML.
   Idioma: los textos que pinta este archivo pasan por vcT (assets/js/core/i18n.js) y se
   repintan con el evento 'vc:langchange'. Modelos, marcas, clientes y ubicaciones no se
   traducen, igual que en el aplicativo; el estado y el tipo se guardan en español y solo se
   traduce la etiqueta. */
(function () {
  'use strict';

  /* Como el aplicativo (machines-list: size = 10). */
  var POR_PAGINA = 10;
  /* estado guardado → [clase de la pastilla, clave, texto en español] */
  var ESTADOS = {
    activa: ['active', 'maquinas.status.active', 'Activa'],
    inactiva: ['', 'maquinas.status.inactive', 'Inactiva'],
    mantenimiento: ['maintenance', 'maquinas.status.maintenance', 'En mantenimiento'],
    'fuera-servicio': ['out', 'maquinas.status.outOfService', 'Fuera de servicio']
  };
  /* Los tipos del formulario «Nueva máquina» (su <select>), que se guardan tal cual. */
  var TIPOS = {
    'Snacks': ['maquinas.type.snacks', 'Snacks'],
    'Bebidas frías': ['maquinas.type.coldDrinks', 'Bebidas frías'],
    'Café': ['maquinas.type.coffee', 'Café'],
    'Combinada': ['maquinas.type.combo', 'Combinada']
  };
  /* alerta de maquinas-datos.js → [clase, clave, texto en español, símbolo] (los del aplicativo) */
  var ALERTAS = {
    vencido: ['overdue', 'maquinas.card.maintOverdue', 'Mantenimiento vencido', '!'],
    proximo: ['soon', 'maquinas.card.maintSoon', 'Mantenimiento próximo', '◷']
  };

  var datos = window.vcMaquinasDemo;
  var tarjetas = document.querySelector('.vc-machine-cards');
  if (!tarjetas || !datos) { return; }

  function $(id) { return document.getElementById(id); }

  var buscador = $('buscar');
  var aviso = $('avisoMaquinas');
  var sinMaquinas = $('sinMaquinas');
  var anterior = $('paginaAnterior');
  var siguiente = $('paginaSiguiente');
  var textoPagina = $('paginaTexto');
  var fichaTitulo = $('fichaTitulo');
  var fichaDatos = $('fichaDatos');

  var maquinas = datos.leer();
  var estado = '';
  var pagina = 1;
  var enFicha = maquinas[0];
  var destacada = null;
  var avisoActual = null;

  /* El texto de la paginación lo lleva ahora este archivo: que i18n.js no le ponga el de la
     maqueta estática al cambiar de idioma. */
  textoPagina.removeAttribute('data-i18n');

  /* Texto en el idioma elegido; sin el motor de idioma, el español de siempre. Aquí cada marca
     {nombre} llega siempre con su dato. */
  function t(clave, textoEs, params) {
    if (window.vcT) { return window.vcT(clave, textoEs, params); }
    return textoEs.replace(/\{(\w+)\}/g, function (marca, nombre) { return params[nombre]; });
  }

  function idioma() {
    return document.documentElement.lang || 'es';
  }

  /* Para buscar: minúsculas y sin tildes. */
  function plano(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  function nombre(maquina) {
    return maquina.modelo || t('maquinas.card.noModel', 'Sin modelo');
  }

  function iniciales(maquina) {
    return (maquina.modelo || 'Máquina').split(/\s+/).slice(0, 2)
      .map(function (palabra) { return palabra.charAt(0); }).join('').toUpperCase();
  }

  function tipo(maquina) {
    var par = TIPOS[maquina.tipo];
    return par ? t(par[0], par[1]) : '';
  }

  function relleno(maquina) {
    var n = maquina.llenado;
    if (maquina.agotadas === 0) { return t('maquinas.card.fill', '{n}% llena', { n: n }); }
    if (maquina.agotadas === 1) { return t('maquinas.card.fillSoldOutOne', '{n}% llena · 1 agotada', { n: n }); }
    return t('maquinas.card.fillSoldOut', '{n}% llena · {agotadas} agotadas', { n: n, agotadas: maquina.agotadas });
  }

  /* Los umbrales de .fill-badge del aplicativo: low < 40 %, mid 40–69 %, high ≥ 70 %. */
  function nivel(llenado) {
    if (llenado >= 70) { return 'high'; }
    return llenado >= 40 ? 'mid' : 'low';
  }

  function fechaLarga(fecha) {
    return new Intl.DateTimeFormat(idioma() === 'en' ? 'en-US' : 'es-PE', { day: 'numeric', month: 'long', year: 'numeric' }).format(fecha);
  }

  function nodo(etiqueta, clase, texto) {
    var elemento = document.createElement(etiqueta);
    elemento.className = clase;
    if (texto != null) { elemento.textContent = texto; }
    return elemento;
  }

  function tarjeta(maquina) {
    var articulo = nodo('article', 'vc-machine-card' + (maquina.codigo === destacada ? ' is-highlighted' : ''));
    articulo.appendChild(nodo('span', 'vc-avatar', iniciales(maquina)));

    var info = nodo('div', 'vc-machine-info');
    info.appendChild(nodo('strong', '', nombre(maquina)));
    var linea = nodo('div', '');
    var etiquetaTipo = tipo(maquina);
    linea.appendChild(nodo('small', '', etiquetaTipo ? maquina.codigo + ' · ' + etiquetaTipo : maquina.codigo));
    var est = ESTADOS[maquina.estado];
    linea.appendChild(nodo('span', ('vc-status ' + est[0]).trim(), t(est[1], est[2])));
    linea.appendChild(nodo('span', 'vc-fill ' + nivel(maquina.llenado), relleno(maquina)));
    var alerta = ALERTAS[datos.alerta(maquina)];
    if (alerta) {
      var punto = nodo('span', 'vc-maint-alert ' + alerta[0], alerta[3]);
      punto.setAttribute('role', 'img');
      punto.title = t(alerta[1], alerta[2]);
      punto.setAttribute('aria-label', punto.title);
      linea.appendChild(punto);
    }
    info.appendChild(linea);
    articulo.appendChild(info);

    var acciones = nodo('div', 'vc-row-actions');
    var ver = nodo('a', 'vc-icon-button view');
    ver.href = '#ficha-maquina';
    ver.dataset.codigo = maquina.codigo;
    ver.setAttribute('aria-label', t('maquinas.card.view', 'Ver ficha de {nombre}', { nombre: nombre(maquina) }));
    var ojo = nodo('span', 'vc-eye-icon');
    ojo.setAttribute('aria-hidden', 'true');
    ver.appendChild(ojo);
    acciones.appendChild(ver);
    var editar = nodo('a', 'vc-icon-button edit', '✎');
    editar.href = 'nueva-maquina.html?editar=' + encodeURIComponent(maquina.codigo);
    editar.setAttribute('aria-label', t('maquinas.card.edit', 'Editar {nombre}', { nombre: nombre(maquina) }));
    acciones.appendChild(editar);
    articulo.appendChild(acciones);

    return articulo;
  }

  /* Filtro por estado + búsqueda por código, serie o modelo (lo que dice el buscador). */
  function visibles() {
    var texto = plano(buscador.value.trim());
    return maquinas.filter(function (maquina) {
      if (estado && maquina.estado !== estado) { return false; }
      return [maquina.codigo, maquina.serie, maquina.modelo].some(function (valor) {
        return plano(valor).indexOf(texto) !== -1;
      });
    });
  }

  function pintar() {
    var lista = visibles();
    var paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));

    tarjetas.textContent = '';
    lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).forEach(function (maquina) {
      tarjetas.appendChild(tarjeta(maquina));
    });
    sinMaquinas.hidden = lista.length > 0;

    anterior.disabled = pagina === 1;
    siguiente.disabled = pagina === paginas;
    textoPagina.textContent = lista.length === 1
      ? t('maquinas.pager.statusOne', 'Página 1 de 1 · 1 máquina')
      : t('maquinas.pager.status', 'Página {pagina} de {paginas} · {total} máquinas', { pagina: pagina, paginas: paginas, total: lista.length });
  }

  function desdeElPrincipio() {
    pagina = 1;
    pintar();
  }

  /* ---------- Ficha (la sección «Vista de ficha» bajo el listado) ---------- */
  function fechaDe(texto) {
    return texto ? fechaLarga(datos.fecha(texto)) : '';
  }

  function intervalo(maquina) {
    if (!maquina.intervalo) { return t('maquinas.detail.noInterval', 'Sin programar'); }
    var proximo = datos.proximoMantenimiento(maquina);
    return proximo
      ? t('maquinas.detail.every', 'Cada {dias} días · próximo {fecha}', { dias: maquina.intervalo, fecha: fechaLarga(proximo) })
      : t('maquinas.detail.everyNoDate', 'Cada {dias} días', { dias: maquina.intervalo });
  }

  function pintarFicha() {
    if (!enFicha) { return; }
    fichaTitulo.textContent = enFicha.codigo + ' · ' + nombre(enFicha);
    var filas = [
      ['maquinas.detail.brand', 'Marca', enFicha.marca],
      ['maquinas.detail.serial', 'Número de serie', enFicha.serie],
      ['maquinas.detail.customer', 'Cliente', enFicha.cliente],
      ['maquinas.detail.location', 'Ubicación', enFicha.ubicacion],
      ['maquinas.detail.installation', 'Instalación', fechaDe(enFicha.instalacion)],
      ['maquinas.detail.lastMaintenance', 'Último mantenimiento', fechaDe(enFicha.ultimoMantenimiento)],
      ['maquinas.detail.interval', 'Intervalo', intervalo(enFicha)]
    ];
    fichaDatos.replaceChildren.apply(fichaDatos, filas.map(function (fila) {
      var grupo = nodo('div', '');
      grupo.appendChild(nodo('dt', '', t(fila[0], fila[1])));
      grupo.appendChild(nodo('dd', '', fila[2] || '—'));
      return grupo;
    }));
  }

  function pintarAviso() {
    aviso.textContent = avisoActual ? t(avisoActual[0], avisoActual[1], { codigo: destacada }) : '';
  }

  /* De vuelta del formulario (maquinas.html?creada=VEND-… o ?editada=VEND-…): aviso, tarjeta
     resaltada, su página y su ficha. La marca se quita de la dirección para que un refresco no
     repita el aviso. */
  var parametros = new URLSearchParams(window.location.search);
  var codigoVuelta = parametros.get('creada') || parametros.get('editada');
  if (codigoVuelta) {
    window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    var vuelta = maquinas.find(function (maquina) { return maquina.codigo === codigoVuelta; });
    if (vuelta) {
      avisoActual = parametros.get('creada')
        ? ['maquinas.notice.created', 'Máquina {codigo} creada. Solo vive en esta pestaña: desaparece al cerrarla.']
        : ['maquinas.notice.edited', 'Cambios de {codigo} guardados en esta pestaña.'];
      destacada = vuelta.codigo;
      enFicha = vuelta;
      pagina = Math.floor(maquinas.indexOf(vuelta) / POR_PAGINA) + 1;
    }
  }

  // Eventos
  buscador.addEventListener('input', desdeElPrincipio);
  buscador.form.addEventListener('submit', function (evento) {
    evento.preventDefault();
    desdeElPrincipio();
  });

  Array.prototype.forEach.call(document.querySelectorAll('input[name="estado"]'), function (opcion) {
    opcion.addEventListener('change', function () {
      estado = opcion.value;
      desdeElPrincipio();
    });
  });

  anterior.addEventListener('click', function () {
    pagina -= 1;
    pintar();
  });

  siguiente.addEventListener('click', function () {
    pagina += 1;
    pintar();
  });

  /* El ojo lleva a la ficha (#ficha-maquina) y la rellena con esa máquina. */
  tarjetas.addEventListener('click', function (evento) {
    var ver = evento.target.closest('.vc-icon-button.view');
    if (!ver) { return; }
    enFicha = maquinas.find(function (maquina) { return maquina.codigo === ver.dataset.codigo; });
    pintarFicha();
  });

  document.addEventListener('vc:langchange', function () {
    pintar();
    pintarFicha();
    pintarAviso();
  });

  /* Al volver con «Atrás» el navegador puede restaurar esta página tal como quedó (caché de ida y
     vuelta) sin volver a ejecutar este archivo: se releen las máquinas por si el formulario creó o
     editó alguna, y la ficha sigue en la misma máquina (con sus datos nuevos). Como el Panel. */
  window.addEventListener('pageshow', function (evento) {
    if (!evento.persisted) { return; }
    var codigoFicha = enFicha ? enFicha.codigo : null;
    maquinas = datos.leer();
    enFicha = maquinas.find(function (maquina) { return maquina.codigo === codigoFicha; }) || maquinas[0];
    pintar();
    pintarFicha();
  });

  pintar();
  pintarFicha();
  pintarAviso();
})();
