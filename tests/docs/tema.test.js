/* Muestrario del tema (docs/tema.js, script clásico de docs/tema.html): el deslizador de la
   subtormenta escribe --storm en la zona de tarjetas y muestra el valor en su <output>. */
import { describe, expect, it, vi } from 'vitest';
import { cargarScript } from '../apoyo/cargar.js';

const TEMA = 'docs/tema.js';

/** El bloque del muestrario como en docs/tema.html (sección «Vidrio con esquinas cortadas»). */
function muestrario({ zona = true, deslizador = true, salida = true } = {}) {
  document.body.innerHTML = `
    ${zona ? '<div class="tema-grid-3" id="tema-storm-zona"><article class="vc-glass"><h3>Tarjeta de vidrio</h3></article></div>' : ''}
    <div class="tema-storm vc-group">
      <label class="vc-label" for="tema-storm">Subtormenta (--storm): ${salida ? '<output id="tema-storm-valor" for="tema-storm">0</output>' : ''}</label>
      ${deslizador ? '<input id="tema-storm" type="range" min="0" max="1" step="0.05" value="0">' : ''}
    </div>`;
  return {
    zona: document.getElementById('tema-storm-zona'),
    deslizador: document.getElementById('tema-storm'),
    salida: document.getElementById('tema-storm-valor'),
  };
}

/** Mueve el deslizador como el usuario: cambia el valor y lanza 'input' (burbujea, como el real). */
function mover(deslizador, valor) {
  deslizador.value = valor;
  deslizador.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('docs/tema.js · subtormenta del muestrario', () => {
  it('al mover el deslizador escribe --storm en la zona de tarjetas y el valor en el <output>', async () => {
    const { zona, deslizador, salida } = muestrario();

    await cargarScript(TEMA);
    expect(zona.style.getPropertyValue('--storm')).toBe('');
    expect(salida.textContent).toBe('0');

    mover(deslizador, '0.35');
    expect(zona.style.getPropertyValue('--storm')).toBe('0.35');
    expect(salida.textContent).toBe('0.35');

    mover(deslizador, '1');
    expect(zona.style.getPropertyValue('--storm')).toBe('1');
    expect(salida.textContent).toBe('1');

    // Solo la zona de ejemplo: ni la página ni el deslizador reciben --storm.
    expect(document.documentElement.style.getPropertyValue('--storm')).toBe('');
    expect(deslizador.style.getPropertyValue('--storm')).toBe('');
  });

  it('escribe el valor ya ajustado por el navegador al rango del deslizador (0–1)', async () => {
    const { zona, deslizador, salida } = muestrario();
    await cargarScript(TEMA);

    mover(deslizador, '7');

    expect(zona.style.getPropertyValue('--storm')).toBe('1');
    expect(salida.textContent).toBe('1');
  });

  it('sin el <output> del valor, la zona sigue recibiendo --storm', async () => {
    const { zona, deslizador } = muestrario({ salida: false });
    await cargarScript(TEMA);

    mover(deslizador, '0.6');

    expect(zona.style.getPropertyValue('--storm')).toBe('0.6');
    expect(document.querySelector('label').textContent.trim()).toBe('Subtormenta (--storm):');
  });

  it('sin la zona de tarjetas no conecta el deslizador ni toca el <output>', async () => {
    const { deslizador, salida } = muestrario({ zona: false });
    const escuchar = vi.spyOn(deslizador, 'addEventListener');

    await cargarScript(TEMA);
    mover(deslizador, '0.4');

    expect(escuchar).not.toHaveBeenCalled();
    expect(salida.textContent).toBe('0');
  });

  it('en una página sin el muestrario no hace nada (ni falla)', async () => {
    document.body.innerHTML = '<main><h1>Otra página</h1></main>';
    const antes = document.body.innerHTML;

    await expect(cargarScript(TEMA)).resolves.toBeUndefined();

    expect(document.body.innerHTML).toBe(antes);
  });

  it('con la zona pero sin el deslizador, la zona se queda sin --storm', async () => {
    const { zona, salida } = muestrario({ deslizador: false });

    await cargarScript(TEMA);
    // Otro control con 'input' en la página no la mueve.
    const otro = document.createElement('input');
    otro.type = 'range';
    document.body.appendChild(otro);
    mover(otro, '50');

    expect(zona.style.getPropertyValue('--storm')).toBe('');
    expect(salida.textContent).toBe('0');
  });
});
