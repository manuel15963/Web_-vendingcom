/* Dobles del navegador para las pruebas del cielo (assets/js/shared/site-sky.js).
 *
 * jsdom no trae IntersectionObserver, ResizeObserver, matchMedia, document.fonts ni
 * Range#getClientRects, y su requestAnimationFrame corre solo. Aquí se simulan con lo justo
 * para que cada prueba decida qué ve el navegador y cuándo: entradas de intersección, cambios de
 * tamaño, fotogramas, «menos movimiento», fuentes cargadas, pestaña oculta y cajas del texto.
 * Los stubs globales los retira vitest (unstubGlobals); lo que se pone en document o en
 * Range.prototype lo retira restaurarNavegador() en el afterEach de cada archivo.
 */
import { vi } from 'vitest';

/** Lo que había en Range.prototype.getClientRects antes del doble (null: nada; undefined: sin doble). */
let cajasDeTextoOriginal;

/** IntersectionObserver falso: guarda cada observador para entregarle entradas a mano. */
export function simularIntersectionObserver() {
  const observadores = [];
  class IntersectionObserverFalso {
    constructor(callback, opciones) {
      this.callback = callback;
      this.opciones = opciones;
      this.objetivos = [];
      this.desconectado = false;
      observadores.push(this);
    }

    observe(elemento) {
      this.objetivos.push(elemento);
    }

    disconnect() {
      this.desconectado = true;
    }

    /** Entrega un lote de entradas, como al cruzar un umbral. */
    entregar(...entradas) {
      this.callback(entradas, this);
    }
  }
  vi.stubGlobal('IntersectionObserver', IntersectionObserverFalso);
  return observadores;
}

/** Una entrada de IntersectionObserver con lo que mira observeVisible. */
export function entrada({ intersecta = true, alto = 0, proporcion = 0 } = {}) {
  return { isIntersecting: intersecta, intersectionRect: { height: alto }, intersectionRatio: proporcion };
}

/** ResizeObserver falso: cambiar() avisa como si el elemento hubiera cambiado de tamaño. */
export function simularResizeObserver() {
  const observadores = [];
  class ResizeObserverFalso {
    constructor(callback) {
      this.callback = callback;
      this.objetivos = [];
      this.desconectado = false;
      observadores.push(this);
    }

    observe(elemento) {
      this.objetivos.push(elemento);
    }

    disconnect() {
      this.desconectado = true;
    }

    cambiar() {
      this.callback([], this);
    }
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverFalso);
  return observadores;
}

/** requestAnimationFrame en cola: nada se pinta hasta que la prueba llama a fotograma(). */
export function simularFotogramas() {
  const cola = new Map();
  let siguiente = 1;
  const pedir = vi.fn((fn) => {
    const id = siguiente++;
    cola.set(id, fn);
    return id;
  });
  vi.stubGlobal('requestAnimationFrame', pedir);
  return {
    pedir,
    pendientes: () => cola.size,
    fotograma() {
      const fns = [...cola.values()];
      cola.clear();
      for (const fn of fns) {
        fn(16);
      }
    },
  };
}

/** matchMedia con la preferencia de «menos movimiento» elegida. */
export function simularMatchMedia({ menosMovimiento = false } = {}) {
  const matchMedia = vi.fn((consulta) => ({
    media: consulta,
    matches: consulta === '(prefers-reduced-motion: reduce)' && menosMovimiento,
  }));
  vi.stubGlobal('matchMedia', matchMedia);
  return matchMedia;
}

/** Pestaña oculta o visible (document.hidden). */
export function ocultarPestana(oculta) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta });
}

/** document.fonts con su promesa ready (o sin ella). */
export function simularFuentes(fonts) {
  Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
}

/**
 * Las cajas de las líneas de texto: Range#getClientRects devuelve, para el nodo de texto
 * seleccionado, las cajas apuntadas aquí con su contenido (sin cajas si no está).
 */
export function simularCajasDeTexto(cajasPorTexto) {
  if (cajasDeTextoOriginal === undefined) {
    cajasDeTextoOriginal = Object.getOwnPropertyDescriptor(Range.prototype, 'getClientRects') || null;
  }
  Object.defineProperty(Range.prototype, 'getClientRects', {
    configurable: true,
    value() {
      return cajasPorTexto.get(this.startContainer.nodeValue) || [];
    },
  });
}

/** Una caja como las del navegador (left/top/right/bottom). */
export function caja(left, top, right, bottom) {
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

/** Quita lo que los dobles pusieron en document y en Range.prototype (deja lo de jsdom). */
export function restaurarNavegador() {
  delete document.hidden;
  delete document.fonts;
  if (cajasDeTextoOriginal !== undefined) {
    delete Range.prototype.getClientRects;
    if (cajasDeTextoOriginal) {
      Object.defineProperty(Range.prototype, 'getClientRects', cajasDeTextoOriginal);
    }
    cajasDeTextoOriginal = undefined;
  }
}
