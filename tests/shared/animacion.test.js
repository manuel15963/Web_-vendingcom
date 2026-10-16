/* Aparición al desplazarse (assets/js/shared/animacion.js): solo se esconde lo que está por
   debajo de la pantalla, aparece al cruzar el borde con un escalonado por contenedor, vuelve a
   sus estilos al terminar, y no hace nada con «reducir movimiento» o sin IntersectionObserver. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarModulo } from '../apoyo/cargar.js';
import { simularMatchMedia } from './dobles-cielo.js';

const ANIMACION = 'assets/js/shared/animacion.js';

/** IntersectionObserver falso: apunta lo que observa y entrega entradas a mano. */
function simularObservador() {
  const observadores = [];
  class Falso {
    constructor(callback, opciones) {
      this.callback = callback;
      this.opciones = opciones;
      this.objetivos = new Set();
      observadores.push(this);
    }

    observe(elemento) {
      this.objetivos.add(elemento);
    }

    unobserve(elemento) {
      this.objetivos.delete(elemento);
    }

    entregar(...entradas) {
      this.callback(entradas, this);
    }
  }
  vi.stubGlobal('IntersectionObserver', Falso);
  return observadores;
}

/** Página de prueba: un hero y dos secciones; data-top es la posición del bloque al cargar. */
function pagina() {
  document.body.innerHTML = `
    <main>
      <section class="hero section"><div class="container"><h1 id="hero" data-top="2000">Hero</h1></div></section>
      <section class="section"><div class="container">
        <h2 id="arriba" data-top="300">Ya se ve</h2>
        <div id="a1" data-top="900">A1</div>
        <div id="a2" data-top="1000">A2</div>
      </div></section>
      <section class="section"><div class="container">
        ${[1, 2, 3, 4, 5, 6].map((n) => `<article id="b${n}" data-top="${1500 + n}">B${n}</article>`).join('')}
      </div></section>
    </main>`;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return { top: Number(this.dataset.top ?? 0) };
  });
}

const $ = (id) => document.getElementById(id);
const retraso = (id) => $(id).style.getPropertyValue('--vc-retraso');
const entrada = (id, intersecta = true) => ({ target: $(id), isIntersecting: intersecta });

describe('aparición al desplazarse', () => {
  let observadores;

  beforeEach(() => {
    observadores = simularObservador();
    simularMatchMedia();
    vi.stubGlobal('innerHeight', 800);
  });

  it('esconde solo los bloques que están por debajo de la pantalla, nunca el hero', async () => {
    pagina();
    await cargarModulo(ANIMACION);
    const escondidos = [...document.querySelectorAll('.vc-revelar')].map((el) => el.id);
    expect(escondidos).toEqual(['a1', 'a2', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6']);
    expect($('arriba').classList.contains('vc-revelar')).toBe(false);
    expect($('hero').classList.contains('vc-revelar')).toBe(false);
    expect(document.documentElement.classList.contains('vc-animar')).toBe(true);
    expect([...observadores[0].objetivos].map((el) => el.id)).toEqual(escondidos);
    expect(observadores[0].opciones.rootMargin).toBe('0px 0px -8% 0px');
  });

  it('escalona los bloques de cada contenedor, con tope', async () => {
    pagina();
    await cargarModulo(ANIMACION);
    expect([retraso('a1'), retraso('a2')]).toEqual(['0ms', '90ms']);
    expect(['b1', 'b2', 'b3', 'b4', 'b5', 'b6'].map(retraso)).toEqual(['0ms', '90ms', '180ms', '270ms', '360ms', '360ms']);
  });

  it('el bloque aparece al cruzar el borde y deja de observarse; lo que no cruza sigue esperando', async () => {
    pagina();
    await cargarModulo(ANIMACION);
    const [observador] = observadores;
    observador.entregar(entrada('a1'), entrada('a2', false));
    expect($('a1').classList.contains('vc-revelado')).toBe(true);
    expect($('a2').classList.contains('vc-revelado')).toBe(false);
    expect(observador.objetivos.has($('a1'))).toBe(false);
    expect(observador.objetivos.has($('a2'))).toBe(true);
  });

  it('al terminar la transición del propio bloque vuelve a sus estilos (la de un hijo no cuenta)', async () => {
    pagina();
    await cargarModulo(ANIMACION);
    observadores[0].entregar(entrada('b2'));
    const hijo = document.createElement('span');
    $('b2').append(hijo);
    hijo.dispatchEvent(new Event('transitionend', { bubbles: true }));
    expect($('b2').classList.contains('vc-revelar')).toBe(true);
    $('b2').dispatchEvent(new Event('transitionend'));
    expect($('b2').classList.contains('vc-revelar')).toBe(false);
    expect($('b2').classList.contains('vc-revelado')).toBe(false);
    expect(retraso('b2')).toBe('');
  });

  it('si transitionend no llega, se limpia igual tras su retraso y la duración', async () => {
    vi.useFakeTimers();
    pagina();
    const { LIMPIEZA_MS } = await cargarModulo(ANIMACION);
    observadores[0].entregar(entrada('a1'), entrada('a2'));
    vi.advanceTimersByTime(LIMPIEZA_MS);
    expect($('a1').classList.contains('vc-revelar')).toBe(false);
    expect($('a2').classList.contains('vc-revelar')).toBe(true);
    vi.advanceTimersByTime(90);
    expect($('a2').classList.contains('vc-revelar')).toBe(false);
  });

  it('con «reducir movimiento» no esconde nada', async () => {
    simularMatchMedia({ menosMovimiento: true });
    pagina();
    const { initAnimacion } = await cargarModulo(ANIMACION);
    expect(document.querySelectorAll('.vc-revelar')).toHaveLength(0);
    expect(document.documentElement.classList.contains('vc-animar')).toBe(false);
    expect(initAnimacion()).toBeNull();
  });

  it('sin IntersectionObserver no esconde nada', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    pagina();
    await cargarModulo(ANIMACION);
    expect(document.querySelectorAll('.vc-revelar')).toHaveLength(0);
    expect(document.documentElement.classList.contains('vc-animar')).toBe(false);
  });

  it('sin matchMedia anima igual', async () => {
    vi.stubGlobal('matchMedia', undefined);
    pagina();
    await cargarModulo(ANIMACION);
    expect(document.querySelectorAll('.vc-revelar')).toHaveLength(8);
  });

  it('si todo se ve al cargar no hace nada; también se puede iniciar sobre una parte de la página', async () => {
    const { initAnimacion } = await cargarModulo(ANIMACION);
    expect(observadores).toHaveLength(0);
    expect(document.documentElement.classList.contains('vc-animar')).toBe(false);
    pagina();
    expect(initAnimacion(document.querySelector('section.hero'))).toBeNull();
    const enMain = initAnimacion(document.body);
    expect(enMain.bloques.map((el) => el.id)).toEqual(['a1', 'a2', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6']);
  });
});
