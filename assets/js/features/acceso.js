/* Página Acceso — el cielo del login del aplicativo detrás de la página (módulo).
 *
 * Usa el mismo motor que el login real (aurora-sky.js, generado desde vendingcom-app): aurora,
 * nubes, mar, la luna y la Cruz del Sur de Lima con la fecha del equipo, y el nacimiento desde
 * el horizonte. Aquí solo se conecta con la página:
 *  - las zonas de calma: el cielo se serena detrás del título (texto) y se acomoda a las
 *    tarjetas; la luna y la cruz nunca quedan detrás de nada (setZones con las cajas reales);
 *  - los corchetes: cuando la luz del nacimiento llega (onIntroReachCard) cierran el marco de
 *    cada tarjeta; si el cielo no avisa, se cierran igual al terminar su nacimiento;
 *  - la subtormenta (onStorm) enciende las esquinas y el borde de las tarjetas (--storm);
 *  - «Abrir login oficial» lanza una celebración corta (boost) sin retrasar el enlace.
 *
 * Mejora progresiva: sin WebGL el cielo no arranca y se queda el fondo CSS (.acc-sea); sin
 * este archivo, acceso-boot.js deja la página en su estado normal a los 3.2 s.
 */
// ?v= como el resto de recursos del sitio: al regenerar el motor se sube y no queda en caché.
import { LoginSky, SKY_INTRO_MS } from './aurora-sky.js?v=14';

/** Lo que tardan los corchetes en recorrer el borde (ver .acc-frame en access.css). */
const FRAME_CLOSE_MS = 1600;
/** Si el cielo no avisa (contexto perdido, pestaña oculta), el marco se cierra igual. */
const FRAME_FALLBACK_MS = SKY_INTRO_MS + 300;
/** La celebración: la luz recorre otra vez el marco y salen las ondas (ver .is-cheer en access.css). */
const CHEER_MS = FRAME_CLOSE_MS;
/** Como mucho se espera esto a que el idioma se aplique antes de que el cielo nazca. */
const LANG_WAIT_MS = 800;
/**
 * Margen (px) alrededor de las líneas del título para la zona de calma: el borde de la zona se
 * difumina, y sin margen la última letra de una línea larga (p. ej. «securely.») quedaba en ese
 * borde, con menos calma (medido: 4.4:1 en el peor fotograma; con el margen, ≥ 4.5:1).
 */
const TEXT_PAD_X = 28;
const TEXT_PAD_Y = 8;

const root = document.documentElement;
const stage = document.querySelector('.acc-stage');
const canvas = stage ? stage.querySelector('.acc-sky') : null;
const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let sky = null;
// Si el cielo está a la vista (y corriendo): la celebración solo se lanza entonces; con el cielo
// detenido se quedaría guardada y saltaría al volver a subir.
let skyInView = true;
let frameTimer = 0;
let framesClosed = false;

if (stage && canvas) {
  // Desde aquí este módulo cierra el marco (acceso-boot.js ya no lo hace por su cuenta).
  root.setAttribute('data-acc-sky', 'boot');
  whenLanguageReady().then(start);
}

function start() {
  sky = new LoginSky(canvas, {
    onActiveChange: (active) => stage.classList.toggle('sky-on', active),
    // La subtormenta enciende las esquinas y el borde: se escribe en el estilo, sin más.
    onStorm: (level) => stage.style.setProperty('--storm', level.toFixed(3)),
    // La luz del nacimiento llegó a las tarjetas: los corchetes cierran el marco.
    onIntroReachCard: closeFrames,
  });

  const active = sky.start();
  stage.classList.toggle('sky-on', active);
  root.classList.remove('acc-sea-wait');
  root.setAttribute('data-acc-sky', active ? 'on' : 'off');
  // La luz del marco celebra el clic también sin cielo (sin WebGL solo falta la aurora).
  celebrateOnLogin();

  if (!active) {
    // Sin WebGL: el marco ya se cerró (start avisa al instante) y se queda el fondo CSS.
    sky = null;
    closeFrames();
    return;
  }

  frameTimer = window.setTimeout(closeFrames, FRAME_FALLBACK_MS);
  watchZones();
  pauseOffscreen();
}

/**
 * El motor de idioma oculta la página un instante si hay que pasarla al inglés
 * (html.i18n-pending): el cielo espera a que se vea para no nacer a oscuras.
 */
function whenLanguageReady() {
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

/**
 * Los corchetes recorren el borde y se encuentran; al terminar queda el borde de siempre. El
 * escalonado entre tarjetas va en el CSS (--frame-delay). Con menos movimiento, ya cerrado.
 */
function closeFrames() {
  if (framesClosed) {
    return;
  }
  framesClosed = true;
  window.clearTimeout(frameTimer);
  const cards = stage ? Array.from(stage.querySelectorAll('.acc-card')) : [];
  const animate = root.classList.contains('acc-frames-open') && !reduceQuery.matches;
  root.classList.remove('acc-frames-open');
  if (!animate) {
    return;
  }
  for (const card of cards) {
    card.classList.add('frame-closing');
  }
  window.setTimeout(() => {
    for (const card of cards) {
      card.classList.remove('frame-closing');
    }
  }, FRAME_CLOSE_MS + 400);
}

/**
 * Las cajas reales del título y de las tarjetas, relativas al canvas (el canvas va con la
 * página, así que el desplazamiento no las cambia): se miden cuando cambian de tamaño, al
 * cambiar de idioma, al cargar la fuente y al terminar las entradas animadas.
 */
function watchZones() {
  const copy = stage.querySelector('.acc-hero-copy');
  const flow = stage.querySelector('.acc-flow');
  const demo = stage.querySelector('.acc-card--demo');
  let queued = 0;

  const update = () => {
    queued = 0;
    if (!sky) {
      return;
    }
    // texto: el título y su párrafo (ahí se calma el cielo); tarjeta: los dos pasos; panel: la
    // demostración (ahí no se calma nada, pero la luna y la cruz no se esconden detrás).
    sky.setZones(textRectOf(copy), rectOf(flow), rectOf(demo));
  };
  const schedule = () => {
    if (!queued) {
      queued = window.requestAnimationFrame(update);
    }
  };

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(schedule);
    for (const element of [stage, copy, flow, demo]) {
      if (element) {
        observer.observe(element);
      }
    }
  } else {
    window.addEventListener('resize', schedule, { passive: true });
  }
  document.addEventListener('vc:langchange', schedule);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(schedule);
  }
  // Las entradas animadas desplazan el contenido un momento: se vuelve a medir al terminar.
  window.setTimeout(schedule, 1000);
  update();
}

function rectOf(element) {
  return element ? element.getBoundingClientRect() : null;
}

/**
 * La caja de las líneas de texto de verdad (no la del bloque, que llega hasta su ancho máximo): el
 * cielo se calma solo donde hay letras, y la aurora, la luna y la cruz lucen en el resto.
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

/**
 * El cielo ocupa la primera pantalla: cuando sale de la vista (al bajar a las tarjetas, a la
 * demostración o al pie) se detiene y no gasta nada; al volver sigue donde estaba. Detenido no hay
 * subtormenta: las esquinas no se quedan encendidas.
 */
function pauseOffscreen() {
  if (typeof IntersectionObserver !== 'function') {
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    if (!sky) {
      return;
    }
    skyInView = entry.isIntersecting;
    if (skyInView) {
      sky.start();
    } else {
      sky.stop();
      stage.style.setProperty('--storm', '0');
    }
  });
  observer.observe(canvas);
}

/**
 * «Abrir login oficial»: la aurora se aviva un instante (boost), la luz de los corchetes recorre
 * otra vez el marco de su tarjeta y las esquinas lanzan una onda. No se toca el clic: el enlace se
 * abre a la vez, sin esperar ni preventDefault.
 */
function celebrateOnLogin() {
  const link = stage.querySelector('.acc-btn-aurora');
  const card = link ? link.closest('.acc-card') : null;
  if (!link || !card) {
    return;
  }
  let cheerTimer = 0;
  link.addEventListener('click', () => {
    if (reduceQuery.matches) {
      return;
    }
    if (sky && skyInView) {
      sky.boost();
    }
    card.classList.remove('is-cheer');
    // Fuerza el reinicio de la animación si se pulsa dos veces seguidas.
    void card.offsetWidth;
    card.classList.add('is-cheer');
    window.clearTimeout(cheerTimer);
    cheerTimer = window.setTimeout(() => card.classList.remove('is-cheer'), CHEER_MS);
  });
}
