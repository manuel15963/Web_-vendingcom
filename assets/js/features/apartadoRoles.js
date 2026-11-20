/* APF3: menú y simulación de asignación de roles. Los datos de la demo quedan en el navegador. */
(() => {
  'use strict';

  const btnMenu = document.getElementById('btnMenu');
  const cabecera = btnMenu.closest('.roles-header');
  const menu = document.getElementById('menuRoles');
  const form = document.getElementById('formRol');
  const nombre = document.getElementById('nombre');
  const correo = document.getElementById('correo');
  const rol = document.getElementById('rol');
  const descripcion = document.getElementById('descRol');
  const modal = document.getElementById('modalRol');
  const resumen = document.getElementById('modalResumen');
  const cerrar = document.getElementById('cerrarModal');
  const tarjetas = [...document.querySelectorAll('.roles-stage .tarjeta-rol[data-rol]')];

  const detalles = {
    admin: ['roles.user.detailAdmin', 'Gestiona usuarios, ve la auditoría y registra operaciones.'],
    supervisor: ['roles.user.detailSupervisor', 'Ve la auditoría y registra operaciones.'],
    operador: ['roles.user.detailOperator', 'Registra operaciones.'],
  };

  function traducir(clave, texto) {
    return window.vcT ? window.vcT(clave, texto) : texto;
  }

  const reglas = [
    [nombre, 'roles.user.errorName', 'Escribe un nombre de al menos 3 caracteres.',
      () => nombre.value.trim().length >= 3],
    [correo, 'roles.user.errorEmail', 'Escribe un correo válido, por ejemplo nombre@correo.com.',
      () => correo.validity.valid && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.value.trim())],
    [rol, 'roles.user.errorRole', 'Selecciona un rol.', () => Object.hasOwn(detalles, rol.value)],
  ];

  function alternarMenu(abierto) {
    menu.classList.toggle('abierto', abierto);
    btnMenu.setAttribute('aria-expanded', String(abierto));
  }

  function mostrarEstado(campo, valido, mensaje = '') {
    const contenedor = campo.closest('.campo');
    contenedor.classList.toggle('invalido', valido === false);
    contenedor.classList.toggle('valido', valido === true);
    if (valido === false) {
      campo.setAttribute('aria-invalid', 'true');
    } else {
      campo.removeAttribute('aria-invalid');
    }
    document.getElementById('error-' + campo.id).textContent = mensaje;
  }

  function validar([campo, clave, mensaje, cumple]) {
    const valido = cumple();
    mostrarEstado(campo, valido, valido ? '' : traducir(clave, mensaje));
    return valido;
  }

  function actualizarRol() {
    const detalle = detalles[rol.value];
    descripcion.textContent = detalle ? traducir(...detalle) : '';
    tarjetas.forEach((tarjeta) => {
      tarjeta.classList.toggle('seleccionada', tarjeta.dataset.rol === rol.value);
    });
  }

  function limpiarFormulario() {
    reglas.forEach(([campo]) => mostrarEstado(campo, null));
    descripcion.textContent = '';
    tarjetas.forEach((tarjeta) => tarjeta.classList.remove('seleccionada'));
    resumen.textContent = '';
  }

  function pintarResumen() {
    const texto = traducir('roles.user.summary', 'Usuario: {nombre} · Rol: {rol}');
    const valores = { nombre: nombre.value.trim(), rol: rol.selectedOptions[0].textContent.trim() };
    resumen.textContent = texto.replace(/\{(nombre|rol)\}/g, (_, clave) => valores[clave]);
  }

  cabecera.classList.add('menu-interactivo');
  btnMenu.addEventListener('click', () => alternarMenu(btnMenu.getAttribute('aria-expanded') === 'false'));
  cabecera.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && btnMenu.getAttribute('aria-expanded') === 'true') {
      alternarMenu(false);
      btnMenu.focus();
    }
  });

  rol.addEventListener('change', actualizarRol);
  reglas.forEach((regla) => {
    const [campo] = regla;
    campo.addEventListener('blur', () => validar(regla));
    campo.addEventListener(campo === rol ? 'change' : 'input', () => {
      if (campo.hasAttribute('aria-invalid')) validar(regla);
    });
  });

  document.addEventListener('vc:langchange', () => {
    actualizarRol();
    reglas.forEach((regla) => {
      if (regla[0].hasAttribute('aria-invalid')) validar(regla);
    });
    if (modal.open) pintarResumen();
  });

  // Si el script no se ejecuta, el navegador conserva la validación base del HTML.
  form.noValidate = true;
  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const validos = reglas.map(validar);
    const primeroInvalido = validos.indexOf(false);
    if (primeroInvalido !== -1) {
      reglas[primeroInvalido][0].focus();
      return;
    }

    pintarResumen();
    modal.showModal();
  });
  form.addEventListener('reset', limpiarFormulario);

  cerrar.addEventListener('click', () => modal.close());
  modal.addEventListener('click', (evento) => {
    if (evento.target !== modal) return;
    const { left, right, top, bottom } = modal.getBoundingClientRect();
    if (evento.clientX < left || evento.clientX > right || evento.clientY < top || evento.clientY > bottom) {
      modal.close();
    }
  });
  modal.addEventListener('close', () => form.reset());
})();
