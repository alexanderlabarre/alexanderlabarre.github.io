"""Serve the Joule Design Lab locally.

    python serve.py            -> http://localhost:8010/
    python serve.py 9000       -> another port

Files are sent with no-cache headers, so edits show up on reload.
"""
import http.server
import os
import socketserver
import sys
import webbrowser

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8020
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml'}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        import base64, re
        name = re.sub(r'[^a-zA-Z0-9_.-]', '', self.path.rsplit('/', 1)[-1])
        n = int(self.headers.get('Content-Length', 0))
        data = self.rfile.read(n)
        if data.startswith(b'data:'):
            data = base64.b64decode(data.split(b',', 1)[1])
        os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
        with open(os.path.join(ROOT, 'out', name), 'wb') as f:
            f.write(data)
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')

    def log_message(self, fmt, *args):
        pass  # quiet


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == '__main__':
    with Server(('127.0.0.1', PORT), Handler) as httpd:
        url = f'http://localhost:{PORT}/'
        print(f'Joule art studio running at {url}  (Ctrl+C to stop)')
        if '--open' in sys.argv:
            webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
