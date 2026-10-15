/* Muestrario del tema (docs/tema.html): el deslizador de la subtormenta escribe --storm en la
   zona de tarjetas de ejemplo, como lo hace el cielo en el hero. Solo para documentación. */
(function () {
  var range = document.getElementById('tema-storm');
  var output = document.getElementById('tema-storm-valor');
  var zone = document.getElementById('tema-storm-zona');
  if (!range || !zone) {
    return;
  }
  range.addEventListener('input', function () {
    zone.style.setProperty('--storm', range.value);
    if (output) {
      output.textContent = range.value;
    }
  });
})();
