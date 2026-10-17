"""Sirve el sitio en local como lo hace Render.

    python3 tools/servidor-local.py [carpeta=.] [puerto=8790]

· Sirve la carpeta en la raíz (las rutas absolutas /assets/… de 404.html funcionan).
· Cualquier ruta que no existe devuelve 404.html con estado 404, como Render.
· Añade las Cache-Control de render.yaml (las del panel de Render son las mismas).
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

REGLAS = []
with open(os.path.join(RAIZ, 'render.yaml'), encoding='utf-8') as archivo:
    for m in re.finditer(r'- path: (\S+)\n\s+name: Cache-Control\n\s+value: (.+)', archivo.read()):
        REGLAS.append((m.group(1).rstrip('*'), m.group(2).strip()))


class Manejador(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json'}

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

    def end_headers(self):
        ruta = self.path.split('?')[0]
        for prefijo, valor in REGLAS:
            if ruta.startswith(prefijo):
                self.send_header('Cache-Control', valor)
                break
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
    print(f'Sirviendo {RAIZ} en http://127.0.0.1:{PUERTO}/', flush=True)
    Servidor(('127.0.0.1', PUERTO), Manejador).serve_forever()
