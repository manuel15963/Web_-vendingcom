"""Recorta la fuente del sitio (assets/fonts/inter-variable.woff2) a lo que el sitio usa.

    python3 tools/recortar-fuente.py

Parte de tools/fuentes/inter-opsz14.woff2: la Inter variable de Google Fonts completa (versión
4.001, ofl/inter/Inter[opsz,wght].ttf del repositorio google/fonts, commit e1d6480102fe), con el
tamaño óptico fijado en 14 (el de texto). Con ese ajuste sus letras son idénticas a las que el
sitio servía (comprobado con fontTools en todos los pesos, de 100 a 900). Una fuente con eje opsz
que se pase como entrada se fija en 14 igual.

Necesita fontTools y brotli (solo para quien regenera la fuente; el sitio no tiene build):
    pip install fonttools brotli

Qué se queda:
  · Los caracteres de CARACTERES (abajo): todo el ASCII, el español completo (á é í ó ú ü ñ y sus
    mayúsculas, ¿ ¡ « »), la puntuación tipográfica (comillas, rayas, …, •), lo que el sitio usa
    (©, °, ·, ×, ‹ ›, −) y los símbolos que el sitio escribe y Inter tiene (← → ↗ ✓ ✗ ⌘ ≤ ≥ □ ◇
    ⊕ ⌄ ▶): así se ven con la misma letra que el texto y no con la del sistema.
  · El eje de peso (wght 100–900): sigue siendo una fuente variable.
  · Las features que el navegador aplica solas (calt, ccmp, locl, kern, mark, mkmk) y tnum, que
    pide el CSS (font-variant-numeric: tabular-nums).
  · Todos los nombres del archivo, con el aviso de copyright y la licencia (OFL 1.1).
Qué se va:
  · Los caracteres que el sitio no escribe (ç, ö, cirílico, griego…) y los glifos a los que ya no
    se llega desde ningún carácter ni feature de las de arriba.
  · Las features que el sitio no pide (fracciones, alternativas, ss01…).

Si el sitio empieza a escribir un carácter que la fuente no tiene, tests/sitio/fuente.test.js falla
y dice cuál: se añade a CARACTERES y se vuelve a ejecutar este script.

La licencia OFL permite modificar la fuente si se distribuye con la misma licencia
(assets/fonts/OFL.txt) y conserva el aviso de copyright, que va en el propio archivo.
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / 'tools/fuentes/inter-opsz14.woff2'
SALIDA = RAIZ / 'assets/fonts/inter-variable.woff2'

CARACTERES = ', '.join([
    'U+0020-007E',                                                 # ASCII
    'U+00A0-00A1, U+00BF',                                         # espacio fijo, ¡ ¿
    'U+00C1, U+00C9, U+00CD, U+00D1, U+00D3, U+00DA, U+00DC',      # Á É Í Ñ Ó Ú Ü
    'U+00E1, U+00E9, U+00ED, U+00F1, U+00F3, U+00FA, U+00FC',      # á é í ñ ó ú ü
    'U+00AB, U+00BB, U+00A9, U+00B0, U+00B7, U+00D7',              # « » © ° · ×
    'U+0300-0301, U+0303, U+0308, U+036F',                         # combinables (texto NFD; U+036F: regex)
    'U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026',       # – — ‘ ’ “ ” • …
    'U+2039-203A, U+20AC, U+2122, U+2212',                         # ‹ › € ™ −
    'U+2190-2193, U+2197',                                         # ← ↑ → ↓ ↗
    'U+2264-2265, U+2295, U+2304, U+2318',                         # ≤ ≥ ⊕ ⌄ ⌘
    'U+25A1, U+25B6, U+25C7, U+2713, U+2717',                      # □ ▶ ◇ ✓ ✗
])
# Las que el navegador aplica sin que se pidan, más las que pide el CSS.
FEATURES = ['calt', 'ccmp', 'locl', 'kern', 'mark', 'mkmk', 'tnum']
# El tamaño óptico de texto: con él, las letras son las de siempre.
OPSZ = 14


def recortar(entrada: Path, salida: Path) -> None:
    fuente = TTFont(entrada)
    if 'fvar' in fuente and any(eje.axisTag == 'opsz' for eje in fuente['fvar'].axes):
        fuente = instantiateVariableFont(fuente, {'opsz': OPSZ})
    opciones = subset.Options()
    opciones.flavor = 'woff2'
    opciones.layout_features = FEATURES
    opciones.name_IDs = ['*']
    opciones.name_languages = ['*']
    opciones.notdef_outline = True
    recorte = subset.Subsetter(opciones)
    recorte.populate(unicodes=subset.parse_unicodes(CARACTERES))
    recorte.subset(fuente)
    fuente.flavor = 'woff2'
    fuente.save(salida)


if __name__ == '__main__':
    entrada = Path(sys.argv[1]) if len(sys.argv) > 1 else ORIGEN
    recortar(entrada, SALIDA)
    print(f'{SALIDA.relative_to(RAIZ)}: {SALIDA.stat().st_size} bytes')
