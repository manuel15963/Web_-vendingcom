/* Lector mínimo de WOFF2 para las pruebas: sin dependencias (Node trae Brotli). Saca de la fuente
   lo que las pruebas miran: los caracteres (cmap), los ejes de variación (fvar), las features
   (GSUB y GPOS) y los nombres (name). Formato: https://www.w3.org/TR/WOFF2/ */
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

/** Las etiquetas conocidas de WOFF2, por su índice en la tabla 4.1 de la especificación. */
const ETIQUETAS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep',
  'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE',
  'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt',
  'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar',
  'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
];

/** Un UIntBase128 de WOFF2 desde «pos»: { valor, pos } con la posición siguiente. */
function base128(b, pos) {
  let valor = 0;
  for (let i = 0; i < 5; i++) {
    const byte = b[pos++];
    valor = valor * 128 + (byte & 0x7f);
    if (!(byte & 0x80)) return { valor, pos };
  }
  throw new Error('UIntBase128 demasiado largo');
}

/** Las tablas de un WOFF2 (sin transformar: cmap, fvar, GSUB, GPOS y name nunca se transforman). */
export function tablasWoff2(ruta) {
  const b = readFileSync(ruta);
  if (b.toString('ascii', 0, 4) !== 'wOF2') throw new Error(`${ruta} no es WOFF2`);
  const numTablas = b.readUInt16BE(12);
  const comprimido = b.readUInt32BE(20);
  const directorio = [];
  let pos = 48;
  for (let i = 0; i < numTablas; i++) {
    const marcas = b[pos++];
    let etiqueta = ETIQUETAS[marcas & 0x3f];
    if ((marcas & 0x3f) === 63) {
      etiqueta = b.toString('ascii', pos, pos + 4);
      pos += 4;
    }
    const version = marcas >> 6;
    let largo;
    ({ valor: largo, pos } = base128(b, pos));
    const transformada = ['glyf', 'loca'].includes(etiqueta) ? version === 0 : version !== 0;
    if (transformada) ({ valor: largo, pos } = base128(b, pos));
    directorio.push({ etiqueta, largo });
  }
  const datos = brotliDecompressSync(b.subarray(pos, pos + comprimido));
  const tablas = new Map();
  let inicio = 0;
  for (const { etiqueta, largo } of directorio) {
    tablas.set(etiqueta.trim(), datos.subarray(inicio, inicio + largo));
    inicio += largo;
  }
  return tablas;
}

/** Los caracteres (puntos de código) que la fuente dibuja: subtabla Unicode de cmap (formato 4 o 12). */
export function caracteres(tablas) {
  const t = tablas.get('cmap');
  const subtablas = Array.from({ length: t.readUInt16BE(2) }, (_, i) => ({
    plataforma: t.readUInt16BE(4 + 8 * i),
    codificacion: t.readUInt16BE(6 + 8 * i),
    desplazamiento: t.readUInt32BE(8 + 8 * i),
  }));
  const elegir = (p, c) => subtablas.find((s) => s.plataforma === p && s.codificacion === c);
  const sub = elegir(3, 10) ?? elegir(0, 4) ?? elegir(3, 1) ?? elegir(0, 3);
  const o = sub.desplazamiento;
  const formato = t.readUInt16BE(o);
  const puntos = new Set();
  if (formato === 12) {
    for (let i = 0, n = t.readUInt32BE(o + 12); i < n; i++) {
      const base = o + 16 + 12 * i;
      for (let c = t.readUInt32BE(base); c <= t.readUInt32BE(base + 4); c++) puntos.add(c);
    }
  } else if (formato === 4) {
    const segmentos = t.readUInt16BE(o + 6) / 2;
    const finales = o + 14;
    const iniciales = finales + 2 * segmentos + 2;
    const deltas = iniciales + 2 * segmentos;
    const rangos = deltas + 2 * segmentos;
    for (let s = 0; s < segmentos; s++) {
      const fin = t.readUInt16BE(finales + 2 * s);
      const ini = t.readUInt16BE(iniciales + 2 * s);
      const delta = t.readInt16BE(deltas + 2 * s);
      const rango = t.readUInt16BE(rangos + 2 * s);
      for (let c = ini; c <= fin && c !== 0xffff; c++) {
        let glifo;
        if (rango === 0) {
          glifo = (c + delta) & 0xffff;
        } else {
          const g = t.readUInt16BE(rangos + 2 * s + rango + 2 * (c - ini));
          glifo = g === 0 ? 0 : (g + delta) & 0xffff;
        }
        if (glifo !== 0) puntos.add(c);
      }
    }
  } else {
    throw new Error(`cmap formato ${formato}: no se sabe leer`);
  }
  return puntos;
}

/** Los ejes de variación (fvar): [{ etiqueta, min, max }]. Vacío si la fuente no es variable. */
export function ejes(tablas) {
  const t = tablas.get('fvar');
  if (!t) return [];
  const desde = t.readUInt16BE(4);
  const tam = t.readUInt16BE(10);
  return Array.from({ length: t.readUInt16BE(8) }, (_, i) => {
    const o = desde + i * tam;
    return { etiqueta: t.toString('ascii', o, o + 4), min: t.readInt32BE(o + 4) / 65536, max: t.readInt32BE(o + 12) / 65536 };
  });
}

/** Las etiquetas de las features de una tabla GSUB o GPOS. */
export function features(tablas, tabla) {
  const t = tablas.get(tabla);
  const lista = t.readUInt16BE(6);
  return new Set(Array.from({ length: t.readUInt16BE(lista) }, (_, i) => t.toString('ascii', lista + 2 + 6 * i, lista + 6 + 6 * i)));
}

/** Los nombres (tabla name) en Windows/Unicode: Map nameID → texto. */
export function nombres(tablas) {
  const t = tablas.get('name');
  const textos = t.readUInt16BE(4);
  const salida = new Map();
  for (let i = 0, n = t.readUInt16BE(2); i < n; i++) {
    const r = 6 + 12 * i;
    if (t.readUInt16BE(r) !== 3) continue;
    const largo = t.readUInt16BE(r + 8);
    const desde = textos + t.readUInt16BE(r + 10);
    const utf16 = Buffer.from(t.subarray(desde, desde + largo)).swap16();
    salida.set(t.readUInt16BE(r + 6), utf16.toString('utf16le'));
  }
  return salida;
}
