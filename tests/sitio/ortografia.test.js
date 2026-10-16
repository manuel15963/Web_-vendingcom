/* Ortografía de los textos que se ven: palabras que en español siempre llevan tilde o eñe y
   que se colaron sin ellas (el panel de la demo tenía «Operacion», «Maquinas activas»,
   «Contrasena cambiada»… copiados del aplicativo). Se revisan los nodos de texto y los atributos
   que se leen (alt, title, placeholder, aria-label) de todas las páginas, en español: el inglés
   vive en los diccionarios. */
import { describe, expect, it } from 'vitest';
import { archivos, documento } from './apoyo-sitio.js';

/** Sin tilde → con tilde. Solo palabras que no existen sin ella en español. */
const CORRECTAS = {
  administracion: 'administración', aplicacion: 'aplicación', categoria: 'categoría', codigo: 'código',
  configuracion: 'configuración', contrasena: 'contraseña', demostracion: 'demostración', dia: 'día',
  electronico: 'electrónico', gestion: 'gestión', informacion: 'información', instalacion: 'instalación',
  maquina: 'máquina', maquinas: 'máquinas', modulo: 'módulo', modulos: 'módulos', numero: 'número',
  operacion: 'operación', pagina: 'página', recaudacion: 'recaudación', sanchez: 'Sánchez', sesion: 'sesión', tambien: 'también',
  telefono: 'teléfono', ubicacion: 'ubicación', ultimo: 'último',
};

// docs/legacy guarda el HTML inicial del proyecto tal cual, por trazabilidad: no se toca.
const PAGINAS = archivos('.html').filter((ruta) => !ruta.startsWith('docs/legacy/'));

function textosVisibles(ruta) {
  const doc = documento(ruta);
  doc.querySelectorAll('script, style').forEach((nodo) => nodo.remove());
  const textos = [];
  const recorrido = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */);
  while (recorrido.nextNode()) {
    textos.push(recorrido.currentNode.textContent);
  }
  for (const elemento of doc.querySelectorAll('[alt], [title], [placeholder], [aria-label]')) {
    for (const atributo of ['alt', 'title', 'placeholder', 'aria-label']) {
      if (elemento.hasAttribute(atributo)) textos.push(elemento.getAttribute(atributo));
    }
  }
  textos.push(doc.title);
  return textos;
}

describe('ortografía de los textos visibles', () => {
  it.each(PAGINAS)('%s: sin palabras a las que les falte la tilde o la eñe', (ruta) => {
    const faltas = new Set();
    for (const texto of textosVisibles(ruta)) {
      for (const palabra of texto.match(/[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+/g) ?? []) {
        const correcta = CORRECTAS[palabra.toLowerCase()];
        if (correcta) faltas.add(`${palabra} → ${correcta}`);
      }
    }
    expect([...faltas]).toEqual([]);
  });
});
