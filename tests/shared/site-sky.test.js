/* Cielo del hero (assets/js/shared/site-sky.js): montaje en [data-sky], un solo cielo WebGL por
   página, corchetes que se cierran con el viaje de la luz, subtormenta, zonas de calma, pausa
   fuera de la vista o con la pestaña oculta, «menos movimiento» y respaldo CSS sin WebGL.
   El motor WebGL (aurora-sky.js, un bundle generado) se simula: aquí se prueba el montaje. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarModulo } from '../apoyo/cargar.js';
import {
  caja,
  entrada,
  ocultarPestana,
  restaurarNavegador,
  simularCajasDeTexto,
  simularFotogramas,
  simularFuentes,
  simularIntersectionObserver,
  simularMatchMedia,
  simularResizeObserver,
} from './dobles-cielo.js';

const SITE_SKY = 'assets/js/shared/site-sky.js';
/** El de aurora-sky.js: lo que tarda la luz del nacimiento en llegar a la tarjeta. */
const SKY_INTRO_MS = 2200;

/** Estado del motor simulado, compartido con la fábrica de vi.mock (que se iza arriba). */
const motor = vi.hoisted(() => ({ instancias: [], webgl: true, avisaSinWebgl: true }));

vi.mock('../../assets/js/features/aurora-sky.js', () => {
  /** LoginSky simulado: apunta lo que se le pide y, sin WebGL, avisa como el real (reachCard). */
  class LoginSky {
    constructor(canvas, opts) {
      this.canvas = canvas;
      this.opts = opts;
      this.llamadas = [];
      this.zonas = [];
      motor.instancias.push(this);
    }

    start() {
      this.llamadas.push('start');
      if (!motor.webgl) {
        if (motor.avisaSinWebgl) {
          this.opts.onIntroReachCard?.();
        }
        return false;
      }
      return true;
    }

    stop() {
      this.llamadas.push('stop');
    }

    destroy() {
      this.llamadas.push('destroy');
    }

    setAccent(acento) {
      this.llamadas.push('setAccent:' + acento);
    }

    setZones(texto, tarjeta, panel) {
      this.zonas.push({ texto, tarjeta, panel });
    }
  }
  return { LoginSky, SKY_INTRO_MS: 2200 };
});

/** Controladores montados y observaciones abiertas en la prueba: se cierran al final (quitan sus escuchas). */
const montados = [];
const desconexiones = [];
let fotos;

/** Carga site-sky.js desde cero (corre su auto-inicio) y devuelve su API. */
async function cargarCielo() {
  const api = await cargarModulo(SITE_SKY);
  for (const contenedor of document.querySelectorAll('[data-sky]')) {
    const controlador = api.getSiteSky(contenedor);
    if (controlador) {
      montados.push(controlador);
    }
  }
  const montar = (contenedor, opciones) => {
    const controlador = api.initSiteSky(contenedor, opciones);
    if (controlador) {
      montados.push(controlador);
    }
    return controlador;
  };
  const observeVisible = (elemento, alCambiar) => {
    const desconectar = api.observeVisible(elemento, alCambiar);
    desconexiones.push(desconectar);
    return desconectar;
  };
  return { ...api, montar, observeVisible };
}

/** El cielo nace tras una promesa (espera al idioma): se dejan correr las microtareas. */
async function nacer() {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}

/** Un hero como el de la portada (index.html): texto, tarjeta de vidrio con corchetes. */
function hero({ sky = 'manual', panel = false, canvas = false, acento = null } = {}) {
  const seccion = document.createElement('section');
  seccion.className = 'hero section';
  seccion.setAttribute('data-sky', sky);
  if (acento) {
    seccion.setAttribute('data-sky-accent', acento);
  }
  seccion.innerHTML = `
    ${canvas ? '<div class="site-sky" aria-hidden="true"><canvas></canvas></div>' : ''}
    <div class="container hero-grid">
      <div class="hero-copy" data-sky-text><h1>Controla tus máquinas</h1>   <p>Rutas y cobros</p></div>
      <div class="hero-visual vc-glass" role="group" data-sky-card>
        <span class="vc-corners" aria-hidden="true"></span>
        <strong>Panel VENDINGCOM</strong>
      </div>
      ${panel ? '<aside class="hero-panel" data-sky-panel>Panel</aside>' : ''}
    </div>`;
  document.body.appendChild(seccion);
  return seccion;
}

function clases(elemento) {
  return {
    on: elemento.classList.contains('sky-on'),
    respaldo: elemento.classList.contains('sky-fallback'),
    hecho: elemento.classList.contains('sky-done'),
  };
}

function cajaDe(elemento, rect) {
  elemento.getBoundingClientRect = () => rect;
  return rect;
}

function relojFalso() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
}

beforeEach(() => {
  motor.instancias.length = 0;
  motor.webgl = true;
  motor.avisaSinWebgl = true;
  simularMatchMedia();
  fotos = simularFotogramas();
  // jsdom no mide texto (sin Range#getClientRects): por defecto, ninguna línea pintada.
  simularCajasDeTexto(new Map());
});

afterEach(() => {
  for (const controlador of montados.splice(0)) {
    controlador.destroy();
  }
  for (const desconectar of desconexiones.splice(0)) {
    desconectar();
  }
  restaurarNavegador();
});

describe('site-sky.js · montaje en [data-sky]', () => {
  it('el auto-inicio monta el cielo en el hero: capa decorativa primera, canvas oculto a lectores y motor en marcha', async () => {
    const seccion = hero({ sky: '' });

    const { getSiteSky } = await cargarCielo();
    await nacer();

    const capa = seccion.firstElementChild;
    expect(capa.className).toBe('site-sky');
    expect(capa.getAttribute('aria-hidden')).toBe('true');
    const canvas = capa.querySelector(':scope > canvas');
    expect(canvas.getAttribute('aria-hidden')).toBe('true');

    expect(motor.instancias).toHaveLength(1);
    const [sky] = motor.instancias;
    expect(sky.canvas).toBe(canvas);
    expect(sky.llamadas).toEqual(['start']);

    const controlador = getSiteSky(seccion);
    expect(controlador.sky).toBe(sky);
    expect(controlador.active).toBe(true);
    expect(clases(seccion)).toEqual({ on: true, respaldo: false, hecho: false });
  });

  it('respeta data-sky="manual": ese hero no se monta solo y el auto-inicio pasa al siguiente', async () => {
    const manual = hero({ sky: 'manual' });
    const automatico = hero({ sky: '' });

    const { getSiteSky } = await cargarCielo();
    await nacer();

    expect(getSiteSky(manual)).toBeNull();
    expect(manual.querySelector('.site-sky')).toBeNull();
    expect(manual.classList.length).toBe(2);
    expect(getSiteSky(automatico).active).toBe(true);
    expect(motor.instancias).toHaveLength(1);
  });

  it('reutiliza el canvas que ya trae el HTML (.site-sky > canvas) y no lo borra al desmontar', async () => {
    const { montar } = await cargarCielo();
    const seccion = hero({ canvas: true });
    const canvas = seccion.querySelector('.site-sky > canvas');

    const controlador = montar(seccion);
    await nacer();

    expect(seccion.querySelectorAll('canvas')).toHaveLength(1);
    expect(motor.instancias[0].canvas).toBe(canvas);
    expect(canvas.getAttribute('aria-hidden')).toBe('true');

    controlador.destroy();
    expect(seccion.querySelector('.site-sky > canvas')).toBe(canvas);
  });

  it('usa el canvas que se le pasa en las opciones', async () => {
    const { montar } = await cargarCielo();
    const seccion = hero();
    const propio = document.createElement('canvas');

    montar(seccion, { canvas: propio });
    await nacer();

    expect(seccion.querySelector('.site-sky')).toBeNull();
    expect(motor.instancias[0].canvas).toBe(propio);
    expect(propio.getAttribute('aria-hidden')).toBe('true');
  });

  it('sin contenedor no monta nada', async () => {
    const { initSiteSky, getSiteSky } = await cargarCielo();

    expect(initSiteSky(null)).toBeNull();
    expect(initSiteSky(undefined)).toBeNull();
    expect(getSiteSky(document.body)).toBeNull();
    await nacer();
    expect(motor.instancias).toHaveLength(0);
  });

  it('montar dos veces el mismo hero devuelve el mismo controlador y un solo motor', async () => {
    const { montar, getSiteSky } = await cargarCielo();
    const seccion = hero();

    const primero = montar(seccion);
    const segundo = montar(seccion);
    await nacer();

    expect(segundo).toBe(primero);
    expect(getSiteSky(seccion)).toBe(primero);
    expect(seccion.querySelectorAll('.site-sky')).toHaveLength(1);
    expect(motor.instancias).toHaveLength(1);
  });
});

describe('site-sky.js · un solo cielo WebGL por página', () => {
  it('el segundo [data-sky] se queda con el respaldo CSS, cierra sus corchetes sin el viaje de la luz y avisa por consola', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const primero = hero({ sky: '' });
    const segundo = hero({ sky: '' });

    const { getSiteSky } = await cargarCielo();
    await nacer();

    expect(motor.instancias).toHaveLength(1);
    expect(getSiteSky(primero).active).toBe(true);

    const respaldo = getSiteSky(segundo);
    expect(respaldo.sky).toBeNull();
    expect(respaldo.active).toBe(false);
    expect(clases(segundo)).toEqual({ on: false, respaldo: true, hecho: true });
    expect(segundo.querySelector('.site-sky')).toBeNull();
    const corchetes = segundo.querySelector('.vc-corners');
    expect(corchetes.classList.contains('is-closed')).toBe(true);
    expect(corchetes.querySelector('.vc-frame')).toBeNull();
    expect(corchetes.parentElement.classList.contains('is-closing')).toBe(false);

    expect(aviso).toHaveBeenCalledTimes(1);
    expect(aviso.mock.calls[0][0]).toContain('Ya hay un cielo en esta página');
  });

  it('sin consola disponible, el segundo hero se queda igualmente con el respaldo', async () => {
    const { montar } = await cargarCielo();
    const primero = hero();
    const segundo = hero();
    montar(primero);

    const consola = Object.getOwnPropertyDescriptor(globalThis, 'console');
    Object.defineProperty(globalThis, 'console', { configurable: true, writable: true, value: undefined });
    let respaldo;
    try {
      respaldo = montar(segundo);
    } finally {
      Object.defineProperty(globalThis, 'console', consola);
    }

    expect(respaldo.active).toBe(false);
    expect(clases(segundo)).toEqual({ on: false, respaldo: true, hecho: true });
    expect(segundo.querySelector('.vc-corners').classList.contains('is-closed')).toBe(true);
  });

  it('desmontar el cielo activo libera el puesto; desmontar uno de respaldo, no', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { montar } = await cargarCielo();
    const [a, b, c, d] = [hero(), hero(), hero(), hero()];

    const activo = montar(a);
    const respaldo = montar(b);
    await nacer();
    respaldo.destroy();

    expect(montar(c).active).toBe(false);
    expect(clases(c).respaldo).toBe(true);

    activo.destroy();
    const nuevo = montar(d);
    await nacer();
    expect(nuevo.active).toBe(true);
    expect(motor.instancias).toHaveLength(2);
    expect(motor.instancias[1].canvas).toBe(d.querySelector('.site-sky > canvas'));
  });
});

describe('site-sky.js · acento, subtormenta y estado', () => {
  it.each([
    ['la opción accent', { accent: 'amazonia' }, null, 'amazonia'],
    ['el atributo data-sky-accent', {}, 'chicha', 'chicha'],
    ['la opción por encima del atributo', { accent: 'paracas' }, 'chicha', 'paracas'],
  ])('la paleta sale de %s', async (_caso, opciones, atributo, esperado) => {
    const { montar } = await cargarCielo();
    montar(hero({ acento: atributo }), opciones);
    await nacer();

    // La paleta se fija antes de arrancar (el primer fotograma ya sale con sus colores).
    expect(motor.instancias[0].llamadas).toEqual(['setAccent:' + esperado, 'start']);
  });

  it('sin acento no toca la paleta (queda la del Pacífico del motor)', async () => {
    const { montar } = await cargarCielo();
    montar(hero());
    await nacer();

    expect(motor.instancias[0].llamadas).toEqual(['start']);
  });

  it('la subtormenta se escribe como --storm con tres decimales y se reenvía a onStorm', async () => {
    const { montar } = await cargarCielo();
    const seccion = hero();
    const onStorm = vi.fn();
    montar(seccion, { onStorm });
    await nacer();
    const { opts } = motor.instancias[0];

    opts.onStorm(0.12345);
    expect(seccion.style.getPropertyValue('--storm')).toBe('0.123');
    opts.onStorm(1);
    expect(seccion.style.getPropertyValue('--storm')).toBe('1.000');
    expect(onStorm.mock.calls).toEqual([[0.12345], [1]]);
  });

  it('onActiveChange del motor cambia sky-on/sky-fallback y el estado del controlador', async () => {
    const { montar } = await cargarCielo();
    const seccion = hero();
    const onActiveChange = vi.fn();
    const controlador = montar(seccion, { onActiveChange });
    await nacer();
    const { opts } = motor.instancias[0];

    opts.onActiveChange(false);
    expect(controlador.active).toBe(false);
    expect(clases(seccion)).toMatchObject({ on: false, respaldo: true });

    opts.onActiveChange(true);
    expect(controlador.active).toBe(true);
    expect(clases(seccion)).toMatchObject({ on: true, respaldo: false });
    expect(onActiveChange.mock.calls).toEqual([[false], [true]]);
  });

  it('sin callbacks propios los avisos del motor funcionan igual', async () => {
    const { montar } = await cargarCielo();
    const seccion = hero();
    const controlador = montar(seccion);
    await nacer();
    const { opts } = motor.instancias[0];

    opts.onStorm(0.5);
    opts.onActiveChange(false);
    opts.onIntroReachCard();

    expect(seccion.style.getPropertyValue('--storm')).toBe('0.500');
    expect(controlador.active).toBe(false);
    expect(seccion.querySelector('.vc-corners').classList.contains('is-closed')).toBe(true);
  });
});

describe('site-sky.js · corchetes del marco', () => {
  it('cuando la luz llega a la tarjeta los corchetes se cierran y la luz recorre el borde durante 1.3 s', async () => {
    relojFalso();
    const { montar } = await cargarCielo();
    const seccion = hero();
    const onReachCard = vi.fn();
    montar(seccion, { onReachCard });
    await nacer();
    const corchetes = seccion.querySelector('.vc-corners');
    const vidrio = corchetes.parentElement;

    expect(corchetes.classList.contains('is-closed')).toBe(false);
    expect(clases(seccion).hecho).toBe(false);

    motor.instancias[0].opts.onIntroReachCard();

    expect(onReachCard).toHaveBeenCalledTimes(1);
    expect(corchetes.classList.contains('is-closed')).toBe(true);
    expect(vidrio.classList.contains('is-closing')).toBe(true);
    expect(clases(seccion).hecho).toBe(true);

    // El marco va dentro de los corchetes: el primer hijo del vidrio no cambia.
    const marco = corchetes.querySelector(':scope > .vc-frame');
    expect(vidrio.firstElementChild).toBe(corchetes);
    expect(marco.getAttribute('aria-hidden')).toBe('true');
    expect(marco.textContent).toBe('');
    expect(Array.from(marco.children, (hijo) => `${hijo.localName}.${hijo.className}`)).toEqual([
      'span.vc-frame-edge',
      'i.vc-frame-t',
      'i.vc-frame-l',
      'i.vc-frame-r',
      'i.vc-frame-b',
    ]);
    for (const carril of marco.querySelectorAll('i')) {
      expect(carril.innerHTML).toBe('<b></b>');
    }

    vi.advanceTimersByTime(1299);
    expect(vidrio.classList.contains('is-closing')).toBe(true);
    expect(seccion.querySelector('.vc-frame')).not.toBeNull();

    vi.advanceTimersByTime(1);
    expect(vidrio.classList.contains('is-closing')).toBe(false);
    expect(seccion.querySelector('.vc-frame')).toBeNull();
    expect(corchetes.classList.contains('is-closed')).toBe(true);
  });

  it('con menos movimiento se cierran sin el viaje de la luz', async () => {
    const matchMedia = simularMatchMedia({ menosMovimiento: true });
    const { montar } = await cargarCielo();
    const seccion = hero();
    montar(seccion);
    await nacer();

    motor.instancias[0].opts.onIntroReachCard();

    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    const corchetes = seccion.querySelector('.vc-corners');
    expect(corchetes.classList.contains('is-closed')).toBe(true);
    expect(corchetes.querySelector('.vc-frame')).toBeNull();
    expect(corchetes.parentElement.classList.contains('is-closing')).toBe(false);
    expect(clases(seccion).hecho).toBe(true);
  });

  it('si el cielo no avisa, el marco se cierra solo a los 2.5 s del nacimiento, con la luz', async () => {
    relojFalso();
    const { montar } = await cargarCielo();
    const seccion = hero();
    montar(seccion);
    await nacer();
    const corchetes = seccion.querySelector('.vc-corners');

    vi.advanceTimersByTime(SKY_INTRO_MS + 299);
    expect(corchetes.classList.contains('is-closed')).toBe(false);

    vi.advanceTimersByTime(1);
    expect(corchetes.classList.contains('is-closed')).toBe(true);
    expect(corchetes.parentElement.classList.contains('is-closing')).toBe(true);
    expect(corchetes.querySelectorAll('.vc-frame')).toHaveLength(1);
  });

  it('se cierran una sola vez: ni un segundo aviso ni el respaldo de 2.5 s repiten el viaje', async () => {
    relojFalso();
    const { montar } = await cargarCielo();
    const seccion = hero();
    const onReachCard = vi.fn();
    montar(seccion, { onReachCard });
    await nacer();
    const { opts } = motor.instancias[0];
    const vidrio = seccion.querySelector('.vc-glass');

    opts.onIntroReachCard();
    vi.advanceTimersByTime(1300);
    expect(vidrio.classList.contains('is-closing')).toBe(false);

    opts.onIntroReachCard();
    vi.advanceTimersByTime(SKY_INTRO_MS + 300);

    expect(vidrio.classList.contains('is-closing')).toBe(false);
    expect(seccion.querySelector('.vc-frame')).toBeNull();
    // El aviso a la página sí llega cada vez: el que se protege es el marco.
    expect(onReachCard).toHaveBeenCalledTimes(2);
  });

  it('los corchetes fuera de un vidrio se cierran sin marco y options.corners elige otros', async () => {
    relojFalso();
    const { montar } = await cargarCielo();
    const seccion = hero();
    seccion.insertAdjacentHTML(
      'beforeend',
      '<div class="suelto"><span class="mis-corchetes"></span></div><div class="vc-glass"><span class="mis-corchetes"></span></div>'
    );
    montar(seccion, { corners: '.mis-corchetes' });
    await nacer();

    motor.instancias[0].opts.onIntroReachCard();

    const [suelto, enVidrio] = seccion.querySelectorAll('.mis-corchetes');
    expect(suelto.classList.contains('is-closed')).toBe(true);
    expect(suelto.querySelector('.vc-frame')).toBeNull();
    expect(suelto.parentElement.classList.contains('is-closing')).toBe(false);
    expect(enVidrio.classList.contains('is-closed')).toBe(true);
    expect(enVidrio.querySelector('.vc-frame')).not.toBeNull();
    // Los .vc-corners de siempre no se tocan con otro selector.
    expect(seccion.querySelector('.vc-corners').classList.contains('is-closed')).toBe(false);

    vi.advanceTimersByTime(1300);
    expect(enVidrio.querySelector('.vc-frame')).toBeNull();
  });

  it('sin vidrios que animar no programa la retirada del marco', async () => {
    relojFalso();
    const { montar } = await cargarCielo();
    const seccion = hero();
    seccion.querySelector('.vc-glass').classList.remove('vc-glass');
    montar(seccion);
    await nacer();
    const pendientes = vi.getTimerCount();

    motor.instancias[0].opts.onIntroReachCard();

    // Se cancela el respaldo de 2.5 s y no se programa nada nuevo.
    expect(vi.getTimerCount()).toBe(pendientes - 1);
    expect(seccion.querySelector('.vc-corners').classList.contains('is-closed')).toBe(true);
  });
});

describe('site-sky.js · sin WebGL', () => {
  it('el motor avisa y devuelve false: respaldo CSS, motor liberado y nada midiendo ni observando', async () => {
    relojFalso();
    motor.webgl = false;
    const intersecciones = simularIntersectionObserver();
    const tamanos = simularResizeObserver();
    const { montar } = await cargarCielo();
    const seccion = hero();
    const onReachCard = vi.fn();

    const controlador = montar(seccion, { onReachCard });
    await nacer();

    const [sky] = motor.instancias;
    expect(sky.llamadas).toEqual(['start', 'destroy']);
    expect(controlador.sky).toBeNull();
    expect(controlador.active).toBe(false);
    expect(clases(seccion)).toEqual({ on: false, respaldo: true, hecho: true });
    expect(onReachCard).toHaveBeenCalledTimes(1);
    // El aviso llega desde start() (antes del false): los corchetes se cierran con la luz.
    const corchetes = seccion.querySelector('.vc-corners');
    expect(corchetes.classList.contains('is-closed')).toBe(true);
    expect(corchetes.querySelectorAll('.vc-frame')).toHaveLength(1);

    expect(sky.zonas).toEqual([]);
    expect(intersecciones).toHaveLength(0);
    expect(tamanos).toHaveLength(0);
    expect(fotos.pedir).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SKY_INTRO_MS + 1300);
    expect(corchetes.querySelector('.vc-frame')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('si el motor no avisara, los corchetes se cierran igual, sin el viaje de la luz', async () => {
    motor.webgl = false;
    motor.avisaSinWebgl = false;
    const { montar } = await cargarCielo();
    const seccion = hero();

    montar(seccion);
    await nacer();

    const corchetes = seccion.querySelector('.vc-corners');
    expect(corchetes.classList.contains('is-closed')).toBe(true);
    expect(corchetes.querySelector('.vc-frame')).toBeNull();
    expect(corchetes.parentElement.classList.contains('is-closing')).toBe(false);
    expect(clases(seccion)).toEqual({ on: false, respaldo: true, hecho: true });
  });
});

describe('site-sky.js · espera del idioma (html.i18n-pending)', () => {
  it('con la página oculta por el idioma el cielo no nace hasta que se aplica', async () => {
    relojFalso();
    const desconectar = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const raiz = document.documentElement;
    raiz.classList.add('i18n-pending');
    const { montar } = await cargarCielo();
    const controlador = montar(hero());

    await nacer();
    expect(motor.instancias).toHaveLength(0);
    // Antes de nacer refreshZones no hace nada.
    controlador.refreshZones();
    expect(fotos.pedir).not.toHaveBeenCalled();

    // Otro cambio de clase en <html> no basta.
    raiz.classList.add('i18n');
    await nacer();
    expect(motor.instancias).toHaveLength(0);

    raiz.classList.remove('i18n-pending');
    await nacer();
    expect(motor.instancias).toHaveLength(1);
    expect(controlador.active).toBe(true);

    // La espera se suelta una sola vez: deja de observar <html> y el tope de 800 ms ya no la repite.
    expect(desconectar).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(800);
    expect(desconectar).toHaveBeenCalledTimes(1);
  });

  it('si el idioma tarda más de 800 ms, el cielo nace igual', async () => {
    relojFalso();
    document.documentElement.classList.add('i18n-pending');
    const { montar } = await cargarCielo();
    montar(hero());

    vi.advanceTimersByTime(799);
    await nacer();
    expect(motor.instancias).toHaveLength(0);

    vi.advanceTimersByTime(1);
    await nacer();
    expect(motor.instancias).toHaveLength(1);
  });

  it('desmontado antes de nacer, ya no crea el motor', async () => {
    document.documentElement.classList.add('i18n-pending');
    const { montar, getSiteSky } = await cargarCielo();
    const seccion = hero();
    const controlador = montar(seccion);

    controlador.destroy();
    document.documentElement.classList.remove('i18n-pending');
    await nacer();

    expect(motor.instancias).toHaveLength(0);
    expect(getSiteSky(seccion)).toBeNull();
    expect(seccion.querySelector('.site-sky')).toBeNull();
  });
});

describe('site-sky.js · zonas de calma', () => {
  it('mide las líneas reales del texto (sin los espacios) con margen, la tarjeta y el panel', async () => {
    simularCajasDeTexto(
      new Map([
        ['Controla tus máquinas', [caja(100, 50, 300, 90)]],
        ['Rutas y cobros', [caja(120, 100, 260, 130), caja(90, 130, 200, 150)]],
        // Un nodo de solo espacios no cuenta (si contara, la zona sería enorme).
        ['   ', [caja(0, 0, 2000, 2000)]],
      ])
    );
    const { montar } = await cargarCielo();
    const seccion = hero({ panel: true });
    const tarjeta = cajaDe(seccion.querySelector('[data-sky-card]'), caja(500, 40, 900, 400));
    const panel = cajaDe(seccion.querySelector('[data-sky-panel]'), caja(950, 40, 1200, 400));

    montar(seccion);
    await nacer();

    const [zona] = motor.instancias[0].zonas;
    const { x, y, width, height } = zona.texto;
    // Líneas de 90..300 × 50..150, con 28 px a los lados y 8 px arriba y abajo.
    expect({ x, y, width, height }).toEqual({ x: 62, y: 42, width: 266, height: 116 });
    expect(zona.tarjeta).toBe(tarjeta);
    expect(zona.panel).toBe(panel);
  });

  it('sin cajas de líneas (texto aún sin pintar) usa la caja del bloque; sin tarjeta ni panel, null', async () => {
    simularCajasDeTexto(new Map());
    const { montar } = await cargarCielo();
    const seccion = hero();
    seccion.querySelector('[data-sky-card]').remove();
    const bloque = cajaDe(seccion.querySelector('[data-sky-text]'), caja(10, 20, 410, 220));

    montar(seccion);
    await nacer();

    expect(motor.instancias[0].zonas).toEqual([{ texto: bloque, tarjeta: null, panel: null }]);
  });

  it('sin [data-sky-text] usa el bloque del h1 (antes que el de un h2); si solo hay h2, el suyo; sin títulos, null', async () => {
    simularCajasDeTexto(
      new Map([
        ['Antes', [caja(0, 0, 50, 10)]],
        ['Hola', [caja(100, 100, 200, 140)]],
        ['Mundo', [caja(100, 150, 300, 180)]],
        ['Título', [caja(40, 60, 140, 90)]],
      ])
    );
    const { montar } = await cargarCielo();
    const crear = (html) => {
      const seccion = document.createElement('section');
      seccion.innerHTML = html;
      document.body.appendChild(seccion);
      return seccion;
    };
    const textoDe = async (seccion) => {
      const controlador = montar(seccion);
      await nacer();
      const zona = motor.instancias.at(-1).zonas[0];
      controlador.destroy();
      return zona.texto && { x: zona.texto.x, y: zona.texto.y, width: zona.texto.width, height: zona.texto.height };
    };

    // El bloque entero del h1 (también el párrafo de al lado), no el bloque del h2.
    expect(await textoDe(crear('<div><h2>Antes</h2></div><div><h1>Hola</h1><p>Mundo</p></div>'))).toEqual({
      x: 72,
      y: 92,
      width: 256,
      height: 96,
    });
    expect(await textoDe(crear('<div><h2>Título</h2></div>'))).toEqual({ x: 12, y: 52, width: 156, height: 46 });
    expect(await textoDe(crear('<div><p>Solo un párrafo</p></div>'))).toBeNull();
  });

  it('las opciones text, card y panel mandan sobre los atributos (null deja sin tarjeta o sin panel)', async () => {
    simularCajasDeTexto(new Map([['Otro texto', [caja(0, 0, 100, 20)]]]));
    const { montar } = await cargarCielo();
    const seccion = hero({ panel: true });
    const texto = document.createElement('p');
    texto.textContent = 'Otro texto';
    seccion.appendChild(texto);
    const tarjeta = document.createElement('div');
    const cajaTarjeta = cajaDe(tarjeta, caja(1, 2, 3, 4));

    montar(seccion, { text: texto, card: tarjeta, panel: null });
    await nacer();

    const [zona] = motor.instancias[0].zonas;
    expect({ x: zona.texto.x, width: zona.texto.width }).toEqual({ x: -28, width: 156 });
    expect(zona.tarjeta).toBe(cajaTarjeta);
    expect(zona.panel).toBeNull();
  });

  it('con ResizeObserver observa hero, texto, tarjeta y panel; varios cambios piden un solo fotograma', async () => {
    simularCajasDeTexto(new Map());
    const tamanos = simularResizeObserver();
    const { montar } = await cargarCielo();
    const seccion = hero({ panel: true });
    const controlador = montar(seccion);
    await nacer();
    const [sky] = motor.instancias;
    const [observador] = tamanos;

    expect(observador.objetivos).toEqual([
      seccion,
      seccion.querySelector('[data-sky-text]'),
      seccion.querySelector('[data-sky-card]'),
      seccion.querySelector('[data-sky-panel]'),
    ]);
    expect(sky.zonas).toHaveLength(1);

    observador.cambiar();
    observador.cambiar();
    expect(fotos.pedir).toHaveBeenCalledTimes(1);
    expect(sky.zonas).toHaveLength(1);

    fotos.fotograma();
    expect(sky.zonas).toHaveLength(2);

    observador.cambiar();
    expect(fotos.pedir).toHaveBeenCalledTimes(2);

    controlador.destroy();
    expect(observador.desconectado).toBe(true);
  });

  it('con ResizeObserver no observa lo que no existe (hero sin texto, tarjeta ni panel)', async () => {
    const tamanos = simularResizeObserver();
    const { montar } = await cargarCielo();
    const seccion = document.createElement('section');
    document.body.appendChild(seccion);

    montar(seccion);
    await nacer();

    expect(tamanos[0].objetivos).toEqual([seccion]);
    expect(motor.instancias[0].zonas).toEqual([{ texto: null, tarjeta: null, panel: null }]);
  });

  it('sin ResizeObserver remide al cambiar la ventana; también con refreshZones y al cambiar de idioma', async () => {
    // Sin ResizeObserver de verdad: se fija aquí, no se da por hecho que jsdom no lo trae.
    vi.stubGlobal('ResizeObserver', undefined);
    simularCajasDeTexto(new Map());
    const { montar } = await cargarCielo();
    const controlador = montar(hero());
    await nacer();
    const [sky] = motor.instancias;

    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    expect(fotos.pendientes()).toBe(1);
    fotos.fotograma();
    expect(sky.zonas).toHaveLength(2);

    controlador.refreshZones();
    fotos.fotograma();
    expect(sky.zonas).toHaveLength(3);

    document.dispatchEvent(new CustomEvent('vc:langchange', { detail: { lang: 'en' } }));
    fotos.fotograma();
    expect(sky.zonas).toHaveLength(4);
  });

  it('remide cuando terminan de cargar las fuentes', async () => {
    simularCajasDeTexto(new Map());
    let fuentesListas;
    simularFuentes({ ready: new Promise((resolver) => (fuentesListas = resolver)) });
    const { montar } = await cargarCielo();
    montar(hero());
    await nacer();
    expect(fotos.pedir).not.toHaveBeenCalled();

    fuentesListas();
    await nacer();
    expect(fotos.pedir).toHaveBeenCalledTimes(1);
    fotos.fotograma();
    expect(motor.instancias[0].zonas).toHaveLength(2);
  });

  it('un document.fonts sin ready no rompe el montaje', async () => {
    simularCajasDeTexto(new Map());
    simularFuentes({});
    const { montar } = await cargarCielo();
    const controlador = montar(hero());
    await nacer();

    expect(controlador.active).toBe(true);
    expect(motor.instancias[0].zonas).toHaveLength(1);
    expect(fotos.pedir).not.toHaveBeenCalled();
  });

  it('remide al segundo de nacer (cuando terminan las entradas animadas)', async () => {
    relojFalso();
    simularCajasDeTexto(new Map());
    const { montar } = await cargarCielo();
    montar(hero());
    await nacer();

    vi.advanceTimersByTime(999);
    expect(fotos.pedir).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fotos.pedir).toHaveBeenCalledTimes(1);
  });

  it('desmontado, deja de medir: ni el fotograma pendiente, ni la ventana, ni el idioma, ni el segundo de espera', async () => {
    relojFalso();
    // Mide con la ventana (sin ResizeObserver): se fija aquí, no se da por hecho de jsdom.
    vi.stubGlobal('ResizeObserver', undefined);
    simularCajasDeTexto(new Map());
    const { montar } = await cargarCielo();
    const controlador = montar(hero());
    await nacer();
    const [sky] = motor.instancias;

    window.dispatchEvent(new Event('resize'));
    controlador.destroy();
    fotos.fotograma();
    expect(sky.zonas).toHaveLength(1);

    window.dispatchEvent(new Event('resize'));
    document.dispatchEvent(new CustomEvent('vc:langchange'));
    vi.advanceTimersByTime(5000);
    expect(fotos.pedir).toHaveBeenCalledTimes(1);
  });
});

describe('site-sky.js · pausa fuera de la vista o con la pestaña oculta', () => {
  it('observa el hero; fuera de la vista se detiene y --storm vuelve a 0; al volver sigue', async () => {
    const intersecciones = simularIntersectionObserver();
    const { montar } = await cargarCielo();
    const seccion = hero();
    montar(seccion);
    await nacer();
    const [sky] = motor.instancias;
    const [observador] = intersecciones;
    expect(observador.objetivos).toEqual([seccion]);

    sky.opts.onStorm(0.8);
    observador.entregar(entrada({ intersecta: false }));
    expect(sky.llamadas).toEqual(['start', 'stop']);
    expect(seccion.style.getPropertyValue('--storm')).toBe('0');

    observador.entregar(entrada({ alto: 300, proporcion: 0.6 }));
    expect(sky.llamadas).toEqual(['start', 'stop', 'start']);
  });

  it('con la pestaña oculta se detiene y al volver sigue solo si el hero está a la vista', async () => {
    const intersecciones = simularIntersectionObserver();
    const { montar } = await cargarCielo();
    const seccion = hero();
    montar(seccion);
    await nacer();
    const [sky] = motor.instancias;
    const visibilidad = () => document.dispatchEvent(new Event('visibilitychange'));

    ocultarPestana(true);
    visibilidad();
    expect(sky.llamadas).toEqual(['start', 'stop']);
    expect(seccion.style.getPropertyValue('--storm')).toBe('0');

    ocultarPestana(false);
    visibilidad();
    expect(sky.llamadas).toEqual(['start', 'stop', 'start']);

    intersecciones[0].entregar(entrada({ intersecta: false }));
    visibilidad();
    expect(sky.llamadas).toEqual(['start', 'stop', 'start', 'stop', 'stop']);
  });

  it('desmontado, ni la pestaña ni un aviso tardío del observador tocan el motor', async () => {
    const intersecciones = simularIntersectionObserver();
    const { montar } = await cargarCielo();
    const seccion = hero();
    const controlador = montar(seccion);
    await nacer();
    const [sky] = motor.instancias;
    const [observador] = intersecciones;

    controlador.destroy();
    expect(observador.desconectado).toBe(true);

    // Un lote ya encolado puede llegar después de disconnect().
    observador.entregar(entrada({ intersecta: false }));
    ocultarPestana(true);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(sky.llamadas).toEqual(['start', 'destroy']);
    expect(seccion.style.getPropertyValue('--storm')).toBe('');
  });
});

describe('site-sky.js · destroy', () => {
  it('libera el motor, quita la capa creada, sky-on y --storm, olvida el hero y deja montarlo de nuevo', async () => {
    const { montar, getSiteSky } = await cargarCielo();
    const seccion = hero();
    const controlador = montar(seccion);
    await nacer();
    const [sky] = motor.instancias;
    sky.opts.onStorm(0.4);

    controlador.destroy();

    expect(sky.llamadas).toEqual(['start', 'destroy']);
    expect(controlador.sky).toBeNull();
    expect(seccion.querySelector('.site-sky')).toBeNull();
    expect(seccion.classList.contains('sky-on')).toBe(false);
    expect(seccion.style.getPropertyValue('--storm')).toBe('');
    expect(getSiteSky(seccion)).toBeNull();

    const otraVez = montar(seccion);
    await nacer();
    expect(otraVez).not.toBe(controlador);
    expect(otraVez.active).toBe(true);
    expect(seccion.querySelectorAll('.site-sky')).toHaveLength(1);
  });

  it('no deja nada vivo: quita de document y de window cada escucha que puso al nacer, y el respaldo del marco ya no cierra los corchetes', async () => {
    relojFalso();
    // Se fija lo que se supone del navegador, sin fiarse de jsdom: sin ResizeObserver, el cielo
    // escucha el tamaño de la ventana, además del que escucha siempre observeVisible.
    vi.stubGlobal('ResizeObserver', undefined);
    simularIntersectionObserver();
    const { montar } = await cargarCielo();
    // Desde aquí se apunta lo que el cielo pone y quita (las llamadas siguen llegando al navegador).
    const ponerEnDocumento = vi.spyOn(document, 'addEventListener');
    const quitarDeDocumento = vi.spyOn(document, 'removeEventListener');
    const ponerEnVentana = vi.spyOn(window, 'addEventListener');
    const quitarDeVentana = vi.spyOn(window, 'removeEventListener');
    const pares = (espia) => espia.mock.calls.map(([tipo, fn]) => [tipo, fn]);
    // Solo los tipos y ordenados: en qué orden nacen las escuchas no es comportamiento del sitio.
    const tipos = (espia) => espia.mock.calls.map(([tipo]) => tipo).sort();
    const seccion = hero();

    const controlador = montar(seccion);
    await nacer();

    // Al nacer: medir (idioma y tamaño de la ventana) y pausar (pestaña oculta y margen de la cabecera).
    expect(tipos(ponerEnDocumento)).toEqual(['vc:langchange', 'visibilitychange']);
    expect(tipos(ponerEnVentana)).toEqual(['resize', 'resize']);
    expect(quitarDeDocumento).not.toHaveBeenCalled();
    expect(quitarDeVentana).not.toHaveBeenCalled();

    controlador.destroy();

    // Cada escucha puesta se quita con su misma función: ninguna sigue viva tras desmontar.
    expect(pares(quitarDeDocumento)).toHaveLength(2);
    expect(pares(quitarDeDocumento)).toEqual(expect.arrayContaining(pares(ponerEnDocumento)));
    expect(pares(quitarDeVentana)).toHaveLength(2);
    expect(pares(quitarDeVentana)).toEqual(expect.arrayContaining(pares(ponerEnVentana)));

    // Ni el respaldo del marco (2.5 s) ni el remedido (1 s) quedan pendientes: el hero desmontado no se toca.
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(SKY_INTRO_MS + 300);
    expect(seccion.querySelector('.vc-corners').classList.contains('is-closed')).toBe(false);
    expect(seccion.querySelector('.vc-frame')).toBeNull();
    expect(clases(seccion).hecho).toBe(false);
  });
});

describe('site-sky.js · observeVisible', () => {
  const UMBRALES = [
    0, 0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.175, 0.2, 0.225, 0.25, 0.275, 0.3, 0.325, 0.35, 0.375,
    0.4, 0.425, 0.45, 0.475, 0.5, 0.75, 1,
  ];

  function cabecera(posicion, alto) {
    const header = document.createElement('header');
    header.className = 'site-header';
    if (posicion) {
      header.style.position = posicion;
    }
    let altura = alto;
    Object.defineProperty(header, 'offsetHeight', { configurable: true, get: () => altura });
    document.body.prepend(header);
    return {
      header,
      cambiar(nuevaPosicion, nuevoAlto) {
        header.style.position = nuevaPosicion;
        altura = nuevoAlto;
      },
    };
  }

  function objetivo() {
    const elemento = document.createElement('section');
    document.body.appendChild(elemento);
    return elemento;
  }

  it('sin elemento no observa nada y devuelve una desconexión inocua', async () => {
    const intersecciones = simularIntersectionObserver();
    const { observeVisible } = await cargarCielo();
    const aviso = vi.fn();

    const desconectar = observeVisible(null, aviso);

    expect(desconectar).toBeTypeOf('function');
    expect(desconectar()).toBeUndefined();
    expect(intersecciones).toHaveLength(0);
    expect(aviso).not.toHaveBeenCalled();
  });

  it('sin IntersectionObserver (navegador antiguo) no avisa ni escucha el tamaño de la ventana', async () => {
    const { observeVisible } = await cargarCielo();
    const aviso = vi.fn();

    const desconectar = observeVisible(objetivo(), aviso);
    window.dispatchEvent(new Event('resize'));

    expect(fotos.pedir).not.toHaveBeenCalled();
    expect(desconectar()).toBeUndefined();
    expect(aviso).not.toHaveBeenCalled();
  });

  it('sin cabecera observa toda la ventana con umbrales cada 2.5 % hasta la mitad, 75 % y 100 %', async () => {
    const intersecciones = simularIntersectionObserver();
    const { observeVisible } = await cargarCielo();
    const elemento = objetivo();

    observeVisible(elemento, () => {});

    expect(intersecciones).toHaveLength(1);
    expect(intersecciones[0].objetivos).toEqual([elemento]);
    expect(intersecciones[0].opciones).toEqual({ rootMargin: '-0px 0px 0px 0px', threshold: UMBRALES });
  });

  it.each([
    { caso: 'pegada (sticky), redondeada', posicion: 'sticky', alto: 63.6, margen: '-64px 0px 0px 0px' },
    { caso: 'fija (fixed), redondeada', posicion: 'fixed', alto: 72.4, margen: '-72px 0px 0px 0px' },
    { caso: 'estática (móvil): no tapa nada', posicion: 'static', alto: 80, margen: '-0px 0px 0px 0px' },
    { caso: 'sin posición declarada: no tapa nada', posicion: '', alto: 80, margen: '-0px 0px 0px 0px' },
  ])('cabecera $caso → rootMargin $margen', async ({ posicion, alto, margen }) => {
    const intersecciones = simularIntersectionObserver();
    const { observeVisible } = await cargarCielo();
    cabecera(posicion, alto);

    observeVisible(objetivo(), () => {});

    expect(intersecciones[0].opciones.rootMargin).toBe(margen);
  });

  it('visible = intersecta y con 120 px a la vista o la mitad del elemento; solo avisa los cambios', async () => {
    const intersecciones = simularIntersectionObserver();
    const { observeVisible } = await cargarCielo();
    const aviso = vi.fn();
    observeVisible(objetivo(), aviso);
    const entregar = (intersecta, alto, proporcion) => intersecciones[0].entregar(entrada({ intersecta, alto, proporcion }));

    const avisos = () => aviso.mock.calls.map(([visible]) => visible);

    // No intersecta: nunca visible. Es el primer aviso, aunque sea false.
    entregar(false, 500, 1);
    expect(avisos()).toEqual([false]);
    // Asoma un borde de 119 px y menos de la mitad: sigue sin verse (sin aviso repetido).
    entregar(true, 119, 0.49);
    expect(avisos()).toEqual([false]);
    // Justo 120 px a la vista: ya se ve.
    entregar(true, 120, 0.1);
    expect(avisos()).toEqual([false, true]);
    // Un elemento bajo: con el 49 % no se ve…
    entregar(true, 10, 0.49);
    expect(avisos()).toEqual([false, true, false]);
    // …y con la mitad justa, sí.
    entregar(true, 10, 0.5);
    expect(avisos()).toEqual([false, true, false, true]);
    // Borde de 0 px que IntersectionObserver da por «intersectando»: no se ve.
    entregar(true, 0, 0);
    expect(avisos()).toEqual([false, true, false, true, false]);
  });

  it('de un lote de entradas decide la última', async () => {
    const intersecciones = simularIntersectionObserver();
    const { observeVisible } = await cargarCielo();
    const aviso = vi.fn();
    observeVisible(objetivo(), aviso);
    const fuera = entrada({ intersecta: false });
    const dentro = entrada({ alto: 400, proporcion: 1 });

    intersecciones[0].entregar(fuera, dentro);
    intersecciones[0].entregar(dentro, fuera);

    expect(aviso.mock.calls).toEqual([[true], [false]]);
  });

  it('al cambiar el tamaño rehace el margen en un fotograma, solo si la cabecera cambió', async () => {
    const intersecciones = simularIntersectionObserver();
    const { observeVisible } = await cargarCielo();
    const { cambiar } = cabecera('sticky', 64);
    const elemento = objetivo();
    const aviso = vi.fn();
    observeVisible(elemento, aviso);

    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    expect(fotos.pedir).toHaveBeenCalledTimes(1);
    fotos.fotograma();
    // Misma cabecera: se sigue con el mismo observador.
    expect(intersecciones).toHaveLength(1);
    expect(intersecciones[0].desconectado).toBe(false);

    // En móvil (≤ 760 px) la cabecera deja de ser pegada.
    cambiar('static', 64);
    window.dispatchEvent(new Event('resize'));
    fotos.fotograma();
    expect(intersecciones).toHaveLength(2);
    expect(intersecciones[0].desconectado).toBe(true);
    expect(intersecciones[1].opciones.rootMargin).toBe('-0px 0px 0px 0px');
    expect(intersecciones[1].objetivos).toEqual([elemento]);

    // El nuevo observador sigue avisando a la misma función, sin repetir el estado ya avisado.
    intersecciones[0].entregar(entrada({ alto: 300, proporcion: 1 }));
    intersecciones[1].entregar(entrada({ alto: 300, proporcion: 1 }));
    expect(aviso.mock.calls).toEqual([[true]]);
  });

  it('la desconexión desconecta el observador y deja de escuchar el tamaño de la ventana', async () => {
    const intersecciones = simularIntersectionObserver();
    const { observeVisible } = await cargarCielo();
    const desconectar = observeVisible(objetivo(), () => {});

    desconectar();
    window.dispatchEvent(new Event('resize'));

    expect(intersecciones[0].desconectado).toBe(true);
    expect(fotos.pedir).not.toHaveBeenCalled();
  });
});
