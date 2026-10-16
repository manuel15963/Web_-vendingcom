/* Aparición al desplazarse — los bloques de cada sección entran con un fundido corto (módulo ES).
 *
 * Qué se anima: los hijos directos del .container de cada section.section (títulos, rejillas de
 * tarjetas, paneles), salvo el hero. Los que ya se ven al cargar la página se quedan quietos:
 * solo entra lo que aparece al bajar, y los bloques de un mismo contenedor entran escalonados.
 *
 * Cómo: el bloque recibe .vc-revelar (invisible y un poco más abajo) y, al cruzar el borde de la
 * pantalla (IntersectionObserver), .vc-revelado (aparece). Al terminar la transición se le quitan
 * las dos clases: vuelve a sus propios estilos (el hover de las tarjetas, sus transiciones).
 * Se mueve con la propiedad translate, no con transform, para no pisar el transform del hover.
 *
 * Mejora progresiva: sin JavaScript, con file:// (los módulos no cargan), sin IntersectionObserver
 * o con «reducir movimiento» no se esconde nada; el CSS solo oculta bajo html.vc-animar, que pone
 * este módulo. Estilos: core/base.css («Aparición al desplazarse»). CSP: módulo propio.
 *
 * Uso: <script type="module" src="…/assets/js/shared/animacion.js?v=1"></script>.
 * API: initAnimacion(raiz) → { observador, bloques } o null si no anima.
 */

/** Los bloques que entran al desplazarse. */
export const BLOQUES = 'main section.section:not(.hero) > .container > *';
/** Escalonado entre bloques del mismo contenedor, y su tope (una rejilla larga no se hace eterna). */
export const PASO_MS = 90;
export const MAX_RETRASO_MS = 360;
/** Lo que dura la transición en base.css (0.6 s) + margen: si transitionend no llega, se limpia igual. */
export const LIMPIEZA_MS = 900;

/** Quita las clases de la animación: el bloque vuelve a sus estilos de siempre. */
function limpiar(bloque) {
  bloque.classList.remove('vc-revelar', 'vc-revelado');
  bloque.style.removeProperty('--vc-retraso');
}

/** El bloque aparece y, al terminar, se limpia (transitionend o, si no llega, un temporizador). */
function revelar(bloque) {
  const retraso = Number.parseInt(bloque.style.getPropertyValue('--vc-retraso'), 10) || 0;
  const fin = () => {
    clearTimeout(reloj);
    bloque.removeEventListener('transitionend', alTerminar);
    limpiar(bloque);
  };
  const alTerminar = (evento) => {
    if (evento.target === bloque) fin();
  };
  const reloj = setTimeout(fin, retraso + LIMPIEZA_MS);
  bloque.addEventListener('transitionend', alTerminar);
  bloque.classList.add('vc-revelado');
}

export function initAnimacion(raiz = document) {
  const menosMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (menosMovimiento || typeof IntersectionObserver !== 'function') {
    return null;
  }
  // Solo lo que está por debajo de la pantalla: lo visible al cargar no parpadea.
  const bloques = [...raiz.querySelectorAll(BLOQUES)].filter(
    (bloque) => bloque.getBoundingClientRect().top >= window.innerHeight,
  );
  if (!bloques.length) {
    return null;
  }
  const observador = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (entrada.isIntersecting) {
          observador.unobserve(entrada.target);
          revelar(entrada.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  const vistos = new Map();
  for (const bloque of bloques) {
    const orden = vistos.get(bloque.parentElement) ?? 0;
    vistos.set(bloque.parentElement, orden + 1);
    bloque.style.setProperty('--vc-retraso', `${Math.min(orden * PASO_MS, MAX_RETRASO_MS)}ms`);
    bloque.classList.add('vc-revelar');
    observador.observe(bloque);
  }
  document.documentElement.classList.add('vc-animar');
  return { observador, bloques };
}

// Auto-inicio: un módulo corre después de analizar el documento, con el DOM ya listo.
initAnimacion();
