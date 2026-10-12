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
 *  - «Abrir login oficial» abre el login en ESTA pestaña: el cielo celebra (boost) y se carga
 *    (charge), sale la pantalla de carga con el Pulso de aurora del login (.acc-launch) y, cuando
 *    termina de entrar (~700 ms), se navega; si el servidor tarda, a los 4 s se avisa con los
 *    segundos reales. Al acercarse al botón se despierta al auth-service (fetch sin datos).
 *
 * Mejora progresiva: sin WebGL el cielo no arranca y se queda el fondo CSS (.acc-sea); sin
 * este archivo, acceso-boot.js deja la página en su estado normal a los 3.2 s y el enlace del
 * login navega solo, sin pantalla de carga.
 */
// ?v= como el resto de recursos del sitio: al regenerar el motor se sube y no queda en caché.
import { LoginSky, SKY_INTRO_MS } from './aurora-sky.js?v=14';
// Solo su vigilante de visibilidad (en esta página no hay [data-sky]: no monta ningún cielo).
import { observeVisible } from '../shared/site-sky.js?v=15';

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

/**
 * La entrada de la pantalla de carga: lo que tarda la tarjeta en llegar (acc-launch-in en
 * access.css: 0.12 s de espera + 0.58 s). Al terminar se navega.
 */
const LAUNCH_ENTER_MS = 700;
/** Si animationend no llega (pestaña sin fotogramas), se navega igual con este margen. */
const LAUNCH_ENTER_SLACK_MS = 150;
/** La luz del botón vuela al pulso en lo mismo que en el login (MORPH_MS de login.page.ts). */
const LAUNCH_MORPH_MS = 520;
/** La luz llega al tamaño del arco exterior del pulso (inset 10 %: MORPH_RING del login). */
const LAUNCH_RING = 0.8;
/** Desde aquí se avisa de que el servidor tarda y se ven los segundos (SLOW_HINT_MS del login). */
const LAUNCH_SLOW_MS = 4000;
/**
 * El auth-service (Cloud Run, escala a cero: el primer pedido tarda). Se le pide su estado al
 * acercarse al botón para que, cuando el login lo necesite, ya esté despierto. Sin datos ni
 * credenciales; la respuesta no se lee (no-cors). Está en connect-src de la CSP.
 */
const WAKE_URL = 'https://vendingcom-auth-service-529455822408.us-west1.run.app/actuator/health';
/** Intenciones de abrir el login: al pasar el puntero, enfocar o pulsar. */
const INTENT_EVENTS = ['pointerenter', 'focus', 'pointerdown', 'click'];
/** Teclas que desplazarían la página por detrás de la pantalla de carga. */
const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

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
// El botón del login funciona desde ya (no espera al idioma ni al cielo): si se pulsa antes de
// que el cielo nazca, sale igual la pantalla de carga, solo que sin celebración del cielo.
if (stage) {
  wireLoginLink();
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

  if (!active) {
    // Sin WebGL: el marco ya se cerró (start avisa al instante) y se queda el fondo CSS.
    sky = null;
    closeFrames();
    return;
  }

  frameTimer = window.setTimeout(closeFrames, FRAME_FALLBACK_MS);
  // Reciben el cielo que acaba de nacer: desde aquí siempre existe (solo se descarta arriba, sin WebGL).
  watchZones(sky);
  pauseOffscreen(sky);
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
  // Solo se llega con escenario: desde start() o desde el cielo, que solo nacen si lo hay.
  const cards = Array.from(stage.querySelectorAll('.acc-card'));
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
function watchZones(engine) {
  const copy = stage.querySelector('.acc-hero-copy');
  const flow = stage.querySelector('.acc-flow');
  const demo = stage.querySelector('.acc-card--demo');
  let queued = 0;

  const update = () => {
    queued = 0;
    // texto: el título y su párrafo (ahí se calma el cielo); tarjeta: los dos pasos; panel: la
    // demostración (ahí no se calma nada, pero la luna y la cruz no se esconden detrás).
    engine.setZones(textRectOf(copy), rectOf(flow), rectOf(demo));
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
 * subtormenta: las esquinas no se quedan encendidas. «A la vista» descuenta la cabecera pegada de
 * arriba (observeVisible, el mismo de site-sky.js): al bajar del todo, el borde del cielo que queda
 * detrás de la cabecera ya no lo mantiene animando.
 */
function pauseOffscreen(engine) {
  observeVisible(canvas, (visible) => {
    skyInView = visible;
    if (skyInView) {
      engine.start();
    } else {
      engine.stop();
      stage.style.setProperty('--storm', '0');
    }
  });
}

/**
 * «Abrir login oficial» (se abre en ESTA pestaña):
 *  - al acercarse al botón (puntero, foco o pulsación) se despierta al servidor, una sola vez, y
 *    se prepara la pantalla de carga (maquetada sin pintar: al pulsar sale sin perder fotogramas);
 *  - al pulsar, la aurora se aviva (boost) y se queda cargada mientras se espera (charge, respira
 *    al ritmo del pulso), la luz de los corchetes recorre otra vez el marco de su tarjeta y sale la
 *    pantalla de carga; cuando termina de entrar, se navega con location.assign.
 * Ctrl/Cmd/Mayús + clic o el botón del medio siguen abriendo otra pestaña o ventana: eso lo hace
 * el navegador y aquí no se toca. Sin la capa en el HTML, el enlace navega solo.
 */
function wireLoginLink() {
  const link = stage.querySelector('.acc-btn-aurora');
  if (!link) {
    return;
  }
  const launch = createLaunch(link);
  // Al acercarse: se despierta al servidor (una vez) y se prepara la capa (cada vez: no cuesta).
  onIntent(link, wakeServer);
  if (launch) {
    for (const type of INTENT_EVENTS) {
      link.addEventListener(type, launch.prime);
    }
  }
  const card = link.closest('.acc-card');
  let cheerTimer = 0;

  link.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    if (!launch) {
      return;
    }
    event.preventDefault();
    if (launch.active) {
      return;
    }
    // La caja del botón, antes de tocar ningún estilo: con la maquetación limpia, medir no cuesta.
    const from = link.getBoundingClientRect();
    if (card && !reduceQuery.matches) {
      // Solo si la celebración anterior sigue puesta (se volvió con Atrás a media animación) se
      // fuerza la maquetación para reiniciarla; si no, el primer fotograma sale más ligero.
      if (card.classList.contains('is-cheer')) {
        card.classList.remove('is-cheer');
        void card.offsetWidth;
      }
      card.classList.add('is-cheer');
      window.clearTimeout(cheerTimer);
      cheerTimer = window.setTimeout(() => card.classList.remove('is-cheer'), CHEER_MS);
    }
    launch.open(from);
  });
}

/** La primera intención de abrir el login (puntero encima, foco o pulsación): una sola vez. */
function onIntent(link, callback) {
  const once = () => {
    for (const type of INTENT_EVENTS) {
      link.removeEventListener(type, once);
    }
    callback();
  };
  for (const type of INTENT_EVENTS) {
    link.addEventListener(type, once);
  }
}

/**
 * Despierta al auth-service: un GET sin datos ni credenciales a su estado (fire-and-forget; con
 * keepalive sigue aunque la página cambie). Si falla (sin red), no pasa nada: el login lo
 * despertará igual al usarlo.
 */
function wakeServer() {
  if (typeof fetch !== 'function') {
    return;
  }
  try {
    fetch(WAKE_URL, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true })
      .catch(() => {});
  } catch (error) {
    // Navegador sin estas opciones: se queda sin despertar, nada más.
  }
}

/**
 * La pantalla de carga (.acc-launch en el HTML, estilos en access.css). Devuelve null si no está
 * en la página (entonces el enlace navega solo).
 *
 * Abrir: la capa aparece al instante (su noche se funde en 0.3 s), la luz del botón vuela al
 * pulso (rectángulo → disco, como en el login) y la tarjeta entra en 0.7 s; al terminar, se
 * navega. Con menos movimiento no hay vuelo ni entrada: se navega en el acto y la capa queda
 * quieta (los arcos en la pose del logo, con un parpadeo suave). Mientras llega el login, todo
 * sigue animado en el compositor (transform y opacity); a los 4 s se añade «Conectando con el
 * servidor…» (región viva) y los segundos reales.
 *
 * Cerrar: al volver con Atrás (la página sale de la caché de ida y vuelta: pageshow persisted) o
 * con Esc (que además detiene la navegación). El foco vuelve al botón.
 */
function createLaunch(link) {
  const layer = document.querySelector('.acc-launch');
  const dialog = layer ? layer.querySelector('.acc-launch-card') : null;
  const pulse = layer ? layer.querySelector('.acc-pulse') : null;
  if (!layer || !dialog || !pulse) {
    return null;
  }
  const light = layer.querySelector('.acc-launch-morph');
  const slow = layer.querySelector('.acc-launch-slow');
  const clock = layer.querySelector('.acc-launch-clock');
  const seconds = layer.querySelector('.acc-launch-secs');

  let active = false;
  let navigated = false;
  let startedAt = 0;
  let enterTimer = 0;
  let slowTimer = 0;
  let clockTimer = 0;
  let inertFrame = 0;
  let flight = [];
  let inerted = [];
  let focusOnReturn = false;

  const go = () => {
    if (!active || navigated) {
      return;
    }
    navigated = true;
    window.clearTimeout(enterTimer);
    window.location.assign(link.href);
  };

  const onEntered = (event) => {
    if (event.target === dialog && event.animationName === 'acc-launch-in') {
      go();
    }
  };

  // Los segundos de verdad, en el idioma de la página (la plantilla la traduce i18n.js).
  const tick = () => {
    const elapsed = Math.max(0, Date.now() - startedAt);
    const template = (seconds && seconds.getAttribute('data-template')) || '{s} s';
    if (seconds) {
      seconds.textContent = template.replace('{s}', String(Math.floor(elapsed / 1000)));
    }
    clockTimer = window.setTimeout(tick, 1000 - (elapsed % 1000));
  };

  const showSlow = () => {
    if (slow) {
      slow.hidden = false;
    }
    if (clock) {
      clock.hidden = false;
    }
    layer.classList.add('is-slow');
    tick();
  };

  const stopFlight = () => {
    for (const animation of flight) {
      animation.cancel();
    }
    flight = [];
  };

  // La luz sale del botón (su caja exacta) y llega como disco al arco exterior del pulso.
  const flyLight = (from, to) => {
    if (!light || typeof light.animate !== 'function' || !(from.width > 0 && from.height > 0)) {
      return;
    }
    const size = to.width * LAUNCH_RING;
    const x = to.left + (to.width - size) / 2 - from.left;
    const y = to.top + (to.height - size) / 2 - from.top;
    light.style.left = `${from.left}px`;
    light.style.top = `${from.top}px`;
    light.style.width = `${from.width}px`;
    light.style.height = `${from.height}px`;
    const [rect, disc] = Array.from(light.children);
    const timing = { duration: LAUNCH_MORPH_MS, easing: 'cubic-bezier(0.55, 0, 0.2, 1)', fill: 'both' };
    flight = [
      light.animate([
        { transform: 'none' },
        { transform: `translate(${x}px, ${y}px) scale(${size / from.width}, ${size / from.height})` },
      ], timing),
      rect.animate([{ opacity: 1 }, { opacity: 0.85, offset: 0.3 }, { opacity: 0, offset: 0.75 }, { opacity: 0 }], timing),
      disc.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0.9, offset: 0.8 }, { opacity: 0 }], timing),
    ];
    // Al llegar se suelta: la luz ya se fundió en el pulso.
    flight[0].onfinish = stopFlight;
  };

  // Mientras está abierta: Esc la cierra (y detiene la navegación) y la página de detrás no se
  // desplaza con el teclado, la rueda ni el dedo.
  const onKey = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    } else if (SCROLL_KEYS.has(event.key)) {
      event.preventDefault();
    }
  };
  const hold = (event) => event.preventDefault();
  layer.addEventListener('wheel', hold, { passive: false });
  layer.addEventListener('touchmove', hold, { passive: false });

  // Preparada: al acercarse al botón la capa se maqueta sin pintarse (visibility: hidden, ver
  // .is-primed en access.css; ni se ve, ni recibe el puntero, ni la lee un lector de pantalla). Al
  // pulsar, el primer fotograma solo tiene que pintarla: no se pierde ninguno con la CPU lenta.
  function prime() {
    if (!active && layer.hidden) {
      layer.classList.add('is-primed');
      layer.hidden = false;
    }
  }

  function open(from = link.getBoundingClientRect()) {
    active = true;
    navigated = false;
    startedAt = Date.now();
    const reduce = reduceQuery.matches;

    // Se mide el pulso en su sitio final y, en la misma tarea (sin pintar entre medias), se
    // lanzan las animaciones de entrada: el primer fotograma ya es el de la capa.
    layer.hidden = false;
    const to = pulse.getBoundingClientRect();
    layer.classList.add('is-open');
    if (!reduce) {
      flyLight(from, to);
    }

    // Diálogo modal: el foco entra ya y el resto de la página queda inerte detrás en el fotograma
    // siguiente (la capa ya tapa el puntero y el foco ya está dentro): así el primer fotograma de
    // la capa no carga con recalcular los estilos de toda la página.
    dialog.focus({ preventScroll: true });
    document.addEventListener('keydown', onKey, true);
    inertFrame = window.requestAnimationFrame(() => {
      inertFrame = 0;
      if (!active) {
        return;
      }
      inerted = Array.from(document.body.children).filter((element) => element !== layer && !element.inert);
      for (const element of inerted) {
        element.inert = true;
      }
    });

    // Con el cielo a la vista: celebración y carga (no hacen nada con menos movimiento).
    if (sky && skyInView) {
      sky.boost();
      sky.charge(true);
    }

    slowTimer = window.setTimeout(showSlow, LAUNCH_SLOW_MS);
    if (reduce) {
      go();
      return;
    }
    dialog.addEventListener('animationend', onEntered);
    enterTimer = window.setTimeout(go, LAUNCH_ENTER_MS + LAUNCH_ENTER_SLACK_MS);
  }

  function close(focusLink) {
    active = false;
    navigated = false;
    window.clearTimeout(enterTimer);
    window.clearTimeout(slowTimer);
    window.clearTimeout(clockTimer);
    window.cancelAnimationFrame(inertFrame);
    inertFrame = 0;
    dialog.removeEventListener('animationend', onEntered);
    document.removeEventListener('keydown', onKey, true);
    stopFlight();
    layer.classList.remove('is-open', 'is-slow', 'is-primed');
    if (slow) {
      slow.hidden = true;
    }
    if (clock) {
      clock.hidden = true;
    }
    if (seconds) {
      seconds.textContent = '';
    }
    layer.hidden = true;
    for (const element of inerted) {
      element.inert = false;
    }
    inerted = [];
    if (sky) {
      sky.charge(false);
    }
    if (focusLink) {
      link.focus({ preventScroll: true });
    }
  }

  // Esc: si ya se pidió el login, se detiene esa navegación; la página se queda como estaba.
  function cancel() {
    if (navigated) {
      try {
        window.stop();
      } catch (error) {
        // Sin window.stop(): la navegación sigue y el login llegará igual.
      }
    }
    close(true);
  }

  // Atrás / Adelante con la caché de ida y vuelta (bfcache): la página vuelve tal como se fue.
  // Se cierra ya al salir (nadie lo ve: el login ya se está mostrando) y, por si acaso, al
  // volver; el foco regresa al botón.
  window.addEventListener('pagehide', (event) => {
    if (event.persisted && active) {
      close(false);
      focusOnReturn = true;
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) {
      return;
    }
    if (active) {
      close(true);
    } else if (focusOnReturn) {
      link.focus({ preventScroll: true });
    }
    focusOnReturn = false;
  });

  return {
    get active() {
      return active;
    },
    open,
    prime,
  };
}
