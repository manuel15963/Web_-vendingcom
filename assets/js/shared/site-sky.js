/* Cielo del hero — el cielo del login del aplicativo en cualquier página (módulo ES).
 *
 * Monta el motor de aurora-sky.js (LoginSky, el mismo del login real) en un contenedor
 * [data-sky] (el hero de la página) y lo conecta con el tema «Noche del Pacífico»:
 *  - canvas aria-hidden detrás del contenido del hero (.site-sky > canvas);
 *  - zonas de calma (setZones): el cielo se serena detrás del texto principal ([data-sky-text])
 *    y la luna y la Cruz del Sur nunca quedan detrás de una tarjeta ([data-sky-card]) ni de un
 *    panel ([data-sky-panel]);
 *  - cuando la luz del nacimiento llega (onIntroReachCard) los corchetes .vc-corners del hero se
 *    cierran (.is-closed) y la luz recorre el borde de su .vc-glass (.is-closing + un .vc-frame
 *    temporal con los cometas, animados solo con transform/opacity);
 *  - la subtormenta (onStorm) se escribe como --storm en el hero (bordes, corchetes y botones);
 *  - fuera de la vista (IntersectionObserver) o con la pestaña oculta, el cielo se detiene.
 *
 * Mejora progresiva: sin WebGL, con file:// (los módulos no cargan) o sin JavaScript se queda el
 * respaldo CSS del propio [data-sky] (components/sky.css) y los corchetes se cierran solos.
 * Menos movimiento: el motor pinta una foto de larga exposición y el marco ya está cerrado.
 *
 * Reglas: como máximo UN cielo WebGL por página (los demás [data-sky] quedan con el respaldo
 * CSS) y siempre en el hero. CSP: módulo propio, sin código en línea.
 *
 * Uso (auto-inicio): <script type="module" src="…/assets/js/shared/site-sky.js?v=15"></script>
 * y data-sky en el hero. API: initSiteSky(contenedor, opciones) · getSiteSky(contenedor).
 */
// ?v= igual que acceso.js: misma URL = mismo módulo (no se descarga dos veces).
import { LoginSky, SKY_INTRO_MS } from '../features/aurora-sky.js?v=14';

/** Lo que tarda la luz en recorrer el borde (.vc-frame en components/glass.css: 1.1 s) + margen. */
const FRAME_CLOSE_MS = 1300;
/** Si el cielo no avisa (contexto perdido, pestaña oculta), el marco se cierra igual. */
const FRAME_FALLBACK_MS = SKY_INTRO_MS + 300;
/** Como mucho se espera esto a que el idioma se aplique antes de que el cielo nazca. */
const LANG_WAIT_MS = 800;
/** Margen alrededor de las líneas del texto para la zona de calma (ver acceso.js: ≥ 4.5:1). */
const TEXT_PAD_X = 28;
const TEXT_PAD_Y = 8;
/**
 * Lo mínimo del hero que tiene que verse (bajo la cabecera) para que el cielo siga animando. Por
 * debajo solo asoma su borde de abajo, que el fundido a la noche (min(220px, 30%), sky.css) ya
 * cubre casi entero: ahí se queda quieto el último fotograma y no se nota.
 */
const VISIBLE_MIN_PX = 120;
/** Umbrales cada 2.5 % hasta la mitad: el aviso llega con ~25 px de diferencia en un hero alto. */
const VISIBLE_THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 40).concat([0.75, 1]);

const instances = new WeakMap();
let activeSky = null;

/**
 * Monta el cielo en un contenedor.
 * @param {HTMLElement} container  el hero (normalmente con data-sky)
 * @param {object} [options]
 * @param {HTMLCanvasElement} [options.canvas]  canvas ya existente (si no, se crea .site-sky > canvas)
 * @param {Element|null} [options.text]   texto principal (zona de calma). Por defecto [data-sky-text]
 *                                         o, si no hay, el bloque que contiene el h1.
 * @param {Element|null} [options.card]   tarjeta/visual principal. Por defecto [data-sky-card].
 * @param {Element|null} [options.panel]  panel secundario. Por defecto [data-sky-panel].
 * @param {string} [options.accent]       paleta de aurora: pacifico (por defecto), amazonia, chicha,
 *                                         paracas, titicaca, buganvilla. También data-sky-accent.
 * @param {string} [options.corners]      selector de los corchetes a cerrar (por defecto '.vc-corners').
 * @param {() => void} [options.onReachCard]          además de cerrar los corchetes
 * @param {(level: number) => void} [options.onStorm] además de escribir --storm
 * @param {(active: boolean) => void} [options.onActiveChange]
 * @returns {{ sky: LoginSky|null, active: boolean, refreshZones: () => void, destroy: () => void }}
 */
export function initSiteSky(container, options = {}) {
  if (!container) {
    return null;
  }
  const existing = instances.get(container);
  if (existing) {
    return existing;
  }

  const root = document.documentElement;
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cornersSelector = options.corners || '.vc-corners';
  const controller = { sky: null, active: false, refreshZones: () => {}, destroy };
  instances.set(container, controller);

  let canvas = options.canvas || container.querySelector(':scope > .site-sky > canvas');
  let layer = null;
  let framesClosed = false;
  let frameTimer = 0;
  let inView = true;
  const cleanups = [];

  // Un solo cielo WebGL por página: los demás se quedan con el respaldo CSS.
  if (activeSky && activeSky !== controller) {
    if (typeof console !== 'undefined') {
      console.warn('[site-sky] Ya hay un cielo en esta página; este hero queda con el respaldo CSS.');
    }
    container.classList.add('sky-fallback');
    closeCorners(false);
    return controller;
  }
  activeSky = controller;

  if (!canvas) {
    layer = document.createElement('div');
    layer.className = 'site-sky';
    layer.setAttribute('aria-hidden', 'true');
    canvas = document.createElement('canvas');
    layer.appendChild(canvas);
    container.prepend(layer);
  }
  canvas.setAttribute('aria-hidden', 'true');

  whenLanguageReady(root).then(start);
  return controller;

  function start() {
    if (!instances.has(container)) {
      return;
    }
    const sky = new LoginSky(canvas, {
      onActiveChange: (active) => {
        setActive(active);
        options.onActiveChange?.(active);
      },
      onStorm: (level) => {
        container.style.setProperty('--storm', level.toFixed(3));
        options.onStorm?.(level);
      },
      onIntroReachCard: () => {
        closeCorners(true);
        options.onReachCard?.();
      },
    });
    const accent = options.accent || container.getAttribute('data-sky-accent');
    if (accent) {
      sky.setAccent(accent);
    }

    const active = sky.start();
    setActive(active);
    if (!active) {
      // Sin WebGL: start ya avisó (onIntroReachCard) y se queda el respaldo CSS.
      sky.destroy();
      closeCorners(false);
      container.classList.add('sky-done');
      return;
    }
    controller.sky = sky;
    frameTimer = window.setTimeout(() => closeCorners(true), FRAME_FALLBACK_MS);
    watchZones();
    pauseWhenHidden();
  }

  function setActive(active) {
    controller.active = active;
    container.classList.toggle('sky-on', active);
    container.classList.toggle('sky-fallback', !active);
  }

  /** Los corchetes del hero cierran el marco; con animate, la luz recorre el borde. */
  function closeCorners(animate) {
    if (framesClosed) {
      return;
    }
    framesClosed = true;
    window.clearTimeout(frameTimer);
    const run = animate && !reduceQuery.matches;
    const glasses = [];
    for (const corners of container.querySelectorAll(cornersSelector)) {
      corners.classList.add('is-closed');
      const glass = corners.parentElement;
      if (run && glass && glass.classList.contains('vc-glass')) {
        // Dentro de los corchetes (cubren el vidrio entero): así no cambia qué hijo del vidrio es
        // el primero o el último (sus márgenes dependen de eso) ni se mueve nada.
        const frame = createFrame();
        corners.appendChild(frame);
        glass.classList.add('is-closing');
        glasses.push([glass, frame]);
      }
    }
    container.classList.add('sky-done');
    if (glasses.length) {
      window.setTimeout(() => {
        for (const [glass, frame] of glasses) {
          glass.classList.remove('is-closing');
          frame.remove();
        }
      }, FRAME_CLOSE_MS);
    }
  }

  /** Las cajas reales del texto y de la tarjeta, cuando cambian de tamaño, idioma o fuente. */
  function watchZones() {
    const text = pick(options.text, '[data-sky-text]') || headingBlock();
    const card = pick(options.card, '[data-sky-card]');
    const panel = pick(options.panel, '[data-sky-panel]');
    let queued = 0;

    const update = () => {
      queued = 0;
      if (controller.sky) {
        controller.sky.setZones(textRectOf(text), rectOf(card), rectOf(panel));
      }
    };
    const schedule = () => {
      if (!queued) {
        queued = window.requestAnimationFrame(update);
      }
    };
    controller.refreshZones = schedule;

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(schedule);
      for (const element of [container, text, card, panel]) {
        if (element) {
          observer.observe(element);
        }
      }
      cleanups.push(() => observer.disconnect());
    } else {
      window.addEventListener('resize', schedule, { passive: true });
      cleanups.push(() => window.removeEventListener('resize', schedule));
    }
    document.addEventListener('vc:langchange', schedule);
    cleanups.push(() => document.removeEventListener('vc:langchange', schedule));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(schedule);
    }
    // Las entradas animadas desplazan el contenido un momento: se vuelve a medir al terminar.
    const timer = window.setTimeout(schedule, 1000);
    cleanups.push(() => window.clearTimeout(timer));
    update();
  }

  /**
   * Fuera de la vista se detiene (no gasta nada); al volver sigue donde estaba. Con la pestaña
   * oculta también (el motor ya lo hace mientras corre; aquí se asegura al volver a la vista).
   * Detenido no hay subtormenta: --storm vuelve a 0.
   */
  function pauseWhenHidden() {
    const sync = () => {
      const sky = controller.sky;
      if (!sky) {
        return;
      }
      if (inView && !document.hidden) {
        sky.start();
      } else {
        sky.stop();
        container.style.setProperty('--storm', '0');
      }
    };
    cleanups.push(observeVisible(container, (visible) => {
      inView = visible;
      sync();
    }));
    document.addEventListener('visibilitychange', sync);
    cleanups.push(() => document.removeEventListener('visibilitychange', sync));
  }

  function pick(given, selector) {
    if (given !== undefined) {
      return given;
    }
    return container.querySelector(selector);
  }

  /** Sin [data-sky-text]: el bloque que contiene el título principal. */
  function headingBlock() {
    const heading = container.querySelector('h1') || container.querySelector('h2');
    return heading ? heading.parentElement : null;
  }

  function destroy() {
    window.clearTimeout(frameTimer);
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }
    controller.sky?.destroy();
    controller.sky = null;
    layer?.remove();
    container.classList.remove('sky-on');
    container.style.removeProperty('--storm');
    instances.delete(container);
    if (activeSky === controller) {
      activeSky = null;
    }
  }
}

/**
 * Avisa (onChange(true|false)) cuando el elemento entra o sale de la parte de la ventana que de
 * verdad se ve: descuenta la cabecera pegada arriba (sticky/fixed en escritorio; tapa lo que pasa
 * por debajo) y exige al menos VISIBLE_MIN_PX a la vista. Sin esto, al bajar del todo en una página
 * corta el borde inferior del hero (o un borde de 0 px, que IntersectionObserver da por
 * «intersectando») seguía contando como visible y el cielo no se detenía detrás de la cabecera.
 * Lo usan site-sky.js y features/acceso.js. Devuelve la función que lo desconecta.
 */
export function observeVisible(target, onChange) {
  if (!target || typeof IntersectionObserver !== 'function') {
    return () => {};
  }
  let observer = null;
  let margin = -1;
  let last = null;

  const coveredTop = () => {
    const header = document.querySelector('.site-header');
    if (!header) {
      return 0;
    }
    const position = getComputedStyle(header).position;
    return position === 'sticky' || position === 'fixed' ? Math.round(header.offsetHeight) : 0;
  };

  const connect = () => {
    const top = coveredTop();
    if (observer && top === margin) {
      return;
    }
    margin = top;
    observer?.disconnect();
    observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      const visible = entry.isIntersecting
        && (entry.intersectionRect.height >= VISIBLE_MIN_PX || entry.intersectionRatio >= 0.5);
      if (visible !== last) {
        last = visible;
        onChange(visible);
      }
    }, { rootMargin: `-${top}px 0px 0px 0px`, threshold: VISIBLE_THRESHOLDS });
    observer.observe(target);
  };

  // La cabecera deja de ser pegada en móvil (≤ 760 px): al cambiar de tamaño se rehace el margen.
  let queued = 0;
  const onResize = () => {
    if (!queued) {
      queued = window.requestAnimationFrame(() => {
        queued = 0;
        connect();
      });
    }
  };
  window.addEventListener('resize', onResize, { passive: true });
  connect();
  return () => {
    window.removeEventListener('resize', onResize);
    observer?.disconnect();
  };
}

/**
 * El marco del viaje de la luz (components/glass.css · .vc-frame): el borde que aparece bajo la
 * estela y los cuatro cometas, cada uno en su carril. Decorativo (aria-hidden) y sin texto. Solo
 * vive lo que dura .is-closing: los cometas se animan con transform y el borde con opacity, en el
 * compositor (antes eran fondos con background-position, que repintaban en cada fotograma).
 */
function createFrame() {
  const frame = document.createElement('span');
  frame.className = 'vc-frame';
  frame.setAttribute('aria-hidden', 'true');
  const edge = document.createElement('span');
  edge.className = 'vc-frame-edge';
  frame.appendChild(edge);
  for (const side of ['t', 'l', 'r', 'b']) {
    const lane = document.createElement('i');
    lane.className = 'vc-frame-' + side;
    lane.appendChild(document.createElement('b'));
    frame.appendChild(lane);
  }
  return frame;
}

/** El controlador del cielo montado en un contenedor (o null). */
export function getSiteSky(container) {
  return instances.get(container) || null;
}

/**
 * El motor de idioma oculta la página un instante si hay que pasarla al inglés
 * (html.i18n-pending): el cielo espera a que se vea para no nacer a oscuras.
 */
function whenLanguageReady(root) {
  return new Promise((resolve) => {
    if (!root.classList.contains('i18n-pending')) {
      resolve();
      return;
    }
    const done = () => {
      observer.disconnect();
      window.clearTimeout(timer);
      resolve();
    };
    const observer = new MutationObserver(() => {
      if (!root.classList.contains('i18n-pending')) {
        done();
      }
    });
    const timer = window.setTimeout(done, LANG_WAIT_MS);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
  });
}

function rectOf(element) {
  return element ? element.getBoundingClientRect() : null;
}

/**
 * La caja de las líneas de texto de verdad (no la del bloque, que llega hasta su ancho máximo):
 * el cielo se calma solo donde hay letras, y la aurora, la luna y la cruz lucen en el resto.
 */
function textRectOf(element) {
  if (!element) {
    return null;
  }
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.nodeValue.trim()) {
      continue;
    }
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      x0 = Math.min(x0, r.left);
      y0 = Math.min(y0, r.top);
      x1 = Math.max(x1, r.right);
      y1 = Math.max(y1, r.bottom);
    }
  }
  if (!(x1 > x0 && y1 > y0)) {
    return element.getBoundingClientRect();
  }
  return new DOMRect(x0 - TEXT_PAD_X, y0 - TEXT_PAD_Y, x1 - x0 + 2 * TEXT_PAD_X, y1 - y0 + 2 * TEXT_PAD_Y);
}

// Auto-inicio: el primer [data-sky] de la página (salvo data-sky="manual"). Un módulo corre
// después de analizar el documento: el DOM ya está.
for (const container of document.querySelectorAll('[data-sky]:not([data-sky="manual"])')) {
  initSiteSky(container);
}
