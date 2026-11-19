"""Sirve el sitio en local como lo hace Render.

    python3 tools/servidor-local.py [carpeta=.] [puerto=8790]

· Sirve la carpeta en la raíz (las rutas absolutas /assets/… de 404.html funcionan). Lo que
  publica Render es la carpeta que arma `node tools/publicar.mjs` (publico/).
· Cualquier ruta que no existe devuelve 404.html con estado 404, como Render.
· Añade TODAS las cabeceras de render.yaml (las del panel de Render son las mismas): caché, CSP,
  permisos… Así el CI ve lo mismo que un visitante: si la CSP bloquea algo, Chrome lo dice en la
  consola y Lighthouse falla. render.yaml se lee de la carpeta servida, si no de la carpeta que la
  contiene (publico/ no lo lleva, su repositorio sí) y, si tampoco, del repositorio de este script.
· A un POST contesta 200 con el cuerpo vacío, como Render (solo Contacto va por POST, y sin
  JavaScript no se envía: lo avisa un <noscript>).
Lo usan las comprobaciones del CI (tools/capturas.mjs y tools/lighthouse.mjs) y sirve para ver el
sitio con sus módulos y su idioma, que con file:// no cargan.
"""
import http.server
import os
import re
import sys

RAIZ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
PUERTO = int(sys.argv[2]) if len(sys.argv) > 2 else 8790

CONFIG = next(
    ruta
    for ruta in (
        os.path.join(RAIZ, 'render.yaml'),
        os.path.join(os.path.dirname(RAIZ), 'render.yaml'),
        os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'render.yaml'),
    )
    if os.path.exists(ruta)
)

# (ruta, nombre, valor) en el orden de render.yaml. «/assets/js/*» vale para todo lo que empieza
# así; una ruta sin * solo para ella misma.
REGLAS = []
with open(CONFIG, encoding='utf-8') as archivo:
    for m in re.finditer(r'- path: (\S+)\n\s+name: (\S+)\n\s+value: (.+)', archivo.read()):
        valor = m.group(3).strip()
        if len(valor) >= 2 and valor[0] == valor[-1] == '"':
            valor = valor[1:-1]
        REGLAS.append((m.group(1), m.group(2), valor))


def cabeceras(ruta):
    """Las cabeceras de render.yaml para una ruta: de cada nombre, la primera regla que coincide."""
    elegidas = {}
    for patron, nombre, valor in REGLAS:
        coincide = ruta.startswith(patron[:-1]) if patron.endswith('*') else ruta == patron
        if coincide and nombre.lower() not in {n.lower() for n in elegidas}:
            elegidas[nombre] = valor
    return elegidas


class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def log_message(self, *args):
        pass

    def do_POST(self):
        # Render contesta a un POST a una página estática con 200 y el cuerpo vacío (por eso los
        # formularios de la demo no envían nada y solo Contacto, con JavaScript, va por POST).
        self.rfile.read(int(self.headers.get('Content-Length') or 0))
        self.send_response(200)
        self.send_header('Content-Length', '0')
        self.end_headers()

    def guess_type(self, path):
        # Si render.yaml fija el Content-Type de una ruta (el del manifiesto), manda ese.
        propias = {n.lower(): v for n, v in cabeceras(self.path.split('?')[0]).items()}
        return propias.get('content-type') or super().guess_type(path)

    def end_headers(self):
        for nombre, valor in cabeceras(self.path.split('?')[0]).items():
            if nombre.lower() != 'content-type':
                self.send_header(nombre, valor)
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        pagina = os.path.join(RAIZ, '404.html')
        if code == 404 and os.path.exists(pagina):
            with open(pagina, 'rb') as archivo:
                cuerpo = archivo.read()
            self.send_response(404)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(cuerpo)))
            self.end_headers()
            if self.command != 'HEAD':
                self.wfile.write(cuerpo)
            return
        super().send_error(code, message, explain)


class Servidor(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True


if __name__ == '__main__':
    # El puerto se abre ANTES del aviso: quien espera «Sirviendo» (las pruebas) ya puede conectarse.
    servidor = Servidor(('127.0.0.1', PUERTO), Manejador)
    print(f'Sirviendo {RAIZ} en http://127.0.0.1:{PUERTO}/', flush=True)
    servidor.serve_forever()
