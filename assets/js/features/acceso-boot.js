/* Página Acceso — arranque síncrono (va en el <head>, antes de pintar nada).
   Deja el marco de las tarjetas abierto y el fondo CSS de respaldo en espera hasta que el cielo
   de aurora (acceso.js, un módulo que llega después) decida: así no se ve el marco cerrarse dos
   veces ni el respaldo asomar antes del cielo. Si acceso.js no llega a correr (archivo abierto
   con file://, navegador sin módulos, un error), a los 3.2 s todo vuelve a su estado normal:
   tarjetas con su borde y el fondo CSS. Quien pide menos movimiento ve el marco ya cerrado. */
(function () {
  var root = document.documentElement;
  var reduce = false;
  try {
    reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (error) {
    reduce = false;
  }

  root.classList.add('acc-sea-wait');
  if (!reduce) {
    root.classList.add('acc-frames-open');
  }

  window.setTimeout(function () {
    // acceso.js marca data-acc-sky al tomar el control: entonces él cierra el marco.
    if (!root.hasAttribute('data-acc-sky')) {
      root.classList.remove('acc-sea-wait', 'acc-frames-open');
    }
  }, 3200);
})();
