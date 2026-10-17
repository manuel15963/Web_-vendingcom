/* ================================================================
   VENDINGCOM — Arranque del idioma (ES | EN)
   Corre SÍNCRONO en el <head>, antes de que se pinte nada: lee el
   idioma guardado, lo pone en <html lang> y, si es inglés, esconde el
   contenido hasta que i18n.js aplique la traducción (así no se ve el
   español un instante). El tope de 700 ms garantiza que la página
   nunca se quede en blanco si algo falla.
   ================================================================ */

(function () {
  'use strict';

  var html = document.documentElement;
  var lang = 'es';

  try {
    lang = localStorage.getItem('vendingcom_landing_lang') === 'en' ? 'en' : 'es';
  } catch (error) { /* almacenamiento bloqueado: se queda en español */ }

  html.lang = lang;
  /* Hay JavaScript: el selector de idioma ocupa su sitio desde la primera pintura (si apareciera
     después, la navegación saltaría). Si el motor no llega a correr, se retira al terminar la carga. */
  html.classList.add('i18n');

  if (lang === 'en') {
    html.classList.add('i18n-pending');
    setTimeout(function () {
      html.classList.remove('i18n-pending');
      /* El motor no llegó a tiempo: lo que se ve es el español, y así debe leerlo el lector de
         pantalla. Si el motor llega después, vuelve a poner el inglés. */
      if (!window.vcLang) { html.lang = 'es'; }
    }, 700);
  }

  /* Al llegar desde otra página del sitio el navegador funde las dos (View Transitions, ver
     core/base.css). Si la página nueva se mostrara mientras el inglés aún espera su traducción
     (contenido oculto), el fundido enseñaría una página vacía: entonces se salta. Normalmente la
     traducción ya está puesta cuando se muestra (comprobado en Chrome, también con i18n.js lento). */
  window.addEventListener('pagereveal', function (evento) {
    if (evento.viewTransition && html.classList.contains('i18n-pending')) {
      evento.viewTransition.skipTransition();
    }
  });

  /* i18n.js no llegó a correr (no cargó o lo bloquearon): la página es la española de siempre y el
     selector, que no haría nada, se oculta. */
  window.addEventListener('load', function () {
    if (!window.vcLang) {
      html.lang = 'es';
      html.classList.remove('i18n-pending');
      html.classList.remove('i18n');
    }
  });
})();
