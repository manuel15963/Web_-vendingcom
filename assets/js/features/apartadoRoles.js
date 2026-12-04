// apartadoRoles.js - APF3: interactividad del apartado de roles

// 1. Datos: descripcion de cada rol (las claves coinciden con el value de cada <option>)
const descripciones = {
  admin: "Gestiona usuarios, ve la auditoría y registra operaciones.",
  supervisor: "Ve la auditoría y registra operaciones.",
  operador: "Registra operaciones."
};

// 2. Elementos del DOM
const btnMenu = document.getElementById("btnMenu");
const menu = document.getElementById("menuRoles");
const form = document.getElementById("formRol");
const nombre = document.getElementById("nombre");
const correo = document.getElementById("correo");
const rol = document.getElementById("rol");
const descRol = document.getElementById("descRol");
const modal = document.getElementById("modalRol");
const modalResumen = document.getElementById("modalResumen");
const cerrarModal = document.getElementById("cerrarModal");

const campos = [nombre, correo, rol];

// 3. Menu responsive (hamburguesa)
function toggleMenu() {
  const abierto = menu.classList.toggle("abierto");
  btnMenu.setAttribute("aria-expanded", abierto);
}

// 4. Mensajes de error
function mostrarError(campo, mensaje) {
  const contenedor = campo.closest(".campo");
  contenedor.classList.remove("valido");
  contenedor.classList.add("invalido");
  contenedor.querySelector(".error-msg").textContent = mensaje;
}

function limpiarError(campo) {
  const contenedor = campo.closest(".campo");
  contenedor.classList.remove("invalido");
  contenedor.querySelector(".error-msg").textContent = "";
}

// 5. Validacion de un campo: devuelve true si esta bien
function validarCampo(campo) {
  const valor = campo.value.trim();
  let mensaje = "";

  if (campo.id === "nombre") {
    if (valor.length < 3) {
      mensaje = "El nombre debe tener al menos 3 caracteres.";
    }
  } else if (campo.id === "correo") {
    const patron = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!patron.test(valor)) {
      mensaje = "Ingresa un correo válido, por ejemplo nombre@correo.com.";
    }
  } else if (campo.id === "rol") {
    if (valor === "") {
      mensaje = "Selecciona un rol.";
    }
  }

  if (mensaje !== "") {
    mostrarError(campo, mensaje);
    return false;
  }

  limpiarError(campo);
  campo.closest(".campo").classList.add("valido");
  return true;
}

// 6. Evento visual: descripcion dinamica + tarjeta resaltada al cambiar el rol
function actualizarRol() {
  const valor = rol.value;
  descRol.textContent = descripciones[valor] || "";

  const tarjetas = document.querySelectorAll(".tarjeta-rol");
  tarjetas.forEach(function (tarjeta) {
    tarjeta.classList.toggle("seleccionada", valor !== "" && tarjeta.dataset.rol === valor);
  });
}

function limpiarTodo() {
  campos.forEach(function (campo) {
    limpiarError(campo);
    campo.closest(".campo").classList.remove("valido");
  });
  descRol.textContent = "";
  document.querySelectorAll(".tarjeta-rol").forEach(function (tarjeta) {
    tarjeta.classList.remove("seleccionada");
  });
}

// 7. Eventos
btnMenu.addEventListener("click", toggleMenu);

rol.addEventListener("change", actualizarRol);

campos.forEach(function (campo) {
  // Valida al salir del campo
  campo.addEventListener("blur", function () {
    validarCampo(campo);
  });
  // Si ya tenia error, se corrige en vivo mientras escribe
  campo.addEventListener("input", function () {
    if (campo.closest(".campo").classList.contains("invalido")) {
      validarCampo(campo);
    }
  });
});

form.addEventListener("submit", function (evento) {
  evento.preventDefault();

  let todoOk = true;
  campos.forEach(function (campo) {
    if (!validarCampo(campo)) {
      todoOk = false;
    }
  });

  if (!todoOk) {
    const primero = form.querySelector(".invalido input, .invalido select");
    if (primero) {
      primero.focus();
    }
    return;
  }

  modalResumen.textContent =
    "Usuario: " + nombre.value.trim() + " · Rol: " + rol.options[rol.selectedIndex].text;
  modal.showModal();
});

form.addEventListener("reset", limpiarTodo);

// 8. Modal: se cierra con el boton, con Esc (automatico) o haciendo clic fuera
cerrarModal.addEventListener("click", function () {
  modal.close();
});

modal.addEventListener("click", function (evento) {
  const caja = modal.getBoundingClientRect();
  const fuera =
    evento.clientX < caja.left ||
    evento.clientX > caja.right ||
    evento.clientY < caja.top ||
    evento.clientY > caja.bottom;
  if (fuera) {
    modal.close();
  }
});

// Al cerrar el modal, el formulario queda limpio para un nuevo registro
modal.addEventListener("close", function () {
  form.reset();
});

// Filtros: todos los roles están activos, así que "Inactivos" no muestra ninguno
const filtros = document.querySelectorAll(".botones-filtro a");
const tarjetasRol = document.querySelectorAll(".tarjeta-rol");

filtros.forEach(function (filtro, indice) {
  filtro.addEventListener("click", function (evento) {
    evento.preventDefault();
    filtros.forEach(function (f) {
      f.classList.remove("filtro-activo");
      f.classList.add("filtro-inactivo");
    });
    filtro.classList.remove("filtro-inactivo");
    filtro.classList.add("filtro-activo");
    tarjetasRol.forEach(function (tarjeta) {
      tarjeta.hidden = indice === 2; // el tercero es "Inactivos"
    });
  });
});