/* Motor de idioma (assets/js/core/i18n.js): traducción de textos y atributos, la API global
   (vcLang, vcT, vcSetLang, vcApplyI18n), la preferencia guardada y el aviso 'vc:langchange'. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CLAVE_IDIOMA,
  cargarMotor,
  escucharCambios,
  escucharErrores,
  limpiarIdioma,
  observarCambios,
  simularEstadoDeCarga,
} from '../apoyo/idioma.js';

const DICCIONARIO = {
  'pruebas.inicio': 'Home',
  'pruebas.enviar': 'Send request',
  'pruebas.vision': ['Fewer isolated tasks.', 'More connected decisions.'],
  'pruebas.uno': ['Only one'],
  'pruebas.correo': 'you@company.com',
  'pruebas.correoAria': 'Email',
  'pruebas.ayuda': 'Help',
  'pruebas.lista': ['not', 'a string'],
  'pruebas.saludo': 'Hi {nombre}, you have {cantidad} routes',
};

const html = document.documentElement;
const $ = (selector) => document.querySelector(selector);

afterEach(() => {
  limpiarIdioma();
});

describe('i18n.js · arranque', () => {
  it('sin idioma guardado deja el HTML español intacto, no guarda nada y no avisa', async () => {
    const cambios = escucharCambios();
    const guardar = vi.spyOn(Storage.prototype, 'setItem');
    const marcado = '<p data-i18n="pruebas.inicio">Inicio</p><input data-i18n-attr="placeholder:pruebas.correo" placeholder="tu@empresa.com">';
    document.body.innerHTML = marcado;
    const observador = observarCambios();

    await cargarMotor({ diccionario: DICCIONARIO });

    expect(html.lang).toBe('es');
    expect(window.vcLang()).toBe('es');
    expect(html.classList.contains('i18n')).toBe(true);
    expect(document.body.innerHTML).toBe(marcado);
    expect(observador.takeRecords()).toEqual([]);
    expect(guardar).not.toHaveBeenCalled();
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBeNull();
    expect(cambios).toEqual([]);
  });

  it('con inglés guardado traduce al cargar, avisa una vez y no vuelve a escribir la preferencia', async () => {
    localStorage.setItem(CLAVE_IDIOMA, 'en');
    const cambios = escucharCambios();
    const guardar = vi.spyOn(Storage.prototype, 'setItem');
    html.classList.add('i18n-pending');

    await cargarMotor({ diccionario: DICCIONARIO, marcado: '<a data-i18n="pruebas.inicio">Inicio</a>' });

    expect(html.lang).toBe('en');
    expect(window.vcLang()).toBe('en');
    expect($('a').textContent).toBe('Home');
    expect(cambios).toEqual(['en']);
    expect(guardar).not.toHaveBeenCalled();
    // La página ya estaba cargada (readyState 'complete'): el contenido se muestra enseguida.
    expect(html.classList.contains('i18n-pending')).toBe(false);
  });

  it('un valor guardado que no es "en" cuenta como español', async () => {
    const cambios = escucharCambios();

    await cargarMotor({ guardado: 'fr', diccionario: DICCIONARIO, marcado: '<a data-i18n="pruebas.inicio">Inicio</a>' });

    expect(html.lang).toBe('es');
    expect($('a').textContent).toBe('Inicio');
    expect(cambios).toEqual([]);
  });

  it('si la página aún se está cargando, el contenido sigue escondido hasta DOMContentLoaded', async () => {
    simularEstadoDeCarga('loading');
    html.classList.add('i18n-pending');

    await cargarMotor({ guardado: 'en', diccionario: DICCIONARIO, marcado: '<a data-i18n="pruebas.inicio">Inicio</a>' });

    // Ya traducido, pero aún sin enseñar: faltan los scripts de página con defer.
    expect($('a').textContent).toBe('Home');
    expect(html.classList.contains('i18n-pending')).toBe(true);

    document.dispatchEvent(new Event('DOMContentLoaded'));
    expect(html.classList.contains('i18n-pending')).toBe(false);
  });

  it('con el almacenamiento bloqueado arranca en español y el cambio de idioma funciona igual (sin guardarse)', async () => {
    const errores = escucharErrores();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Acceso denegado', 'SecurityError');
    });
    const guardar = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Acceso denegado', 'SecurityError');
    });

    await cargarMotor({ diccionario: DICCIONARIO, marcado: '<a data-i18n="pruebas.inicio">Inicio</a>' });
    expect(html.lang).toBe('es');

    window.vcSetLang('en');

    expect(guardar).toHaveBeenCalledWith(CLAVE_IDIOMA, 'en');
    expect(html.lang).toBe('en');
    expect($('a').textContent).toBe('Home');
    expect(errores).toEqual([]);
  });
});

describe('i18n.js · textos (data-i18n)', () => {
  it('cambia solo los nodos de texto directos y conserva los hijos y los espacios de los extremos', async () => {
    await cargarMotor({
      diccionario: DICCIONARIO,
      marcado: '<button data-i18n="pruebas.enviar"><svg class="icono"></svg> Enviar solicitud <span class="flecha">→</span></button>',
    });
    const boton = $('button');
    const icono = boton.querySelector('svg');
    const flecha = boton.querySelector('.flecha');

    window.vcSetLang('en');

    expect(boton.textContent).toBe(' Send request →');
    expect(boton.childNodes[1].nodeValue).toBe(' Send request ');
    expect(boton.querySelector('svg')).toBe(icono);
    expect(boton.querySelector('.flecha')).toBe(flecha);
    expect(flecha.textContent).toBe('→');
  });

  it('con varios nodos de texto la traducción es una lista: uno por nodo y en orden', async () => {
    await cargarMotor({
      diccionario: DICCIONARIO,
      marcado: '<h2 data-i18n="pruebas.vision">Menos tareas aisladas.<br>Más decisiones conectadas.</h2>',
    });

    window.vcSetLang('en');

    const h2 = $('h2');
    expect(h2.childNodes[0].nodeValue).toBe('Fewer isolated tasks.');
    expect(h2.childNodes[1].nodeName).toBe('BR');
    expect(h2.childNodes[2].nodeValue).toBe('More connected decisions.');
  });

  it('si la lista trae menos partes que nodos, los nodos sin traducción se quedan en español', async () => {
    await cargarMotor({
      diccionario: DICCIONARIO,
      marcado: '<p data-i18n="pruebas.uno">Primero<br>Segundo</p>',
    });

    window.vcSetLang('en');

    expect($('p').childNodes[0].nodeValue).toBe('Only one');
    expect($('p').childNodes[2].nodeValue).toBe('Segundo');
  });

  it('ignora los nodos de solo espacios y los comentarios al contar los textos', async () => {
    await cargarMotor({
      diccionario: DICCIONARIO,
      marcado: '<p data-i18n="pruebas.inicio">\n  <!-- nota -->\n  Inicio\n</p>',
    });

    window.vcSetLang('en');

    const p = $('p');
    expect(p.childNodes[0].nodeValue).toBe('\n  ');
    expect(p.childNodes[1].nodeType).toBe(Node.COMMENT_NODE);
    expect(p.childNodes[2].nodeValue).toBe('\n  Home\n');
  });

  it('una clave que no está en el diccionario deja el español aunque la página esté en inglés', async () => {
    await cargarMotor({
      guardado: 'en',
      diccionario: DICCIONARIO,
      marcado: '<p data-i18n="pruebas.noExiste">Sin traducir</p><p data-i18n="toString">Heredada</p>',
    });

    const [sinClave, heredada] = document.querySelectorAll('p');
    expect(html.lang).toBe('en');
    expect(sinClave.textContent).toBe('Sin traducir');
    // Una propiedad heredada de Object (toString) no cuenta como traducción.
    expect(heredada.textContent).toBe('Heredada');
  });

  it('sin diccionario cargado la página en inglés sigue mostrando el español', async () => {
    await cargarMotor({ guardado: 'en', marcado: '<p data-i18n="pruebas.inicio">Inicio</p>' });

    expect(html.lang).toBe('en');
    expect($('p').textContent).toBe('Inicio');
  });

  it('al volver a español repone el texto original aunque otro script lo haya cambiado entretanto', async () => {
    await cargarMotor({ diccionario: DICCIONARIO, marcado: '<button data-i18n="pruebas.enviar">Enviar</button>' });
    const boton = $('button');

    boton.firstChild.nodeValue = 'Enviando…';
    window.vcSetLang('en');
    expect(boton.textContent).toBe('Send request');

    window.vcSetLang('es');
    expect(boton.textContent).toBe('Enviar');
  });

  it('un nodo de texto que apareció después de guardar el original no se toca', async () => {
    await cargarMotor({ diccionario: DICCIONARIO, marcado: '<p data-i18n="pruebas.vision">Menos tareas aisladas.</p>' });
    const p = $('p');
    p.append(document.createElement('br'), 'Añadido por otro script');

    window.vcSetLang('en');

    expect(p.childNodes[0].nodeValue).toBe('Fewer isolated tasks.');
    expect(p.childNodes[2].nodeValue).toBe('Añadido por otro script');
  });

  it('volver a aplicar el mismo idioma no reescribe ningún texto ni atributo', async () => {
    await cargarMotor({
      guardado: 'en',
      diccionario: DICCIONARIO,
      marcado: '<a data-i18n="pruebas.inicio">Inicio</a><input data-i18n-attr="placeholder:pruebas.correo" placeholder="tu@empresa.com">',
    });
    const observador = observarCambios();

    window.vcApplyI18n();
    window.vcSetLang('en');

    expect(observador.takeRecords()).toEqual([]);
    expect($('a').textContent).toBe('Home');
  });
});

describe('i18n.js · atributos (data-i18n-attr)', () => {
  it('traduce varios atributos y al volver a español repone los originales', async () => {
    await cargarMotor({
      diccionario: DICCIONARIO,
      marcado: '<input data-i18n-attr="placeholder:pruebas.correo; aria-label:pruebas.correoAria" placeholder="tu@empresa.com" aria-label="Correo">',
    });
    const campo = $('input');

    window.vcSetLang('en');
    expect(campo.getAttribute('placeholder')).toBe('you@company.com');
    expect(campo.getAttribute('aria-label')).toBe('Email');

    window.vcSetLang('es');
    expect(campo.getAttribute('placeholder')).toBe('tu@empresa.com');
    expect(campo.getAttribute('aria-label')).toBe('Correo');
  });

  it('un atributo que en español no existe se pone en inglés y se quita al volver', async () => {
    await cargarMotor({ diccionario: DICCIONARIO, marcado: '<button data-i18n-attr="title:pruebas.ayuda">?</button>' });
    const boton = $('button');

    window.vcSetLang('en');
    expect(boton.getAttribute('title')).toBe('Help');

    window.vcSetLang('es');
    expect(boton.hasAttribute('title')).toBe(false);
  });

  it('sin traducción de texto (clave ausente o lista) el atributo conserva el español', async () => {
    await cargarMotor({
      guardado: 'en',
      diccionario: DICCIONARIO,
      marcado: '<img alt="Logotipo" title="Inicio" data-i18n-attr="alt:pruebas.noExiste; title:pruebas.lista">',
    });

    expect($('img').getAttribute('alt')).toBe('Logotipo');
    expect($('img').getAttribute('title')).toBe('Inicio');
  });

  it('descarta los pares mal escritos y aplica los buenos sin romper nada', async () => {
    const errores = escucharErrores();
    await cargarMotor({
      guardado: 'en',
      diccionario: DICCIONARIO,
      marcado: '<a href="#" title="Ayuda" data-i18n-attr="sinDosPuntos; :pruebas.ayuda; title: ; ;aria-label : pruebas.correoAria">x</a>',
    });

    const enlace = $('a');
    expect(enlace.getAttribute('aria-label')).toBe('Email');
    expect(enlace.getAttribute('title')).toBe('Ayuda');
    expect(enlace.hasAttribute('sinDosPuntos')).toBe(false);
    expect(Array.from(enlace.attributes, (atributo) => atributo.name).sort()).toEqual(
      ['aria-label', 'data-i18n-attr', 'href', 'title'],
    );
    expect(errores).toEqual([]);
  });

  it('guarda el original al arrancar: si otro script cambia el atributo, volver a español lo repone', async () => {
    await cargarMotor({
      diccionario: DICCIONARIO,
      marcado: '<input data-i18n-attr="placeholder:pruebas.correo" placeholder="tu@empresa.com">',
    });
    const campo = $('input');

    campo.setAttribute('placeholder', 'Escribiendo…');
    window.vcSetLang('en');
    window.vcSetLang('es');

    expect(campo.getAttribute('placeholder')).toBe('tu@empresa.com');
  });
});

describe('i18n.js · API global', () => {
  it('vcSetLang cambia el idioma, lo guarda, avisa con vc:langchange y marca el selector', async () => {
    const cambios = escucharCambios();
    await cargarMotor({
      diccionario: DICCIONARIO,
      marcado: '<div class="lang-switch"><button class="lang-option" data-lang="es">ES</button><button class="lang-option" data-lang="en">EN</button></div>',
    });
    const [es, en] = document.querySelectorAll('.lang-option');

    window.vcSetLang('en');

    expect(html.lang).toBe('en');
    expect(window.vcLang()).toBe('en');
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBe('en');
    expect(cambios).toEqual(['en']);
    expect(en.getAttribute('aria-pressed')).toBe('true');
    expect(es.getAttribute('aria-pressed')).toBe('false');
  });

  it('vcSetLang con el idioma que ya está no vuelve a avisar, y un idioma desconocido es español', async () => {
    const cambios = escucharCambios();
    await cargarMotor({ diccionario: DICCIONARIO });

    window.vcSetLang('en');
    window.vcSetLang('en');
    window.vcSetLang('fr');

    expect(cambios).toEqual(['en', 'es']);
    expect(html.lang).toBe('es');
    expect(localStorage.getItem(CLAVE_IDIOMA)).toBe('es');
  });

  it('vcApplyI18n(raiz) retraduce solo ese trozo; sin raíz, toda la página', async () => {
    await cargarMotor({
      guardado: 'en',
      diccionario: DICCIONARIO,
      marcado: '<button id="enviar" data-i18n="pruebas.enviar">Enviar</button><section><a data-i18n="pruebas.inicio">Inicio</a></section>',
    });
    const boton = $('#enviar');
    const enlace = $('section a');

    // Otro script restaura a mano el español de los dos (p. ej. al terminar un envío).
    boton.firstChild.nodeValue = 'Enviar';
    enlace.firstChild.nodeValue = 'Inicio';

    window.vcApplyI18n(boton);
    expect(boton.textContent).toBe('Send request');
    expect(enlace.textContent).toBe('Inicio');

    window.vcApplyI18n($('section'));
    expect(enlace.textContent).toBe('Home');

    boton.firstChild.nodeValue = 'Enviar';
    window.vcApplyI18n();
    expect(boton.textContent).toBe('Send request');
  });

  it('vcApplyI18n en español repone el original del trozo', async () => {
    await cargarMotor({ diccionario: DICCIONARIO, marcado: '<button data-i18n="pruebas.enviar">Enviar</button>' });
    const boton = $('button');

    boton.firstChild.nodeValue = 'Enviando…';
    window.vcApplyI18n(boton);

    expect(boton.textContent).toBe('Enviar');
  });

  describe('vcT(clave, textoEs, params)', () => {
    it('en español devuelve el texto español con los parámetros puestos', async () => {
      await cargarMotor({ diccionario: DICCIONARIO });

      expect(window.vcT('pruebas.saludo', 'Hola {nombre}, tienes {cantidad} rutas', { nombre: 'Ana', cantidad: 3 }))
        .toBe('Hola Ana, tienes 3 rutas');
    });

    it('en inglés devuelve la traducción con los parámetros puestos', async () => {
      await cargarMotor({ guardado: 'en', diccionario: DICCIONARIO });

      expect(window.vcT('pruebas.saludo', 'Hola {nombre}, tienes {cantidad} rutas', { nombre: 'Ana', cantidad: 0 }))
        .toBe('Hi Ana, you have 0 routes');
    });

    it('en inglés, sin traducción de texto (clave ausente, heredada o lista) usa el español', async () => {
      await cargarMotor({ guardado: 'en', diccionario: DICCIONARIO });

      expect(window.vcT('pruebas.noExiste', 'Sin traducir')).toBe('Sin traducir');
      expect(window.vcT('toString', 'Heredada')).toBe('Heredada');
      expect(window.vcT('pruebas.lista', 'Una lista no es un texto')).toBe('Una lista no es un texto');
    });

    it('sin parámetros no toca las marcas, y una marca sin valor (ausente, null o undefined) se queda', async () => {
      await cargarMotor({ diccionario: DICCIONARIO });

      expect(window.vcT('k', 'Total {n}')).toBe('Total {n}');
      expect(window.vcT('k', '{a}-{b}-{c}-{d}', { a: null, b: undefined, d: false })).toBe('{a}-{b}-{c}-false');
    });

    it('sigue el idioma del momento', async () => {
      await cargarMotor({ diccionario: DICCIONARIO });

      expect(window.vcT('pruebas.inicio', 'Inicio')).toBe('Inicio');
      window.vcSetLang('en');
      expect(window.vcT('pruebas.inicio', 'Inicio')).toBe('Home');
    });
  });
});

describe('i18n.js · otras pestañas y caché del navegador', () => {
  it('si otra pestaña cambia el idioma, esta lo sigue sin volver a guardarlo', async () => {
    const cambios = escucharCambios();
    await cargarMotor({ diccionario: DICCIONARIO, marcado: '<a data-i18n="pruebas.inicio">Inicio</a>' });
    const guardar = vi.spyOn(Storage.prototype, 'setItem');

    window.dispatchEvent(new StorageEvent('storage', { key: CLAVE_IDIOMA, newValue: 'en' }));

    expect(html.lang).toBe('en');
    expect($('a').textContent).toBe('Home');
    expect(cambios).toEqual(['en']);
    expect(guardar).not.toHaveBeenCalled();

    // La otra pestaña borró la preferencia: vuelve a español.
    window.dispatchEvent(new StorageEvent('storage', { key: CLAVE_IDIOMA, newValue: null }));
    expect(html.lang).toBe('es');
    expect($('a').textContent).toBe('Inicio');
  });

  it('los cambios de otras claves del almacenamiento no afectan al idioma', async () => {
    const cambios = escucharCambios();
    await cargarMotor({ diccionario: DICCIONARIO });

    window.dispatchEvent(new StorageEvent('storage', { key: 'otra_clave', newValue: 'en' }));

    expect(html.lang).toBe('es');
    expect(cambios).toEqual([]);
  });

  it('al volver atrás a una página de la caché aplica el idioma guardado si cambió', async () => {
    const cambios = escucharCambios();
    await cargarMotor({ diccionario: DICCIONARIO, marcado: '<a data-i18n="pruebas.inicio">Inicio</a>' });

    localStorage.setItem(CLAVE_IDIOMA, 'en');
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));

    expect(html.lang).toBe('en');
    expect($('a').textContent).toBe('Home');
    expect(cambios).toEqual(['en']);
  });

  it('desde la caché con el mismo idioma, o en una carga normal, no hace nada', async () => {
    const cambios = escucharCambios();
    await cargarMotor({ guardado: 'en', diccionario: DICCIONARIO });
    cambios.length = 0;

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    expect(cambios).toEqual([]);

    localStorage.setItem(CLAVE_IDIOMA, 'es');
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }));
    expect(html.lang).toBe('en');
    expect(cambios).toEqual([]);
  });
});
