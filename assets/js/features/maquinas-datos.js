/* Datos de la demo de Máquinas, compartidos por el listado (maquinas.js) y el formulario
   (nueva-maquina.js): las máquinas de ejemplo, su copia en la pestaña y el cálculo del próximo
   mantenimiento.
   Las máquinas se guardan en sessionStorage, como la demo de Rutas: sobreviven a un refresco y
   desaparecen al cerrar la pestaña, igual que el modo demostración del aplicativo. Nada sale
   del navegador.
   Las fechas del ejemplo son relativas a hoy (hace N días): así siempre hay mantenimientos al
   día, próximos y vencidos, sea cual sea el día en que se abra la demo.
   Expone window.vcMaquinasDemo; se carga antes que maquinas.js y nueva-maquina.js. */
(function () {
  'use strict';

  var CLAVE = 'vendingcom_maquinas_demo';
  var DIA_MS = 86400000;
  /* Un mantenimiento es «próximo» si toca en los siete días siguientes. */
  var DIAS_AVISO = 7;

  /* [código, modelo, marca, tipo, serie, cliente, ubicación, estado, % de llenado, agotadas,
      instalación (hace N días), último mantenimiento (hace N días), intervalo en días] */
  var EJEMPLO = [
    ['VEND-000001', 'Snack Master 3000', 'Vendo', 'Snacks', 'SM3K-2025-0147', 'Grupo Corporativo Andino', 'Torre Central · Piso 1', 'activa', 82, 0, 273, 5, 30],
    ['VEND-000008', 'Combo Vend Pro', 'Crane', 'Combinada', 'CVP-88-2210', 'Clínica San Gabriel', 'Clínica Norte · Sala principal', 'mantenimiento', 31, 2, 400, 40, 30],
    ['VEND-000014', 'Fresh Select 24', 'Azkoyen', 'Bebidas frías', 'FS24-0932', 'Instituto Tecnológico Sur', 'Instituto Sur · Pabellón B', 'activa', 68, 0, 200, 25, 30],
    ['VEND-000021', 'Maxi Coffee Touch', 'Necta', 'Café', 'MCT-5521', 'Grupo Corporativo Andino', 'Torre Central · Piso 1', 'fuera-servicio', 14, 4, 500, 90, null],
    ['VEND-000027', 'Snack Mini 12', 'Vendo', 'Snacks', 'SMN-1207', 'Clínica San Gabriel', 'Clínica Norte · Sala principal', 'inactiva', 45, 0, 120, 15, 60],
    ['VEND-000033', 'Cold Drink Plus', 'Royal Vendors', 'Bebidas frías', 'CDP-7781', 'Instituto Tecnológico Sur', 'Instituto Sur · Pabellón B', 'activa', 91, 0, 60, 2, 15],
    ['VEND-000036', 'Combo Vend Pro', 'Crane', 'Combinada', 'CVP-88-3105', 'Grupo Corporativo Andino', 'Torre Central · Piso 1', 'activa', 74, 0, 150, 12, 30],
    ['VEND-000040', 'Fresh Select 24', 'Azkoyen', 'Bebidas frías', 'FS24-1150', 'Clínica San Gabriel', 'Clínica Norte · Sala principal', 'activa', 57, 1, 90, 20, 21],
    ['VEND-000042', 'Maxi Coffee Touch', 'Necta', 'Café', 'MCT-6610', 'Instituto Tecnológico Sur', 'Instituto Sur · Pabellón B', 'activa', 88, 0, 45, 45, 30],
    ['VEND-000047', 'Snack Mini 12', 'Vendo', 'Snacks', 'SMN-1388', 'Instituto Tecnológico Sur', 'Instituto Sur · Pabellón B', 'mantenimiento', 22, 3, 330, 1, 60],
    ['VEND-000051', 'Cold Drink Plus', 'Royal Vendors', 'Bebidas frías', 'CDP-8034', 'Grupo Corporativo Andino', 'Torre Central · Piso 1', 'activa', 63, 0, 30, 30, 30],
    ['VEND-000055', 'Snack Master 3000', 'Vendo', 'Snacks', 'SM3K-2026-0021', 'Clínica San Gabriel', 'Clínica Norte · Sala principal', 'fuera-servicio', 0, 12, 20, 20, null]
  ];

  function dosCifras(numero) {
    return String(numero).padStart(2, '0');
  }

  /* Fecha local → 'AAAA-MM-DD' (el formato de <input type="date">). */
  function iso(fecha) {
    return fecha.getFullYear() + '-' + dosCifras(fecha.getMonth() + 1) + '-' + dosCifras(fecha.getDate());
  }

  /* 'AAAA-MM-DD' → fecha local a medianoche. */
  function fecha(texto) {
    var partes = texto.split('-').map(Number);
    return new Date(partes[0], partes[1] - 1, partes[2]);
  }

  function hoy() {
    var ahora = new Date();
    return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  }

  function sumarDias(base, dias) {
    return new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias);
  }

  function ejemplo() {
    var dia = hoy();
    return EJEMPLO.map(function (m) {
      return {
        codigo: m[0], modelo: m[1], marca: m[2], tipo: m[3], serie: m[4], cliente: m[5], ubicacion: m[6],
        estado: m[7], llenado: m[8], agotadas: m[9],
        instalacion: iso(sumarDias(dia, -m[10])), ultimoMantenimiento: iso(sumarDias(dia, -m[11])), intervalo: m[12],
        notas: ''
      };
    });
  }

  function leer() {
    try {
      var guardadas = sessionStorage.getItem(CLAVE);
      if (guardadas) { return JSON.parse(guardadas); }
    } catch (error) { /* sessionStorage no disponible o datos dañados: se parte del ejemplo */ }
    return ejemplo();
  }

  function guardar(maquinas) {
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(maquinas));
    } catch (error) { /* sin persistencia: los cambios no llegan a la otra página */ }
  }

  /* El código lo genera el sistema: el siguiente al mayor que exista (VEND-000056…). */
  function siguienteCodigo(maquinas) {
    var mayor = maquinas.reduce(function (maximo, maquina) {
      return Math.max(maximo, Number(maquina.codigo.slice(5)));
    }, 0);
    return 'VEND-' + String(mayor + 1).padStart(6, '0');
  }

  /* Como en el aplicativo: el último mantenimiento (o, si no hay, la instalación) más el
     intervalo. Sin intervalo o sin fecha de partida, no hay próximo mantenimiento. */
  function proximoMantenimiento(maquina) {
    var desde = maquina.ultimoMantenimiento || maquina.instalacion;
    if (!maquina.intervalo || !desde) { return null; }
    return sumarDias(fecha(desde), maquina.intervalo);
  }

  /* 'vencido', 'proximo' (en los próximos siete días) o null. */
  function alerta(maquina) {
    var proximo = proximoMantenimiento(maquina);
    if (!proximo) { return null; }
    var dias = Math.round((proximo - hoy()) / DIA_MS);
    if (dias < 0) { return 'vencido'; }
    return dias <= DIAS_AVISO ? 'proximo' : null;
  }

  window.vcMaquinasDemo = {
    leer: leer,
    guardar: guardar,
    siguienteCodigo: siguienteCodigo,
    proximoMantenimiento: proximoMantenimiento,
    alerta: alerta,
    fecha: fecha
  };
})();
