/* Página Acceso (assets/js/features/acceso.js), primera parte: el cielo detrás de la página.
 * Cuándo nace (idioma), qué hace sin WebGL, el marco de las tarjetas, las zonas de calma que se le
 * pasan al cielo y la pausa cuando sale de la vista. Con el HTML real de pages/acceso/index.html.
 * El motor WebGL (aurora-sky.js) y observeVisible (site-sky.js) están simulados; ver apoyo-acceso.js.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cargarModulo, cargarScript } from '../apoyo/cargar.js';
import {
  $,
  ACCESO,
  ACCESO_BOOT,
  CONSULTA_MENOS_MOVIMIENTO,
  SKY_INTRO_MS,
  apuntarEscuchas,
  microtareas,
  montarPagina,
  pulsarBoton,
  reiniciarMotor,
  retirarEscuchas,
} from './apoyo-acceso.js';

const motor = vi.hoisted(() => ({ webgl: true, avisaSinWebgl: true, cielos: [], vigilancia: null }));

vi.mock('../../assets/js/features/aurora-sky.js', async () => (await import('./apoyo-acceso.js')).auroraSkyFalso(motor));
vi.mock('../../assets/js/shared/site-sky.js', async () => (await import('./apoyo-acceso.js')).siteSkyFalso(motor));

/** El marco se cierra solo si el cielo no avisa: SKY_INTRO_MS + 300. */
const RESPALDO_MARCO_MS = SKY_INTRO_MS + 300;
/** Lo que dura .frame-closing en las tarjetas: FRAME_CLOSE_MS (1600) + 400. */
const CIERRE_MARCO_MS = 2000;
/** Un fotograma de requestAnimationFrame con los relojes falsos. */
const FOTOGRAMA_MS = 16;

const preferencia = { matches: false };
/** Cajas de las líneas de texto por elemento padre (el doble de Range#getClientRects). */
let cajasDeTexto = new Map();

const raiz = () => document.documentElement;
const escenario = () => $('.acc-stage');
const tarjetas = () => Array.from(document.querySelectorAll('.acc-card'));
const cielo = () => motor.cielos.at(-1);

/** Lo que deja acceso-boot.js en <html> antes de que llegue el módulo (sin menos movimiento). */
function marcoAbiertoComoElArranque() {
  raiz().classList.add('acc-sea-wait', 'acc-frames-open');
}

async function cargarAcceso() {
  await cargarModulo(ACCESO);
  await microtareas();
  return cielo();
}

function enCierre() {
  return tarjetas().filter((tarjeta) => tarjeta.classList.contains('frame-closing')).length;
}

beforeEach(() => {
  vi.useFakeTimers();
  reiniciarMotor(motor);
  preferencia.matches = false;
  vi.stubGlobal('matchMedia', vi.fn(() => preferencia));
  // jsdom no mide texto: cada prueba dice qué cajas tienen las líneas. Los textos en blanco darían
  // una caja enorme: si se midieran, la zona de calma crecería y las pruebas lo notarían.
  cajasDeTexto = new Map();
  Range.prototype.getClientRects = function () {
    const nodo = this.startContainer;
    if (!nodo.nodeValue.trim()) {
      return [{ left: -5000, top: -5000, right: 5000, bottom: 5000 }];
    }
    return cajasDeTexto.get(nodo.parentElement) ?? [];
  };
  apuntarEscuchas();
});

afterEach(() => {
  retirarEscuchas();
  delete Range.prototype.getClientRects;
  delete document.fonts;
});

describe('acceso.js — arranque del cielo', () => {
  it('pregunta por la preferencia de menos movimiento con la consulta estándar', async () => {
    montarPagina();
    await cargarAcceso();

    expect(window.matchMedia).toHaveBeenCalledWith(CONSULTA_MENOS_MOVIMIENTO);
  });

  it('con WebGL: el cielo nace en el canvas, toma el control (data-acc-sky=on) y quita la espera del fondo', async () => {
    montarPagina();
    marcoAbiertoComoElArranque();

    const sky = await cargarAcceso();

    expect(motor.cielos).toHaveLength(1);
    expect(sky.canvas).toBe($('canvas.acc-sky'));
    expect(sky.start).toHaveBeenCalledTimes(1);
    expect(raiz().getAttribute('data-acc-sky')).toBe('on');
    expect(raiz().classList.contains('acc-sea-wait')).toBe(false);
    expect(escenario().classList.contains('sky-on')).toBe(true);
    // El marco sigue abierto hasta que llegue la luz del nacimiento.
    expect(raiz().classList.contains('acc-frames-open')).toBe(true);
    // Y empieza a vigilar si el canvas está a la vista.
    expect(motor.vigilancia.objetivo).toBe($('canvas.acc-sky'));
  });

  it('onActiveChange del motor enciende y apaga sky-on en el escenario', async () => {
    montarPagina();
    const sky = await cargarAcceso();

    sky.opciones.onActiveChange(false);
    expect(escenario().classList.contains('sky-on')).toBe(false);

    sky.opciones.onActiveChange(true);
    expect(escenario().classList.contains('sky-on')).toBe(true);
  });

  it('onStorm escribe la subtormenta en --storm con tres decimales', async () => {
    montarPagina();
    const sky = await cargarAcceso();

    sky.opciones.onStorm(0.123456);
    expect(escenario().style.getPropertyValue('--storm')).toBe('0.123');

    sky.opciones.onStorm(1);
    expect(escenario().style.getPropertyValue('--storm')).toBe('1.000');
  });

  it('sin WebGL: data-acc-sky=off, se queda el fondo CSS, el marco se cierra y no se mide ni se vigila nada', async () => {
    motor.webgl = false;
    montarPagina();
    marcoAbiertoComoElArranque();

    const sky = await cargarAcceso();

    expect(raiz().getAttribute('data-acc-sky')).toBe('off');
    expect(raiz().classList.contains('acc-sea-wait')).toBe(false);
    expect(escenario().classList.contains('sky-on')).toBe(false);
    expect(raiz().classList.contains('acc-frames-open')).toBe(false);
    expect(enCierre()).toBe(3);
    expect(sky.setZones).not.toHaveBeenCalled();
    expect(motor.vigilancia).toBeNull();

    // Sin cielo no hay respaldo del marco pendiente: a los 2.5 s no vuelve a animarse nada.
    vi.advanceTimersByTime(CIERRE_MARCO_MS);
    expect(enCierre()).toBe(0);
    vi.advanceTimersByTime(RESPALDO_MARCO_MS);
    expect(enCierre()).toBe(0);
  });

  it('sin WebGL y sin aviso del motor, el módulo cierra el marco por su cuenta', async () => {
    motor.webgl = false;
    motor.avisaSinWebgl = false;
    montarPagina();
    marcoAbiertoComoElArranque();

    await cargarAcceso();

    expect(raiz().classList.contains('acc-frames-open')).toBe(false);
    expect(enCierre()).toBe(3);
  });

  it('sin WebGL el cielo no se usa al pulsar el login: ni celebración ni carga', async () => {
    motor.webgl = false;
    montarPagina();
    const sky = await cargarAcceso();

    expect(pulsarBoton()).toBe(true);

    expect($('.acc-launch').classList.contains('is-open')).toBe(true);
    expect(sky.boost).not.toHaveBeenCalled();
    expect(sky.charge).not.toHaveBeenCalled();
  });

  it('sin escenario (.acc-stage) no toma el control: el respaldo de acceso-boot.js decide', async () => {
    montarPagina({ quitar: ['main.acc-stage'] });
    marcoAbiertoComoElArranque();

    await cargarAcceso();

    expect(raiz().hasAttribute('data-acc-sky')).toBe(false);
    expect(raiz().classList.contains('acc-sea-wait')).toBe(true);
    expect(motor.cielos).toHaveLength(0);
    // Tampoco prepara la pantalla de carga (ni bloquea la rueda en ella).
    const rueda = new Event('wheel', { cancelable: true });
    $('.acc-launch').dispatchEvent(rueda);
    expect(rueda.defaultPrevented).toBe(false);
  });

  it('con escenario pero sin canvas no nace el cielo, pero el botón del login abre igual la pantalla de carga', async () => {
    montarPagina({ quitar: ['canvas.acc-sky'] });
    marcoAbiertoComoElArranque();

    await cargarAcceso();

    expect(raiz().hasAttribute('data-acc-sky')).toBe(false);
    expect(motor.cielos).toHaveLength(0);
    expect(pulsarBoton()).toBe(true);
    expect($('.acc-launch').classList.contains('is-open')).toBe(true);
  });
});

describe('acceso.js — espera al idioma', () => {
  it('con html.i18n-pending el cielo espera; nace cuando el motor de idioma quita la clase', async () => {
    montarPagina();
    raiz().classList.add('i18n-pending');

    await cargarAcceso();

    // Ya tomó el control (el respaldo de acceso-boot.js no actuará), pero el cielo no nace a oscuras.
    expect(raiz().getAttribute('data-acc-sky')).toBe('boot');
    expect(motor.cielos).toHaveLength(0);

    // Otros cambios de clase no cuentan.
    raiz().classList.add('i18n');
    await microtareas();
    expect(motor.cielos).toHaveLength(0);

    raiz().classList.remove('i18n-pending');
    await microtareas();
    expect(motor.cielos).toHaveLength(1);
    expect(raiz().getAttribute('data-acc-sky')).toBe('on');

    // La espera máxima ya no hace nacer otro cielo.
    await vi.advanceTimersByTimeAsync(800);
    expect(motor.cielos).toHaveLength(1);
  });

  it('si el idioma no llega, a los 800 ms el cielo nace igual', async () => {
    montarPagina();
    raiz().classList.add('i18n-pending');
    await cargarAcceso();

    await vi.advanceTimersByTimeAsync(799);
    await microtareas();
    expect(motor.cielos).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    await microtareas();
    expect(motor.cielos).toHaveLength(1);
    expect(raiz().getAttribute('data-acc-sky')).toBe('on');
  });
});

describe('acceso.js — el marco de las tarjetas', () => {
  it('cuando la luz del nacimiento llega, los corchetes recorren el borde de las tres tarjetas y se limpian a los 2 s', async () => {
    montarPagina();
    marcoAbiertoComoElArranque();
    const sky = await cargarAcceso();

    sky.opciones.onIntroReachCard();

    expect(raiz().classList.contains('acc-frames-open')).toBe(false);
    expect(enCierre()).toBe(3);
    vi.advanceTimersByTime(CIERRE_MARCO_MS - 1);
    expect(enCierre()).toBe(3);
    vi.advanceTimersByTime(1);
    expect(enCierre()).toBe(0);
  });

  it('si el cielo no avisa, el marco se cierra igual a los SKY_INTRO_MS + 300 ms', async () => {
    montarPagina();
    marcoAbiertoComoElArranque();
    await cargarAcceso();

    vi.advanceTimersByTime(RESPALDO_MARCO_MS - 1);
    expect(raiz().classList.contains('acc-frames-open')).toBe(true);
    expect(enCierre()).toBe(0);

    vi.advanceTimersByTime(1);
    expect(raiz().classList.contains('acc-frames-open')).toBe(false);
    expect(enCierre()).toBe(3);
  });

  it('si el cielo avisó, el respaldo ya no cierra el marco otra vez', async () => {
    montarPagina();
    marcoAbiertoComoElArranque();
    const sky = await cargarAcceso();

    vi.advanceTimersByTime(100);
    sky.opciones.onIntroReachCard();
    vi.advanceTimersByTime(CIERRE_MARCO_MS);
    expect(enCierre()).toBe(0);

    // Pasa la hora del respaldo y un aviso repetido: nada vuelve a animarse.
    raiz().classList.add('acc-frames-open');
    vi.advanceTimersByTime(RESPALDO_MARCO_MS);
    sky.opciones.onIntroReachCard();
    expect(enCierre()).toBe(0);
    expect(raiz().classList.contains('acc-frames-open')).toBe(true);
  });

  it('con menos movimiento el marco se cierra en el acto, sin recorrer el borde', async () => {
    preferencia.matches = true;
    montarPagina();
    marcoAbiertoComoElArranque();
    const sky = await cargarAcceso();

    sky.opciones.onIntroReachCard();

    expect(raiz().classList.contains('acc-frames-open')).toBe(false);
    expect(enCierre()).toBe(0);
  });

  it('si el arranque no abrió el marco (acc-frames-open), no hay nada que animar', async () => {
    montarPagina();
    raiz().classList.add('acc-sea-wait');
    const sky = await cargarAcceso();

    sky.opciones.onIntroReachCard();

    expect(enCierre()).toBe(0);
  });
});

describe('acceso.js — zonas de calma del cielo', () => {
  it('mide solo las líneas del título y su texto (con 28 px / 8 px de margen) y las cajas del flujo y de la demostración', async () => {
    montarPagina();
    cajasDeTexto.set($('.acc-hero-copy .eyebrow'), [{ left: 110, top: 150, right: 300, bottom: 170 }]);
    cajasDeTexto.set($('.acc-hero-copy h1'), [{ left: 100, top: 180, right: 520, bottom: 230 }]);
    cajasDeTexto.set($('.acc-hero-copy .vc-accent'), [{ left: 100, top: 230, right: 400, bottom: 280 }]);
    cajasDeTexto.set($('.acc-hero-text'), [
      { left: 100, top: 300, right: 690, bottom: 330 },
      { left: 100, top: 330, right: 450, bottom: 360 },
    ]);
    const cajaFlujo = { left: 0, top: 400, width: 900, height: 300 };
    const cajaDemo = { left: 0, top: 750, width: 900, height: 200 };
    vi.spyOn($('.acc-flow'), 'getBoundingClientRect').mockReturnValue(cajaFlujo);
    vi.spyOn($('.acc-card--demo'), 'getBoundingClientRect').mockReturnValue(cajaDemo);

    const sky = await cargarAcceso();

    expect(sky.setZones).toHaveBeenCalledTimes(1);
    const [texto, tarjeta, panel] = sky.setZones.mock.calls[0];
    expect(texto).toBeInstanceOf(DOMRect);
    // x: 100 − 28; y: 150 − 8; ancho: (690 − 100) + 2·28; alto: (360 − 150) + 2·8.
    expect({ x: texto.x, y: texto.y, width: texto.width, height: texto.height }).toEqual({ x: 72, y: 142, width: 646, height: 226 });
    expect(tarjeta).toBe(cajaFlujo);
    expect(panel).toBe(cajaDemo);
  });

  it.each([
    ['ninguna línea tiene caja', []],
    ['las líneas no tienen alto', [{ left: 100, top: 200, right: 500, bottom: 200 }]],
    ['las líneas no tienen ancho', [{ left: 300, top: 200, right: 300, bottom: 240 }]],
  ])('si %s, la zona del texto es la caja del bloque entero', async (_caso, cajas) => {
    montarPagina();
    cajasDeTexto.set($('.acc-hero-copy h1'), cajas);
    const cajaBloque = { left: 80, top: 140, width: 700, height: 260 };
    vi.spyOn($('.acc-hero-copy'), 'getBoundingClientRect').mockReturnValue(cajaBloque);

    const sky = await cargarAcceso();

    expect(sky.setZones.mock.calls[0][0]).toBe(cajaBloque);
  });

  it('sin título, flujo ni demostración en la página, las zonas van vacías (null) y solo se observa el escenario', async () => {
    const observados = [];
    vi.stubGlobal('ResizeObserver', class {
      observe(elemento) {
        observados.push(elemento);
      }
    });
    montarPagina({ quitar: ['.acc-hero-copy', '.acc-flow', '.acc-card--demo'] });

    const sky = await cargarAcceso();

    expect(sky.setZones).toHaveBeenCalledWith(null, null, null);
    expect(observados).toEqual([escenario()]);
  });

  it('vuelve a medir cuando cambian de tamaño (ResizeObserver) o de idioma, una sola vez por fotograma', async () => {
    const observadores = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(alCambiar) {
        this.alCambiar = alCambiar;
        this.observados = [];
        observadores.push(this);
      }

      observe(elemento) {
        this.observados.push(elemento);
      }
    });
    montarPagina();
    const sky = await cargarAcceso();

    expect(observadores).toHaveLength(1);
    expect(observadores[0].observados).toEqual([escenario(), $('.acc-hero-copy'), $('.acc-flow'), $('.acc-card--demo')]);
    expect(sky.setZones).toHaveBeenCalledTimes(1);

    observadores[0].alCambiar([]);
    observadores[0].alCambiar([]);
    document.dispatchEvent(new Event('vc:langchange'));
    expect(sky.setZones).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(sky.setZones).toHaveBeenCalledTimes(2);

    // Con ResizeObserver no hace falta escuchar el resize de la ventana.
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(sky.setZones).toHaveBeenCalledTimes(2);
  });

  it('un cambio de idioma por sí solo (sin cambio de tamaño) vuelve a medir en el fotograma siguiente: la calma sigue al título traducido', async () => {
    montarPagina();
    const titulo = $('.acc-hero-copy h1');
    cajasDeTexto.set(titulo, [{ left: 100, top: 180, right: 420, bottom: 230 }]);
    const sky = await cargarAcceso();
    const zonaDelTexto = (llamada) => {
      const { x, y, width, height } = sky.setZones.mock.calls[llamada][0];
      return { x, y, width, height };
    };
    // x: 100 − 28; y: 180 − 8; ancho: (420 − 100) + 2·28; alto: (230 − 180) + 2·8.
    expect(zonaDelTexto(0)).toEqual({ x: 72, y: 172, width: 376, height: 66 });

    // En inglés el título ocupa más: su línea se alarga y el acento baja a una segunda línea.
    cajasDeTexto.set(titulo, [{ left: 100, top: 180, right: 610, bottom: 230 }]);
    cajasDeTexto.set($('.acc-hero-copy .vc-accent'), [{ left: 100, top: 230, right: 470, bottom: 280 }]);
    document.dispatchEvent(new Event('vc:langchange'));

    // No se mide en el acto, sino en el fotograma siguiente, y con las cajas del texto traducido.
    expect(sky.setZones).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(sky.setZones).toHaveBeenCalledTimes(2);
    // ancho: (610 − 100) + 2·28; alto: (280 − 180) + 2·8.
    expect(zonaDelTexto(1)).toEqual({ x: 72, y: 172, width: 566, height: 116 });
  });

  it('cada cambio vuelve a medir, no solo el primero: tras medir, el siguiente cambio pide otro fotograma con las cajas de ese momento', async () => {
    const observadores = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(alCambiar) {
        this.alCambiar = alCambiar;
        observadores.push(this);
      }

      observe() {}
    });
    montarPagina();
    let cajaFlujo = { left: 0, top: 400, width: 900, height: 300 };
    vi.spyOn($('.acc-flow'), 'getBoundingClientRect').mockImplementation(() => cajaFlujo);
    const sky = await cargarAcceso();
    expect(sky.setZones).toHaveBeenCalledTimes(1);

    // Tres cambios de tamaño seguidos (p. ej. al girar el móvil), cada uno medido en su fotograma.
    for (const [vuelta, ancho] of [700, 500, 360].entries()) {
      cajaFlujo = { left: 0, top: 400, width: ancho, height: 300 };
      observadores[0].alCambiar([]);
      expect(sky.setZones).toHaveBeenCalledTimes(vuelta + 1);
      vi.advanceTimersByTime(FOTOGRAMA_MS);
      expect(sky.setZones).toHaveBeenCalledTimes(vuelta + 2);
      expect(sky.setZones.mock.lastCall[1]).toBe(cajaFlujo);
    }

    // Y después, un cambio de idioma también vuelve a medir.
    document.dispatchEvent(new Event('vc:langchange'));
    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(sky.setZones).toHaveBeenCalledTimes(5);
  });

  it('sin ResizeObserver escucha el resize de la ventana', async () => {
    montarPagina();
    const sky = await cargarAcceso();

    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(FOTOGRAMA_MS);

    expect(sky.setZones).toHaveBeenCalledTimes(2);
  });

  it('vuelve a medir al terminar las entradas animadas (1 s después de nacer)', async () => {
    montarPagina();
    const sky = await cargarAcceso();

    vi.advanceTimersByTime(1000);
    expect(sky.setZones).toHaveBeenCalledTimes(1);

    // A los 1000 ms se pide la medida para el fotograma siguiente.
    vi.advanceTimersByTime(FOTOGRAMA_MS);
    expect(sky.setZones).toHaveBeenCalledTimes(2);
  });

  it('vuelve a medir cuando la fuente termina de cargar (document.fonts.ready)', async () => {
    document.fonts = { ready: Promise.resolve() };
    montarPagina();
    const sky = await cargarAcceso();

    vi.advanceTimersByTime(FOTOGRAMA_MS);

    expect(sky.setZones).toHaveBeenCalledTimes(2);
  });

  it('con document.fonts sin ready no espera a la fuente (y no falla)', async () => {
    document.fonts = {};
    montarPagina();
    const sky = await cargarAcceso();

    vi.advanceTimersByTime(FOTOGRAMA_MS);

    expect(sky.setZones).toHaveBeenCalledTimes(1);
  });
});

describe('acceso.js — el cielo fuera de la vista', () => {
  it('al salir de la vista se detiene y apaga la subtormenta; al volver sigue', async () => {
    montarPagina();
    const sky = await cargarAcceso();
    sky.opciones.onStorm(0.8);

    motor.vigilancia.alCambiar(false);
    expect(sky.stop).toHaveBeenCalledTimes(1);
    expect(escenario().style.getPropertyValue('--storm')).toBe('0');
    expect(sky.start).toHaveBeenCalledTimes(1);

    motor.vigilancia.alCambiar(true);
    expect(sky.start).toHaveBeenCalledTimes(2);
    expect(sky.stop).toHaveBeenCalledTimes(1);
  });

  it('con el cielo fuera de la vista, pulsar el login no lo celebra; a la vista, sí (boost + charge)', async () => {
    montarPagina();
    const sky = await cargarAcceso();

    motor.vigilancia.alCambiar(false);
    pulsarBoton();
    expect(sky.boost).not.toHaveBeenCalled();
    expect(sky.charge).not.toHaveBeenCalledWith(true);

    // Esc cierra la pantalla de carga; el cielo vuelve a la vista y se pulsa otra vez.
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    motor.vigilancia.alCambiar(true);
    pulsarBoton();
    expect(sky.boost).toHaveBeenCalledTimes(1);
    expect(sky.charge).toHaveBeenCalledWith(true);
  });
});

describe('acceso-boot.js + acceso.js', () => {
  it('cuando el módulo toma el control, el respaldo de 3.2 s no deshace nada y el marco se cierra con el cielo', async () => {
    montarPagina();
    raiz().classList.add('i18n-pending');
    await cargarScript(ACCESO_BOOT);
    await cargarAcceso();
    expect(raiz().classList.contains('acc-frames-open')).toBe(true);

    // El idioma no llega: el cielo nace a los 800 ms y su respaldo del marco es a los 800 + 2500.
    await vi.advanceTimersByTimeAsync(800);
    await microtareas();
    expect(motor.cielos).toHaveLength(1);

    vi.advanceTimersByTime(3200 - 800);
    expect(raiz().classList.contains('acc-frames-open')).toBe(true);
    expect(enCierre()).toBe(0);

    vi.advanceTimersByTime(800 + RESPALDO_MARCO_MS - 3200);
    expect(raiz().classList.contains('acc-frames-open')).toBe(false);
    expect(enCierre()).toBe(3);
  });
});
