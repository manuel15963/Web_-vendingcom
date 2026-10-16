/* Feature Panel (demostración): los indicadores del panel cuentan lo mismo que los módulos de
   la demo. Es la regla del aplicativo (core/demo/demo-data.ts): «el tablero se calcula de lo que
   haya cargado en ese momento, no es una lista fija».
   - Máquinas activas: las de maquinas-datos.js en estado «activa». Suben al crear una en
     «Nueva máquina» y bajan al editarla a otro estado.
   - Rutas activas: las rutas en estado «Activo» de la demo de Rutas. Se lee lo que rutas.js
     guardó en la pestaña o, si aún no guardó nada, se usan sus tres de ejemplo (dos activas).
     Solo se lee: el módulo de Rutas es del equipo y no se toca.
   - Clientes activos y recaudación de hoy: fijos en el HTML. El directorio de Clientes no guarda
     nada fuera de su página, y la demo no tiene recaudaciones (por eso «Rendimiento del mes» dice
     «Sin ventas este mes» y la recaudación es S/ 0.00).
   Sin JavaScript se ven los valores del HTML, que son los del ejemplo. Al volver con «Atrás»
   (página restaurada de la caché del navegador) se cuenta de nuevo. */
(function () {
  'use strict';

  var CLAVE_RUTAS = 'vendingcom_rutas_demo';
  var RUTAS_ACTIVAS_EJEMPLO = 2;

  var maquinas = document.getElementById('kpiMaquinas');
  var rutas = document.getElementById('kpiRutas');
  if (!maquinas || !rutas) { return; }

  function rutasActivas() {
    try {
      var guardadas = sessionStorage.getItem(CLAVE_RUTAS);
      if (guardadas) {
        return JSON.parse(guardadas).filter(function (ruta) { return ruta.estado === 'Activo'; }).length;
      }
    } catch (error) { /* sin sessionStorage o con datos dañados: las de ejemplo */ }
    return RUTAS_ACTIVAS_EJEMPLO;
  }

  function contar() {
    if (window.vcMaquinasDemo) {
      maquinas.textContent = String(window.vcMaquinasDemo.leer().filter(function (maquina) {
        return maquina.estado === 'activa';
      }).length);
    }
    rutas.textContent = String(rutasActivas());
  }

  window.addEventListener('pageshow', function (evento) {
    if (evento.persisted) { contar(); }
  });

  contar();
})();
