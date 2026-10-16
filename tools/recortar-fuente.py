"""Recorta la fuente del sitio (assets/fonts/inter-variable.woff2) a lo que el sitio usa.

    python3 tools/recortar-fuente.py

Parte de tools/fuentes/inter-variable-latin.woff2: Inter variable con el subconjunto «latin» de
Google Fonts (230 caracteres), la que el sitio servía antes del recorte (48 KB → 31 KB).

Necesita fontTools y brotli (solo para quien regenera la fuente; el sitio no tiene build):
    pip install fonttools brotli

Qué se queda:
  · Los caracteres de CARACTERES (abajo): todo el ASCII, el español completo (á é í ó ú ü ñ y sus
    mayúsculas, ¿ ¡ « »), la puntuación tipográfica (comillas, rayas, …, •) y lo que el sitio usa
    (©, °, ·, ×, ‹ ›, −). El contorno y el ancho de cada uno no cambian.
  · El eje de peso (wght 100–900): sigue siendo una fuente variable.
  · Las features que el navegador aplica solas (calt, ccmp, locl, kern, mark, mkmk) y tnum, que
    pide el CSS (font-variant-numeric: tabular-nums).
  · Todos los nombres del archivo, con el aviso de copyright y la licencia (OFL 1.1).
Qué se va:
  · Los caracteres de latin que el sitio no escribe (ç, ö, å, Œ…) y los glifos a los que ya no se
    llega desde ningún carácter ni feature de las de arriba.
  · Las features de fracciones y numeradores (frac, dnom, numr) y pnum: el sitio no las pide.

Si el sitio empieza a escribir un carácter que la fuente no tiene, tests/sitio/fuente.test.js falla
y dice cuál: se añade a CARACTERES y se vuelve a ejecutar este script. Si tampoco está en la de
origen, se descarga Inter de Google Fonts (https://fonts.google.com/specimen/Inter) y se pasa como
entrada: python3 tools/recortar-fuente.py <Inter.ttf>.

La licencia OFL permite modificar la fuente si se distribuye con la misma licencia
(assets/fonts/OFL.txt) y conserva el aviso de copyright, que va en el propio archivo.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / 'tools/fuentes/inter-variable-latin.woff2'
SALIDA = RAIZ / 'assets/fonts/inter-variable.woff2'

CARACTERES = ', '.join([
    'U+0020-007E',                                                 # ASCII
    'U+00A0-00A1, U+00BF',                                         # espacio fijo, ¡ ¿
    'U+00C1, U+00C9, U+00CD, U+00D1, U+00D3, U+00DA, U+00DC',      # Á É Í Ñ Ó Ú Ü
    'U+00E1, U+00E9, U+00ED, U+00F1, U+00F3, U+00FA, U+00FC',      # á é í ñ ó ú ü
    'U+00AB, U+00BB, U+00A9, U+00B0, U+00B7, U+00D7',              # « » © ° · ×
    'U+0300-0301, U+0303, U+0308',                                 # tildes combinables (texto NFD)
    'U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026',       # – — ‘ ’ “ ” • …
    'U+2039-203A, U+20AC, U+2122, U+2212',                         # ‹ › € ™ −
])
# Las que el navegador aplica sin que se pidan, más las que pide el CSS.
FEATURES = ['calt', 'ccmp', 'locl', 'kern', 'mark', 'mkmk', 'tnum']


def recortar(entrada: Path, salida: Path) -> None:
    opciones = subset.Options()
    opciones.flavor = 'woff2'
    opciones.layout_features = FEATURES
    opciones.name_IDs = ['*']
    opciones.name_languages = ['*']
    opciones.notdef_outline = True
    fuente = TTFont(entrada)
    recorte = subset.Subsetter(opciones)
    recorte.populate(unicodes=subset.parse_unicodes(CARACTERES))
    recorte.subset(fuente)
    fuente.flavor = 'woff2'
    fuente.save(salida)


if __name__ == '__main__':
    entrada = Path(sys.argv[1]) if len(sys.argv) > 1 else ORIGEN
    antes = entrada.stat().st_size
    recortar(entrada, SALIDA)
    print(f'{SALIDA.relative_to(RAIZ)}: {antes} → {SALIDA.stat().st_size} bytes')
