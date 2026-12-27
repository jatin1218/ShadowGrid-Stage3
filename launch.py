"""Start the local copy of ShadowGrid with Python 3.8 or newer."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os
import webbrowser

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.json': 'application/json'}

def serve():
    os.chdir(Path(__file__).resolve().parent)
    try:
        server = ThreadingHTTPServer(('127.0.0.1', 8731), Handler)
    except OSError:
        server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    with server:
        url = f'http://127.0.0.1:{server.server_port}/'
        print(f'ShadowGrid is running at {url}\nPress Ctrl+C to stop.')
        if server.server_port != 8731:
            print('Port 8731 was busy. History belongs to this temporary address.')
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == '__main__':
    serve()
