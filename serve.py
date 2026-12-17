# Tiny local web server for the game (the browser needs http://, not file://).
import http.server, os, sys, threading, webbrowser

os.chdir(os.path.dirname(os.path.abspath(__file__)))

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
        '.webmanifest': 'application/manifest+json', '.glb': 'model/gltf-binary',
        '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.wasm': 'application/wasm',
        '.bin': 'application/octet-stream', '.bvh': 'application/octet-stream',
    }
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()
    def log_message(self, *args):
        pass

server = None
for port in range(8080, 8091):
    try:
        server = http.server.ThreadingHTTPServer(('', port), Handler)
        break
    except OSError:
        continue
if not server:
    print('Could not open a port between 8080 and 8090. Close other programs using them and try again.')
    sys.exit(1)

url = f'http://localhost:{port}/'
print('\n  BludTag is running at', url)
print('  Leave this window open while you play. Close it (or press Ctrl+C) to stop.\n')
if port != 8080:
    print('  (Port 8080 was busy, so this is using', port, '- for the Quest use that number in the adb command)\n')
threading.Timer(1.0, lambda: webbrowser.open(url)).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
